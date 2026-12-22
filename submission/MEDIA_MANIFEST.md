# Media Manifest — Too Many Tomorrows

Generated on December 22, 2026 for **Larpathon 2026**.

## Verified Deliverables

### Brand Identity (`submission/branding/` & `public/`)
- `favicon.svg` — Vector clock + growing sprout emblem
- `favicon.ico` — Multi-resolution (16/32/48)
- `favicon-16x16.png`
- `favicon-32x32.png`
- `apple-touch-icon.png` (180×180)
- `icon-192.png` (192×192)
- `icon-512.png` (512×512)

### Voiceover & Script (`submission/video/`)
- `demo-voiceover.mp3` — 9-scene narration via `edge-tts` (`en-US-AndrewNeural`, 383,040 bytes)
- `demo-subtitles.srt` — Synchronized SRT subtitles
- `demo-script.txt` — Complete timestamped script
- *Pending local tool*: `demo-final-1080p.mp4` / `demo-final-720p.mp4` (requires `ffmpeg` & Playwright/Chromium; run `winget install Gyan.FFmpeg` then `python scripts/media/render-video.py`).

### Thumbnails (`submission/thumbnails/`)
- `youtube-thumbnail-1280x720.png` (center-safe split diorama composition)
- `youtube-thumbnail-1280x720.jpg` (77 KB, well under 2 MB limit)
- `thumbnail-square-1080x1080.png` (dedicated square layout)

### Social & Devpost Previews (`submission/previews/`)
- `hero-cover-1920x1080.png`
- `social-square-1080x1080.png`
- `social-portrait-1080x1350.png`
- `og-image-1200x630.png` (also copied to `public/og-image-1200x630.png`)
- `before-after.png`
- `ai-personalization.png`

### Contact Sheet & Copy
- `submission/contact-sheet.png`
- `submission/copy/devpost-description.md`
- `submission/copy/youtube-description.md`
- `submission/copy/linkedin-post.md`
- `submission/copy/technical-writeup.md`

### Reproducible Scripts (`scripts/media/`)
- `generate-brand-assets.py`
- `generate-voiceover.py`
- `generate-promotional-assets.py`
- `render-video.py`
- `verify-media.py`
