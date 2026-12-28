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
    page.set_viewport_size({"width": 320, "height": 640})
    page.locator("#open-mobile-menu").click()
    page.locator("#mnav-search-input").fill("Головна")
    expect(page.locator('#mnav-search-results a[href="/"]')).to_be_visible()
    page.locator("#mnav-search-input").fill("")
    page.locator(".mnav-tool-btn.js-a11y-toggle").click()
    assert page.locator(".mnav-quick-row").evaluate("(el) => el.scrollWidth <= el.clientWidth")
    page.locator("#mnav-bell-trigger").click()
    expect(page.locator("#bell-toggle")).to_be_focused()
    expect(page.locator("#bell-popover")).to_be_visible()
    page.keyboard.press("Escape")
    page.locator(".header-actions .js-a11y-toggle").click()
    resize(page, 390)
    page.locator("#open-mobile-menu").click()
    expect(page.locator("#open-mobile-menu")).to_have_attribute("aria-expanded", "true")
    for index in range(3):
        section = page.locator(".js-mnav-drill").nth(index)
        section.click()
        expect(page.locator("#mnav-back-btn")).to_be_focused()
        page.keyboard.press("Escape")
        expect(page.locator("#mobile-nav-backdrop")).to_be_visible()
        expect(section).to_be_focused()
    # Some mobile browsers dismiss the dialog without a cancelable event.
    page.locator("#mobile-nav-backdrop").evaluate("(el) => el.close()")
    expect(page.locator("#open-mobile-menu")).to_have_attribute("aria-expanded", "false")
    page.locator("#open-mobile-menu").click()
    page.locator(".js-mnav-drill").first.click()
    resize(page, 1440)
    expect(page.locator("#open-mobile-menu")).to_have_attribute("aria-expanded", "false")
    expect(page.locator(".brand")).to_be_focused()
    assert page.evaluate("getComputedStyle(document.body).overflowY !== 'hidden'")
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
    assert page.evaluate("""() => performance.getEntriesByType('resource')
        .filter(r => r.name.includes('/assets/campus/')).length""") == 1
    next_view = model.locator("[data-next]")
    resize(page, 390)
    box = image.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - 48, y, steps=4)
    # The building should follow a horizontal drag before the pointer is released.
    page.wait_for_function("""document.querySelector('.campus-model img').src.includes('/frame-')""")
    page.mouse.move(x - 84, y, steps=6)
    page.mouse.up()
    expect(image).to_have_attribute("src", BASE + "/assets/campus/front.webp")
    page.wait_for_function("document.querySelector('.campus-model img').currentSrc.endsWith('/front.webp')")
    next_view.click()
    expect(image).to_have_attribute("src", BASE + "/assets/campus/west.webp")
    expect(model.locator('[role="status"]')).to_contain_text("подвір’я")
    expect(image).to_have_attribute("alt", "Шкільне подвір’я. Ліворуч на торці актової зали видно закриті червоні сходи, біля внутрішнього кута — червоні двері. По центру два входи.")
    assert page.evaluate("""() => performance.getEntriesByType('resource')
        .some(r => r.name.includes('/assets/campus/frame-23.webp'))""")
    next_view.click()
    expect(image).to_have_attribute("src", BASE + initial)
    next_view.focus()
    page.keyboard.press("ArrowRight")
    expect(image).to_have_attribute("src", BASE + "/assets/campus/front.webp")
    expect(model.locator(".stops i").nth(1)).to_have_class("current")
    page.keyboard.press("ArrowLeft")
    expect(image).to_have_attribute("src", BASE + initial)
    page.emulate_media(reduced_motion="reduce")
    page.reload()
    mobile_initial = image.evaluate("(i) => i.currentSrc")
    assert mobile_initial == BASE + "/assets/campus/entrance-768.webp"
    next_view.click()
    expect(image).to_have_attribute("src", BASE + "/assets/campus/front.webp")
    assert page.evaluate("""() => !performance.getEntriesByType('resource')
        .some(r => r.name.includes('/assets/campus/frame-'))""")
    assert image.evaluate("(i) => i.getAnimations().length") == 0
    page.route("**/campus/*", lambda r: r.continue_() if r.request.url == mobile_initial else r.abort())
    page.reload()
    next_view.click()
    expect(model.locator('[role="status"]')).to_contain_text("Не вдалося")
    assert image.evaluate("(i) => i.naturalWidth > 0")
    assert image.evaluate("(i) => i.currentSrc") == mobile_initial
    page.unroute("**/campus/*")
    page.reload()
    for width in [320, 390, 768, 1440]:
        resize(page, width)
        check_width(page)
        dock = page.locator(".utility-grid").bounding_box()
        control = next_view.bounding_box()
        assert control["y"] + control["height"] < dock["y"] and dock["x"] > 0, (width, dock)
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
    docs = page.locator('#news [data-filter="docs"]')
    docs.click()
    for pressed in ("true", "false"):
        page.locator("#fb-load-now").click()
        expect(page.locator("#fb-load-now")).to_have_attribute("aria-expanded", pressed)
        expect(docs).to_have_attribute("aria-pressed", "true")
        expect(page.locator('.js-news-card:not([data-cat="docs"]):visible')).to_have_count(0)
        expect(page.locator('.js-news-card[data-cat="docs"]').first).to_be_visible()
    page.goto(BASE + "/schedule/")
    expect(page.locator("#hub-bell-badge")).not_to_contain_text("натисніть", ignore_case=True)
    page.goto(BASE + "/appeal-success/")
    page.locator("#stay-here").click()
    expect(page.locator("#timer-label")).to_be_hidden()
    page.goto(BASE + "/404.html")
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
    resize(page, 390)
    for path in ["memory", "academic-integrity"]:
        page.goto(BASE + "/" + path + "/")
        index = page.locator(".page-blocks details").first
        index.locator("summary").click()
        link = index.locator("nav a").last
        target = page.locator(link.get_attribute("href"))
        link.click()
        expect(target).to_be_in_viewport()
    for path in ["programs-middle", "samoanaliz"]:
        page.goto(BASE + "/" + path + "/")
        for width in [320, 390]:
            resize(page, width)
            assert page.locator(".tab-strip").first.evaluate(
                "el=>new Set([...el.children].map(t=>t.offsetTop)).size===1"
            )
    page.goto(BASE + "/history/")
    gallery = page.locator("school-gallery")
    cover = gallery.locator(".cover")
    cover.click()
    expect(gallery.locator("dialog")).to_be_visible()
    page.keyboard.press("ArrowRight")
    expect(gallery.locator("dialog img")).to_have_attribute("src", "/assets/img/hero-slide-2.jpg")
    gallery.locator("[data-direction='-1']").click()
    expect(gallery.locator("dialog img")).to_have_attribute("src", "/assets/img/hero-slide-1.jpg")
    page.keyboard.press("Escape")
    expect(cover).to_be_focused()
    page.goto(BASE + "/documents/")
    search = page.locator(".document-search input").first
    search.fill("статут")
    expect(page.locator(".doc-item-v2:visible")).to_have_count(1)
    search.fill("zzzzzz")
    expect(page.locator(".document-search [role=status]").first).to_have_text("Нічого не знайдено")
    search.fill("")
    page.goto(BASE + "/management/")
    page.locator(".reception-link").click()
    expect(page.locator("#reception")).to_be_in_viewport()
    page.goto(BASE + "/admin/")
    for route in ["settings/entries/home", "settings/entries/navigation", "pages/new", "news/new"]:
        expect(page.locator(f'a[href="/admin/editor/#/collections/{route}"]')).to_be_visible()
    page.locator("input[type=search]").fill("/management/")
    expect(page.locator("#pages li:visible")).to_have_count(1)
    page.goto(BASE + "/news/")
    expect(page.locator(".archive a")).to_have_count(len(list((ROOT / "src/content/news").glob("*.md"))))
    posts = page.locator('.archive a[href^="/news/"]').evaluate_all("els=>els.map(el=>el.pathname)")
    paths = [*posts, "/news/", "/", "/schedule/", "/appeal/", "/appeal-success/", "/ostapenko/", "/404.html"]
    for file in (ROOT / "src/content/pages").glob("*.md"):
        line = next(x for x in file.read_text().splitlines() if x.startswith("permalink:"))
        paths.append(line.split(":", 1)[1].strip().strip('"').strip("'"))
    for path in paths:
        resize(page, 320)
        response = page.goto(BASE + path)
        assert response.ok or path == "/404.html", path
        expect(page.locator("h1").first).to_be_visible()
        page.evaluate("document.fonts.ready")
        for width in [320, 390, 768, 1280]:
            resize(page, width)
            check_width(page)
    page.goto(BASE + "/")
    resize(page, 320)
    page.locator(".header-actions .js-a11y-toggle").click()
    page.evaluate("document.documentElement.style.fontSize = '24px'")
    check_width(page)
    page.evaluate("document.documentElement.style.fontSize = ''")
    page.locator("h1 span").last.evaluate("""(el) => {
        el.firstChild.textContent = 'експериментальна';
    }""")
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
