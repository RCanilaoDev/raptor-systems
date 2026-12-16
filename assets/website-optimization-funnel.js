/* Campaign events never contain form values or personal information. */
(() => {
  const prefix = '/website-optimization/';
  const path = location.pathname;
  const isContact = path === '/contact/' || path === '/contact/index.html';
  const fromOffer = new URLSearchParams(location.search).get('source') === 'website-optimization';
  const consultation = document.getElementById('consultation');

  /* Keep consultation links out of the browser's smooth-scroll paint path.
     The instant, offset-aware jump prevents a blank frame in some browsers
     and moves keyboard focus to the destination without opening a form field. */
  if (consultation) {
    const showConsultation = (updateHistory) => {
      const scrollMargin = parseFloat(getComputedStyle(consultation).scrollMarginTop) || 0;
      const top = Math.max(0, window.scrollY + consultation.getBoundingClientRect().top - scrollMargin);

      if (updateHistory && location.hash !== '#consultation') {
        history.pushState(null, '', '#consultation');
      }

      consultation.classList.add('is-anchor-target');
      consultation.setAttribute('tabindex', '-1');
      const root = document.documentElement;
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo({ top, left: 0, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollBy({ top: 1, left: 0, behavior: 'auto' });
        window.requestAnimationFrame(() => {
          window.scrollBy({ top: -1, left: 0, behavior: 'auto' });
          root.style.scrollBehavior = previousScrollBehavior;
          consultation.focus({ preventScroll: true });
        });
      });
    };

    document.querySelectorAll('a[href="#consultation"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        showConsultation(true);
      });
    });

    if (location.hash === '#consultation') {
      window.requestAnimationFrame(() => showConsultation(false));
    }
  }

  const consent = window.raptorConsent;
  if (!consent) return;
  const stage = isContact ? 'contact' : !path.includes('/services/') ? 'landing' : 'service';
  let active = false;
  let viewed = { analytics: false, replay: false };
  function track(event, extra = {}, targets = consent) {
    if (!active) return;
    if (targets.analytics && consent.analytics) {
      window.dataLayer.push({ event, funnel_name: 'website_optimization', funnel_stage: stage, ...extra });
    }
    if (targets.replay && consent.replay && typeof window.clarity === 'function') window.clarity('event', event);
  }
  function update() {
    active = false;
    if (consent.analytics || consent.replay) {
      active = path.startsWith(prefix) || (isContact && fromOffer);
      try {
        if (path.startsWith(prefix)) sessionStorage.setItem('raptor_optimization_funnel', '1');
        if (isContact && sessionStorage.getItem('raptor_optimization_funnel') === '1') active = true;
      } catch { /* The fixed campaign URL can still provide attribution. */ }
    }
    track('optimization_' + stage + '_view', {}, {
      analytics: !viewed.analytics, replay: !viewed.replay
    });
    viewed = { analytics: consent.analytics, replay: consent.replay };
  }
  document.addEventListener('raptor:privacy', update);
  update();
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const action = link.dataset.contactAction;
    if (['call', 'email', 'text'].includes(action)) {
      track('optimization_contact_click', { contact_method: action });
      return;
    }
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    if (destination.pathname === '/contact/' || destination.hash === '#consultation') track('optimization_consultation_click');
    else if (destination.pathname === prefix + 'services/') track('optimization_service_click');
  });
  document.addEventListener('raptor:consultation-start', () => track('optimization_form_start'), { once: true });
  // The form adapter emits success only after Web3Forms confirms acceptance.
  // A button click, validation pass, or browser submit event is not a confirmed lead.
  document.addEventListener('raptor:consultation-success', () => track('optimization_form_success'), { once: true });
})();
