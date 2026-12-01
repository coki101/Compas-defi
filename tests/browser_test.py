"""Browser smoke tests using intercepted synthetic API data (never production quotes)."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':1440,'height':1000},permissions=['clipboard-read','clipboard-write'],accept_downloads=True)
    page=context.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    data=[dict(chain='Solana',pool=f'pool-{i}',symbol='USDC' if i%2 else 'SOL',project=f'test-{i}',tvlUsd=100000+i*100,apy=i,apyMean30d=4,stablecoin=i%2==1) for i in range(15)]
    page.route('https://yields.llama.fi/pools',lambda r:r.fulfill(json={'data':data},headers={'Access-Control-Allow-Origin':'*'}))
    page.goto('http://localhost:3000');page.wait_for_selector('#rows tr');assert page.locator('#rows tr').count()==12
    # Both decorative regions animate, pause together and honor reduced motion.
    assert page.locator('.compass-rose').evaluate("el => getComputedStyle(el).animationName") == 'compass-drift'
    assert page.locator('.protocol-group').first.evaluate("el => getComputedStyle(el).animationName") == 'protocol-scroll'
    assert page.locator('.protocol-group').first.evaluate("el => el.offsetWidth") == page.locator('.protocol-copy').evaluate("el => el.offsetWidth")
    page.locator('#motionToggle').click()
    for selector in ['.compass-rose', '.compass-sweep', '.protocol-group']:
        assert page.locator(selector).first.evaluate("el => getComputedStyle(el).animationPlayState") == 'paused'
    page.locator('#motionToggle').click();page.mouse.move(0,0)
    assert page.locator('.compass-rose').evaluate("el => getComputedStyle(el).animationPlayState") == 'running'
    page.emulate_media(reduced_motion='reduce')
    assert page.locator('.compass-rose').evaluate("el => getComputedStyle(el).animationName") == 'none'
    assert not page.locator('#motionToggle').is_visible()
    assert not page.locator('.protocol-copy').is_visible()
    page.emulate_media(reduced_motion='no-preference')
    assert page.locator('[data-mint]').inner_text()=='Not announced'
    page.locator('[data-buy]').first.click();assert page.locator('#buyDialog').is_visible();assert not page.locator('#swapLink').is_visible();page.keyboard.press('Escape')
    page.locator('#next').click();assert page.locator('#rows tr').count()==3
    page.locator('#category').select_option('usd');assert page.locator('#rows tr').count()==7
    page.locator('#query').fill('test-3');assert page.locator('#rows tr').count()==1
    page.locator('#rows button').first.click();assert page.locator('#detailDialog').is_visible();page.keyboard.press('Escape')
    with page.expect_download() as download:page.locator('#export').click()
    assert download.value.suggested_filename.endswith('.csv')
    page.locator('#query').fill('');page.locator('#category').select_option('all');page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(500)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.set_viewport_size({'width':390,'height':844});page.reload();page.wait_for_selector('#rows tr');assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.locator('#menu, #navlinks').count()==0;assert page.locator('.contract-slot .ca').is_visible()
    # Mint and copy path with a known public mint used only inside the test.
    page.route('**/config.js',lambda r:r.fulfill(content_type='application/javascript',body='window.COMPAS_CONFIG={mint:"So11111111111111111111111111111111111111112",yieldEndpoint:"https://yields.llama.fi/pools"};'))
    page.reload();assert page.locator('[data-mint]').inner_text()=='So11111111111111111111111111111111111111112';page.locator('[data-buy]').first.click();assert 'So111111' in page.locator('#swapLink').get_attribute('href');page.locator('#buyDialog [data-copy]').click();page.wait_for_function('document.querySelector("#toast").textContent.includes("copied")');assert page.evaluate('navigator.clipboard.readText()')=='So11111111111111111111111111111111111111112';page.keyboard.press('Escape')
    page.unroute('https://yields.llama.fi/pools');page.route('https://yields.llama.fi/pools',lambda r:r.fulfill(status=503,body='unavailable',headers={'Access-Control-Allow-Origin':'*'}));page.reload();page.wait_for_function('document.querySelector("#feedStatus").textContent.includes("unavailable")');assert page.locator('#rows tr').count()==0
    assert not errors,errors
    browser.close();print('PASS: desktop, mobile, navigation, filters, pagination, detail, CSV, mint, clipboard, unavailable feed; no uncaught JS errors.')
