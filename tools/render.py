"""Offline camera and MP4 renderer. Requires Python Playwright, Chromium and FFmpeg."""

import base64, http.server, os, threading, sys, json, time, subprocess, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parents[1])
out = Path("build")
out.mkdir(exist_ok=True)


class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Local)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        page = b.new_page()
        page.on("pageerror", lambda e: print(str(e), flush=True))
        page.on("console", lambda m: print(m.text[:2500], flush=True) if m.type == "error" else None)

        def load():
            page.goto("http://127.0.0.1:%d/?render" % server.server_port)
            page.wait_for_function("window.ready", timeout=12000)

        def frame(width, t, lens=None):
            return base64.b64decode(page.evaluate("args=>window.shot(...args)", [width, t, lens]))

        def run(job):
            start = time.time()
            load()
            w = job.get("width", 1280)
            if "stills" in job:
                for i, shot in enumerate(job["stills"]):
                    data = frame(w, shot[0], shot[1:]) if isinstance(shot, list) else frame(w, shot)
                    (out / (job.get("prefix", "still") + str(i) + ".jpg")).write_bytes(data)
            else:
                fps = job.get("fps", 24)
                path = out / (job.get("prefix", "surat-langit") + ".mp4")
                proc = subprocess.Popen(
                    [
                        "ffmpeg",
                        "-loglevel",
                        "error",
                        "-y",
                        "-f",
                        "image2pipe",
                        "-framerate",
                        str(fps),
                        "-vcodec",
                        "mjpeg",
                        "-i",
                        "-",
                        "-vf",
                        "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                        "-colorspace",
                        "bt709",
                        "-color_primaries",
                        "bt709",
                        "-color_trc",
                        "bt709",
                        "-c:v",
                        "libx264",
                        "-threads",
                        "2",
                        "-preset",
                        "veryfast",
                        "-crf",
                        "15",
                        "-movflags",
                        "+faststart",
                        str(path),
                    ],
                    stdin=subprocess.PIPE,
                )
                for n in range(round(job.get("duration", 28) * fps)):
                    proc.stdin.write(frame(w, job.get("start", 0) + n / fps))
                    if n % 24 == 0:
                        print(n, round(time.time() - start, 1), flush=True)
                proc.stdin.close()
                if proc.wait():
                    raise RuntimeError("ffmpeg failed")
            print("Done in %.1fs" % (time.time() - start), flush=True)

        if "--interactive" in sys.argv:
            for line in sys.stdin:
                try:
                    run(json.loads(line))
                except Exception as e:
                    print(str(e), flush=True)
        else:
            run(json.loads(sys.argv[1]) if len(sys.argv) > 1 else {"width": 1920})
        b.close()


if __name__ == "__main__":
    main()
