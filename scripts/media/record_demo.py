"""
Records real gameplay clips AND high-res screenshots from http://localhost:5173
using Playwright Chromium at 1920x1080 (plus a 390x844 mobile screenshot).

Outputs:
  .media-tmp/clips/full-demo.webm
  submission/screenshots/01-title-screen.png .. 09-mobile-gameplay.png
"""
import shutil
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
CLIPS_DIR = ROOT / ".media-tmp" / "clips"
SHOTS_DIR = ROOT / "submission" / "screenshots"
CLIPS_DIR.mkdir(parents=True, exist_ok=True)
SHOTS_DIR.mkdir(parents=True, exist_ok=True)

URL = "http://127.0.0.1:4173"


def smooth_pause(sec: float):
    time.sleep(sec)


def click_room_object(page, label: str):
    el = page.get_by_role("button", name=label).first
    if el.count() > 0:
        el.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(900)


def record_desktop_demo():
    # Clean old clips
    for old in CLIPS_DIR.glob("*.webm"):
        old.unlink()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            record_video_dir=str(CLIPS_DIR),
            record_video_size={"width": 1920, "height": 1080},
            device_scale_factor=1,
        )
        page = context.new_page()
        page.set_default_timeout(15000)

        print("Opening title screen...")
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(1200)
        # Ensure webfonts are settled
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(1000)

        # Scene 1: Title screen (hold ~7s so opening narration breathes)
        page.screenshot(path=str(SHOTS_DIR / "01-title-screen.png"))
        smooth_pause(6.2)

        # Scene 2: Intro screen & priority picking (~6s)
        page.get_by_role("button", name="Play a day").click()
        page.wait_for_timeout(1000)
        page.screenshot(path=str(SHOTS_DIR / "02-morning-room.png"))
        smooth_pause(4.0)

        # Start the day
        page.get_by_role("button", name="Start the day").click()
        page.wait_for_timeout(1400)
        page.screenshot(path=str(SHOTS_DIR / "03-interactive-gameplay.png"))
        smooth_pause(3.0)

        # Scene 3: Morning Deep Work on Laptop
        for _ in range(2):
            btn = page.locator("aside button", has_text="Deep Work").first
            if btn.count() > 0 and btn.is_visible():
                btn.click()
                page.wait_for_timeout(2000)
            # Handle event modal if triggered!
            dialog = page.get_by_role("dialog")
            if dialog.count() > 0 and dialog.first.is_visible():
                page.screenshot(path=str(SHOTS_DIR / "04-opportunity-dilemma.png"))
                smooth_pause(4.2)
                # Accept the first option to show overcommitment consequence
                dialog.first.get_by_role("button").first.click()
                page.wait_for_timeout(1400)

        # Scene 4: Watch Tutorial on Books + Check Phone to show clutter & switching
        click_room_object(page, "Books · Tutorials")
        tut = page.locator("aside button", has_text="Watch Tutorial").first
        for _ in range(3):
            if tut.count() > 0 and tut.is_visible():
                tut.click()
                page.wait_for_timeout(1300)
            dialog = page.get_by_role("dialog")
            if dialog.count() > 0 and dialog.first.is_visible():
                if not (SHOTS_DIR / "04-opportunity-dilemma.png").exists():
                    page.screenshot(path=str(SHOTS_DIR / "04-opportunity-dilemma.png"))
                smooth_pause(3.0)
                dialog.first.get_by_role("button").first.click()
                page.wait_for_timeout(1200)

        click_room_object(page, "Phone · Check")
        chk = page.locator("aside button", has_text="Check Phone").first
        if chk.count() > 0 and chk.is_visible():
            chk.click()
            page.wait_for_timeout(1600)
        page.screenshot(path=str(SHOTS_DIR / "05-overwhelmed-room.png"))
        smooth_pause(2.5)

        # Resolve any open dialog before continuing
        dialog = page.get_by_role("dialog")
        if dialog.count() > 0 and dialog.first.is_visible():
            dialog.first.get_by_role("button").last.click()
            page.wait_for_timeout(1000)

        # Scene 5: Calendar pruning + Recovery + Practice + Deep Work into night
        click_room_object(page, "Calendar · Plan")
        drop_btns = page.locator("aside button", has_text="Drop")
        if drop_btns.count() > 0:
            drop_btns.last.click()
            page.wait_for_timeout(1200)

        click_room_object(page, "Bed · Rest & Break")
        brk = page.locator("aside button", has_text="Take a Break").first
        if brk.count() > 0 and brk.is_visible():
            brk.click()
            page.wait_for_timeout(1500)
        meal = page.locator("aside button", has_text="Eat a Meal").first
        if meal.count() > 0 and meal.is_visible():
            meal.click()
            page.wait_for_timeout(1400)

        # Apply knowledge on laptop
        click_room_object(page, "Laptop · Deep Work")
        prac = page.locator("aside button", has_text="Practice & Apply").first
        if prac.count() > 0 and prac.is_visible():
            prac.click()
            page.wait_for_timeout(1800)

        # Advance deeper into evening/night
        for _ in range(3):
            dialog = page.get_by_role("dialog")
            if dialog.count() > 0 and dialog.first.is_visible():
                dialog.first.get_by_role("button").last.click()
                page.wait_for_timeout(1000)
            dw = page.locator("aside button", has_text="Deep Work").first
            if dw.count() > 0 and dw.is_visible():
                dw.click()
                page.wait_for_timeout(1400)

        page.screenshot(path=str(SHOTS_DIR / "06-sustainable-progress.png"))
        smooth_pause(2.5)

        # Scene 6: End day -> Results / Future Self reveal
        end_btn = page.get_by_role("button", name="End day")
        if end_btn.count() > 0 and end_btn.first.is_visible():
            end_btn.first.click()
            page.wait_for_timeout(2000)

        page.screenshot(path=str(SHOTS_DIR / "07-future-self-ending.png"))
        smooth_pause(5.5)

        # Scroll down gently to show Perceived vs Actual + decisions + lesson
        page.evaluate("window.scrollTo({ top: 380, behavior: 'smooth' })")
        smooth_pause(4.5)
        page.evaluate("window.scrollTo({ top: 820, behavior: 'smooth' })")
        smooth_pause(4.0)

        # Scene 7: Return to Title -> open AI Personalization modal
        title_btn = page.get_by_role("button", name="Title screen")
        if title_btn.count() > 0 and title_btn.first.is_visible():
            title_btn.first.click()
            page.wait_for_timeout(1200)
            page.get_by_role("button", name="Make it my day").click()
            page.wait_for_timeout(900)
            page.locator("textarea").fill(
                "I'm a CS student shipping a React portfolio, have an algorithms quiz tomorrow, want to prep for an internship interview, and keep getting tempted by new AI courses."
            )
            page.wait_for_timeout(1400)
            page.screenshot(path=str(SHOTS_DIR / "08-ai-personalization.png"))
            smooth_pause(4.5)
            page.get_by_role("button", name="Cancel").click()
            page.wait_for_timeout(1200)

        # Closing hold on title screen
        smooth_pause(4.0)

        video_path = page.video.path() if page.video else None
        context.close()
        browser.close()

        if video_path:
            dest = CLIPS_DIR / "full-demo.webm"
            shutil.copy2(video_path, dest)
            print(f"Saved desktop gameplay recording: {dest} ({dest.stat().st_size} bytes)")


def capture_mobile_screenshot():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = context.new_page()
        page.goto(URL, wait_until="networkidle")
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(800)
        page.get_by_role("button", name="Play a day").click()
        page.wait_for_timeout(600)
        page.get_by_role("button", name="Start the day").click()
        page.wait_for_timeout(1000)
        page.screenshot(path=str(SHOTS_DIR / "09-mobile-gameplay.png"))
        context.close()
        browser.close()
        print("Saved 09-mobile-gameplay.png")


if __name__ == "__main__":
    print("Starting built app preview server on 127.0.0.1:4173...")
    proc = subprocess.Popen(
        ["npx.cmd", "vite", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"],
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(2.5)
        record_desktop_demo()
        capture_mobile_screenshot()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
