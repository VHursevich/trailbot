"""Optional end-to-end checks for the local or deployed static replay."""

import argparse
import subprocess
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def verify(page, url, image=None):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    expect(page.locator("canvas")).to_have_count(2)
    expect(page.locator(".heading").nth(0)).to_contain_text("9 ticks")
    expect(page.locator(".heading").nth(1)).to_contain_text("5 ticks")
    page.click("#toggle")
    page.wait_for_selector("#tick:has-text('1 /')")
    page.click("#toggle")
    page.fill("#seek", "2")
    if image:
        page.locator("#workspace").screenshot(path=image)
    assert page.evaluate("document.body.scrollWidth <= window.innerWidth")
    page.locator("#rules button").first.click()
    expect(page.locator("#tick")).to_have_text("1 / 9")
    page.select_option("#focus", "cbs")
    expect(page.locator("canvas:visible")).to_have_count(1)
    page.select_option("#focus", "both")
    page.fill("#seek", "5")
    assert page.locator(".roster").nth(1).inner_text().count("parked") == 2
    expect(page.locator(".roster").first).to_contain_text("moving")
    page.select_option("#scene", "pocket")
    expect(page.locator(".heading").first).to_contain_text("No schedule")
    page.select_option("#scene", "depot")
    expect(page.locator(".heading").first).to_contain_text("34 ticks")
    page.select_option("#scene", "crossroads")
    expect(page.locator(".heading").first).to_contain_text("7 ticks")
    page.click("#next")
    page.click("#next")
    expect(page.locator("#workspace")).to_contain_text("waiting")
    page.click("#back")
    expect(page.locator("#workspace")).not_to_contain_text("waiting")
    page.fill("#seek", "7")
    assert page.inner_text("#workspace").count("parked") == 4
    page.click("#overlay")
    bad = b'{"rows":[".."],"paths":{"a":[0,1],"b":[1,0]},"order":"ab"}'
    page.set_input_files(
        "#upload", {"name": "bad.json", "mimeType": "application/json", "buffer": bad}
    )
    expect(page.locator("#error")).to_contain_text("Collision")
    data = subprocess.check_output(
        [ROOT / "dispatch", "64", "--cbs"],
        input=(ROOT / "scenarios/chokepoint.txt").read_bytes(),
    )
    page.set_input_files(
        "#upload", {"name": "good.json", "mimeType": "application/json", "buffer": data}
    )
    expect(page.locator("#caption")).to_have_text("good.json")
    expect(page.locator("canvas")).to_have_count(1)
    page.select_option("#scene", "chokepoint")
    expect(page.locator("#title")).to_contain_text("parking spot")
    page.get_by_role("link", name="How the search works").click()
    expect(page.locator("#matched")).to_contain_text("115")
    expect(page.locator("#positions tr")).to_have_count(6)
    expect(page.locator("#scenes tr")).to_have_count(6)
    assert page.evaluate("document.body.scrollWidth <= window.innerWidth")
    page.get_by_role("link", name="Case 56").first.click()
    expect(page.locator("#workspace")).to_contain_text("69163")
    expect(page.locator("#rules button")).to_have_count(14)
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=(ROOT / "docs/index.html").as_uri())
    parser.add_argument("--browser", help="path to a local Chromium executable")
    parser.add_argument(
        "--image", type=Path, help="capture desktop comparison on tick 2"
    )
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser)
        for width, height in [(1100, 850), (385, 800), (768, 780)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.set_default_timeout(10000)
            verify(page, args.url, args.image if width == 1100 else None)
            print(f"{width} × {height} passed")
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
