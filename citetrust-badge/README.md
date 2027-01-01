# CiteTrust Verified badge

Live site: https://kushalpuriri7.github.io/citetrust-badge/

A free badge generator for the **CiteTrust Trust Score X/12**. Visitors enter a domain and get Markdown and HTML snippets. Each badge links to a verification page that shows the 12 checks and the evidence behind the score.

> The score is a self-serve, automated check of public web pages. It is not an audit, a certification, or a SOC 2 attestation.

Browsers cannot scan other websites directly (cross-origin requests are blocked), so scores are pre-generated for companies in the [Global SaaS Trust Directory](https://kushalpuriri7.github.io/saas-trust-directory/) and [CiteTrust Trusted 64](https://kushalpuriri7.github.io/citetrust-trusted-100/). [The weekly workflow](https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io/actions/workflows/weekly-citetrust-badge-rescan.yml) rescans them and commits the JSON and SVG files. Domains that cannot be scanned are marked unavailable unless a previous score exists.

- `data/<domain>.json`: shields.io endpoint JSON, e.g. `https://img.shields.io/endpoint?url=https://kushalpuriri7.github.io/citetrust-badge/data/stripe.com.json`
- `data/<domain>.detail.json`: full breakdown
- `badges/<domain>.svg`: static SVG badge
- `data/index.json`: all stored scores

GitHub Action: [KUSHALPURIRI7/citetrust-trust-action](https://github.com/KUSHALPURIRI7/citetrust-trust-action)

CiteTrust: https://citetrust-app.cloud.run

## License

MIT. Includes a vendored copy of the MIT-licensed CiteTrust Trust Scanner.
