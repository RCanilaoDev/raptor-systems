"""Offline Chromium regression tests. No requests leave the browser.
Run with Python 3, Playwright and Chromium. Set CHROMIUM_PATH to use a system build.
"""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://raptorconsultinggroup.com'
KEY = 'raptor.privacy.v1'
NOTICE = '#rc-notice'
SETTINGS = 'footer [data-cookie-settings]'
GTM = 'www.googletagmanager.com'
CLARITY = 'www.clarity.ms'
CONTACT = '/contact/?source=website-optimization'
errors = []


def visit(browser, path, init='', js=True, width=390):
    hits = []
    ctx = browser.new_context(viewport={'width': width, 'height': 810}, java_script_enabled=js,
                              reduced_motion='reduce')
    def serve(route):
        url = urlsplit(route.request.url)
        if url.hostname == 'raptorconsultinggroup.com':
            file = ROOT / url.path.lstrip('/')
            if file.is_dir():
                file /= 'index.html'
            if not file.is_file() or ROOT not in file.resolve().parents:
                errors.append(str(file))
                return route.abort()
            return route.fulfill(path=file, content_type=mimetypes.guess_type(file)[0] or 'text/plain')
        hits.append(url.hostname)
        if url.hostname == 'api.web3forms.com':
            return route.fulfill(json={'success': True}, headers={'Access-Control-Allow-Origin': '*',
                                 'Access-Control-Allow-Methods': '*', 'Access-Control-Allow-Headers': '*'})
        return route.fulfill(status=200, body='', content_type='application/javascript')
    ctx.route('**/*', serve)
    if init:
        ctx.add_init_script("if (location.origin === '" + BASE + "') { " + init + " }")
    ctx.on('page', lambda p: p.on('pageerror', lambda error: errors.append(str(error))))
    ctx.set_default_timeout(4500)
    page = ctx.new_page()
    page.goto(BASE + path)
    return ctx, page, hits


def choose(page, option):
    if option in ('accept', 'reject'):
        page.locator(f'#rc-notice [data-choice={option}]').click()
    else:
        page.locator('#rc-notice [data-cookie-settings]').click()
        page.locator(f'dialog [name={option}]').check()
        page.locator('dialog [data-choice=save]').click()
    page.wait_for_timeout(80)


def run(browser):
    files = list(ROOT.rglob('index.html'))
    for file in files:
        html = file.read_text()
        assert html.count('/assets/consent.js?') == 1 and 'data-cookie-settings' in html, file
        assert not any(x in html for x in ['googletagmanager.com/', 'clarity.ms/tag/', 'google-analytics.com/']), file
    print(f'{len(files)} site pages passed static checks.')
    ctx, page, hits = visit(browser, '/')
    for file in files:
        path = '/' + file.relative_to(ROOT).as_posix()[:-10]
        page.goto(BASE + path)
        assert page.locator(NOTICE).is_visible() and page.locator(SETTINGS).is_visible(), path
        assert not page.evaluate('document.cookie || sessionStorage.getItem("raptor_optimization_funnel")'), path
        assert not hits, (path, hits)
    for width in (320, 390, 768, 1360):
        page.set_viewport_size({'width': width, 'height': 650})
        for target in (NOTICE, '#rc-settings'):
            if target == '#rc-settings':
                page.locator('#rc-notice [data-cookie-settings]').click()
            assert page.locator(target).evaluate('e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().top>=0')
        page.keyboard.press('Escape')
        assert page.locator(NOTICE).is_visible()
    assert not hits
    ctx.close()
    print('No third-party requests before a choice. Four viewport sizes passed.')
    for option, expected in [('accept', [GTM, CLARITY]), ('analytics', [GTM]), ('replay', [CLARITY]), ('reject', [])]:
        ctx, page, hits = visit(browser, "/website-optimization/")
        choose(page, option)
        assert sorted(hits) == sorted(expected), (option, hits)
        assert page.evaluate('!!sessionStorage.getItem("raptor_optimization_funnel")') == bool(expected)
        if GTM in expected:
            assert page.evaluate("""() => {
              const q = dataLayer.filter(x=>x[0]==='consent');
              return q[0][2].analytics_storage==='denied' && q[1][2].analytics_storage==='granted' &&
                ['ad_storage','ad_user_data','ad_personalization'].every(k=>q[1][2][k]==='denied');
            }""")
        if CLARITY in expected:
            assert page.evaluate("""()=>clarity.q[0][0]==='consentv2' && clarity.q[0][1].ad_Storage==='denied'""")
        hits.clear()
        page.reload()
        assert not page.locator(NOTICE).is_visible() and sorted(hits) == sorted(expected)
        page.locator(SETTINGS).click()
        page.locator('dialog [data-choice=save]').click()
        assert sorted(hits) == sorted(expected)
        page.goto(BASE + '/')
        assert hits.count(CLARITY) == expected.count(CLARITY)
        ctx.close()
    print('Both, either and neither passed, including refresh, repeat save and page limits.')
    ctx, page, hits = visit(browser, '/website-optimization/')
    choose(page, 'accept')
    page.evaluate("document.cookie='_ga=old;Path=/';document.cookie='_clck=old;Path=/';document.cookie='keep=true;Path=/'")
    other = ctx.new_page()
    other.goto(BASE + '/contact/')
    hits.clear()
    page.locator(SETTINGS).click()
    with page.expect_navigation():
        page.locator('dialog [data-choice=reject]').click()
    other.wait_for_function("window.raptorConsent && !raptorConsent.analytics && !raptorConsent.replay")
    assert page.evaluate('document.cookie') == 'keep=true'
    assert not hits and not page.evaluate('sessionStorage.getItem("raptor_optimization_funnel")')
    ctx.close()
    for field, value in [('globalPrivacyControl', 'true'), ('doNotTrack', '"1"')]:
        ctx, page, hits = visit(browser, CONTACT, f"""Object.defineProperty(navigator,'{field}',{{value:{value}}});
            localStorage.setItem('{KEY}', JSON.stringify({{analytics:true,replay:true,until:Date.now()+10000}}))""")
        assert not hits and not page.locator(NOTICE).is_visible()
        page.locator(SETTINGS).click()
        assert page.locator('[name=replay]').is_disabled() and page.locator('[name=analytics]').is_disabled()
        ctx.close()
    for stored in ['{', '{"analytics":true,"replay":true,"until":1}', '{"analytics":"true","replay":false}']:
        ctx, page, hits = visit(browser, CONTACT, f"localStorage.setItem('{KEY}','{stored}')")
        assert page.locator(NOTICE).is_visible() and not hits
        ctx.close()
    ctx, page, hits = visit(browser, CONTACT, 'Object.defineProperty(window,"localStorage",{get(){throw Error()}})')
    choose(page, 'reject')
    assert not hits and not page.locator(NOTICE).is_visible()
    page.reload()
    assert page.locator(NOTICE).is_visible() and not hits
    ctx.close()
    ctx, page, hits = visit(browser, CONTACT, js=False)
    assert not hits and page.locator('#consultation-form').is_visible()
    ctx.close()
    ctx, page, hits = visit(browser, '/contact/?email=masked')
    choose(page, 'accept')
    assert hits == [GTM]
    ctx.close()
    print('Withdrawal, cross-tab sync, cookie cleanup, privacy signals, URL limits, disabled JS and storage errors passed.')
    for path in [CONTACT, '/website-optimization/']:
        ctx, page, hits = visit(browser, path)
        choose(page, 'reject')
        assert page.locator('#consultation-form').get_attribute('data-clarity-mask') == 'true'
        for name, answer in [('name','Example'), ('email','qa@example.org'), ('website','https://example.org'), ('message','Example question')]:
            page.locator('#consult-' + name).fill(answer)
        page.locator('#consultation-form button[type=submit]').click()
        page.wait_for_function('document.querySelector("#consultation-result").innerText.includes("Thank you")')
        assert set(hits) == {'api.web3forms.com'} and not page.evaluate('dataLayer.some(x=>x.event)')
        ctx.close()
    assert not errors, errors
    print('Both consultation forms passed with mocked delivery and all optional tags off.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        run(browser)
        browser.close()
