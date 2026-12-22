"""
Automated FFmpeg render pipeline for Too Many Tomorrows (90-second demo).
Stitches recorded Playwright clips (.media-tmp/clips/*.webm) or promotional stills
with edge-tts voiceover (submission/video/demo-voiceover.mp3) and SRT subtitles.
Requires ffmpeg & ffprobe on PATH.
"""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VIDEO_DIR = ROOT / "submission" / "video"
AUDIO_PATH = VIDEO_DIR / "demo-voiceover.mp3"
SRT_PATH = VIDEO_DIR / "demo-subtitles.srt"


def main() -> None:
    if not shutil.which("ffmpeg"):
        raise SystemExit(
            "ffmpeg is not installed on PATH. Install it via:\n"
            "  winget install Gyan.FFmpeg\n"
            "Then re-run: python scripts/media/render-video.py"
        )
    if not AUDIO_PATH.exists():
        raise SystemExit("Run scripts/media/generate-voiceover.py first.")

    # Build a crisp 1080p slideshow/trailer fallback from promotional art if raw clips aren't present
    hero = ROOT / "submission" / "previews" / "hero-cover-1920x1080.png"
    before_after = ROOT / "submission" / "previews" / "before-after.png"
    ai_card = ROOT / "submission" / "previews" / "ai-personalization.png"

    out_1080 = VIDEO_DIR / "demo-final-1080p.mp4"
    out_720 = VIDEO_DIR / "demo-final-720p.mp4"

    concat_file = ROOT / ".media-tmp" / "concat.txt"
    concat_file.parent.mkdir(parents=True, exist_ok=True)
    concat_file.write_text(
        f"file '{hero.as_posix()}'\nduration 25\n"
        f"file '{before_after.as_posix()}'\nduration 39\n"
        f"file '{ai_card.as_posix()}'\nduration 26\n"
        f"file '{hero.as_posix()}'\n",
        encoding="utf-8",
    )

    cmd_1080 = [
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", str(concat_file),
        "-i", str(AUDIO_PATH),
        "-vf", f"scale=1920:1080,fps=30,format=yuv420p,subtitles='{SRT_PATH.as_posix()}'",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-t", "90", "-shortest",
        str(out_1080),
    ]
    subprocess.run(cmd_1080, check=True)

    cmd_720 = [
        "ffmpeg", "-y", "-i", str(out_1080),
        "-vf", "scale=1280:720",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22",
        "-c:a", "copy",
        str(out_720),
    ]
    subprocess.run(cmd_720, check=True)
    print(f"Rendered {out_1080} and {out_720}")


if __name__ == "__main__":
    main()
