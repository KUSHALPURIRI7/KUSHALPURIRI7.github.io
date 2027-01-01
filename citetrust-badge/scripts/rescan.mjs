// Rescans listed domains with the CiteTrust Trust Scanner and writes
// shields.io endpoint JSON, SVG badges and a full breakdown per domain.
// Usage: node scripts/rescan.mjs [--only a.com,b.com] [--concurrency 24]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scan, normalizeDomain } from "../scanner/src/scanner.js";
import { badgeColor } from "./badge.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const concurrency = Number(opt("--concurrency", 24));
const only = opt("--only", null);
const seed = opt("--seed", null);
const readJSON = (p, fallback = null) => fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback;
const disclaimer = "Self-serve automated check of public web pages. Not an audit, certification or SOC 2 attestation.";

const cfg = readJSON(path.join(root, "domains.json"));
const companies = new Map();
function add(entry, source) {
  const raw = typeof entry === "string" ? entry : entry && (entry.domain || entry.website || entry.url || entry.host);
  if (!raw) return;
  let d;
  try { d = normalizeDomain(raw).host.replace(/^www\./, ""); } catch { return; }
  const c = companies.get(d) || { domain: d, name: d, sources: [] };
  if (typeof entry === "object" && entry.name && (c.name === d || source === "directory")) c.name = entry.name;
  if (!c.sources.includes(source)) c.sources.push(source);
  companies.set(d, c);
}
for (const d of cfg.wellKnown || []) add(d, "well-known");
for (const c of cfg.companies || []) {
  for (const s of c.sources || ["directory"]) add(c, s);
}
// Read-only access to the neighboring published collections picks up additions.
const directory = readJSON(path.join(root, "..", "saas-trust-directory", "data", "companies.json"), []);
for (const c of directory) add(c, "directory");
const trusted = readJSON(path.join(root, "..", "citetrust-trusted-100", "listed.json"), { companies: [] });
for (const c of Array.isArray(trusted) ? trusted : trusted.companies || []) add(c, "trusted-64");

const dataDir = path.join(root, "data");
const badgeDir = path.join(root, "badges");
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(badgeDir, { recursive: true });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const HEX = { brightgreen: "#2ea44f", yellow: "#dfb317", red: "#e05d44", lightgrey: "#6b7280" };
function svgBadge(message, colorName) {
  const label = "CiteTrust Trust Score";
  const lw = Math.round(label.length * 6.6) + 16;
  const mw = Math.round(message.length * 6.6) + 12;
  const w = lw + mw;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="20" role="img" aria-label="' + label + ": " + esc(message) + '">' +
    "<title>" + label + ": " + esc(message) + " (self-serve public-signal check, not an audit or certification)</title>" +
    '<clipPath id="r"><rect width="' + w + '" height="20" rx="3"/></clipPath>' +
    '<g clip-path="url(#r)"><rect width="' + lw + '" height="20" fill="#0b1f3a"/><rect x="' + lw + '" width="' + mw + '" height="20" fill="' + HEX[colorName] + '"/></g>' +
    '<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">' +
    '<text x="' + (lw / 2) + '" y="14">' + label + "</text>" +
    '<text x="' + (lw + mw / 2) + '" y="14" fill="' + (colorName === "yellow" ? "#111" : "#fff") + '">' + esc(message) + "</text></g></svg>\n";
}
const writeJSON = (p, value) => fs.writeFileSync(p, JSON.stringify(value) + "\n");
const previous = readJSON(path.join(dataDir, "index.json"), { domains: [] });
const available = new Map((previous.domains || []).map((d) => [d.domain, d]));
const unavailable = new Map((previous.unavailable || []).map((d) => [d.domain, d]));

function save(d, r) {
  const c = companies.get(d) || { domain: d, name: d, sources: ["well-known"] };
  const meta = { domain: d, name: c.name, source: c.sources.join(", ") };
  if (!r.reachable) {
    const prev = available.get(d);
    if (prev) {
      available.set(d, { ...prev, ...meta, stale: true, lastError: r.error || "unreachable" });
      const detailPath = path.join(dataDir, d + ".detail.json");
      const detail = readJSON(detailPath);
      if (detail) writeJSON(detailPath, { ...detail, stale: true });
      return;
    }
    const scannedAt = r.scannedAt || new Date().toISOString();
    const entry = { ...meta, scannedAt, error: r.error || "The website could not be scanned." };
    unavailable.set(d, entry);
    writeJSON(path.join(dataDir, d + ".json"), { schemaVersion: 1, label: "CiteTrust Trust Score", message: "unavailable", color: "lightgrey", cacheSeconds: 3600 });
    fs.writeFileSync(path.join(badgeDir, d + ".svg"), svgBadge("unavailable", "lightgrey"));
    writeJSON(path.join(dataDir, d + ".detail.json"), { ...entry, reachable: false, score: null, max: 12, signals: [], pagesChecked: [], notes: r.notes || [], disclaimer });
    return;
  }
  const color = badgeColor(r.score, r.maxScore);
  unavailable.delete(d);
  writeJSON(path.join(dataDir, d + ".json"), { schemaVersion: 1, label: "CiteTrust Trust Score", message: r.score + "/" + r.maxScore, color, cacheSeconds: 3600 });
  fs.writeFileSync(path.join(badgeDir, d + ".svg"), svgBadge(r.score + "/" + r.maxScore, color));
  writeJSON(path.join(dataDir, d + ".detail.json"), {
    domain: d, name: c.name, reachable: true, score: r.score, max: r.maxScore, scannedAt: r.scannedAt,
    signals: r.signals.map((s) => ({ id: s.id, label: s.label, pass: s.pass, evidence: s.evidence || null, fix: s.fix })),
    pagesChecked: r.pagesChecked || [], notes: r.notes || [], disclaimer,
  });
  available.set(d, { ...meta, score: r.score, max: r.maxScore, scannedAt: r.scannedAt });
}

let domains = only ? only.split(",").map((s) => s.trim()).filter(Boolean) : [...companies.keys()];
const started = Date.now();
let done = 0;
const total = domains.length;

if (seed) {
  for (const d of domains) {
    const candidates = [];
    const b = readJSON(path.join(seed, "badge-site", "data", d + ".detail.json"));
    if (b) candidates.push({ ...b, reachable: true, maxScore: b.max });
    for (const p of ["saas-trust-directory/data/scans/", "trusted-100/scans/"]) {
      const r = readJSON(path.join(seed, p + d + ".json"));
      if (r) candidates.push(r);
    }
    candidates.sort((a, b) => Number(Boolean(b.reachable)) - Number(Boolean(a.reachable)) ||
      (Date.parse(b.scannedAt || 0) || 0) - (Date.parse(a.scannedAt || 0) || 0));
    save(d, candidates[0] || { reachable: false, error: "No scan available." });
  }
} else {
  if (!only) {
    const age = d => Date.parse((available.get(d) || unavailable.get(d) || {}).scannedAt || 0) || 0;
    domains.sort((a, b) => age(a) - age(b));
  }
  let next = 0;
  async function worker() {
    while (next < domains.length) {
      // Leave time for the workflow to commit completed results.
      if (Date.now() - started > 170 * 60 * 1000) break;
      const d = domains[next++];
      let r;
      let timer;
      try {
        r = await Promise.race([
          scan(d, { delayMs: 300, timeoutMs: 8000 }),
          new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("Scan timed out.")), 45000); }),
        ]);
      } catch (e) { r = { domain: d, reachable: false, error: e.message }; }
      finally { clearTimeout(timer); }
      save(d, r);
      done++;
      if (done % 50 === 0 || done === total || only) console.log(done + "/" + total + " scanned; " + d + ": " + (r.reachable ? r.score + "/" + r.maxScore : "unavailable"));
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
}

for (const map of [available, unavailable]) {
  for (const [d, e] of map) {
    const c = companies.get(d);
    if (c) map.set(d, { ...e, name: c.name, source: c.sources.join(", ") });
  }
}
const results = [...available.values()].sort((a, b) => b.score - a.score || a.domain.localeCompare(b.domain));
const missing = [...unavailable.values()].sort((a, b) => a.domain.localeCompare(b.domain));
writeJSON(path.join(dataDir, "index.json"), {
  generatedAt: new Date().toISOString(),
  scanner: "citetrust-trust-scanner v0.1.0",
  trusted100Included: [...companies.values()].some((c) => c.sources.includes("trusted-64")),
  note: disclaimer,
  domains: results,
  unavailable: missing,
});

const base = "https://kushalpuriri7.github.io/citetrust-badge/";
const entries = [[base, new Date().toISOString()], [base + "verify.html", new Date().toISOString()]]
  .concat(results.map((x) => [base + "verify.html?domain=" + encodeURIComponent(x.domain), x.scannedAt || new Date().toISOString()]));
fs.writeFileSync(path.join(root, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map(([u, date]) => "  <url><loc>" + u.replace(/&/g, "&amp;") + "</loc><lastmod>" + date.slice(0, 10) + "</lastmod></url>").join("\n") + "\n</urlset>\n");
console.log("Wrote " + results.length + " scored domains and " + missing.length + " unavailable domains");
process.exit(0);
