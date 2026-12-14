"""Optional offline browser exercise with Playwright."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("html", type=Path, nargs="?", default=root / "dist/RoomThread.html")
parser.add_argument("--channel", default="chromium")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as p:
    browser = p.chromium.launch(channel=args.channel, headless=True)
    page = browser.new_page(viewport={"width": 1320, "height": 900}, offline=True)
    errors, network = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: network.append(r.url) if r.url.startswith("http") else None)
    page.set_default_timeout(5000)
    page.goto(args.html.resolve().as_uri())
    page.locator(".choice").first.wait_for()
    assert page.locator(".choice").count() == 2
    if args.screens:
        args.screens.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=args.screens / "preview.png", full_page=True)
    page.locator(".choice").last.click()
    assert page.locator(".remove").count() == 1
    page.click("#play")
    page.wait_for_timeout(400)
    assert float(page.input_value("#scrub")) > 0
    page.click("#restart")
    page.locator(".moves button").last.click()
    assert page.input_value("#scrub") == "1000"
    page.click("#restart")
    page.click("#settings")
    page.select_option("#picked", "1")
    page.select_option("#control-cost", "1")
    page.click("#run")
    page.locator(".choice").first.wait_for()
    assert page.locator(".remove").count() == 1
    with page.expect_download() as event:
        page.click("#export")
    data = Path(event.value.path()).read_bytes()
    assert json.loads(data)["selectedPlan"]["cost"] == 1
    page.locator("#presets button").last.click()
    page.locator(".warn").wait_for()
    assert page.is_disabled("#play")
    page.click("#plans .primary")
    page.locator(".warn").wait_for()
    page.on("dialog", lambda d: d.accept())
    page.set_input_files("#file", {"name": "layout.json", "mimeType": "application/json", "buffer": data})
    page.locator(".choice").first.wait_for()
    assert page.locator(".remove").count() == 1
    bounds = page.locator("#floor").bounding_box()
    k = min((bounds["width"]-63)/820, (bounds["height"]-67)/540)
    x = bounds["x"] + bounds["width"]/2 + (160-410)*k
    y = bounds["y"] + bounds["height"]/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x+30*k, y+20*k, steps=3)
    page.mouse.up()
    assert page.input_value("#control-0") == "190" and page.input_value("#control-1") == "290"
    page.click("#add")
    page.click("#delete")
    page.click("#run")
    page.locator(".choice").first.wait_for()
    page.locator("#presets button").first.click()
    page.locator(".choice").first.wait_for()
    page.emulate_media(media="print")
    assert page.locator(".choice:visible").count() == 1
    assert not page.locator(".transport").is_visible()
    page.emulate_media(media="screen")
    for width in [960, 720, 540, 390, 375, 320]:
        page.set_viewport_size({"width": width, "height": 840})
        assert page.evaluate("document.documentElement.scrollWidth") == width
        if width == 390 and args.screens:
            page.screenshot(path=args.screens / "mobile.png", full_page=True)
    assert not errors and not network, (errors, network)
    browser.close()
    print("PASS: costs, switching, replay, scrubbing, impossible case, save/load, drag, edit, print, offline")
