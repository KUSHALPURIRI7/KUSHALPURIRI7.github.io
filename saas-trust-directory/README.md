# CiteTrust Global SaaS Trust Directory

A free public directory of security and compliance documentation links across 1,150+ SaaS and software vendors, maintained by [CiteTrust](https://citetrust-app.cloud.run).

**Live directory:** https://kushalpuriri7.github.io/saas-trust-directory/

## What it indexes
Each vendor page at `/c/<slug>/` lists publicly accessible trust and compliance documents located by automated checks of public web pages:
- Trust centers and security pages
- SOC 2 and ISO/IEC 27001 information
- Subprocessor lists
- Data Processing Addenda (DPAs)
- Privacy policies, GDPR/CCPA notices, AI data disclosures, data retention, breach notification commitments, and security contacts

Every listed resource links directly to the vendor's source URL with a short quoted snippet and the date checked.

## Automated weekly updates
A scheduled GitHub Actions workflow (`.github/workflows/weekly-rescan.yml`) politely rescans vendor records (respecting `robots.txt` and per-host delays) and rebuilds the static site, committing only changed data.

## Disclaimer & updates
Informational only. Pages are generated automatically from publicly accessible web pages and are not a security audit, certification, legal opinion, or endorsement. To update links or request removal of a page, please [open an issue](https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io/issues/new?template=update-or-remove.yml).

---

Answering security questionnaires about your own company? **[CiteTrust](https://citetrust-app.cloud.run)** drafts cited answers from your policies.
