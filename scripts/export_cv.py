"""Generate the public A4 CV from the local HTML using Python Playwright."""

from pathlib import Path
from os import getenv
from shutil import which

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page()
    port = int(getenv("PORT", "3000"))
    response = page.goto(f"http://127.0.0.1:{port}/cv.html")
    if not response.ok or response.body() != (root / "cv.html").read_bytes():
        raise RuntimeError(f"Start the local server from the portfolio directory on port {port}.")
    page.emulate_media(media="print")
    page.evaluate("document.fonts.ready")
    # Keep PDF links useful when the file is opened away from the site.
    page.evaluate("""() => {
        const base = document.querySelector('link[rel="canonical"]').href;
        for (const link of document.links) {
            link.href = new URL(link.getAttribute("href"), base).href;
        }
    }""")
    page.pdf(path=root / "victor-petersen-cv.pdf", format="A4", tagged=True)
    browser.close()
