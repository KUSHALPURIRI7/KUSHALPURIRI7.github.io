import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const SCANS_DIR = path.join(DATA_DIR, "scans");
fs.mkdirSync(SCANS_DIR, { recursive: true });

function normDomain(d) {
  if (!d) return "";
  let s = String(d).trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].split("?")[0].split("#")[0].replace(/:\d+$/, "");
  if (!s.includes(".") || !/^[a-z0-9.-]+$/.test(s)) return "";
  return s;
}

function normCategory(seg) {
  const s = String(seg || "").trim();
  const map = {
    "Dev Tools": "Dev Tools",
    "Developer Tools": "Dev Tools",
    "Cloud & Infra": "Cloud & Infra",
    "Security": "Security",
    "Data / AI": "Data & AI",
    "Data & AI": "Data & AI",
    "AI": "Data & AI",
    "Collaboration": "Collaboration",
    "Productivity": "Collaboration",
    "CRM & Sales": "CRM & Sales",
    "Martech": "Marketing",
    "Marketing": "Marketing",
    "HR": "HR & Payroll",
    "HR & Payroll": "HR & Payroll",
    "Support & CX": "Support & CX",
    "Fintech": "Fintech",
    "Fintech Infra": "Fintech",
    "Legal & Compliance": "Legal & Compliance",
    "B2B SaaS": "B2B SaaS",
    "SaaS": "B2B SaaS",
    "Healthtech": "Healthtech",
    "Edtech": "Edtech",
  };
  return map[s] || "B2B SaaS";
}

function makeSlug(name, domain, used) {
  let base = String(name || domain)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!base) base = domain.replace(/[^a-z0-9]+/g, "-");
  let slug = base;
  let i = 2;
  while (used.has(slug)) {
    slug = base + "-" + i++;
  }
  used.add(slug);
  return slug;
}

// Excluded domains (non-SaaS or explicitly excluded)
const EXCLUDE_DOMAINS = new Set([
  "render.com",
  "ycombinator.com",
]);

// Curated global & public SaaS vendors frequently assessed by security teams
const FAMOUS_SAAS = [
  // CRM & Sales
  ["Salesforce", "salesforce.com", "CRM & Sales", "United States"],
  ["HubSpot", "hubspot.com", "CRM & Sales", "United States"],
  ["Gong", "gong.io", "CRM & Sales", "United States"],
  ["Clari", "clari.com", "CRM & Sales", "United States"],
  ["Outreach", "outreach.io", "CRM & Sales", "United States"],
  ["Salesloft", "salesloft.com", "CRM & Sales", "United States"],
  ["Pipedrive", "pipedrive.com", "CRM & Sales", "Estonia"],
  ["Zoho", "zoho.com", "CRM & Sales", "India"],
  ["Apollo.io", "apollo.io", "CRM & Sales", "United States"],
  ["ZoomInfo", "zoominfo.com", "CRM & Sales", "United States"],
  ["Highspot", "highspot.com", "CRM & Sales", "United States"],
  ["Seismic", "seismic.com", "CRM & Sales", "United States"],
  ["DocuSign", "docusign.com", "CRM & Sales", "United States"],
  ["PandaDoc", "pandadoc.com", "CRM & Sales", "United States"],
  ["Ironclad", "ironcladapp.com", "Legal & Compliance", "United States"],
  ["Contractbook", "contractbook.com", "Legal & Compliance", "Denmark"],
  ["LinkSquares", "linksquares.com", "Legal & Compliance", "United States"],
  // Collaboration & Productivity
  ["Slack", "slack.com", "Collaboration", "United States"],
  ["Notion", "notion.so", "Collaboration", "United States"],
  ["Zoom", "zoom.us", "Collaboration", "United States"],
  ["Atlassian", "atlassian.com", "Collaboration", "Australia"],
  ["Figma", "figma.com", "Collaboration", "United States"],
  ["Miro", "miro.com", "Collaboration", "Netherlands"],
  ["Canva", "canva.com", "Collaboration", "Australia"],
  ["Asana", "asana.com", "Collaboration", "United States"],
  ["monday.com", "monday.com", "Collaboration", "Israel"],
  ["ClickUp", "clickup.com", "Collaboration", "United States"],
  ["Airtable", "airtable.com", "Collaboration", "United States"],
  ["Smartsheet", "smartsheet.com", "Collaboration", "United States"],
  ["Box", "box.com", "Collaboration", "United States"],
  ["Dropbox", "dropbox.com", "Collaboration", "United States"],
  ["Coda", "coda.io", "Collaboration", "United States"],
  ["Loom", "loom.com", "Collaboration", "United States"],
  ["Calendly", "calendly.com", "Collaboration", "United States"],
  ["Mural", "mural.co", "Collaboration", "United States"],
  ["Lucid", "lucid.co", "Collaboration", "United States"],
  ["Wrike", "wrike.com", "Collaboration", "United States"],
  ["Basecamp", "basecamp.com", "Collaboration", "United States"],
  ["Webflow", "webflow.com", "Collaboration", "United States"],
  ["Framer", "framer.com", "Collaboration", "Netherlands"],
  ["Typeform", "typeform.com", "Collaboration", "Spain"],
  ["SurveyMonkey", "surveymonkey.com", "Collaboration", "United States"],
  // Dev Tools & Cloud Infra
  ["GitHub", "github.com", "Dev Tools", "United States"],
  ["GitLab", "gitlab.com", "Dev Tools", "United States"],
  ["Cloudflare", "cloudflare.com", "Cloud & Infra", "United States"],
  ["Datadog", "datadoghq.com", "Cloud & Infra", "United States"],
  ["New Relic", "newrelic.com", "Cloud & Infra", "United States"],
  ["Dynatrace", "dynatrace.com", "Cloud & Infra", "United States"],
  ["PagerDuty", "pagerduty.com", "Dev Tools", "United States"],
  ["Sentry", "sentry.io", "Dev Tools", "United States"],
  ["Postman", "postman.com", "Dev Tools", "United States"],
  ["Twilio", "twilio.com", "Dev Tools", "United States"],
  ["MongoDB", "mongodb.com", "Cloud & Infra", "United States"],
  ["Elastic", "elastic.co", "Cloud & Infra", "Netherlands"],
  ["DigitalOcean", "digitalocean.com", "Cloud & Infra", "United States"],
  ["HashiCorp", "hashicorp.com", "Cloud & Infra", "United States"],
  ["Docker", "docker.com", "Dev Tools", "United States"],
  ["LaunchDarkly", "launchdarkly.com", "Dev Tools", "United States"],
  ["Grafana Labs", "grafana.com", "Cloud & Infra", "United States"],
  ["Fastly", "fastly.com", "Cloud & Infra", "United States"],
  ["Akamai", "akamai.com", "Cloud & Infra", "United States"],
  ["JFrog", "jfrog.com", "Dev Tools", "Israel"],
  ["JetBrains", "jetbrains.com", "Dev Tools", "Czech Republic"],
  ["Sourcegraph", "sourcegraph.com", "Dev Tools", "United States"],
  ["Buildkite", "buildkite.com", "Dev Tools", "Australia"],
  ["Harness", "harness.io", "Dev Tools", "United States"],
  ["Honeycomb", "honeycomb.io", "Cloud & Infra", "United States"],
  ["Chronosphere", "chronosphere.io", "Cloud & Infra", "United States"],
  ["Cockroach Labs", "cockroachlabs.com", "Cloud & Infra", "United States"],
  ["PlanetScale", "planetscale.com", "Cloud & Infra", "United States"],
  ["Neon", "neon.tech", "Cloud & Infra", "United States"],
  ["Fly.io", "fly.io", "Cloud & Infra", "United States"],
  ["Railway", "railway.app", "Cloud & Infra", "United States"],
  ["Redis", "redis.io", "Cloud & Infra", "United States"],
  ["Confluent", "confluent.io", "Cloud & Infra", "United States"],
  ["Algolia", "algolia.com", "Dev Tools", "France"],
  ["BrowserStack", "browserstack.com", "Dev Tools", "India"],
  ["Sauce Labs", "saucelabs.com", "Dev Tools", "United States"],
  ["Retool", "retool.com", "Dev Tools", "United States"],
  ["Zapier", "zapier.com", "Dev Tools", "United States"],
  ["Workato", "workato.com", "Dev Tools", "United States"],
  ["Make", "make.com", "Dev Tools", "Czech Republic"],
  ["n8n", "n8n.io", "Dev Tools", "Germany"],
  // Data & AI
  ["Snowflake", "snowflake.com", "Data & AI", "United States"],
  ["Databricks", "databricks.com", "Data & AI", "United States"],
  ["OpenAI", "openai.com", "Data & AI", "United States"],
  ["Anthropic", "anthropic.com", "Data & AI", "United States"],
  ["Cohere", "cohere.com", "Data & AI", "Canada"],
  ["Hugging Face", "huggingface.co", "Data & AI", "United States"],
  ["Scale AI", "scale.com", "Data & AI", "United States"],
  ["Perplexity", "perplexity.ai", "Data & AI", "United States"],
  ["Airbyte", "airbyte.com", "Data & AI", "United States"],
  ["Looker", "looker.com", "Data & AI", "United States"],
  ["Sigma Computing", "sigmacomputing.com", "Data & AI", "United States"],
  ["Hex", "hex.tech", "Data & AI", "United States"],
  ["Monte Carlo", "montecarlodata.com", "Data & AI", "United States"],
  ["Collibra", "collibra.com", "Data & AI", "Belgium"],
  ["Alation", "alation.com", "Data & AI", "United States"],
  ["Starburst", "starburst.io", "Data & AI", "United States"],
  ["ClickHouse", "clickhouse.com", "Data & AI", "United States"],
  ["Mixpanel", "mixpanel.com", "Data & AI", "United States"],
  ["PostHog", "posthog.com", "Data & AI", "United States"],
  ["Heap", "heap.io", "Data & AI", "United States"],
  ["FullStory", "fullstory.com", "Data & AI", "United States"],
  ["Pendo", "pendo.io", "Data & AI", "United States"],
  // Security & Compliance
  ["Okta", "okta.com", "Security", "United States"],
  ["CrowdStrike", "crowdstrike.com", "Security", "United States"],
  ["Splunk", "splunk.com", "Security", "United States"],
  ["Zscaler", "zscaler.com", "Security", "United States"],
  ["Palo Alto Networks", "paloaltonetworks.com", "Security", "United States"],
  ["SentinelOne", "sentinelone.com", "Security", "United States"],
  ["Snyk", "snyk.io", "Security", "United Kingdom"],
  ["Wiz", "wiz.io", "Security", "United States"],
  ["Drata", "drata.com", "Security", "United States"],
  ["Vanta", "vanta.com", "Security", "United States"],
  ["Secureframe", "secureframe.com", "Security", "United States"],
  ["Sprinto", "sprinto.com", "Security", "India"],
  ["OneTrust", "onetrust.com", "Security", "United States"],
  ["1Password", "1password.com", "Security", "Canada"],
  ["Bitwarden", "bitwarden.com", "Security", "United States"],
  ["Auth0", "auth0.com", "Security", "United States"],
  ["CyberArk", "cyberark.com", "Security", "Israel"],
  ["Rapid7", "rapid7.com", "Security", "United States"],
  ["Tenable", "tenable.com", "Security", "United States"],
  ["Qualys", "qualys.com", "Security", "United States"],
  ["Cloudflare Zero Trust", "lacework.com", "Security", "United States"],
  ["HackerOne", "hackerone.com", "Security", "United States"],
  ["Bugcrowd", "bugcrowd.com", "Security", "United States"],
  ["Checkmarx", "checkmarx.com", "Security", "Israel"],
  ["Veracode", "veracode.com", "Security", "United States"],
  ["Abnormal Security", "abnormalsecurity.com", "Security", "United States"],
  ["Proofpoint", "proofpoint.com", "Security", "United States"],
  ["Mimecast", "mimecast.com", "Security", "United Kingdom"],
  ["Tanium", "tanium.com", "Security", "United States"],
  ["Kandji", "kandji.io", "Security", "United States"],
  ["Jamf", "jamf.com", "Security", "United States"],
  ["JumpCloud", "jumpcloud.com", "Security", "United States"],
  ["Duo Security", "duo.com", "Security", "United States"],
  ["Cato Networks", "catonetworks.com", "Security", "Israel"],
  ["Netskope", "netskope.com", "Security", "United States"],
  ["SafeBase", "safebase.io", "Security", "United States"],
  ["Conveyor", "conveyor.com", "Security", "United States"],
  ["Whistic", "whistic.com", "Security", "United States"],
  ["CiteTrust", "citetrust-app.cloud.run", "Security", "Global"],
  // HR & Payroll
  ["Workday", "workday.com", "HR & Payroll", "United States"],
  ["Gusto", "gusto.com", "HR & Payroll", "United States"],
  ["Rippling", "rippling.com", "HR & Payroll", "United States"],
  ["Deel", "deel.com", "HR & Payroll", "United States"],
  ["Remote", "remote.com", "HR & Payroll", "United States"],
  ["BambooHR", "bamboohr.com", "HR & Payroll", "United States"],
  ["ADP", "adp.com", "HR & Payroll", "United States"],
  ["HiBob", "hibob.com", "HR & Payroll", "Israel"],
  ["Personio", "personio.com", "HR & Payroll", "Germany"],
  ["Culture Amp", "cultureamp.com", "HR & Payroll", "Australia"],
  ["Lever", "lever.co", "HR & Payroll", "United States"],
  ["iCIMS", "icims.com", "HR & Payroll", "United States"],
  ["SmartRecruiters", "smartrecruiters.com", "HR & Payroll", "United States"],
  ["Checkr", "checkr.com", "HR & Payroll", "United States"],
  ["Carta", "carta.com", "HR & Payroll", "United States"],
  ["Oyster", "oysterhr.com", "HR & Payroll", "United States"],
  // Support & CX
  ["Zendesk", "zendesk.com", "Support & CX", "United States"],
  ["Intercom", "intercom.com", "Support & CX", "United States"],
  ["ServiceNow", "servicenow.com", "Support & CX", "United States"],
  ["Freshworks", "freshworks.com", "Support & CX", "United States"],
  ["Front", "front.com", "Support & CX", "United States"],
  ["Help Scout", "helpscout.com", "Support & CX", "United States"],
  ["Gorgias", "gorgias.com", "Support & CX", "United States"],
  ["Kustomer", "kustomer.com", "Support & CX", "United States"],
  ["Ada", "ada.cx", "Support & CX", "Canada"],
  ["Qualtrics", "qualtrics.com", "Support & CX", "United States"],
  ["Medallia", "medallia.com", "Support & CX", "United States"],
  ["Gainsight", "gainsight.com", "Support & CX", "United States"],
  // Marketing
  ["Mailchimp", "mailchimp.com", "Marketing", "United States"],
  ["Klaviyo", "klaviyo.com", "Marketing", "United States"],
  ["ActiveCampaign", "activecampaign.com", "Marketing", "United States"],
  ["Marketo", "marketo.com", "Marketing", "United States"],
  ["SendGrid", "sendgrid.com", "Marketing", "United States"],
  ["Sprout Social", "sproutsocial.com", "Marketing", "United States"],
  ["Hootsuite", "hootsuite.com", "Marketing", "Canada"],
  ["Semrush", "semrush.com", "Marketing", "United States"],
  ["Ahrefs", "ahrefs.com", "Marketing", "Singapore"],
  ["Contentful", "contentful.com", "Marketing", "Germany"],
  ["Sanity", "sanity.io", "Marketing", "Norway"],
  ["Optimizely", "optimizely.com", "Marketing", "United States"],
  ["6sense", "6sense.com", "Marketing", "United States"],
  ["Demandbase", "demandbase.com", "Marketing", "United States"],
  ["Drift", "drift.com", "Marketing", "United States"],
  // Fintech & Enterprise SaaS
  ["Stripe", "stripe.com", "Fintech", "United States"],
  ["Shopify", "shopify.com", "B2B SaaS", "Canada"],
  ["Bill.com", "bill.com", "Fintech", "United States"],
  ["Coupa", "coupa.com", "Fintech", "United States"],
  ["Navan", "navan.com", "Fintech", "United States"],
  ["Ramp", "ramp.com", "Fintech", "United States"],
  ["Mercury", "mercury.com", "Fintech", "United States"],
  ["Tipalti", "tipalti.com", "Fintech", "United States"],
  ["Chargebee", "chargebee.com", "Fintech", "United States"],
  ["Zuora", "zuora.com", "Fintech", "United States"],
  ["Recurly", "recurly.com", "Fintech", "United States"],
  ["Paddle", "paddle.com", "Fintech", "United Kingdom"],
  ["Adyen", "adyen.com", "Fintech", "Netherlands"],
  ["Wise", "wise.com", "Fintech", "United Kingdom"],
  ["Xero", "xero.com", "Fintech", "New Zealand"],
  ["Intuit", "intuit.com", "Fintech", "United States"],
  ["Anaplan", "anaplan.com", "Fintech", "United States"],
  ["BlackLine", "blackline.com", "Fintech", "United States"],
  ["Veeva Systems", "veeva.com", "Healthtech", "United States"],
  ["Procore", "procore.com", "B2B SaaS", "United States"],
  ["Toast", "pos.toasttab.com", "B2B SaaS", "United States"],
  ["Samsara", "samsara.com", "B2B SaaS", "United States"],
  ["UiPath", "uipath.com", "B2B SaaS", "United States"],
  ["Appian", "appian.com", "B2B SaaS", "United States"],
  ["Pegasystems", "pega.com", "B2B SaaS", "United States"],
  ["Adobe", "adobe.com", "Collaboration", "United States"],
  ["Autodesk", "autodesk.com", "B2B SaaS", "United States"],
  ["Unity", "unity.com", "Dev Tools", "United States"],
  ["Twilio Segment", "segment.com", "Data & AI", "United States"],
  ["Coursera", "coursera.org", "Edtech", "United States"],
];

const byDomain = new Map();

function addCompany(name, domain, category, country, priority = 3) {
  const d = normDomain(domain);
  if (!d || EXCLUDE_DOMAINS.has(d)) return;
  if (d.includes("render.com")) return;
  const existing = byDomain.get(d);
  if (!existing || priority < existing.priority) {
    byDomain.set(d, {
      name: String(name || d).trim(),
      domain: d,
      category: normCategory(category),
      country: String(country || "").trim(),
      priority,
    });
  }
}

// 1. Famous SaaS (priority 1)
for (const [name, domain, cat, country] of FAMOUS_SAAS) {
  if (name === "Cloudflare Zero Trust") addCompany("Lacework", domain, cat, country, 1);
  else addCompany(name, domain, cat, country, 1);
}

// 2. Global Trust Report (priority 2)
const gtr = JSON.parse(fs.readFileSync("/workspace/citetrust/global-trust-report/companies.json", "utf8"));
for (const c of gtr) {
  addCompany(c.name, c.domain, c.segment, c.country, 2);
}

// 3. Trusted 100 candidates (priority 3) — exclude D2C and Consumer Apps
const SKIP_SEGMENTS = new Set(["D2C", "Consumer Apps"]);
const t100 = JSON.parse(fs.readFileSync("/workspace/citetrust/trusted-100/candidates.json", "utf8"));
for (const c of t100) {
  if (SKIP_SEGMENTS.has(c.segment)) continue;
  addCompany(c.name, c.domain, c.segment, c.country, 3);
}

// 4. Target accounts CSV (priority 4)
const csv = fs.readFileSync("/workspace/citetrust/target-accounts/target-accounts.csv", "utf8").split(/\r?\n/).slice(1);
for (const line of csv) {
  if (!line.trim()) continue;
  const m = line.match(/^([^,]*),("([^"]*)"|[^,]*),("([^"]*)"|[^,]*),("([^"]*)"|[^,]*),("([^"]*)"|[^,]*)/);
  if (!m) continue;
  const name = (m[3] || m[2] || "").trim();
  const site = (m[5] || m[4] || "").trim();
  const country = (m[7] || m[6] || "").trim();
  const seg = (m[9] || m[8] || "").trim();
  if (SKIP_SEGMENTS.has(seg)) continue;
  addCompany(name, site, seg, country, 4);
}

// Import existing fresh scans from trusted-100/scans (read-only)
const t100ScanDir = "/workspace/citetrust/trusted-100/scans";
const existingScans = new Set();
for (const f of fs.readdirSync(t100ScanDir)) {
  if (!f.endsWith(".json")) continue;
  const dom = f.replace(/\.json$/, "").toLowerCase();
  if (byDomain.has(dom)) {
    const dest = path.join(SCANS_DIR, dom + ".json");
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(path.join(t100ScanDir, f), dest);
    }
    existingScans.add(dom);
  }
}

// Keep all Priority 1 + Priority 2 + already-scanned + enough Priority 3/4 to reach 1,150 companies
const all = [...byDomain.values()];
all.sort((a, b) => {
  const aScanned = existingScans.has(a.domain) ? 0 : 1;
  const bScanned = existingScans.has(b.domain) ? 0 : 1;
  if (a.priority !== b.priority) return a.priority - b.priority;
  if (aScanned !== bScanned) return aScanned - bScanned;
  return a.name.localeCompare(b.name);
});

const selected = all.slice(0, 1150);
const usedSlugs = new Set();
const companies = selected.map((c) => ({
  slug: makeSlug(c.name, c.domain, usedSlugs),
  name: c.name,
  domain: c.domain,
  category: c.category,
  country: c.country,
}));
companies.sort((a, b) => a.name.localeCompare(b.name));

fs.writeFileSync(path.join(DATA_DIR, "companies.json"), JSON.stringify(companies, null, 2));

const haveScan = companies.filter((c) => fs.existsSync(path.join(SCANS_DIR, c.domain + ".json"))).length;
const needScan = companies.length - haveScan;
const cats = {};
for (const c of companies) cats[c.category] = (cats[c.category] || 0) + 1;

console.log("Total candidate pool:", all.length);
console.log("Selected companies:", companies.length);
console.log("Already scanned (reused from trusted-100):", haveScan);
console.log("Need fresh scan:", needScan);
console.log("Categories:", cats);
