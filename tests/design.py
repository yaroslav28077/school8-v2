"""Browser checks. Run after npm run dev -- --port 3000, with Python Playwright."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("SITE_URL", "http://127.0.0.1:3000").rstrip("/")
ROOT = Path(__file__).resolve().parents[1]


def resize(page, width):
    page.set_viewport_size({"width": width, "height": 870})


def check_width(page):
    sizes = page.evaluate("[document.documentElement.scrollWidth,innerWidth]")
    assert sizes[0] <= sizes[1] + 1, (page.url, sizes)


def nav(page):
    page.goto(BASE + "/")
    for width in [320, 390, 768, 1024, 1180, 1181, 1280, 1440, 1920]:
        resize(page, width)
        desktop_visible = page.locator(".main-nav").is_visible()
        menu_visible = page.locator("#open-mobile-menu").is_visible()
        assert desktop_visible != menu_visible, width
        assert width < 1181 or desktop_visible
        check_width(page)
    resize(page, 390)
    page.locator("#open-mobile-menu").click()
    expect(page.locator("#open-mobile-menu")).to_have_attribute("aria-expanded", "true")
    resize(page, 1440)
    expect(page.locator("#open-mobile-menu")).to_have_attribute("aria-expanded", "false")
    assert page.evaluate("document.body.style.overflow !== 'hidden'")
    assert "Onest" in page.evaluate("getComputedStyle(document.body).fontFamily")
    page.locator("#open-search").click()
    query = page.locator("#search-input")
    expect(query).to_be_focused()
    query.fill("розклад")
    expect(page.locator("#search-results a").first).to_be_visible()
    resize(page, 320)
    assert page.locator(".search-modal").evaluate("(el) => el.scrollWidth <= el.clientWidth")
    page.keyboard.press("Escape")
    expect(page.locator("#open-search")).to_be_focused()
    page.locator(".header-actions .js-a11y-toggle").click()
    assert page.locator("body.a11y-mode").count() == 1
    for width in [320, 390, 741, 1181, 1440]:
        resize(page, width)
        check_width(page)
    page.locator(".header-actions .js-a11y-toggle").click()
    trigger = page.locator(".main-nav .js-menu-btn").first
    trigger.click()
    expect(trigger).to_have_attribute("aria-expanded", "true")
    page.keyboard.press("Escape")
    expect(trigger).to_have_attribute("aria-expanded", "false")


def hero(page):
    page.goto(BASE + "/")
    model = page.locator(".campus-model")
    image = model.locator("img").first
    expect(image).to_be_visible()
    assert image.evaluate("(i) => i.naturalWidth > 0")
    initial = image.get_attribute("src")
    next_view = model.locator("[data-next]")
    page.emulate_media(reduced_motion="reduce")
    next_view.click()
    expect(image).not_to_have_attribute("src", initial)
    assert image.evaluate("(i) => i.getAnimations().length") == 0
    page.route("**/campus/*", lambda r: r.continue_() if r.request.url.endswith(initial) else r.abort())
    page.reload()
    next_view.click()
    expect(model.locator('[role="status"]')).to_contain_text("Не вдалося")
    assert image.evaluate("(i) => i.naturalWidth > 0")
    page.unroute("**/campus/*")
    for width in [390, 1440]:
        resize(page, width)
        check_width(page)
        for key in ["schedule", "bell"]:
            button = page.locator("#" + key + "-toggle")
            button.click()
            expect(page.locator("#" + key + "-popover")).to_be_visible()
            page.keyboard.press("Escape")
            expect(button).to_have_attribute("aria-expanded", "false")
        page.locator("#open-video").click()
        expect(page.locator("#video-stage video")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#open-video")).to_be_focused()


def content(page):
    page.goto(BASE + "/")
    if page.locator("#close-urgent").is_visible():
        page.locator("#close-urgent").click()
    for path in ["admission", "appeal", "prozorist", "memory"]:
        expect(page.locator(f'main a[href="/{path}/"]').first).to_be_visible()
    page.locator('[data-year="2025"].year-tab').click()
    expect(page.locator("#docs-2025")).to_be_visible()
    page.locator("#news .chip").last.click()
    expect(page.locator("#news .chip").last).to_have_attribute("aria-pressed", "true")
    page.goto(BASE + "/schedule/")
    expect(page.locator("#hub-bell-badge")).not_to_contain_text("натисніть", ignore_case=True)
    page.goto(BASE + "/appeal-success/")
    page.locator("#stay-here").click()
    expect(page.locator("#timer-label")).to_be_hidden()
    page.goto(BASE + "/404/")
    page.locator("main button").click()
    expect(page.locator("#search-input")).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.locator("main button")).to_be_focused()
    for section in ["finances", "programs-primary", "scientific-works"]:
        page.goto(f"{BASE}/{section}/")
        tabs = page.locator(".js-tab-btn")
        tabs.first.focus()
        page.keyboard.press("End")
        expect(tabs.last).to_be_focused()
        expect(tabs.last).to_have_attribute("aria-selected", "true")
        expect(page.locator(".js-tab-panel").last).to_be_visible()
        page.keyboard.press("ArrowRight")
        expect(tabs.first).to_be_focused()
        expect(page.locator(".js-tab-panel").first).to_be_visible()
    paths = ["/", "/schedule/", "/appeal/", "/appeal-success/", "/ostapenko/", "/404/"]
    for file in (ROOT / "src/content/pages").glob("*.md"):
        paths.append(next(x.split(":", 1)[1].strip().strip("\x27\x22") for x in file.read_text().splitlines() if x.startswith("permalink:")))
    for path in paths:
        resize(page, 320)
        response = page.goto(BASE+path)
        assert response.ok or path == "/404/", path
        expect(page.locator("h1").first).to_be_visible()
        page.evaluate("document.fonts.ready")
        for width in [320, 390, 768, 1280]:
            resize(page, width)
            check_width(page)
    print(len(paths), "public routes checked")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"))
        for case in (nav, hero, content):
            if len(sys.argv) > 1 and case.__name__ not in sys.argv:
                continue
            tab = browser.new_page()
            tab.set_default_timeout(4000)
            tab.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE + "/") else r.abort())
            case(tab)
            tab.close()
            print(case.__name__, "OK")
        browser.close()
