"""Offline test of actual header and app logic, no external navigation or live data."""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
html = (root/'index.html').read_text()
css = (root/'styles.css').read_text()
js = (root/'app.js').read_text()
html = re.sub(r'<script[^>]* src="[^"]+"[^>]*></script>', '', html)
html = html.replace('<link rel="stylesheet" href="styles.css?v=1.4.0">', '<style>'+css+'</style>')
mint = 'So11111111111111111111111111111111111111112' # fixture, never production configuration
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors=[]; page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html)
    page.add_script_tag(content='window.COMPAS_CONFIG={mint:"'+mint+'",yieldEndpoint:"https://yields.llama.fi/pools"}; window.fetch=async()=>({ok:true,json:async()=>({data:[]})}); Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.testCopied=text;}}});')
    page.add_script_tag(content=js)
    assert page.locator('[data-mint]').inner_text()==mint
    links=page.locator('a[href="https://yieldcompass.fi/strategies"]')
    assert links.count()==4
    for a in links.all():
        assert a.get_attribute('target')=='_blank' and 'noopener' in a.get_attribute('rel')
    assert page.locator('#compas-header nav, #navlinks, #menu, .contract-row').count()==0
    assert page.locator('#compas-header').get_attribute('data-version')=='1.4.0'
    assert page.locator('#compas-header a').count()==2
    assert page.locator('#compas-header').inner_text().count('About')==0
    assert 'Latest listings' not in page.locator('#compas-header').inner_text()
    assert 'Get started' not in page.locator('#compas-header').inner_text()
    assert page.locator('#compas-header [data-mint]').count()==1
    for width in (320,390,768,900,901,1024,1440,1920):
        page.set_viewport_size({'width':width,'height':900})
        assert page.locator('.navactions a').is_visible(), width
        assert page.locator('[data-mint]').evaluate('e=>e.scrollWidth<=e.clientWidth'),width
        assert page.locator('.ca').evaluate('e=>e.getBoundingClientRect().right<=innerWidth'),width
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        assert page.locator('[data-mint]').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)>=15')
        if width>1050:
            brand=page.locator('.brand').first.bounding_box(); ca=page.locator('.contract-slot .ca').bounding_box(); actions=page.locator('.navactions').bounding_box()
            assert brand['x']+brand['width']<=ca['x'] and ca['x']+ca['width']<=actions['x'], width
            assert abs((brand['y']+brand['height']/2)-(ca['y']+ca['height']/2))<2, width
    page.locator('.contract-slot [data-copy]').click()
    assert page.evaluate('window.testCopied')==mint
    page.locator('.navactions [data-buy]').click()
    assert page.locator('[data-full-mint]').inner_text()==mint
    assert mint in page.locator('#swapLink').get_attribute('href')
    assert not errors,errors
    browser.close()
print('PASS: full mint, 4 external links, 8 viewport widths, copy logic, purchase dialog; no JS errors.')
