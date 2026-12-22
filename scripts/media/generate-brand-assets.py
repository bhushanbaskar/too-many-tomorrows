"""
Generates the Too Many Tomorrows brand identity PNG & ICO icons using Pillow.
Combines the game's clock ring, warm amber hand, and growing sage sprout.
Outputs into both submission/branding/ and public/.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
BRAND_DIR = ROOT / "submission" / "branding"
PUBLIC_DIR = ROOT / "public"
BRAND_DIR.mkdir(parents=True, exist_ok=True)
PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

MIDNIGHT = (23, 28, 43, 255)
PAPER = (234, 204, 164, 255)
AMBER = (214, 161, 93, 255)
SAGE = (137, 169, 154, 255)
SAGE_LIGHT = (165, 195, 181, 255)
IVORY = (245, 237, 224, 255)


def draw_brand_mark(size: int) -> Image.Image:
    # Render at 4x for super crisp antialiasing
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    pad = int(s * 0.02)
    radius = int(s * 0.24)
    d.rounded_rectangle([pad, pad, s - pad, s - pad], radius=radius, fill=MIDNIGHT)

    cx, cy = s // 2, int(s * 0.515)
    r = int(s * 0.33)
    ring_w = max(2, int(s * 0.05))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=PAPER, width=ring_w)

    # Crown notch (top clock cue)
    cw, ch = int(s * 0.13), int(s * 0.056)
    d.rounded_rectangle(
        [cx - cw // 2, int(s * 0.10), cx + cw // 2, int(s * 0.10) + ch],
        radius=ch // 2,
        fill=AMBER,
    )

    # Clock ticks (12, 3, 9)
    tw = max(2, int(s * 0.032))
    d.line([cx, cy - r + int(s * 0.045), cx, cy - r + int(s * 0.095)], fill=PAPER, width=tw)
    d.line([cx - r + int(s * 0.045), cy, cx - r + int(s * 0.095), cy], fill=PAPER, width=tw)
    d.line([cx + r - int(s * 0.095), cy, cx + r - int(s * 0.045), cy], fill=PAPER, width=tw)

    # Growing sprout stem
    stem_w = max(2, int(s * 0.05))
    d.line([cx, int(s * 0.70), cx, int(s * 0.44)], fill=SAGE, width=stem_w)

    # Left leaf
    d.ellipse([cx - int(s * 0.16), int(s * 0.35), cx, int(s * 0.52)], fill=SAGE)
    # Right leaf
    d.ellipse([cx, int(s * 0.31), cx + int(s * 0.16), int(s * 0.48)], fill=SAGE_LIGHT)

    # Hour hand
    d.line([cx, cy, cx + int(s * 0.14), cy + int(s * 0.10)], fill=AMBER, width=max(2, int(s * 0.044)))

    # Center pivot
    pr = max(2, int(s * 0.042))
    d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=IVORY)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    sizes = {
        "favicon-16x16.png": 16,
        "favicon-32x32.png": 32,
        "apple-touch-icon.png": 180,
        "icon-192.png": 192,
        "icon-512.png": 512,
    }
    for filename, sz in sizes.items():
        icon = draw_brand_mark(sz)
        icon.save(BRAND_DIR / filename, "PNG")
        icon.save(PUBLIC_DIR / filename, "PNG")
        print(f"Saved {filename} ({sz}x{sz})")

    ico_base = draw_brand_mark(256)
    ico_sizes = [(16, 16), (32, 32), (48, 48)]
    ico_base.save(BRAND_DIR / "favicon.ico", format="ICO", sizes=ico_sizes)
    ico_base.save(PUBLIC_DIR / "favicon.ico", format="ICO", sizes=ico_sizes)
    print("Saved favicon.ico (16/32/48)")


if __name__ == "__main__":
    main()
