"""After npm run build, run python tests/accessibility.py /path/to/axe.min.js
with Python Playwright, Chromium and axe-core 4.11.1. All requests stay local.
"""
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1] / 'dist/client'


def serve(route):
    url = urlsplit(route.request.url)
    path = (ROOT / url.path.lstrip('/')).resolve()
    if path.is_dir():
        path /= 'index.html'
    if url.netloc == 'localhost' and path.is_relative_to(ROOT) and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def audit(page, label):
    issues = page.evaluate("""async () => {
        const results = await axe.run({rules: {'label-content-name-mismatch': {enabled: true}}});
        return results.violations.map(v => [v.id, v.nodes.map(n => n.target)]);
    }""")
    for issue in issues:
        print(label, issue, flush=True)
    return len(issues)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'))
    page = browser.new_page(viewport={'width': 1360, 'height': 850}, reduced_motion='reduce')
    page.route('**/*', serve)
    page.add_init_script(path=sys.argv[1])
    page.goto('http://localhost/')
    page.keyboard.press('Tab')
    expect(page.locator('.skip-link')).to_be_focused()
    menu = page.locator('.js-menu-btn').first
    menu.press('Enter')
    expect(page.locator('.js-menu-panel.is-open a').first).to_be_focused()
    failures = audit(page, 'menu')
    page.keyboard.press('Escape')
    expect(menu).to_be_focused()
    page.keyboard.press('Control+k')
    expect(page.locator('#search-input')).to_be_focused()
    failures += audit(page, 'search')
    page.keyboard.press('Escape')
    expect(menu).to_be_focused()
    page.set_viewport_size({'width': 320, 'height': 568})
    mobile = page.locator('#open-mobile-menu')
    mobile.press('Enter')
    failures += audit(page, 'mobile')
    section = page.locator('.js-mnav-drill').first
    section.press('Enter')
    chip = page.locator('.mnav-sub-chip').nth(1)
    chip.press('Space')
    expect(chip).to_be_focused()
    expect(chip).to_have_attribute('aria-pressed', 'true')
    failures += audit(page, 'mobile submenu')
    page.keyboard.press('Escape')
    expect(section).to_be_focused()
    page.keyboard.press('Escape')
    expect(mobile).to_be_focused()
    page.set_viewport_size({'width': 1360, 'height': 850})
    paths = [p.relative_to(ROOT) for p in ROOT.rglob('*.html') if 'admin' not in p.parts]
    for path in sorted(paths):
        page.goto('http://localhost/' + path.as_posix())
        failures += audit(page, path)
    browser.close()
    print(len(paths), 'public pages and 4 interactive states checked')
    assert paths and failures == 0, failures
