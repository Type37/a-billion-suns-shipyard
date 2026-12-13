"""Shoot the per-page link-preview cards (web/public/og/<image>.png).

The pages and their picture names come from web/og-pages.ts, read through
Node so there is one list and not two. Every picture is a screenshot of the
built app, served from dist/ on a throwaway local port, so build first:

    npm run build
    python scripts/og-pages-shot.py            # every picture
    python scripts/og-pages-shot.py solo ships # just these

then bump OG_VERSION in web/og-pages.ts and build again, so the chat apps'
image caches see a new URL.

The root card (web/public/og-image.png, a fleet open in the builder) is not
made here; scripts/og-shot.mjs shoots that one.

Same geometry as og-shot.mjs, for the reason written at the top of it: the
page is laid out at 1120x588 (the card's 1.905 aspect in fewer CSS pixels),
shot at device scale 2 and downsampled to 1200x630, so the text survives being
shown as a thumbnail.

Playwright drives the Chrome that is installed (channel="chrome") rather than
the browser Playwright downloads, so nothing needs installing beyond the
Python package and Pillow.
"""

import functools
import http.server
import io
import json
import subprocess
import sys
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / "web" / "public" / "og"
VIEW = {"width": 1120, "height": 588}
CARD = (1200, 630)


def load_pages():
    js = 'import("./web/og-pages.ts").then((m) => console.log(JSON.stringify(m.OG_PAGES)))'
    out = subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def finish_animations(pg):
    # Headless Chrome does not advance the timeline when nothing asks it for
    # frames, so anything that fades in would be caught at its first keyframe.
    pg.evaluate("document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} })")
    pg.wait_for_timeout(250)


# Pages whose plain landing screen would be an empty state. A card of "No
# custom factions yet." advertises nothing, so these put something on screen
# first, through the app's own controls.


def stage_solo(pg):
    # A new outfit with three ships in it: the tracker as someone is using it.
    pg.click('[data-action="solo-new-outfit-open"]')
    pg.wait_for_timeout(800)
    pg.fill(".new-outfit-name", "Salvage Run")
    pg.click('cds-modal-footer-button[data-action="solo-new-outfit-create"]')
    pg.wait_for_timeout(1200)
    for i in range(3):
        pg.locator('[data-action="outfit-add-ship"]').nth(i).click()
        pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, 0)")


def stage_foundry(pg):
    # The three sample factions, switched on from Options the way a player
    # would. The toggle's label sits over its button, so the label is what
    # takes the click.
    pg.click('[data-action="open-options"]')
    pg.wait_for_timeout(900)
    pg.locator("#tg-example-factions label").first.click()
    pg.wait_for_timeout(900)
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(700)


def stage_learn(pg):
    # The YouTube player lays itself out in steps after its iframe loads, and a
    # shot taken at 2.5s caught it at half width over a black box.
    pg.wait_for_load_state("networkidle")
    pg.wait_for_timeout(4000)


STAGE = {"solo": stage_solo, "foundry": stage_foundry, "learn": stage_learn}


def main():
    if not (DIST / "index.html").exists():
        sys.exit("No dist/. Run npm run build first.")
    want = set(sys.argv[1:])
    pages = load_pages()
    # One shot per picture: two paths showing the same screen share a file.
    shots = {}
    for p in pages:
        shots.setdefault(p["image"], p["path"])
    if want:
        shots = {k: v for k, v in shots.items() if k in want}
    OUT.mkdir(parents=True, exist_ok=True)

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
    handler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/"

    with sync_playwright() as p:
        # site-per-process off: with the YouTube player in its own process,
        # a device-scale-2 screenshot drew it at half size in the corner of a
        # black box. In the page's own process it scales with everything else.
        browser = p.chromium.launch(
            channel="chrome",
            args=["--hide-scrollbars", "--disable-features=site-per-process,IsolateOrigins", "--disable-site-isolation-trials"],
        )
        for image, path in shots.items():
            # A fresh context per picture, so one page's staging (an outfit,
            # the sample factions) never shows up in another's card.
            ctx = browser.new_context(viewport=VIEW, device_scale_factor=2)
            pg = ctx.new_page()
            # Through the per-page file, the way a visitor arrives.
            pg.goto(f"{base}{path}/")
            pg.wait_for_url(f"**#/{path}")
            pg.wait_for_timeout(2500)
            if image in STAGE:
                STAGE[image](pg)
            finish_animations(pg)
            png = pg.screenshot()
            im = Image.open(io.BytesIO(png)).convert("RGB").resize(CARD, Image.LANCZOS)
            target = OUT / f"{image}.png"
            im.save(target, "PNG", optimize=True)
            print(f"{image}: {path}/ -> {target.relative_to(ROOT)}")
            ctx.close()
        browser.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
