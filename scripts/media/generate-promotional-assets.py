"""
Generates the complete center-safe promotional media package for Too Many Tomorrows:
  submission/thumbnails/youtube-thumbnail-1280x720.png
  submission/thumbnails/youtube-thumbnail-1280x720.jpg (< 2 MB)
  submission/thumbnails/thumbnail-square-1080x1080.png
  submission/previews/hero-cover-1920x1080.png
  submission/previews/social-square-1080x1080.png
  submission/previews/social-portrait-1080x1350.png
  submission/previews/og-image-1200x630.png (+ copied to public/og-image-1200x630.png)
  submission/previews/before-after.png
  submission/previews/ai-personalization.png
  submission/contact-sheet.png

Uses exact center-safe crop rules:
  1920x1080: central square x=420..1500, critical safe x=500..1420, y=80..1000
  1280x720:  central square x=280..1000, critical safe x=334..946,  y=54..666
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
THUMBS = ROOT / "submission" / "thumbnails"
PREVIEWS = ROOT / "submission" / "previews"
PUBLIC = ROOT / "public"
THUMBS.mkdir(parents=True, exist_ok=True)
PREVIEWS.mkdir(parents=True, exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)

# Brand palette
MIDNIGHT = (23, 28, 43)
MIDNIGHT_DEEP = (14, 17, 28)
INDIGO_NIGHT = (31, 35, 62)
CHARCOAL_STRESS = (40, 29, 34)
PAPER = (234, 204, 164)
AMBER = (214, 161, 93)
SAGE = (137, 169, 154)
CORAL = (203, 119, 117)
IVORY = (245, 237, 224)
INK = (28, 24, 22)


def get_font(size: int, bold: bool = False, serif: bool = False):
    candidates = []
    if serif and bold:
        candidates = ["C:/Windows/Fonts/georgiab.ttf", "C:/Windows/Fonts/timesbd.ttf"]
    elif serif:
        candidates = ["C:/Windows/Fonts/georgia.ttf", "C:/Windows/Fonts/times.ttf"]
    elif bold:
        candidates = ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
    else:
        candidates = ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def draw_gradient(img: Image.Image, top_rgb, bottom_rgb, horizontal=False):
    w, h = img.size
    draw = ImageDraw.Draw(img)
    steps = w if horizontal else h
    for i in range(steps):
        t = i / max(1, steps - 1)
        rgb = tuple(int(top_rgb[k] + (bottom_rgb[k] - top_rgb[k]) * t) for k in range(3))
        if horizontal:
            draw.line([(i, 0), (i, h)], fill=rgb)
        else:
            draw.line([(0, i), (w, i)], fill=rgb)


def draw_stars(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, count: int, seed=7):
    for i in range(count):
        rx = ((i * 73 + seed * 31) % 997) / 997.0
        ry = ((i * 151 + seed * 17) % 997) / 997.0
        x = int(x0 + rx * (x1 - x0))
        y = int(y0 + ry * (y1 - y0))
        r = 1 + (i % 3)
        draw.ellipse([x - r, y - r, x + r, y + r], fill=(245, 237, 224, 190))


def draw_logo_mark(draw: ImageDraw.ImageDraw, cx: int, cy: int, size: int):
    r = size // 2
    draw.rounded_rectangle([cx - r, cy - r, cx + r, cy + r], radius=int(size * 0.24), fill=MIDNIGHT, outline=PAPER, width=max(2, size // 26))
    cr = int(size * 0.31)
    draw.ellipse([cx - cr, cy - cr + 2, cx + cr, cy + cr + 2], outline=PAPER, width=max(2, size // 18))
    draw.line([cx, cy + int(size * 0.16), cx, cy - int(size * 0.08)], fill=SAGE, width=max(2, size // 16))
    draw.ellipse([cx - int(size * 0.15), cy - int(size * 0.16), cx, cy], fill=SAGE)
    draw.ellipse([cx, cy - int(size * 0.20), cx + int(size * 0.15), cy - int(size * 0.04)], fill=(165, 195, 181))
    draw.line([cx, cy + 2, cx + int(size * 0.13), cy + int(size * 0.10)], fill=AMBER, width=max(2, size // 20))
    pr = max(2, size // 24)
    draw.ellipse([cx - pr, cy + 2 - pr, cx + pr, cy + 2 + pr], fill=IVORY)


def draw_mini_diorama(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float = 1.0, mood: str = "morning"):
    """Draws a crisp 2:1 isometric bedroom diorama representing the game's core art."""
    def p(u, v, z=0):
        return (
            int(cx + (-u + v) * 24 * scale),
            int(cy + (u + v) * 12 * scale - z * 22 * scale),
        )

    if mood == "burnout":
        wall_l, wall_r, wall_cap, floor_c, duvet_c, accent_c = (
            (58, 49, 53), (44, 37, 40), (74, 63, 68), (76, 48, 46), (92, 66, 72), CORAL
        )
    elif mood == "sustainable":
        wall_l, wall_r, wall_cap, floor_c, duvet_c, accent_c = (
            (96, 98, 146), (76, 78, 120), (138, 138, 190), (84, 70, 96), (146, 140, 192), SAGE
        )
    else:
        wall_l, wall_r, wall_cap, floor_c, duvet_c, accent_c = (
            (240, 228, 210), (224, 208, 186), (250, 242, 230), (192, 148, 106), SAGE, AMBER
        )

    U, V, H = 6.2, 6.2, 4.4
    # Slab
    draw.polygon([p(U, 0, 0), p(U, V, 0), p(U, V, -0.45), p(U, 0, -0.45)], fill=(52, 40, 34))
    draw.polygon([p(0, V, 0), p(U, V, 0), p(U, V, -0.45), p(0, V, -0.45)], fill=(38, 28, 24))
    # Walls + cap
    draw.polygon([p(0, 0, 0), p(U, 0, 0), p(U, 0, H), p(0, 0, H)], fill=wall_l)
    draw.polygon([p(0, 0, 0), p(0, V, 0), p(0, V, H), p(0, 0, H)], fill=wall_r)
    draw.polygon([p(-0.35, -0.35, H), p(U, -0.35, H), p(U, 0, H), p(0, 0, H)], fill=wall_cap)
    draw.polygon([p(-0.35, -0.35, H), p(0, 0, H), p(0, V, H), p(-0.35, V, H)], fill=wall_cap)
    # Floor
    draw.polygon([p(0, 0, 0), p(U, 0, 0), p(U, V, 0), p(0, V, 0)], fill=floor_c)
    # Window
    sky = (26, 31, 62) if mood != "morning" else (142, 192, 214)
    draw.polygon([p(1.7, 0.04, 1.8), p(4.7, 0.04, 1.8), p(4.7, 0.04, 3.8), p(1.7, 0.04, 3.8)], fill=sky, outline=(95, 70, 56), width=max(1, int(3 * scale)))
    # Moon or sun
    sx, sy = p(3.2, 0.06, 3.0)
    sr = max(4, int(11 * scale))
    draw.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(247, 236, 200))
    # Bed
    draw.polygon([p(2.7, 0.3, 0.65), p(5.7, 0.3, 0.65), p(5.7, 2.3, 0.65), p(2.7, 2.3, 0.65)], fill=IVORY)
    draw.polygon([p(2.7, 0.3, 0.7), p(4.7, 0.3, 0.7), p(4.7, 2.3, 0.7), p(2.7, 2.3, 0.7)], fill=duvet_c)
    draw.polygon([p(2.7, 2.3, 0.7), p(4.7, 2.3, 0.7), p(4.7, 2.3, 0.1), p(2.7, 2.3, 0.1)], fill=accent_c)
    # Desk
    draw.polygon([p(0.35, 2.7, 1.35), p(1.75, 2.7, 1.35), p(1.75, 5.4, 1.35), p(0.35, 5.4, 1.35)], fill=(145, 102, 70))
    draw.polygon([p(1.75, 2.7, 1.35), p(1.75, 5.4, 1.35), p(1.75, 5.4, 0.1), p(1.75, 2.7, 0.1)], fill=(96, 66, 44))
    # Laptop glow
    draw.polygon([p(0.7, 3.4, 1.4), p(0.7, 4.4, 1.4), p(0.7, 4.4, 2.2), p(0.7, 3.4, 2.2)], fill=accent_c)
    # Lamp glow pool
    lx, ly = p(1.0, 3.0, 1.7)
    lr = int(34 * scale)
    if mood != "morning":
        draw.ellipse([lx - lr, ly - lr // 2, lx + lr, ly + lr // 2], fill=(246, 200, 120, 75))
    # Extra clutter books / papers if burnout
    if mood == "burnout":
        for i in range(4):
            bz = i * 0.18
            draw.polygon([p(2.2, 4.3, bz), p(3.1, 4.3, bz), p(3.1, 5.0, bz), p(2.2, 5.0, bz)], fill=CORAL if i % 2 == 0 else AMBER)
        draw.polygon([p(3.6, 3.8, 0.04), p(4.4, 3.8, 0.04), p(4.4, 4.5, 0.04), p(3.6, 4.5, 0.04)], fill=IVORY)
        # Notification dot
        nx, ny = p(1.4, 5.0, 2.1)
        draw.ellipse([nx - 8, ny - 8, nx + 8, ny + 8], fill=CORAL)
    else:
        # Healthy plant
        px, py = p(1.5, 1.1, 0)
        draw.ellipse([px - int(11 * scale), py - int(22 * scale), px + int(11 * scale), py], fill=(192, 114, 90))
        draw.ellipse([px - int(18 * scale), py - int(48 * scale), px + int(4 * scale), py - int(18 * scale)], fill=SAGE)
        draw.ellipse([px - int(4 * scale), py - int(54 * scale), px + int(18 * scale), py - int(20 * scale)], fill=(162, 196, 180))


def center_text(draw: ImageDraw.ImageDraw, text: str, y: int, font, fill, canvas_w: int):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    draw.text(((canvas_w - tw) // 2, y), text, font=font, fill=fill)


def make_hero_cover():
    w, h = 1920, 1080
    img = Image.new("RGB", (w, h), MIDNIGHT)
    draw_gradient(img, (34, 42, 66), MIDNIGHT_DEEP)
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d, 0, 0, w, h, 80, seed=11)
    # Center-safe critical area x=500..1420, y=80..1000 — zero overlap with subtitle!
    draw_logo_mark(d, w // 2, 126, 72)
    center_text(d, "TOO MANY TOMORROWS", 184, get_font(74, bold=True, serif=True), IVORY, w)
    center_text(d, "You can do anything. Just not everything today.", 276, get_font(30, serif=False), PAPER, w)
    draw_mini_diorama(d, w // 2, 608, scale=1.98, mood="morning")
    center_text(d, "8:00 AM — 10:00 PM  ·  LARPATHON 2026", 960, get_font(22, bold=True), SAGE, w)
    img.save(PREVIEWS / "hero-cover-1920x1080.png", "PNG")
    print("Saved hero-cover-1920x1080.png")


def make_youtube_thumbnail():
    w, h = 1280, 720
    img = Image.new("RGB", (w, h), MIDNIGHT)
    d = ImageDraw.Draw(img, "RGBA")
    # Split background: left = burnout stress, right = sustainable calm
    for x in range(w):
        if x < w // 2:
            t = x / (w // 2)
            c = tuple(int(CHARCOAL_STRESS[k] * (1 - t * 0.15) + MIDNIGHT[k] * (t * 0.15)) for k in range(3))
        else:
            t = (x - w // 2) / (w // 2)
            c = tuple(int(INDIGO_NIGHT[k] * (1 - t * 0.1) + (38, 56, 58)[k] * (t * 0.1)) for k in range(3))
        d.line([(x, 0), (x, h)], fill=c)

    draw_stars(d, w // 2, 0, w, h, 42, seed=21)
    # Frame both split dioramas cleanly on outer edges with zero collision
    draw_mini_diorama(d, 198, 412, scale=1.18, mood="burnout")
    draw_mini_diorama(d, 1082, 412, scale=1.18, mood="sustainable")
    d.line([(w // 2, 0), (w // 2, h)], fill=(234, 204, 164, 110), width=3)

    # Central crisp vignette card (keeps ALL key info inside x=334..946, y=54..666)
    d.rounded_rectangle([386, 152, 894, 568], radius=32, fill=(18, 22, 34, 236), outline=(234, 204, 164, 165), width=3)
    draw_logo_mark(d, w // 2, 232, 84)
    center_text(d, "TOO MANY", 296, get_font(72, bold=True, serif=True), IVORY, w)
    center_text(d, "TOMORROWS", 376, get_font(62, bold=True, serif=True), PAPER, w)
    center_text(d, "ONE DAY. TOO MANY DREAMS.", 478, get_font(24, bold=True), SAGE, w)

    png_path = THUMBS / "youtube-thumbnail-1280x720.png"
    jpg_path = THUMBS / "youtube-thumbnail-1280x720.jpg"
    img.save(png_path, "PNG")
    img.save(jpg_path, "JPEG", quality=92, optimize=True)
    print(f"Saved youtube-thumbnail-1280x720.png & .jpg ({jpg_path.stat().st_size // 1024} KB)")


def make_square_assets():
    size = 1080
    img = Image.new("RGB", (size, size), MIDNIGHT)
    draw_gradient(img, INDIGO_NIGHT, MIDNIGHT_DEEP)
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d, 0, 0, size, size, 60, seed=31)
    draw_logo_mark(d, size // 2, 132, 86)
    center_text(d, "TOO MANY", 204, get_font(86, bold=True, serif=True), IVORY, size)
    center_text(d, "TOMORROWS", 296, get_font(76, bold=True, serif=True), PAPER, size)
    draw_mini_diorama(d, size // 2, 650, scale=1.88, mood="sustainable")
    center_text(d, "You can do anything. Just not everything today.", 970, get_font(28), PAPER, size)

    img.save(THUMBS / "thumbnail-square-1080x1080.png", "PNG")
    img.save(PREVIEWS / "social-square-1080x1080.png", "PNG")
    print("Saved thumbnail-square-1080x1080.png & social-square-1080x1080.png")


def make_og_image():
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), MIDNIGHT)
    draw_gradient(img, (32, 39, 62), MIDNIGHT_DEEP)
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d, 0, 0, w, h, 48, seed=41)
    draw_logo_mark(d, w // 2, 108, 72)
    center_text(d, "Too Many Tomorrows", 168, get_font(58, bold=True, serif=True), IVORY, w)
    center_text(d, "You can do anything. Just not everything today.", 242, get_font(24), PAPER, w)
    draw_mini_diorama(d, w // 2, 430, scale=1.18, mood="morning")
    img.save(PREVIEWS / "og-image-1200x630.png", "PNG")
    img.save(PUBLIC / "og-image-1200x630.png", "PNG")
    print("Saved og-image-1200x630.png (submission + public)")


def make_portrait():
    w, h = 1080, 1350
    img = Image.new("RGB", (w, h), MIDNIGHT)
    draw_gradient(img, INDIGO_NIGHT, MIDNIGHT_DEEP)
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d, 0, 0, w, h, 64, seed=51)
    draw_logo_mark(d, w // 2, 160, 96)
    center_text(d, "TOO MANY", 252, get_font(88, bold=True, serif=True), IVORY, w)
    center_text(d, "TOMORROWS", 348, get_font(78, bold=True, serif=True), PAPER, w)
    center_text(d, "You can do anything.", 466, get_font(34), SAGE, w)
    center_text(d, "Just not everything today.", 512, get_font(34), SAGE, w)
    draw_mini_diorama(d, w // 2, 860, scale=2.05, mood="sustainable")
    center_text(d, "Playable in browser · Larpathon 2026", 1210, get_font(26, bold=True), PAPER, w)
    img.save(PREVIEWS / "social-portrait-1080x1350.png", "PNG")
    print("Saved social-portrait-1080x1350.png")


def make_before_after():
    w, h = 1920, 1080
    img = Image.new("RGB", (w, h), MIDNIGHT)
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([0, 0, w // 2, h], fill=CHARCOAL_STRESS)
    d.rectangle([w // 2, 0, w, h], fill=INDIGO_NIGHT)
    draw_stars(d, w // 2, 0, w, h, 45, seed=61)
    d.line([(w // 2, 0), (w // 2, h)], fill=(234, 204, 164, 140), width=4)

    draw_mini_diorama(d, w // 4, 520, scale=2.1, mood="burnout")
    draw_mini_diorama(d, (w * 3) // 4, 520, scale=2.1, mood="sustainable")

    f_head = get_font(44, bold=True, serif=True)
    f_sub = get_font(24)
    d.text((190, 96), "10 PM — OVERCOMMITTED", font=f_head, fill=CORAL)
    d.text((190, 154), "Scattered books, fractured focus, zero finish line.", font=f_sub, fill=IVORY)
    d.text((1110, 96), "10 PM — SUSTAINABLE", font=f_head, fill=SAGE)
    d.text((1110, 154), "Protected energy, real progress, calm tomorrow.", font=f_sub, fill=IVORY)
    center_text(d, "EVERY CHOICE REWRITES THE ROOM", 972, get_font(30, bold=True), PAPER, w)
    img.save(PREVIEWS / "before-after.png", "PNG")
    print("Saved before-after.png")


def make_ai_personalization():
    w, h = 1920, 1080
    img = Image.new("RGB", (w, h), MIDNIGHT)
    draw_gradient(img, (32, 39, 60), MIDNIGHT_DEEP)
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d, 0, 0, w, h, 50, seed=71)

    center_text(d, "MAKE IT YOUR DAY", 110, get_font(64, bold=True, serif=True), IVORY, w)
    center_text(d, "Gemini turns real responsibilities into validated, deterministic dilemmas.", 192, get_font(28), PAPER, w)

    # Left card: player prompt
    d.rounded_rectangle([180, 310, 820, 820], radius=28, fill=IVORY, outline=PAPER, width=3)
    d.text((230, 360), "YOUR REAL DAY", font=get_font(24, bold=True), fill=(125, 106, 91))
    sample = (
        "\"I'm a CS student finishing a\n"
        "React portfolio, have an OS quiz\n"
        "tomorrow, need to prep for an\n"
        "internship interview, and keep\n"
        "getting tempted by new AI courses.\""
    )
    d.multiline_text((230, 424), sample, font=get_font(32, serif=True), fill=INK, spacing=14)
    d.rounded_rectangle([230, 710, 560, 774], radius=32, fill=AMBER)
    d.text((274, 728), "Zod-Validated API", font=get_font(24, bold=True), fill=INK)

    # Arrow
    d.polygon([(880, 545), (960, 545), (960, 515), (1025, 565), (960, 615), (960, 585), (880, 585)], fill=SAGE)

    # Right card: generated playable scenario
    d.rounded_rectangle([1080, 310, 1740, 820], radius=28, fill=(30, 37, 56), outline=SAGE, width=3)
    d.text((1130, 360), "PLAYABLE SCENARIO", font=get_font(24, bold=True), fill=SAGE)
    items = [
        "• 3 concrete commitments + deadlines",
        "• 4 well-spaced dilemma events",
        "• Bounded effect templates only",
        "• Zero arbitrary code or stat overrides",
        "• Instant default fallback if offline",
    ]
    y = 434
    for item in items:
        d.text((1130, y), item, font=get_font(28), fill=IVORY)
        y += 66
    img.save(PREVIEWS / "ai-personalization.png", "PNG")
    print("Saved ai-personalization.png")


def make_contact_sheet():
    paths = [
        PREVIEWS / "hero-cover-1920x1080.png",
        THUMBS / "youtube-thumbnail-1280x720.png",
        PREVIEWS / "before-after.png",
        PREVIEWS / "ai-personalization.png",
        THUMBS / "thumbnail-square-1080x1080.png",
        PREVIEWS / "og-image-1200x630.png",
    ]
    cell_w, cell_h = 560, 340
    cols, rows = 3, 2
    sheet = Image.new("RGB", (cols * cell_w + 80, rows * cell_h + 130), MIDNIGHT_DEEP)
    d = ImageDraw.Draw(sheet)
    d.text((40, 26), "TOO MANY TOMORROWS — LAUNCH MEDIA CONTACT SHEET", font=get_font(30, bold=True, serif=True), fill=IVORY)
    for idx, p in enumerate(paths):
        if not p.exists():
            continue
        im = Image.open(p).convert("RGB")
        im.thumbnail((cell_w - 24, cell_h - 46), Image.Resampling.LANCZOS)
        r, c = divmod(idx, cols)
        x = 40 + c * cell_w + (cell_w - im.width) // 2
        y = 86 + r * cell_h + 10
        sheet.paste(im, (x, y))
        d.text((40 + c * cell_w + 18, 86 + r * cell_h + cell_h - 32), p.name, font=get_font(16), fill=PAPER)
    out = ROOT / "submission" / "contact-sheet.png"
    sheet.save(out, "PNG")
    print(f"Saved {out.name}")


def main():
    make_hero_cover()
    make_youtube_thumbnail()
    make_square_assets()
    make_og_image()
    make_portrait()
    make_before_after()
    make_ai_personalization()
    make_contact_sheet()


if __name__ == "__main__":
    main()
