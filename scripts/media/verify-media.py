"""
Verifies generated submission media assets and reports missing optional tools (ffmpeg/ffprobe).
"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REQUIRED = [
    "submission/branding/favicon.svg",
    "submission/branding/favicon.ico",
    "submission/branding/favicon-16x16.png",
    "submission/branding/favicon-32x32.png",
    "submission/branding/apple-touch-icon.png",
    "submission/branding/icon-192.png",
    "submission/branding/icon-512.png",
    "submission/video/demo-voiceover.mp3",
    "submission/video/demo-subtitles.srt",
    "submission/video/demo-script.txt",
    "submission/thumbnails/youtube-thumbnail-1280x720.png",
    "submission/thumbnails/youtube-thumbnail-1280x720.jpg",
    "submission/thumbnails/thumbnail-square-1080x1080.png",
    "submission/previews/hero-cover-1920x1080.png",
    "submission/previews/social-square-1080x1080.png",
    "submission/previews/social-portrait-1080x1350.png",
    "submission/previews/og-image-1200x630.png",
    "submission/previews/before-after.png",
    "submission/previews/ai-personalization.png",
    "submission/contact-sheet.png",
    "submission/copy/devpost-description.md",
    "submission/copy/youtube-description.md",
    "submission/copy/linkedin-post.md",
    "submission/copy/technical-writeup.md",
]

missing = []
for rel in REQUIRED:
    p = ROOT / rel
    if p.exists():
        print(f"OK   {rel} ({p.stat().st_size} bytes)")
    else:
        print(f"MISS {rel}")
        missing.append(rel)

print("\nOptional tools:")
for tool in ("ffmpeg", "ffprobe"):
    print(f"  {tool}: {'FOUND' if shutil.which(tool) else 'NOT INSTALLED'}")

if missing:
    raise SystemExit(f"Missing {len(missing)} asset(s).")
print("\nAll required generated assets verified.")
