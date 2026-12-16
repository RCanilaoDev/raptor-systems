# Consent and measurement

## December 15, 2026 release

On Raptor, visitor analytics and session replay require separate permission. Both start off. The single entry point is `assets/consent.js`. Include it and its stylesheet on each full page and keep a Cookie settings button in the footer. Redirects and the 404 page use no tags. Update the HTML asset version on all pages when changing a shared asset.

Google Consent Mode v2 uses basic mode. Start the Google container only after analytics permission. The Google-only allowlist and blocklist keep the old All Pages Clarity template from running. This restriction also blocks future non-Google templates, so review any new tag against both visitor choices before adding it. Keep advertising storage, user data for ads and personalization denied.

Microsoft Clarity uses its own Consent V2 API with advertising storage denied. Keep the project’s default cookies switch off. Load only after session recording permission, only on Contact and the two website optimization routes. Unknown query parameters suppress replay. The consent script owns the only Clarity loader. Both consultation forms retain their masking attribute.

The browser stores a versioned choice for up to 180 days. Change the key if a new purpose needs fresh permission. Browser Global Privacy Control and Do Not Track signals take precedence. Revocation removes accessible first-party identifiers and usually refreshes the page. If a consultation is in progress, stop the affected tools in place to preserve the draft.

## HQCP checks for each release

| Stage | Evidence |
| --- | --- |
| V0 | List every direct and container tag, its purpose, page scope and expected storage. |
| V1 | Check the deployed HTML, campaign code and current container. Compare them with the privacy notice. |
| V2 | Run the offline test below. Try both choices independently and together, withdrawal, a second tab, disabled storage, privacy signals and both consultation forms. |
| V3 | Test the published vendor scripts in an isolated browser. Intercept uploads. Confirm one initialization per permitted tool, advertising permissions denied, form masking and no identifiers in custom events. |
| V4 | Verify the production pages and footer after publication. Record the date, tested paths, results and remaining limits in the measurement log. Separate browser evidence from reporting account totals. |

Run `python scripts/qa_consent.py` with Playwright and Chromium installed. Set CHROMIUM_PATH if the browser is installed separately. The test reads files from this repository and intercepts every request. It uses empty vendor responses and a simulated form receipt.

## Reading results

Record the release as a change in coverage. Compare Analytics and Clarity separately. Clarity covers only three pages and visitors can allow either tool without the other. Compare trends with Search Console and verified inquiries. A change in measured visits alone cannot establish a change in demand.
