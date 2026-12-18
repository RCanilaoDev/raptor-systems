# Raptor consultation and lead measurement, phases 1 and 2

## Scope

Contact and Website Optimization retain the native Web3Forms form and load the same adapter in `assets/consultation-form.js`. The adapter provides an optional service-interest selector, fixed-source identification, a website-optional general Contact rule, HTTP(S) validation, input preservation on failure, and a single confirmed-success signal. Website Optimization still requires a website. Services funnels to Contact; AI Training has a dedicated inquiry form with a static program selector, optional company/phone, and no required website. Its separate provider-issued public form key has been configured. The provider test was accepted on Dec 18, 2026; email receipt and live website acceptance must be verified before closing QA. Phone and email remain available. The static no-JavaScript fallback is unchanged and does not include the new selector or flexible website rule.

The existing provider honeypot, provider spam filtering, native validation, duplicate/pending guard, and Clarity form masking are retained. Client-side validation is not server-side abuse protection; check Web3Forms account plan/settings and separately configure a provider-enforced challenge/domain restriction after a staging delivery check. Existing forms were not changed. The dedicated AI Training provider form uses the free plan, advanced spam filtering is on at Basic level, visitor IP is excluded from notification emails, and the provider's current 3-year retention setting was observed but not changed. Domain restrictions require Pro in the dashboard and CAPTCHA remains None; no new subscription or additional tracking was enabled.

## Lead metadata and analytics taxonomy

| Field | Allowed values |
| --- | --- |
| `service_interest` | `not_sure`, `ai_training`, `website_optimization`, `technical_seo`, `ecommerce`, `web_operations`, `other` |
| `inquiry_source` | `contact_page`, `website_optimization_page`, `website_optimization_referral`, `ai_training_page` |

The email payload includes a readable service label and fixed form-route label. AI Training sends the optional company and fixed training program only to the form provider; both are excluded from analytics. All AI Training page inquiries use service_interest=ai_training and inquiry_source=ai_training_page in analytics. It never includes arbitrary query parameters. These labels indicate form entry route and selected interest, not the user's original acquisition or an AEO attribution claim.

| dataLayer event | Meaning | GA4 mapping |
| --- | --- | --- |
| `raptor_lead_started` | First form input or valid send if autofill skipped input | Dedicated start event, not a key event |
| `raptor_lead_confirmed` | One successful Web3Forms acceptance response per form instance | Map to recommended `generate_lead` (single canonical key event) |
| `optimization_form_success` | Existing campaign breakdown | Preserve existing mapping; never count as an additional canonical lead |

The new events are emitted only on the production hostname with explicit analytics consent at the time of the event. They carry only fixed category/source values. Do not forward personal fields, form payloads, arbitrary URLs, UTM values, referrers, or messages to analytics. No change to Clarity scope/masking or cookie consent.

GTM container: GTM-TZVZGCSP; existing GA4 stream G-FB25YXNJ0E. Version 4 was published Dec 18, 2026, and the GA4 key event and two custom dimensions were registered. The reference configuration is to create Data Layer Variables `service_interest` and `inquiry_source` (version 2). Use custom event triggers matching the two exact names above. Configure two GA4 Event tags, mapping the start to `raptor_lead_started`, and confirmation to `generate_lead`, both with only the two variables. Respect analytics consent and preserve the existing Google tag. Register event-scoped custom dimensions for these labels if desired. Mark only the canonical `generate_lead` as a lead key event, not generic form submission or the campaign breakdown. Existing historical form activity is not received leads. Verify workspace/published configuration and actual collection before claiming GA4 measurement operational.

## QA and measurement

Run `node scripts/validate_consultation_form.cjs` for mocked submissions. It checks the optional website, dedicated URL validation, allowlisted service/source, no PII in events, consent-off and preview exclusion, successful acceptance, provider failures, whitespace, honeypot and duplicate guard. It does not deliver emails or create analytics conversions. A live browser test should inspect all three pages and source metadata, then run a separately identified controlled delivery check and reconcile the inbox with analytics. A successful provider acceptance does not guarantee delivery or qualification. Report those stages separately.
