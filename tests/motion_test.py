"""Isolated visual behavior test: no web navigation or external API calls."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
css = (root / 'styles.css').read_text()
js = (root / 'app.js').read_text().split('// Shared pause control', 1)[1]
# Only the actual decorative regions and their shared control are under test.
fixture = html[html.index('<section class="hero">'):html.index('<div class="stats">')] + '</div></section>'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':900}, reduced_motion='no-preference')
    page.set_content('<style>'+css+'</style>'+fixture)
    page.add_script_tag(content='// Shared pause control'+js)
    for width in [1440, 390]:
        page.set_viewport_size({'width':width,'height':900})
        assert page.locator('.compass-rose').evaluate('e=>getComputedStyle(e).animationName') == 'compass-drift'
        assert page.locator('.protocol-group').first.evaluate('e=>getComputedStyle(e).animationName') == 'protocol-scroll'
        assert page.locator('.protocol-group').first.evaluate('e=>e.offsetWidth') == page.locator('.protocol-copy').evaluate('e=>e.offsetWidth')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#motionToggle').click()
        for selector in ['.compass-rose','.compass-sweep','.protocol-group']:
            assert page.locator(selector).first.evaluate('e=>getComputedStyle(e).animationPlayState') == 'paused'
        page.locator('#motionToggle').click();page.mouse.move(0,0)
        assert page.locator('.compass-rose').evaluate('e=>getComputedStyle(e).animationPlayState') == 'running'
        page.emulate_media(reduced_motion='reduce')
        assert page.locator('.compass-rose').evaluate('e=>getComputedStyle(e).animationName') == 'none'
        assert not page.locator('.protocol-copy').is_visible()
        assert not page.locator('#motionToggle').is_visible()
        assert page.locator('.protocol-group').first.evaluate('e=>e.scrollWidth <= e.clientWidth')
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_function("document.documentElement.classList.contains('motion-enabled')")
    browser.close()
    print('PASS: motion, pause/resume, equal loop widths, reduced motion, desktop/mobile overflow.')
