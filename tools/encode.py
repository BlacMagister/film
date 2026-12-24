"""Shared MP4 output for the EGL and Chromium renderers."""

import subprocess


def encode(job, source, filters, output):
    fps = job.get("fps", 24)
    start = job.get("start", 0)
    duration = round(job.get("duration", 28) * fps) / fps
    # Even -ss 0 would discard the AAC priming packet. Only seek for excerpts.
    if start == 0 and duration == 28:
        trim, codec = [], ["-c:a", "copy"]
    else:
        trim = ["-ss", str(start), "-t", str(duration)]
        codec = ["-c:a", "aac", "-b:a", "256k"]
    return subprocess.Popen(
        [
            "ffmpeg", "-v", "error", "-y",
            *source, "-framerate", str(fps), "-i", "pipe:0",
            *trim, "-i", "assets/surat-langit.m4a",
            "-map", "0:v:0", "-map", "1:a:0", *codec,
            "-vf", filters + ",format=yuv420p",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-c:v", "libx264", "-threads", "2", "-preset", "fast", "-crf", "15",
            "-movflags", "+faststart", str(output),
        ],
        stdin=subprocess.PIPE,
    )
