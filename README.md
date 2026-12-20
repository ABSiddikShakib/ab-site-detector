# AB Site Detector (v1.1.1)

A Chrome extension combining the useful options of Wappalyzer + WhatRuns, built with original code and original detection rules — their code and database are not copied. Scan data stays in the browser unless you send it to your own webhook or run the optional DNS lookup.

## Detection
- One-click scan grouped by category, with confidence, evidence and version (when publicly exposed)
- 186 table rules plus built-in detection for: CMS, ecommerce, LMS/membership, page builders, frameworks/libraries, CSS/UI, analytics, tag manager, ads, A/B testing, error monitoring, marketing/CRM, reviews, forms/booking, live chat, payments (incl. SSLCommerz, bKash, Nagad, aamarPay, ShurjoPay), SEO, search, maps/video, auth, database/backend, cache, image optimization, push, security, hosting/CDN, server, language
- WordPress theme + plugin detection from `/wp-content/themes/` and `/wp-content/plugins/` asset paths, with pretty names for common plugins/themes
- Fonts (computed style + Google Fonts), generator/header/cookie fingerprints
- Rule browser in the options page lists the table rules

## Options / tools
- Site info: language, charset, canonical, robots, viewport, description, script/style/image counts, DOM size, HTML size, load time, cookie names, linked subdomains
- Security-headers grade (HTTPS, HSTS, CSP, clickjacking, nosniff, Referrer-Policy, Permissions-Policy)
- Public contacts on the page: emails, phones, social profiles, Organization schema
- Follow a site: re-checked at a chosen interval (1/6/12/24h) while Chrome runs; notification + last-change record when tech is added/removed
- Bulk check up to 50 URLs, filter results by technology, CSV export
- Local prospect (lead) list from your own bulk results: status, notes, CSV export
- Compare two sites side by side
- DNS & email-domain lookup (A/AAAA/MX/TXT/NS via Cloudflare DNS-over-HTTPS; MX check only — mailbox existence is not verified)
- Printable report (Print / Save PDF), JSON export, copy summary, scan history (last 100)
- Right-click menu: check this site / check linked site
- Badge count on the extension icon after a scan
- Settings: check interval, minimum confidence, notifications on/off, webhook URL (n8n/Make/Zapier) to send a scan as JSON

## Not included (needs a backend database, like Wappalyzer's paid product)
- Pre-built lead lists ("all WooCommerce stores in X country") with company/contact data — the prospect list here is built only from sites you check yourself
- Hosted public API / native CRM integrations — use the webhook instead
- An 8,000-technology fingerprint database — rules live in `detector.js` and are easy to extend

## Install / update (developer mode)
1. Unzip.
2. Open `chrome://extensions`
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select this folder (to update, replace the old folder contents and click the reload icon on the extension card).
5. Open any website and click the AB icon.

## Permissions note
`<all_urls>` host access is needed to read response headers, bulk-check URLs and re-check followed sites. For Chrome Web Store publishing, add a privacy policy and a clear justification for this permission, or narrow it to optional permissions.

## Accuracy
Detection is fingerprint-based on public signals. Sites that hide/rename assets can be missed, versions can be asset versions, and a match is a lead to verify — not proof.
