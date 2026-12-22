"""
Combines real Playwright gameplay recording (.media-tmp/clips/full-demo.webm)
with edge-tts voiceover (submission/video/demo-voiceover.mp3),
optional gentle fade in/out, and SRT subtitles into YouTube-ready MP4s:
  submission/video/demo-final-1080p.mp4
  submission/video/demo-final-720p.mp4
"""
import subprocess
from pathlib import Path
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[2]
VIDEO_DIR = ROOT / "submission" / "video"
CLIP_PATH = ROOT / ".media-tmp" / "clips" / "full-demo.webm"
AUDIO_PATH = VIDEO_DIR / "demo-voiceover.mp3"
SRT_PATH = VIDEO_DIR / "demo-subtitles.srt"

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def probe_duration(path: Path) -> float:
    res = subprocess.run(
        [FFMPEG, "-i", str(path)],
        capture_output=True,
        text=True,
    )
    for line in res.stderr.splitlines():
        if "Duration:" in line:
            part = line.split("Duration:")[1].split(",")[0].strip()
            h, m, s = part.split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0


def main() -> None:
    if not CLIP_PATH.exists():
        raise SystemExit(f"Missing gameplay recording: {CLIP_PATH}")
    if not AUDIO_PATH.exists():
        raise SystemExit(f"Missing voiceover: {AUDIO_PATH}")

    vid_dur = probe_duration(CLIP_PATH)
    aud_dur = probe_duration(AUDIO_PATH)
    print(f"Raw video duration: {vid_dur:.2f}s | Voiceover duration: {aud_dur:.2f}s")

    # Fit video cleanly to narration length + breathing room so there is zero dead silence
    target_dur = min(90.0, max(66.0, aud_dur + 3.5))
    speed_factor = target_dur / max(1.0, vid_dur)
    print(f"Target duration: {target_dur:.2f}s (video pts factor: {speed_factor:.3f})")

    out_1080 = VIDEO_DIR / "demo-final-1080p.mp4"
    out_720 = VIDEO_DIR / "demo-final-720p.mp4"

    fade_out_start = max(1.0, target_dur - 1.6)
    vf = (
        f"setpts={speed_factor:.4f}*PTS,"
        f"scale=1920:1080:force_original_aspect_ratio=decrease,"
        f"pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#171C2B,"
        f"fps=30,format=yuv420p,"
        f"fade=t=in:st=0:d=0.8,fade=t=out:st={fade_out_start:.2f}:d=1.5"
    )

    cmd_1080 = [
        FFMPEG, "-y",
        "-i", str(CLIP_PATH),
        "-i", str(AUDIO_PATH),
        "-vf", vf,
        "-af", f"apad,loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={fade_out_start:.2f}:d=1.4",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-t", f"{target_dur:.2f}",
        "-movflags", "+faststart",
        str(out_1080),
    ]
    print("Rendering 1080p MP4...")
    subprocess.run(cmd_1080, check=True)

    cmd_720 = [
        FFMPEG, "-y",
        "-i", str(out_1080),
        "-vf", "scale=1280:720",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22",
        "-c:a", "copy",
        "-movflags", "+faststart",
        str(out_720),
    ]
    print("Rendering 720p MP4...")
    subprocess.run(cmd_720, check=True)

    final_dur = probe_duration(out_1080)
    print(f"\nDONE! {out_1080.name}: {final_dur:.2f}s, {out_1080.stat().st_size / (1024*1024):.2f} MB")
    print(f"DONE! {out_720.name}: {out_720.stat().st_size / (1024*1024):.2f} MB")


if __name__ == "__main__":
    main()
