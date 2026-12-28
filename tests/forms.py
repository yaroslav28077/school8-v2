"""Run against a local build with SITE_URL and Python Playwright. Intercept every POST."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.environ.get("SITE_URL", "http://127.0.0.1:3000").rstrip("/")


def intercept(route):
    request = route.request
    if request.url == base + "/api/appeal" and request.method == "POST":
        if request.post_data and "retry" in request.post_data:
            route.fulfill(status=200, json={"ok": True})
        else:
            route.fulfill(status=502, json={"ok": False, "error": "Помилка пошти."})
    elif request.url.startswith(base + "/") and request.method == "GET":
        route.continue_()
    else:
        route.abort()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
    page = browser.new_page(service_workers="block")
    page.route("**/*", intercept)
    page.goto(base + "/appeal/")
    page.locator("#open-search").click()
    for query, url in [("Статут", "/documents/"), ("архів новин", "/news/"), ("кошторис", "/finances/")]:
        page.locator("#search-input").fill(query)
        expect(page.locator(f'#search-results a[href="{url}"]')).to_be_visible()
    page.keyboard.press("Escape")
    page.locator("#appeal-submit").click()
    expect(page.locator("#name")).to_be_focused()
    for field, value in {"name": "Test", "email": "test@example.org", "subject": "Test", "message": "Test"}.items():
        page.locator("#" + field).fill(value)
    page.locator("#agree").check()
    page.locator("#appeal-submit").click()
    expect(page.locator("#appeal-form-error")).to_contain_text("Помилка пошти.")
    expect(page.locator("#message")).to_have_value("Test")
    page.locator("#subject").fill("retry")
    page.locator("#appeal-submit").click()
    page.wait_for_url(base + "/appeal-success/")
    page.goto(base + "/admin/editor/")
    expect(page.locator("#nc-root")).to_contain_text("GitHub", timeout=10000)
    browser.close()
