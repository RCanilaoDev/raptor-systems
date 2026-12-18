/* Fixed-label interaction events only; analytics consent and production host required. */
(() => {
  'use strict';
  const allowed = new Set(['path_business','path_individual','explore_business_programs','explore_individual_programs','program_consultation','consultation_email','call']);
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('[data-ai-action]') : null;
    if (!link || location.hostname !== 'raptorconsultinggroup.com' || !window.raptorConsent?.analytics) return;
    const action = link.dataset.aiAction;
    if (!allowed.has(action) || !Array.isArray(window.dataLayer)) return;
    window.dataLayer.push({ event: 'raptor_ai_training_interaction', ai_action: action });
  }, {capture:true});
})();
