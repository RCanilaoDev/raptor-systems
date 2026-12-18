# AI Training & Integration: phase 1

## Scope

- Standalone /ai-training/ page and top-level AI Training navigation link, following Services, on all standard pages. The two existing Website Optimization campaign pages and Contact are unchanged, including their headers; legacy form-access-key content was not retransmitted.
- Small and midsize businesses first; individuals second. Remote nationwide, in person in Orange County. Custom quotes; no price, fixed duration, rating, or outcome guarantee.
- Training, advisory and scoped hands-on workflow implementation. No claim of broad enterprise software integration.
- Existing technical SEO specialization, Website Optimization funnel, shared design, contact handling and consent settings remain intact.
- Anonymized outside project examples and link to existing founder profile. Named client examples, screenshots, metrics, credentials and photos can be added after permission and verification.
- Existing site-wide Open Graph image; page-specific CSS and minimal event listener. No new tracking vendors and no session replay on this path.

## QA and release notes

- Run `python scripts/validate_ai_training.py` to check the page contract, standard-page nav (46 pages including AI Training), sitemap, internal anchors, FAQ count, service graph and no direct tracking scripts or external contact URIs.
- Run `python scripts/validate_entity_graph.py`. The core graph includes 40 pages and 24 Services. The two existing Website Optimization campaign pages remain independently defined.
- The sitemap now contains 42 URLs. The existing general architecture validator has six pre-existing schema errors for those two separately managed campaign pages; these are not part of the AI page changes.
- Verify desktop/mobile menu, hero, path jumps, footer and FAQ expansion on a real browser before merge. The local runtime's Chromium binary was unavailable, so visual and live interaction checks are pending.
- Confirm that real in-person/remote training formats, consent procedures and custom-quote process are ready.

## Analytics and publishing

The new page emits `raptor_ai_training_interaction` through the existing dataLayer only on the canonical production host when Raptor's analytics consent is granted. Event parameter: `ai_action`, drawn from a fixed allowlist of CTA and pathway names. No form input, customer data, direct contact details or arbitrary URL parameters are included. The existing privacy implementation is unchanged; session recording is not enabled on the new path.

Before treating these clicks as analytics events, configure and test a consent-gated GTM custom-event trigger and GA4 event with the fixed action parameter. Do not count CTA clicks as completed leads. Measure confirmed inquiries separately.

After permitted publication, verify the actual URL, metadata, canonical, sitemap, Google Search Console and schema. Start a baseline in the existing weekly AEO measurement log; keep organic clicks, AI citations, engagement and actual inquiries distinct.
