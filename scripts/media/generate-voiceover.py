"""
Generates scene-based AI narration for Too Many Tomorrows using edge-tts.
Outputs:
  submission/video/demo-voiceover.mp3
  submission/video/demo-subtitles.srt
  submission/video/demo-script.txt
  .media-tmp/voiceover/scene-XX.mp3
"""
import asyncio
import os
from pathlib import Path

try:
    import edge_tts
except ImportError as exc:
    raise SystemExit("edge-tts is required. Install with: pip install edge-tts") from exc

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "submission" / "video"
TMP_DIR = ROOT / ".media-tmp" / "voiceover"
OUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

VOICE = os.environ.get("TMT_VOICE", "en-US-AndrewNeural")
RATE = os.environ.get("TMT_RATE", "+0%")

SCENES = [
    ("scene-01", 0.0, 9.0, "Every morning, I wake up wanting to learn new technologies, build projects, prepare for internships, and finish my college work."),
    ("scene-02", 9.0, 17.5, "But trying to do everything often means completing nothing. So I turned that problem into a game."),
    ("scene-03", 17.5, 25.0, "This is Too Many Tomorrows. You have one day, limited energy, and more ambitions than time."),
    ("scene-04", 25.0, 39.0, "Every decision changes your room. Unfinished commitments pile up, distractions break your momentum, and watching tutorials can make you feel productive without actually moving forward."),
    ("scene-05", 39.0, 52.0, "Say yes to every tempting opportunity and your desk fills with obligations. Your focus fractures. Your stress climbs."),
    ("scene-06", 52.0, 64.5, "But when you prioritize, apply what you've learned, and protect your energy, your room begins to calm down and real milestones click into place."),
    ("scene-07", 64.5, 76.5, "At ten PM, you meet your future self — who inherits what you actually finished, and the gap between feeling busy and making progress."),
    ("scene-08", 76.5, 84.0, "With optional Gemini integration, your own real-life responsibilities become personalized playable dilemmas."),
    ("scene-09", 84.0, 90.0, "Too Many Tomorrows isn't about getting everything done. It's about deciding what deserves your today."),
]


def fmt_srt_time(seconds: float) -> str:
    ms = int(round((seconds - int(seconds)) * 1000))
    total = int(seconds)
    h = total // 3600
    m = (total % 3600) // 60
    s = total % 60
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


async def main() -> None:
    print(f"Using voice: {VOICE}")
    full_script_lines = [
        "# Too Many Tomorrows — 90-Second Demo Narration Script",
        f"# Voice: {VOICE}",
        "",
    ]
    srt_entries = []
    combined_audio = bytearray()

    for idx, (slug, start, end, text) in enumerate(SCENES, start=1):
        seg_path = TMP_DIR / f"{slug}.mp3"
        communicate = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE)
        await communicate.save(str(seg_path))
        combined_audio.extend(seg_path.read_bytes())

        full_script_lines.append(f"[{start:04.1f}s – {end:04.1f}s] ({slug})")
        full_script_lines.append(text)
        full_script_lines.append("")

        srt_entries.append(
            f"{idx}\n{fmt_srt_time(start)} --> {fmt_srt_time(end)}\n{text}\n"
        )
        print(f"  Generated {seg_path.name} ({seg_path.stat().st_size} bytes)")

    full_mp3 = OUT_DIR / "demo-voiceover.mp3"
    full_mp3.write_bytes(bytes(combined_audio))

    srt_path = OUT_DIR / "demo-subtitles.srt"
    srt_path.write_text("\n".join(srt_entries), encoding="utf-8")

    script_path = OUT_DIR / "demo-script.txt"
    script_path.write_text("\n".join(full_script_lines), encoding="utf-8")

    print(f"\nSaved: {full_mp3} ({full_mp3.stat().st_size} bytes)")
    print(f"Saved: {srt_path}")
    print(f"Saved: {script_path}")


if __name__ == "__main__":
    asyncio.run(main())
