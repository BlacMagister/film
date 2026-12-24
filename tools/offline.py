"""Render the Three.js camera, meshes and GLSL with a local OpenGL context."""

import base64, json, os, sys, subprocess, time
from pathlib import Path
from PIL import Image
import moderngl as gl

os.chdir(Path(__file__).resolve().parents[1])
root = Path("build")
root.mkdir(exist_ok=True)
os.environ.setdefault("MESA_SHADER_CACHE_DIR", str(root.absolute()))
ctx = gl.create_standalone_context(backend="egl")
ctx.enable(gl.PROGRAM_POINT_SIZE)
ctx.depth_func = "<="


def shader(vs, fs):
    vertex = """#version 330
#define attribute in
#define varying out
uniform mat4 modelMatrix, projectionMatrix, viewMatrix;
in vec3 position;
in vec4 color;
in vec2 uv;
"""
    frag = """#version 330
#define varying in
#define gl_FragColor finalColor
out vec4 finalColor;
"""
    return ctx.program(vertex_shader=vertex + vs, fragment_shader=frag + fs)


def render(job):
    begin = time.monotonic()
    w = job.get("width", 1920)
    size = (w, w * 9 // 16)
    base = job.get("prefix", "surat-langit")
    display = ctx.simple_framebuffer(size, samples=4)
    target = ctx.simple_framebuffer(size)
    node = subprocess.Popen(["node", "tools/frames.mjs"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    data = json.loads(node.stdout.readline())
    programs = {i: shader(**m) for i, m in data["programs"].items()}
    arrays = {}
    for k, m in data["meshes"].items():
        vbo = [
            (ctx.buffer(base64.b64decode(raw)), str(dim) + "f", key)
            for key, (dim, raw) in m["attributes"].items()
        ]
        idx = ctx.buffer(base64.b64decode(m["index"])) if m["index"] else None
        arrays[k] = (vbo, idx)
    image = Image.open("assets/bay.png").convert("RGB").transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    tex = ctx.texture(image.size, 3, image.tobytes())
    tex.build_mipmaps()
    tex.repeat_x = tex.repeat_y = False
    tex.use(location=0)
    vaos = {}
    fps = job.get("fps", 24)
    stills = job.get("stills")
    if not stills:
        output = root / (base + ".mp4")
        movie = subprocess.Popen(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-s",
                "%dx%d" % size,
                "-framerate",
                str(fps),
                "-i",
                "pipe:0",
                "-vf",
                "vflip,scale=out_color_matrix=bt709,format=yuv420p",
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
                "14",
                "-movflags",
                "+faststart",
                str(output),
            ],
            stdin=subprocess.PIPE,
        )
    for n, t in enumerate(
        stills or [job.get("start", 0) + i / fps for i in range(round(job.get("duration", 28) * fps))]
    ):
        node.stdin.write((json.dumps(t if isinstance(t, list) else [t]) + "\n").encode())
        node.stdin.flush()
        frame = json.loads(node.stdout.readline())
        display.use()
        display.depth_mask = True
        display.clear()
        for obj in frame["jobs"]:
            i, j = str(obj["mat"]), str(obj["geom"])
            p = programs[i]
            if (i, j) not in vaos:
                buf, idx = arrays[j]
                vaos[i, j] = ctx.vertex_array(p, [v for v in buf if v[2] in p], idx)
            for key, value in dict(
                obj["values"],
                modelMatrix=obj["model"],
                viewMatrix=frame["viewMatrix"],
                projectionMatrix=frame["projectionMatrix"],
            ).items():
                if key in p:
                    p[key].value = w / 1920 if key == "pixelScale" else value
            (ctx.enable if obj["depth"] else ctx.disable)(gl.DEPTH_TEST)
            display.depth_mask = obj["write"]
            if obj["blend"]:
                ctx.enable(gl.BLEND)
                ctx.blend_func = (
                    gl.ONE if obj["blend"] == 3 else gl.SRC_ALPHA,
                    gl.ONE if obj["blend"] == 2 else gl.ONE_MINUS_SRC_ALPHA,
                )
            else:
                ctx.disable(gl.BLEND)
            vaos[i, j].render(mode=gl.POINTS if obj["points"] else gl.TRIANGLES)
        ctx.copy_framebuffer(target, display)
        pixels = target.read(components=3)
        if stills:
            img = Image.frombytes("RGB", size, pixels).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            img.save(root / (base + str(n) + ".jpg"), quality=96, subsampling=0)
        else:
            movie.stdin.write(pixels)
            if n % 24 == 0:
                print(n, round(time.monotonic() - begin, 2), flush=True)
    node.stdin.close()
    node.wait()
    if not stills:
        movie.stdin.close()
        if movie.wait():
            raise RuntimeError("FFmpeg failed")
    print("Done in %.2fs" % (time.monotonic() - begin))


if __name__ == "__main__":
    render(json.loads(sys.argv[1]) if len(sys.argv) > 1 else {})
