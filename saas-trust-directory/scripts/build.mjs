import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const SCANS_DIR = path.join(DATA_DIR, "scans");
const BASE_URL = "https://kushalpuriri7.github.io/saas-trust-directory";
const REPO_URL = "https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io";
const CITETRUST_URL = "https://citetrust-app.cloud.run";
const INDEXNOW_KEY = "a3810671210b3af327126088aa4b6a9b";

const RESOURCE_META = {
  trust_center_or_security_page: { label: "Trust Center / Security Page", tag: "Trust Center", group: "Core" },
  soc2_claim: { label: "SOC 2 Information", tag: "SOC 2", group: "Certifications" },
  iso27001_claim: { label: "ISO/IEC 27001 Information", tag: "ISO 27001", group: "Certifications" },
  subprocessor_list: { label: "Subprocessor List", tag: "Subprocessors", group: "Privacy & Legal" },
  dpa_available: { label: "Data Processing Addendum (DPA)", tag: "DPA", group: "Privacy & Legal" },
  gdpr_mention: { label: "GDPR Documentation", tag: "GDPR", group: "Privacy & Legal" },
  ccpa_cpra_mention: { label: "CCPA / CPRA Privacy Notice", tag: "CCPA/CPRA", group: "Privacy & Legal" },
  ai_data_disclosure: { label: "AI Data Usage Disclosure", tag: "AI Data", group: "Privacy & Legal" },
  data_retention_stated: { label: "Data Retention Policy", tag: "Retention", group: "Privacy & Legal" },
  breach_notification: { label: "Breach Notification Commitment", tag: "Breach Notice", group: "Security" },
  data_residency_stated: { label: "Data Residency Information", tag: "Data Residency", group: "Security" },
  security_contact_or_vdp: { label: "Security Contact / Vulnerability Disclosure", tag: "Security Contact", group: "Security" },
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanQuote(q) {
  if (!q) return "";
  let s = String(q).replace(/\s+/g, " ").trim();
  if (s.length > 220) s = s.slice(0, 217).trim() + "…";
  return s;
}

function formatDate(iso) {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const d = String(iso).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : new Date().toISOString().slice(0, 10);
}

const CSS = `
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --ink: #0f172a;
  --muted: #475569;
  --border: #e2e8f0;
  --navy: #0b1220;
  --navy-2: #111c33;
  --accent: #059669;
  --accent-bright: #10b981;
  --accent-soft: #ecfdf5;
  --accent-ink: #065f46;
  --radius: 12px;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, "Helvetica Neue", Arial, sans-serif; line-height: 1.55; -webkit-font-smoothing: antialiased; }
a { color: #0f766e; text-decoration: none; }
a:hover { text-decoration: underline; }
.wrap { max-width: 1140px; margin: 0 auto; padding: 0 20px; }
.topbar { background: var(--navy); color: #fff; border-bottom: 1px solid rgba(255,255,255,0.08); }
.topbar-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 0; flex-wrap: wrap; }
.brand { display: flex; align-items: center; gap: 10px; color: #fff; font-weight: 700; font-size: 16px; letter-spacing: -0.01em; }
.brand:hover { text-decoration: none; opacity: 0.92; }
.brand-mark { width: 28px; height: 28px; border-radius: 7px; background: linear-gradient(135deg, #10b981, #0d9488); display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; color: #042f2e; }
.nav-links { display: flex; align-items: center; gap: 18px; font-size: 14px; }
.nav-links a { color: #cbd5e1; }
.nav-links a:hover { color: #fff; text-decoration: none; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 18px; border-radius: 9px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid transparent; transition: background 0.15s, transform 0.1s; }
.btn-primary { background: var(--accent-bright); color: #042f2e; }
.btn-primary:hover { background: #34d399; text-decoration: none; }
.btn-outline { background: transparent; color: #e2e8f0; border-color: rgba(255,255,255,0.22); }
.btn-outline:hover { background: rgba(255,255,255,0.08); text-decoration: none; }
.hero { background: radial-gradient(1200px 500px at 15% -10%, rgba(16,185,129,0.22), transparent 60%), var(--navy); color: #fff; padding: 48px 0 40px; }
.hero h1 { margin: 0 0 12px; font-size: clamp(28px, 4vw, 44px); line-height: 1.12; letter-spacing: -0.025em; font-weight: 800; }
.hero p.lead { margin: 0 0 24px; max-width: 720px; font-size: 17px; color: #cbd5e1; }
.stats-row { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 20px; }
.stat-pill { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 10px 16px; font-size: 13px; color: #e2e8f0; }
.stat-pill strong { color: #34d399; font-size: 16px; margin-right: 6px; }
.search-box { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px; margin-top: -22px; box-shadow: 0 10px 30px rgba(15,23,42,0.07); }
.search-controls { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; }
@media (max-width: 720px) { .search-controls { grid-template-columns: 1fr; } }
.input, .select { width: 100%; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 9px; font-size: 15px; background: #fff; color: var(--ink); }
.input:focus, .select:focus { outline: 2px solid rgba(16,185,129,0.35); border-color: var(--accent); }
.az-bar { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 14px; }
.az-btn { padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border); background: #fff; color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer; }
.az-btn:hover { border-color: var(--accent); color: var(--accent-ink); }
.az-btn.active { background: var(--navy); color: #fff; border-color: var(--navy); }
.cat-pills { display: flex; flex-wrap: wrap; gap: 8px; margin: 22px 0 12px; }
.cat-pill { padding: 7px 12px; border-radius: 999px; border: 1px solid var(--border); background: #fff; color: var(--ink); font-size: 13px; font-weight: 500; cursor: pointer; }
.cat-pill:hover { border-color: var(--accent); }
.cat-pill.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-ink); font-weight: 600; }
.cat-pill span { color: var(--muted); font-size: 12px; margin-left: 4px; }
.results-meta { display: flex; align-items: center; justify-content: space-between; margin: 16px 0 12px; font-size: 14px; color: var(--muted); flex-wrap: wrap; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 8px; transition: border-color 0.15s, box-shadow 0.15s; }
.card:hover { border-color: #94a3b8; box-shadow: 0 6px 18px rgba(15,23,42,0.05); }
.card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.card-title { font-weight: 700; font-size: 16px; color: var(--ink); }
.card-domain { font-size: 13px; color: var(--muted); word-break: break-all; }
.badge-cat { display: inline-block; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #f1f5f9; color: #334155; white-space: nowrap; }
.tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 4px; }
.tag { font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 5px; background: var(--accent-soft); color: var(--accent-ink); border: 1px solid #d1fae5; }
.tag-neutral { background: #f8fafc; color: #64748b; border-color: #e2e8f0; }
.pager { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 26px 0; }
.pager button { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border); background: #fff; font-weight: 600; cursor: pointer; }
.pager button:disabled { opacity: 0.45; cursor: not-allowed; }
.breadcrumb { font-size: 13px; color: #94a3b8; margin-bottom: 12px; }
.breadcrumb a { color: #cbd5e1; }
.company-meta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; font-size: 13px; color: #cbd5e1; }
.company-meta span { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); padding: 4px 10px; border-radius: 999px; }
.section { margin: 28px 0; }
.section h2 { font-size: 20px; margin: 0 0 14px; letter-spacing: -0.015em; }
.resource-list { display: grid; grid-template-columns: 1fr; gap: 14px; }
.res-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px; }
.res-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; }
.res-label { font-weight: 700; font-size: 16px; color: var(--ink); }
.res-url { font-size: 13px; word-break: break-all; display: inline-block; margin-bottom: 8px; }
.res-quote { margin: 8px 0 0; padding: 10px 14px; background: #f8fafc; border-left: 3px solid var(--accent); border-radius: 0 8px 8px 0; font-size: 13.5px; color: #334155; font-style: italic; }
.note-box { background: #fff; border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px; color: var(--muted); font-size: 14.5px; }
.cta-banner { background: linear-gradient(135deg, #0b1220 0%, #132a3e 100%); color: #fff; border-radius: 14px; padding: 26px 28px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; margin: 32px 0; }
.cta-banner h3 { margin: 0 0 6px; font-size: 20px; color: #fff; }
.cta-banner p { margin: 0; color: #cbd5e1; font-size: 15px; max-width: 640px; }
.disclaimer { background: #f1f5f9; border: 1px solid var(--border); border-radius: var(--radius); padding: 16px 18px; font-size: 13px; color: #475569; margin: 24px 0; }
.disclaimer strong { color: var(--ink); }
.related-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.related-link { display: block; background: #fff; border: 1px solid var(--border); border-radius: 9px; padding: 12px 14px; color: var(--ink); font-weight: 600; font-size: 14px; }
.related-link small { display: block; color: var(--muted); font-weight: 400; font-size: 12px; margin-top: 2px; }
.related-link:hover { border-color: var(--accent); text-decoration: none; }
footer { border-top: 1px solid var(--border); padding: 28px 0 40px; margin-top: 40px; font-size: 13px; color: var(--muted); }
.footer-inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; }
`;

function headerHtml() {
  return `<header class="topbar">
  <div class="wrap topbar-inner">
    <a class="brand" href="${BASE_URL}/">
      <span class="brand-mark">CT</span>
      <span>CiteTrust Global SaaS Trust Directory</span>
    </a>
    <nav class="nav-links">
      <a href="${BASE_URL}/">Directory</a>
      <a href="${BASE_URL}/llms.txt">llms.txt</a>
      <a href="${REPO_URL}/issues/new?template=update-or-remove.yml">Update / Remove</a>
      <a class="btn btn-primary" href="${CITETRUST_URL}" target="_blank" rel="noopener">Try CiteTrust</a>
    </nav>
  </div>
</header>`;
}

function ctaHtml() {
  return `<section class="cta-banner" aria-label="CiteTrust">
  <div>
    <h3>Answering security questionnaires about your own company?</h3>
    <p>CiteTrust drafts cited answers from your policies so your team responds to vendor security reviews faster with verifiable policy citations.</p>
  </div>
  <a class="btn btn-primary" href="${CITETRUST_URL}" target="_blank" rel="noopener">Try CiteTrust &rarr;</a>
</section>`;
}

function disclaimerHtml(company, domain) {
  const issueUrl = company
    ? `${REPO_URL}/issues/new?template=update-or-remove.yml&title=${encodeURIComponent("Update or remove: " + company + " (" + domain + ")")}`
    : `${REPO_URL}/issues/new?template=update-or-remove.yml`;
  return `<aside class="disclaimer" aria-label="Disclaimer">
  <strong>Informational notice:</strong> Pages in the CiteTrust Global SaaS Trust Directory are generated automatically from publicly accessible web pages and are provided for informational convenience only. They are not a security audit, certification, legal opinion, or endorsement of any vendor. Represent a listed company or spotted an outdated link? <a href="${issueUrl}" target="_blank" rel="noopener">Update or remove this page</a>.
</aside>`;
}

function footerHtml(totalCount) {
  return `<footer>
  <div class="wrap footer-inner">
    <div>&copy; 2027 CiteTrust &middot; Global SaaS Trust Directory (${totalCount.toLocaleString()} software vendors indexed from public web pages)</div>
    <div style="display:flex;gap:16px;flex-wrap:wrap;">
      <a href="${CITETRUST_URL}" target="_blank" rel="noopener">CiteTrust App</a>
      <a href="https://kushalpuriri7.github.io/">All CiteTrust Resources</a>
      <a href="${BASE_URL}/sitemap.xml">Sitemap</a>
      <a href="${REPO_URL}">GitHub</a>
    </div>
  </div>
</footer>`;
}

function extractResources(scan) {
  const resources = [];
  const seenKey = new Set();
  if (scan && Array.isArray(scan.signals)) {
    for (const s of scan.signals) {
      if (!s.pass || !s.evidence) continue;
      const meta = RESOURCE_META[s.id] || { label: s.label || s.id, tag: s.label || s.id, group: "Public Document" };
      const key = s.id + "|" + s.evidence;
      if (seenKey.has(key)) continue;
      seenKey.add(key);
      resources.push({
        id: s.id,
        label: meta.label,
        tag: meta.tag,
        url: s.evidence,
        quote: cleanQuote(s.quote),
      });
    }
  }
  // Include privacy policy link if found on scan.pages.privacy and not already linked as its own item
  if (scan && scan.pages && scan.pages.privacy) {
    const privUrl = scan.pages.privacy;
    if (!resources.some((r) => r.label === "Privacy Policy")) {
      resources.push({
        id: "privacy_policy",
        label: "Privacy Policy",
        tag: "Privacy Policy",
        url: privUrl,
        quote: "",
      });
    }
  }
  return resources;
}

function renderCompanyPage(c, scan, resources, related, totalCount) {
  const checkedDate = formatDate(scan && scan.scannedAt);
  const canonical = `${BASE_URL}/c/${c.slug}/`;
  const title = `${c.name} Security & Compliance: SOC 2, Trust Center, Subprocessors, DPA`;
  const desc = resources.length > 0
    ? `Public security and compliance links located for ${c.name} (${c.domain}), including ${resources.slice(0, 4).map((r) => r.tag).join(", ")}. Checked ${checkedDate}.`
    : `Public trust and security documentation directory entry for ${c.name} (${c.domain}). Checked ${checkedDate}.`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical,
        "url": canonical,
        "name": title,
        "description": desc,
        "dateModified": checkedDate,
        "isPartOf": { "@type": "WebSite", "name": "CiteTrust Global SaaS Trust Directory", "url": BASE_URL + "/" }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Directory", "item": BASE_URL + "/" },
          { "@type": "ListItem", "position": 2, "name": c.category, "item": BASE_URL + "/?category=" + encodeURIComponent(c.category) },
          { "@type": "ListItem", "position": 3, "name": c.name, "item": canonical }
        ]
      },
      {
        "@type": "Organization",
        "name": c.name,
        "url": "https://" + c.domain
      }
    ]
  };

  const sectionHeading = resources.length >= 3
    ? `Public Security & Compliance Resources Located`
    : `Public trust documents we could locate`;

  const resourcesHtml = resources.length > 0
    ? `<div class="resource-list">${resources.map((r) => `<article class="res-card">
        <div class="res-head">
          <div class="res-label">${esc(r.label)}</div>
          <span class="tag">${esc(r.tag)}</span>
        </div>
        <a class="res-url" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.url)}</a>
        ${r.quote ? `<blockquote class="res-quote">&ldquo;${esc(r.quote)}&rdquo;</blockquote>` : ""}
      </article>`).join("")}</div>`
    : "";

  const neutralNoteHtml = resources.length < 3
    ? `<div class="note-box" style="${resources.length > 0 ? "margin-top:14px;" : ""}">
        ${resources.length === 0 ? `<p style="margin:0 0 8px;">Our automated public-page check did not locate direct public links for ${esc(c.name)} (${esc(c.domain)}) on ${esc(checkedDate)}.</p>` : ""}
        <p style="margin:0;">Automated checks inspect only a standard set of public web pages and respect robots.txt. Additional security, SOC 2, ISO 27001, subprocessor, or DPA documentation may be hosted behind a customer portal, NDA, or separate legal domain. Please check directly with <a href="https://${esc(c.domain)}" target="_blank" rel="noopener noreferrer">${esc(c.name)}</a> for their latest compliance materials.</p>
      </div>`
    : "";

  const relatedHtml = related.length > 0
    ? `<section class="section">
        <h2>More ${esc(c.category)} vendors in the directory</h2>
        <div class="related-grid">
          ${related.map((r) => `<a class="related-link" href="${BASE_URL}/c/${r.slug}/">${esc(r.name)}<small>${esc(r.domain)}</small></a>`).join("")}
        </div>
      </section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | CiteTrust</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:site_name" content="CiteTrust Global SaaS Trust Directory">
  <meta name="twitter:card" content="summary_large_image">
  <meta property="og:image" content="https://kushalpuriri7.github.io/saas-trust-directory/assets/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:image" content="https://kushalpuriri7.github.io/saas-trust-directory/assets/og.png">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <link rel="stylesheet" href="${BASE_URL}/assets/style.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  ${headerHtml()}
  <section class="hero" style="padding:36px 0 32px;">
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${BASE_URL}/">Directory</a> &rsaquo; <a href="${BASE_URL}/?category=${encodeURIComponent(c.category)}">${esc(c.category)}</a> &rsaquo; ${esc(c.name)}
      </nav>
      <h1>${esc(c.name)} Security &amp; Compliance</h1>
      <p class="lead">Publicly accessible security, privacy, SOC 2, trust center, subprocessor, and DPA links located for <strong>${esc(c.name)}</strong>.</p>
      <div class="company-meta">
        <span>Domain: <a href="https://${esc(c.domain)}" target="_blank" rel="noopener noreferrer" style="color:#34d399;">${esc(c.domain)}</a></span>
        <span>Category: ${esc(c.category)}</span>
        ${c.country ? `<span>Region: ${esc(c.country)}</span>` : ""}
        <span>Last checked: ${esc(checkedDate)}</span>
      </div>
    </div>
  </section>
  <main class="wrap">
    <section class="section">
      <h2>${esc(sectionHeading)}</h2>
      ${resourcesHtml}
      ${neutralNoteHtml}
    </section>
    ${ctaHtml()}
    ${disclaimerHtml(c.name, c.domain)}
    ${relatedHtml}
  </main>
  ${footerHtml(totalCount)}
</body>
</html>`;
}

function renderHomePage(companies, catCounts, totalResources, latestDate) {
  const canonical = BASE_URL + "/";
  const title = "CiteTrust Global SaaS Trust Directory — Security, SOC 2, Trust Centers, Subprocessors & DPAs";
  const desc = `Search public security and compliance documentation for ${companies.length.toLocaleString()} SaaS and software vendors: trust centers, SOC 2, ISO 27001, subprocessor lists, DPAs, and privacy policies.`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "CiteTrust Global SaaS Trust Directory",
    "url": canonical,
    "description": desc,
    "publisher": {
      "@type": "Organization",
      "name": "CiteTrust",
      "url": CITETRUST_URL
    }
  };

  const letters = ["ALL", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];
  const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);

  // Render first 36 companies directly in HTML for instant SSR / crawler visibility, then client JS enhances search/filter/pagination
  const initialCards = companies.slice(0, 36).map((c) => `<a class="card" href="${BASE_URL}/c/${c.s}/" style="text-decoration:none;color:inherit;">
    <div class="card-head">
      <div class="card-title">${esc(c.n)}</div>
      <span class="badge-cat">${esc(c.c)}</span>
    </div>
    <div class="card-domain">${esc(c.d)}</div>
    <div class="tags">${c.t.length ? c.t.slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join("") + (c.t.length > 4 ? `<span class="tag tag-neutral">+${c.t.length - 4}</span>` : "") : `<span class="tag tag-neutral">View public record</span>`}</div>
  </a>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta property="og:image" content="https://kushalpuriri7.github.io/saas-trust-directory/assets/og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:image" content="https://kushalpuriri7.github.io/saas-trust-directory/assets/og.png">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <link rel="stylesheet" href="${BASE_URL}/assets/style.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  ${headerHtml()}
  <section class="hero">
    <div class="wrap">
      <h1>Global SaaS Trust Directory</h1>
      <p class="lead">Find public security and compliance documentation across ${companies.length.toLocaleString()} software vendors &mdash; trust centers, SOC 2, ISO 27001, subprocessors, DPAs, and privacy policies, linked directly to each vendor&rsquo;s own public pages.</p>
      <div class="stats-row">
        <div class="stat-pill"><strong>${companies.length.toLocaleString()}</strong> SaaS Vendors</div>
        <div class="stat-pill"><strong>${totalResources.toLocaleString()}</strong> Public Resource Links</div>
        <div class="stat-pill"><strong>${sortedCats.length}</strong> Categories</div>
        <div class="stat-pill"><strong>${esc(latestDate)}</strong> Updated Weekly</div>
      </div>
    </div>
  </section>

  <main class="wrap">
    <p><a href="https://huggingface.co/datasets/4567kp/global-saas-trust-directory">Download the open dataset on Hugging Face</a></p>
    <section class="search-box" aria-label="Search and filter">
      <div class="search-controls">
        <input id="q" class="input" type="search" placeholder="Search company name or domain (e.g. Stripe, Notion, Slack, okta.com)..." autocomplete="off">
        <select id="catSelect" class="select" aria-label="Filter by category">
          <option value="">All categories (${companies.length})</option>
          ${sortedCats.map(([cat, cnt]) => `<option value="${esc(cat)}">${esc(cat)} (${cnt})</option>`).join("")}
        </select>
        <select id="tagSelect" class="select" aria-label="Filter by public resource">
          <option value="">Any public resource</option>
          <option value="Trust Center">Trust Center / Security Page</option>
          <option value="SOC 2">SOC 2 Information</option>
          <option value="ISO 27001">ISO/IEC 27001</option>
          <option value="Subprocessors">Subprocessor List</option>
          <option value="DPA">Data Processing Addendum (DPA)</option>
          <option value="GDPR">GDPR Documentation</option>
          <option value="AI Data">AI Data Usage Disclosure</option>
          <option value="Security Contact">Security Contact / VDP</option>
        </select>
      </div>
      <div class="az-bar" id="azBar" role="navigation" aria-label="A to Z browse">
        ${letters.map((L) => `<button type="button" class="az-btn${L === "ALL" ? " active" : ""}" data-letter="${L}">${L}</button>`).join("")}
      </div>
    </section>

    <div class="cat-pills" id="catPills" aria-label="Browse by category">
      <button type="button" class="cat-pill active" data-cat="">All <span>${companies.length}</span></button>
      ${sortedCats.map(([cat, cnt]) => `<button type="button" class="cat-pill" data-cat="${esc(cat)}">${esc(cat)} <span>${cnt}</span></button>`).join("")}
    </div>

    <div class="results-meta">
      <div id="resultCount">Showing 1&ndash;36 of ${companies.length.toLocaleString()} vendors</div>
      <button type="button" id="resetBtn" class="az-btn" style="display:none;">Reset filters</button>
    </div>

    <div class="grid" id="grid">${initialCards}</div>
    <div class="pager" id="pager"></div>

    ${ctaHtml()}
    ${disclaimerHtml("", "")}
  </main>
  ${footerHtml(companies.length)}

  <script>
  (function() {
    const BASE = "${BASE_URL}";
    const PAGE_SIZE = 48;
    let ALL = [];
    let filtered = [];
    let page = 1;
    let state = { q: "", cat: "", tag: "", letter: "ALL" };

    const qEl = document.getElementById("q");
    const catSelect = document.getElementById("catSelect");
    const tagSelect = document.getElementById("tagSelect");
    const azBar = document.getElementById("azBar");
    const catPills = document.getElementById("catPills");
    const grid = document.getElementById("grid");
    const resultCount = document.getElementById("resultCount");
    const pager = document.getElementById("pager");
    const resetBtn = document.getElementById("resetBtn");

    function escH(s) {
      return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    }

    function applyUrlParams() {
      const p = new URLSearchParams(location.search);
      if (p.get("q")) { state.q = p.get("q"); qEl.value = state.q; }
      if (p.get("category")) { state.cat = p.get("category"); catSelect.value = state.cat; }
      if (p.get("resource")) { state.tag = p.get("resource"); tagSelect.value = state.tag; }
      if (p.get("letter")) { state.letter = p.get("letter").toUpperCase(); }
      syncActiveButtons();
    }

    function syncActiveButtons() {
      azBar.querySelectorAll(".az-btn").forEach(b => b.classList.toggle("active", b.dataset.letter === state.letter));
      catPills.querySelectorAll(".cat-pill").forEach(b => b.classList.toggle("active", b.dataset.cat === state.cat));
      catSelect.value = state.cat;
      const hasFilter = Boolean(state.q || state.cat || state.tag || state.letter !== "ALL");
      resetBtn.style.display = hasFilter ? "inline-block" : "none";
    }

    function filterAndRender() {
      const q = state.q.trim().toLowerCase();
      filtered = ALL.filter(c => {
        if (state.cat && c.c !== state.cat) return false;
        if (state.tag && !c.t.includes(state.tag)) return false;
        if (state.letter !== "ALL") {
          const ch = (c.n[0] || "").toUpperCase();
          if (state.letter === "#") { if (/[A-Z]/.test(ch)) return false; }
          else if (ch !== state.letter) return false;
        }
        if (q && !c.n.toLowerCase().includes(q) && !c.d.toLowerCase().includes(q) && !c.c.toLowerCase().includes(q)) return false;
        return true;
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      if (page > totalPages) page = 1;
      const start = (page - 1) * PAGE_SIZE;
      const slice = filtered.slice(start, start + PAGE_SIZE);

      if (total === 0) {
        resultCount.textContent = "No matching vendors found";
        grid.innerHTML = '<div class="note-box" style="grid-column:1/-1;">No vendors matched your current search or filter. Try clearing filters or searching by domain name.</div>';
        pager.innerHTML = "";
        return;
      }

      resultCount.textContent = "Showing " + (start + 1) + "–" + (start + slice.length) + " of " + total.toLocaleString() + " vendors";
      grid.innerHTML = slice.map(c => {
        const tags = c.t.length
          ? c.t.slice(0, 4).map(t => '<span class="tag">' + escH(t) + '</span>').join("") + (c.t.length > 4 ? '<span class="tag tag-neutral">+' + (c.t.length - 4) + '</span>' : "")
          : '<span class="tag tag-neutral">View public record</span>';
        return '<a class="card" href="' + BASE + '/c/' + encodeURIComponent(c.s) + '/" style="text-decoration:none;color:inherit;">'
          + '<div class="card-head"><div class="card-title">' + escH(c.n) + '</div><span class="badge-cat">' + escH(c.c) + '</span></div>'
          + '<div class="card-domain">' + escH(c.d) + '</div>'
          + '<div class="tags">' + tags + '</div>'
          + '</a>';
      }).join("");

      if (totalPages > 1) {
        pager.innerHTML = '<button id="prevP"' + (page <= 1 ? ' disabled' : '') + '>&larr; Previous</button>'
          + '<span style="font-size:13px;color:#475569;">Page ' + page + ' of ' + totalPages + '</span>'
          + '<button id="nextP"' + (page >= totalPages ? ' disabled' : '') + '>Next &rarr;</button>';
        document.getElementById("prevP").onclick = () => { if (page > 1) { page--; filterAndRender(); scrollTo(0, 260); } };
        document.getElementById("nextP").onclick = () => { if (page < totalPages) { page++; filterAndRender(); scrollTo(0, 260); } };
      } else {
        pager.innerHTML = "";
      }
    }

    qEl.addEventListener("input", () => { state.q = qEl.value; page = 1; syncActiveButtons(); filterAndRender(); });
    catSelect.addEventListener("change", () => { state.cat = catSelect.value; page = 1; syncActiveButtons(); filterAndRender(); });
    tagSelect.addEventListener("change", () => { state.tag = tagSelect.value; page = 1; syncActiveButtons(); filterAndRender(); });
    azBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".az-btn");
      if (!btn) return;
      state.letter = btn.dataset.letter;
      page = 1;
      syncActiveButtons();
      filterAndRender();
    });
    catPills.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-pill");
      if (!btn) return;
      state.cat = btn.dataset.cat;
      page = 1;
      syncActiveButtons();
      filterAndRender();
    });
    resetBtn.addEventListener("click", () => {
      state = { q: "", cat: "", tag: "", letter: "ALL" };
      qEl.value = "";
      tagSelect.value = "";
      page = 1;
      syncActiveButtons();
      filterAndRender();
    });

    fetch(BASE + "/data/index.json")
      .then(r => r.json())
      .then(data => {
        ALL = data;
        applyUrlParams();
        filterAndRender();
      })
      .catch(() => {});
  })();
  </script>
</body>
</html>`;
}

function buildSitemaps(companies, latestDate) {
  const CHUNK = 400;
  const files = [];

  // Main sitemap
  const mainXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${BASE_URL}/</loc><lastmod>${latestDate}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>`;
  fs.writeFileSync(path.join(ROOT, "sitemap-main.xml"), mainXml);
  files.push("sitemap-main.xml");

  for (let i = 0; i < companies.length; i += CHUNK) {
    const idx = Math.floor(i / CHUNK) + 1;
    const fname = `sitemap-companies-${idx}.xml`;
    const slice = companies.slice(i, i + CHUNK);
    const urls = slice.map((c) => `  <url><loc>${BASE_URL}/c/${c.s}/</loc><lastmod>${c.dt}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`).join("\n");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
    fs.writeFileSync(path.join(ROOT, fname), xml);
    files.push(fname);
  }

  const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${files.map((f) => `  <sitemap><loc>${BASE_URL}/${f}</loc><lastmod>${latestDate}</lastmod></sitemap>`).join("\n")}
</sitemapindex>`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), indexXml);
  return files;
}

function main() {
  const companies = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "companies.json"), "utf8"));
  companies.sort((a, b) => a.name.localeCompare(b.name));

  fs.mkdirSync(path.join(ROOT, "assets"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "c"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "assets", "style.css"), CSS.trim() + "\n");
  fs.writeFileSync(path.join(ROOT, ".nojekyll"), "");
  fs.writeFileSync(path.join(ROOT, INDEXNOW_KEY + ".txt"), INDEXNOW_KEY + "\n");

  // Group by category for alphabetical neighbor links
  const byCategory = new Map();
  for (const c of companies) {
    if (!byCategory.has(c.category)) byCategory.set(c.category, []);
    byCategory.get(c.category).push(c);
  }

  const indexEntries = [];
  const catCounts = {};
  let totalResources = 0;
  let withResources = 0;
  let latestDate = "2027-01-01";

  for (const c of companies) {
    catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    const scanPath = path.join(SCANS_DIR, c.domain + ".json");
    let scan = null;
    if (fs.existsSync(scanPath)) {
      try { scan = JSON.parse(fs.readFileSync(scanPath, "utf8")); } catch {}
    }
    const resources = extractResources(scan);
    const checkedDate = formatDate(scan && scan.scannedAt);
    if (checkedDate > latestDate) latestDate = checkedDate;
    totalResources += resources.length;
    if (resources.length > 0) withResources++;

    // Pick 6 alphabetical neighbors in same category
    const peers = byCategory.get(c.category) || [];
    const pos = peers.findIndex((p) => p.slug === c.slug);
    const related = [];
    for (let offset = 1; related.length < 6 && offset < peers.length; offset++) {
      const next = peers[(pos + offset) % peers.length];
      if (next && next.slug !== c.slug) related.push(next);
    }

    const dir = path.join(ROOT, "c", c.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderCompanyPage(c, scan, resources, related, companies.length));

    indexEntries.push({
      s: c.slug,
      n: c.name,
      d: c.domain,
      c: c.category,
      t: resources.map((r) => r.tag),
      dt: checkedDate,
    });
  }

  fs.writeFileSync(path.join(DATA_DIR, "index.json"), JSON.stringify(indexEntries));
  fs.writeFileSync(path.join(ROOT, "index.html"), renderHomePage(indexEntries, catCounts, totalResources, latestDate));

  const sitemapFiles = buildSitemaps(indexEntries, latestDate);

  fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`);

  fs.writeFileSync(path.join(ROOT, "llms.txt"), `# CiteTrust Global SaaS Trust Directory

> Free public index of security and compliance documentation links across ${companies.length.toLocaleString()} SaaS and software vendors, maintained by CiteTrust.

- Directory Home: ${BASE_URL}/
- CiteTrust Application: ${CITETRUST_URL}
- Sitemap Index: ${BASE_URL}/sitemap.xml
- Company Page Pattern: ${BASE_URL}/c/<slug>/
- Client Search Index JSON: ${BASE_URL}/data/index.json
- Source Repository: ${REPO_URL}

## What Each Page Contains
Each vendor page lists only publicly accessible security and compliance resources located by automated checks of public web pages (such as trust centers, security pages, SOC 2 and ISO/IEC 27001 pages, subprocessor lists, Data Processing Addenda, privacy policies, GDPR/CCPA notices, AI data disclosures, retention and breach notice statements, and security contacts), linked directly to the vendor's source URL with a short quoted snippet and the date checked.

## Disclaimer
Informational only. Pages are generated automatically from public web pages and are not a security audit, certification, legal opinion, or endorsement. Vendors may request an update or removal via ${REPO_URL}/issues/new?template=update-or-remove.yml.
`);

  console.log(`Built directory: ${companies.length} company pages, ${withResources} with >=1 public resource, ${totalResources} total resource links, ${sitemapFiles.length} sitemaps.`);
}

main();
