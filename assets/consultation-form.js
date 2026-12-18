/* One enhancement for Raptor consultation forms. Static HTML keeps a native
   Web3Forms fallback, so no JavaScript or analytics consent is needed to inquire. */
(() => {
  'use strict';
  const form = document.getElementById('consultation-form');
  if (!form || form.dataset.raptorLeadReady === 'true') return;
  const result = document.getElementById('consultation-result');
  const button = form.querySelector('button[type="submit"]');
  const fields = form.querySelector('.consultation-fields');
  const path = location.pathname.replace(/index\.html$/, '');
  const aiTraining = path === '/ai-training/';
  const website = form.elements.website;
  if (!result || !button || !fields || (!aiTraining && !website) || !form.elements.botcheck) return;
  // Preview remains disabled until the owner connects the public provider form key.
  if (aiTraining && (!form.elements.access_key?.value || form.elements.access_key.value === 'AI_TRAINING_PUBLIC_KEY_PENDING')) {
    button.disabled = true;
    form.addEventListener('submit', event => event.preventDefault());
    return;
  }

  const services = Object.freeze({
    not_sure: 'Not sure yet',
    ai_training: 'AI training and integration',
    website_optimization: 'Website optimization',
    technical_seo: 'Technical SEO and search architecture',
    ecommerce: 'Ecommerce and Shopify',
    web_operations: 'Website development and web operations',
    other: 'Other inquiry'
  });
  const optimization = path === '/website-optimization/';
  const campaign = new URLSearchParams(location.search).get('source') === 'website-optimization';
  const source = aiTraining ? 'ai_training_page' : optimization ? 'website_optimization_page' :
    campaign ? 'website_optimization_referral' : 'contact_page';
  const defaultInterest = optimization || campaign ? 'website_optimization' : 'not_sure';

  // Use a fixed taxonomy. No referrer, URL, UTM values or typed form values are
  // forwarded to analytics. Source describes the form's own entry route.
  const trainingOptions = new Set(['Not sure where to begin','Business and team training','Individual AI coaching','AI workflow integration','AI strategy and advisory']);
  let interest = aiTraining ? form.elements.training_interest : null;
  if (aiTraining && !interest) return;
  if (!aiTraining) {
    const label = document.createElement('label');
    label.className = 'consultation-wide';
    label.htmlFor = 'consult-service-interest';
    label.append('What can we help you with? ');
    const optional = document.createElement('span');
    optional.textContent = '(optional)';
    label.append(optional);
    interest = document.createElement('select');
    interest.id = 'consult-service-interest';
    interest.name = 'service_interest';
    for (const [value, text] of Object.entries(services)) {
      const option = new Option(text, value, value === defaultInterest, value === defaultInterest);
      interest.add(option);
    }
    label.append(interest);
    const messageLabel = form.elements.message.closest('label');
    fields.insertBefore(label, messageLabel);
  }
  const style = document.createElement('style');
  style.textContent = '#consultation-form .consultation-fields select{grid-column:1/-1;width:100%;min-width:0;box-sizing:border-box;min-height:54px;padding:14px 42px 14px 14px;border:1px solid #486884;background-color:#081321;background-image:linear-gradient(45deg,transparent 50%,#eef5fb 50%),linear-gradient(135deg,#eef5fb 50%,transparent 50%);background-position:right 21px center,right 15px center;background-size:6px 6px;background-repeat:no-repeat;color:#eef5fb;border-radius:3px;font:inherit;color-scheme:dark;-webkit-appearance:none;appearance:none;cursor:pointer}#consultation-form .consultation-fields select:focus{outline:2px solid #67c9ff;outline-offset:3px}@media(forced-colors:active){#consultation-form .consultation-fields select{-webkit-appearance:auto;appearance:auto;background-image:none}}';
  document.head.append(style);

  // General consultations also serve individuals and new businesses without sites.
  if (!optimization && !aiTraining) {
    website.required = false;
    const marker = website.closest('label')?.querySelector('span');
    if (marker) marker.textContent = '(optional)';
    button.textContent = 'Request a Consultation';
  }
  form.dataset.raptorLeadReady = 'true';

  const selection = () => aiTraining ? 'ai_training' : Object.hasOwn(services, interest.value) ? interest.value : 'not_sure';
  let pending = false;
  let complete = false;
  let started = false;

  // GTM maps ONLY this confirmed event to GA4 generate_lead. Existing
  // optimization_form_success stays a campaign-specific breakdown, not a second lead.
  function report(event, service) {
    if (location.hostname !== 'raptorconsultinggroup.com' ||
        !window.raptorConsent?.analytics || !Array.isArray(window.dataLayer)) return;
    window.dataLayer.push({ event, service_interest: service, inquiry_source: source });
  }

  form.addEventListener('input', event => {
    if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
    if (event.target === form.elements.botcheck || started) return;
    started = true;
    document.dispatchEvent(new CustomEvent('raptor:consultation-start'));
    report('raptor_lead_started', selection());
  });

  function validRequest() {
    // The existing honeypot complements Web3Forms' provider-side spam checks.
    // Client checks alone do not authenticate callers or stop scripted abuse.
    if (form.elements.botcheck.checked) return false;
    for (const field of [form.elements.name, form.elements.message]) {
      if (!field.value.trim()) {
        field.setCustomValidity('Please enter meaningful text.');
        form.reportValidity();
        return false;
      }
    }
    if (website?.value.trim()) {
      try {
        const url = new URL(website.value.trim());
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error();
      } catch {
        website.setCustomValidity('Please enter a valid website address beginning with https:// or http://.');
        form.reportValidity();
        return false;
      }
    }
    return form.reportValidity();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || complete || !validRequest()) return;
    pending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    result.textContent = 'Sending your request…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const service = selection();
      // Explicit allowlist: never collect or transmit unrelated DOM fields.
      const payload = {};
      for (const name of ['access_key', 'subject', 'from_name', 'name', 'email', 'website', 'phone', 'message']) {
        const field = form.elements.namedItem(name);
        if (field && field.value.trim()) payload[name] = field.value.trim();
      }
      if (aiTraining) {
        const company = form.elements.company?.value.trim();
        if (company) payload.company = company;
        payload.training_interest = trainingOptions.has(interest.value) ? interest.value : 'Not sure where to begin';
      }
      payload.service_interest = services[service];
      payload.inquiry_source = source;
      if (!started) {
        started = true;
        document.dispatchEvent(new CustomEvent('raptor:consultation-start'));
        report('raptor_lead_started', service);
      }
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error('Submission not confirmed');
      complete = true;
      form.reset();
      result.textContent = 'Thank you. Your consultation request has been received. Raptor will follow up using the contact details you provided.';
      button.textContent = 'Request received';
      report('raptor_lead_confirmed', service);
      document.dispatchEvent(new CustomEvent('raptor:consultation-success'));
    } catch (error) {
      result.textContent = error.name === 'AbortError'
        ? 'We couldn’t confirm delivery in time. Your details are still here. Please check your connection and try again, or call or email Raptor.'
        : 'We couldn’t confirm your request was received. Your details are still here. Please try again, or call or email Raptor.';
      button.textContent = 'Try Again';
    } finally {
      clearTimeout(timeout);
      pending = false;
      button.disabled = complete;
      form.removeAttribute('aria-busy');
      result.focus();
    }
  });
})();
