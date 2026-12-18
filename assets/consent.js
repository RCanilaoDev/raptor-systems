/* This is the only entry point for optional tags. No third-party scripts in the HTML. */
(() => {
  'use strict';
  if (window.raptorConsent) return;
  const key = 'raptor.privacy.v1';
  const lifetime = 180 * 86400000;
  const off = { analytics: false, replay: false };
  const production = location.hostname === 'raptorconsultinggroup.com';
  const path = location.pathname.replace(/index\.html$/, '');
  const replayPage = ['/website-optimization/', '/website-optimization/services/', '/contact/'].includes(path);
  const params = new URLSearchParams(location.search);
  const campaignOnly = [...params].every(([k,v]) =>
    (k === 'source' && v === 'website-optimization') ||
    (/^utm_(source|medium|campaign|content|term)$/.test(k) && /^[\w .-]{1,100}$/.test(v)));
  const signal = () => navigator.globalPrivacyControl === true ? 'Global Privacy Control' :
    [navigator.doNotTrack, window.doNotTrack].includes('1') ? 'Do Not Track' : '';
  let choice = off;
  let googleLoaded = false;
  let clarityLoaded = false;
  let replayStopped = false;
  let memoryOnly = false;
  let dismissed = false;
  let expires;

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && typeof data.analytics === 'boolean' && typeof data.replay === 'boolean' &&
          Number.isSafeInteger(data.until) && data.until > Date.now() && data.until <= Date.now() + lifetime) return data;
      if (data) localStorage.removeItem(key);
    } catch { /* Unreadable or blocked storage never opts someone in. */ }
    return null;
  }

  function save(next) {
    const data = { ...next, until: Date.now() + lifetime };
    try {
      localStorage.setItem(key, JSON.stringify(data));
      memoryOnly = false;
    } catch {
      try { localStorage.removeItem(key); } catch {}
      memoryOnly = true;
    }
    return data;
  }

  function clean() {
    try {
      if (!choice.analytics && !choice.replay) sessionStorage.removeItem('raptor_optimization_funnel');
      if (!choice.replay) sessionStorage.removeItem('_cltk');
    } catch {}
    try {
      for (const pair of document.cookie.split(';')) {
        const name = pair.split('=')[0].trim();
        if ((!choice.analytics && /^(_ga(_[\w-]+)?|_gid|_gat(_[\w-]+)?)$/.test(name)) ||
            (!choice.replay && /^_cl(ck|sk)$/.test(name))) {
          for (const domain of ['', '; Domain=raptorconsultinggroup.com']) {
            document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + domain;
          }
        }
      }
    } catch {}
  }

  function script(src) {
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = src;
    document.head.append(tag);
  }

  const layer = window.dataLayer = window.dataLayer || [];
  function gtag() { layer.push(arguments); }
  const denied = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };
  gtag('consent', 'default', denied);
  // The published GTM container also has an All Pages Clarity template. Keep
  // that template blocked even when both choices are on. Only this file owns replay.
  layer.push({ 'gtm.allowlist': ['google'], 'gtm.blocklist': ['sandboxedScripts', 'nonGoogleScripts', 'html'] });
  gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true });

  function startGoogle() {
    window['ga-disable-G-FB25YXNJ0E'] = false;
    gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    if (googleLoaded) return;
    googleLoaded = true;
    const referrer = document.referrer ? new URL(document.referrer) : null;
    gtag('set', { page_location: location.origin + location.pathname + (campaignOnly ? location.search : ''),
      page_referrer: referrer ? referrer.origin + referrer.pathname : '' });
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    script('https://www.googletagmanager.com/gtm.js?id=GTM-TZVZGCSP');
  }

  function startReplay() {
    if (!replayPage || !campaignOnly) return;
    if (clarityLoaded) {
      if (replayStopped) {
        window.clarity('start', {});
        window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
        replayStopped = false;
      }
      return;
    }
    clarityLoaded = true;
    const clarity = window.clarity = function () { (clarity.q = clarity.q || []).push(arguments); };
    clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    script('https://www.clarity.ms/tag/yx5u4ujbkh');
  }

  const banner = document.createElement('aside');
  banner.id = 'rc-notice';
  banner.className = 'rc-panel';
  banner.hidden = true;
  banner.setAttribute('aria-labelledby', 'rc-intro');
  banner.setAttribute('data-nosnippet', '');
  banner.innerHTML = `
    <div class="rc-heading">
      <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2.5 20 6v5.2c0 5.2-4.1 8.4-8 10.3-3.9-1.9-8-5.1-8-10.3V6Z"/><path d="m8.6 11.8 2.4 2.4 4.7-5"/></svg>
      <strong id="rc-intro">Your privacy matters.</strong>
      <button type="button" class="rc-close" aria-label="Dismiss and keep optional tracking off">×</button>
    </div>
    <p>May we use cookies to measure visits with Google Analytics and record sessions on select pages with Microsoft Clarity? <a href="/privacy-policy/">Privacy policy</a></p>
    <div class="rc-actions"><button type="button" data-choice="accept">Accept all</button><button type="button" data-choice="reject">Reject all</button></div>
    <button class="rc-manage" type="button" data-cookie-settings>Manage preferences</button>`;

  const dialog = document.createElement('dialog');
  dialog.className = 'rc-panel';
  dialog.id = 'rc-settings';
  dialog.setAttribute('aria-labelledby', 'rc-title');
  dialog.setAttribute('data-nosnippet', '');
  dialog.setAttribute('data-clarity-mask', 'true');
  dialog.innerHTML = `
    <div class="rc-heading"><strong id="rc-title">Cookie settings</strong>
      <button type="button" class="rc-close" aria-label="Close without saving">×</button></div>
    <p id="rc-info"></p>
    <div class="rc-row"><div><b>Essential functions</b><span>Remember your choices and keep the site working.</span></div><small>Always on</small></div>
    <label class="rc-row"><span><b>Visitor analytics</b><span>Google Analytics measures visits, traffic sources and interactions like consultation requests.</span></span><input type="checkbox" name="analytics" role="switch" aria-label="Visitor analytics"></label>
    <label class="rc-row"><span><b>Heatmaps and session recordings</b><span>Microsoft Clarity records clicks, scrolling and page interactions on Contact and our website optimization pages. Form fields are masked.</span></span><input type="checkbox" name="replay" role="switch" aria-label="Heatmaps and session recordings"></label>
    <div class="rc-actions"><button type="button" data-choice="save">Save choices</button><button type="button" data-choice="reject">Reject all</button></div>
    <a href="/privacy-policy/" class="rc-manage">Privacy policy</a>`;
  document.body.append(banner, dialog);
  const analytics = dialog.querySelector('[name=analytics]');
  const replay = dialog.querySelector('[name=replay]');
  const info = dialog.querySelector('#rc-info');
  const actions = dialog.querySelector('.rc-actions');
  const close = () => dialog.open && dialog.close();
  const show = () => {
    analytics.checked = choice.analytics;
    replay.checked = choice.replay;
    const locked = signal();
    analytics.disabled = replay.disabled = actions.hidden = Boolean(locked);
    info.textContent = locked ? locked + ' is on. Both optional tools stay off while your browser sends this signal.' :
      'The consultation form works with both tools off. ' +
      (memoryOnly ? 'Storage is blocked. Changes apply to this page only.' : 'We remember your choices for 180 days in this browser.');
    if (!dialog.open) dialog.showModal();
  };

  function apply(data) {
    const previous = choice;
    const locked = signal();
    if (locked && data && (data.analytics || data.replay)) data = save(off);
    choice = Object.freeze(locked || !data ? off : data);
    banner.hidden = Boolean(data || locked || dismissed);
    clearTimeout(expires);
    if (data) expires = setTimeout(sync, Math.min(2147483647, Math.max(1, data.until - Date.now())));
    if (dialog.open && (locked || previous.analytics !== choice.analytics || previous.replay !== choice.replay)) show();

    const removeGA = googleLoaded && previous.analytics && !choice.analytics;
    const removeReplay = clarityLoaded && previous.replay && !choice.replay;
    const form = document.getElementById('consultation-form');
    const editing = form && (form.matches('[aria-busy=true]') ||
      Array.from(form.querySelectorAll('input:not([type=hidden]):not([type=checkbox]),textarea')).some(el => el.value));
    if (removeGA) {
      window['ga-disable-G-FB25YXNJ0E'] = true;
      gtag('consent', 'update', denied);
    }
    if (removeReplay && typeof window.clarity === 'function') {
      // Stop first if a draft must survive. Consent denial alone restarts Clarity in cookieless mode.
      if (editing) {
        window.clarity('stop');
        replayStopped = true;
      } else {
        window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
        window.clarity('stop');
      }
    }
    clean();
    if ((removeGA || removeReplay) && !editing) {
      location.reload();
      return;
    }
    if (production) {
      if (choice.analytics && !previous.analytics) startGoogle();
      if (choice.replay && !previous.replay) startReplay();
    }
    document.dispatchEvent(new Event('raptor:privacy'));
  }

  function sync() {
    const next = memoryOnly && choice.until > Date.now() ? choice : read();
    apply(next);
  }
  window.raptorConsent = Object.freeze({
    get analytics() { return production && choice.analytics; },
    get replay() { return production && choice.replay && replayPage && campaignOnly; }
  });

  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', show);
  });
  banner.querySelector('.rc-close').onclick = () => { dismissed = true; banner.hidden = true; };
  dialog.querySelector('.rc-close').onclick = close;
  document.querySelectorAll('.rc-panel [data-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const mode = button.dataset.choice;
      const next = mode === 'save' ? { analytics: analytics.checked, replay: replay.checked } :
        { analytics: mode === 'accept', replay: mode === 'accept' };
      close();
      apply(save(signal() ? off : next));
    });
  });
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) { memoryOnly = false; sync(); }
  });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
})();

/* Ensure the public legal links remain available in legacy footer markup.
   This does not read or alter consent, cookies, visitor data or tracking. */
(() => {
  function ensureFooterTermsLink() {
    document.querySelectorAll('footer.site-footer .rc-links').forEach(links => {
      if (links.querySelector('a[href="/terms/"]')) return;
      const link = document.createElement('a');
      link.href = '/terms/';
      link.textContent = 'Terms';
      links.appendChild(link);
    });
  }
  ensureFooterTermsLink();
})();
