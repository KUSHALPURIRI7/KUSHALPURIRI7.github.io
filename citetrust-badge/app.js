const SITE = "https://kushalpuriri7.github.io/citetrust-badge/";
const SCANNER_REPO = "https://github.com/KUSHALPURIRI7/citetrust-trust-scanner";
const ACTION_REPO = "https://github.com/KUSHALPURIRI7/citetrust-trust-action";
const PAGE_SIZE = 25;

function normalize(input) {
  let s = String(input || "").trim().toLowerCase();
  if (!s) return null;
  if (!/^https?:\/\//.test(s)) s = "https://" + s;
  try {
    const h = new URL(s).hostname.replace(/^www\./, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) ? h : null;
  } catch { return null; }
}
function color(score) { return score >= 9 ? "brightgreen" : score >= 6 ? "yellow" : "red"; }
function grade(score) { return score >= 11 ? "Excellent" : score >= 9 ? "Strong" : score >= 6 ? "Moderate" : score >= 3 ? "Weak" : "Very weak"; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function verifyLink(d) { return SITE + "verify.html?domain=" + encodeURIComponent(d); }
function staticImg(score, max) { return "https://img.shields.io/badge/" + encodeURIComponent("CiteTrust Trust Score") + "-" + score + "%2F" + max + "-" + color(score); }
function endpointImg(d) { return "https://img.shields.io/endpoint?url=" + encodeURIComponent(SITE + "data/" + d + ".json"); }
async function loadIndex() {
  const res = await fetch("data/index.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("Stored scores could not be loaded. Please try again.");
  return res.json();
}
function snippets(d, score, max) {
  const link = verifyLink(d);
  const live = SITE + "badges/" + d + ".svg";
  const fixed = staticImg(score, max);
  const alt = "CiteTrust Trust Score " + score + "/" + max;
  return [
    ["Markdown (live badge, updates with the weekly rescan)", "[![" + alt + "](" + live + ")](" + link + ")"],
    ["HTML (live badge)", '<a href="' + link + '"><img src="' + live + '" alt="' + alt + '"></a>'],
    ["Markdown (fixed badge with this score)", "[![" + alt + "](" + fixed + ")](" + link + ")"],
    ["HTML (fixed badge)", '<a href="' + link + '"><img src="' + fixed + '" alt="' + alt + '"></a>'],
    ["Markdown (shields.io live badge)", "[![" + alt + "](" + endpointImg(d) + ")](" + link + ")"],
  ];
}
function renderFound(box, entry) {
  const d = entry.domain;
  const alt = "CiteTrust Trust Score " + entry.score + "/" + entry.max;
  const parts = snippets(d, entry.score, entry.max).map(([label, code], i) =>
    '<div class="snip"><label for="s' + i + '">' + esc(label) + '<button class="copy" type="button" data-target="s' + i + '">Copy</button></label><pre id="s' + i + '">' + esc(code) + "</pre></div>").join("");
  box.innerHTML = '<div class="preview"><a href="' + esc(verifyLink(d)) + '"><img class="big" src="' + esc(SITE + "badges/" + d + ".svg") + '" alt="' + esc(alt) + '"></a>' +
    '<div><div class="score">' + entry.score + '<small>/' + entry.max + '</small></div><div><strong>' + esc(d) + '</strong> · ' + grade(entry.score) + '</div></div>' +
    '<div style="margin-left:auto"><a class="btn alt" href="' + esc("verify.html?domain=" + encodeURIComponent(d)) + '">View verification page</a></div></div>' +
    '<p class="sub" style="margin:14px 0 0">Last scanned ' + esc((entry.scannedAt || "").slice(0, 10)) + ' (UTC). ' +
    (entry.stale ? 'The latest rescan could not reach this website, so the previous stored score is shown. ' : '') +
    'Self-serve automated check of public web pages. Not an audit, certification or SOC 2 attestation.</p>' + parts;
  box.classList.add("show");
  box.querySelectorAll(".copy").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.getElementById(b.dataset.target).textContent); b.textContent = "Copied"; setTimeout(() => b.textContent = "Copy", 1500); }
    catch { b.textContent = "Select and copy"; }
  }));
}
function actionSnippet(d) {
  return '<div class="steps" style="margin-top:14px"><div class="card"><b>In your terminal</b><pre>npx github:KUSHALPURIRI7/citetrust-trust-scanner ' + esc(d) + '</pre></div>' +
    '<div class="card"><b>In GitHub Actions</b><pre>- uses: KUSHALPURIRI7/citetrust-trust-action@v1\n  with:\n    domain: ' + esc(d) + '</pre><p>The job summary includes a badge snippet for your README.</p></div></div>' +
    '<p><a href="' + SCANNER_REPO + '">Trust Scanner</a> · <a href="' + ACTION_REPO + '">Trust Score Action</a></p>';
}
function renderMissing(box, d, unavailable) {
  box.innerHTML = '<div class="notice bad"><strong>' +
    (unavailable ? 'No score is available for ' + esc(d) + '.' : 'No stored score for ' + esc(d) + ' yet.') +
    '</strong> ' + (unavailable ? 'The scanner could not reach this website. This does not mean the company has no public trust information. ' : '') +
    'This page shows scores stored by the weekly rescan, because browsers cannot scan other websites directly. You can check ' + esc(d) + ' yourself:</div>' + actionSnippet(d);
  box.classList.add("show");
}
async function initIndex() {
  const form = document.getElementById("form");
  if (!form) return;
  const box = document.getElementById("result");
  let index;
  try { index = await loadIndex(); }
  catch { box.innerHTML = '<div class="notice bad">Stored scores could not be loaded. Reload the page to try again.</div>'; box.classList.add("show"); return; }
  const byDomain = new Map(index.domains.map(e => [e.domain, e]));
  const missing = new Map((index.unavailable || []).map(e => [e.domain, e]));
  const chips = document.getElementById("chips");
  ["stripe.com", "github.com", "notion.so", "figma.com", "linear.app"].filter(d => byDomain.has(d)).forEach(d => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = d;
    b.addEventListener("click", () => { document.getElementById("domain").value = d; form.requestSubmit(); });
    chips.appendChild(b);
  });
  const run = raw => {
    const d = normalize(raw);
    if (!d) { box.innerHTML = '<div class="notice bad">Please enter a valid domain, for example yourcompany.com.</div>'; box.classList.add("show"); return; }
    const entry = byDomain.get(d);
    if (entry) renderFound(box, entry); else renderMissing(box, d, missing.has(d));
    const u = new URL(location.href); u.searchParams.set("domain", d); history.replaceState(null, "", u);
  };
  form.addEventListener("submit", e => { e.preventDefault(); run(document.getElementById("domain").value); });
  const q = new URLSearchParams(location.search).get("domain");
  if (q) { document.getElementById("domain").value = q; run(q); }

  const tbody = document.querySelector("#scores-table tbody");
  const rows = [...index.domains].sort((a, b) => b.score - a.score || a.domain.localeCompare(b.domain));
  const search = document.getElementById("score-search");
  const previous = document.getElementById("previous-page");
  const next = document.getElementById("next-page");
  let page = 0;
  function renderTable() {
    const term = search.value.trim().toLowerCase();
    const filtered = rows.filter(e => (e.domain + " " + (e.name || "")).toLowerCase().includes(term));
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    page = Math.min(page, pages - 1);
    tbody.innerHTML = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(e =>
      '<tr><td><strong>' + esc(e.name || e.domain) + '</strong><br><span class="sub">' + esc(e.domain) + '</span></td><td><img src="badges/' + esc(e.domain) + '.svg" alt="CiteTrust Trust Score ' + e.score + "/" + e.max + '" loading="lazy"></td><td>' + e.score + "/" + e.max + '</td><td>' + esc((e.scannedAt || "").slice(0, 10)) + '</td><td><a href="verify.html?domain=' + encodeURIComponent(e.domain) + '">Verify</a></td></tr>').join("") ||
      '<tr><td colspan="5">No stored score matches this search.</td></tr>';
    previous.disabled = page === 0;
    next.disabled = page >= pages - 1;
    document.getElementById("page-status").textContent = filtered.length + " matching domains · Page " + (page + 1) + " of " + pages;
  }
  search.addEventListener("input", () => { page = 0; renderTable(); });
  previous.addEventListener("click", () => { page--; renderTable(); });
  next.addEventListener("click", () => { page++; renderTable(); });
  renderTable();
  document.getElementById("scores-sub").textContent = rows.length + " domains have stored scores, including companies in the Global SaaS Trust Directory and CiteTrust Trusted 64. " +
    missing.size + " listed domains could not be scanned and have no score. Last updated " + (index.generatedAt || "").slice(0, 10) +
    " (UTC). A scheduled workflow rescans weekly. Scores describe public signals only.";
}
async function initVerify() {
  const root = document.getElementById("verify");
  if (!root) return;
  const raw = new URLSearchParams(location.search).get("domain");
  if (!raw) return;
  const d = normalize(raw);
  if (!d) { root.innerHTML = '<div class="notice bad">That doesn\'t look like a valid domain.</div>'; return; }
  let detail = null;
  try { const r = await fetch("data/" + encodeURIComponent(d) + ".detail.json", { cache: "no-cache" }); if (r.ok) detail = await r.json(); } catch {}
  if (!detail || detail.reachable === false) {
    root.innerHTML = '<div class="card"><h2 style="margin-top:0">' + esc(d) + '</h2><div class="notice bad"><strong>' +
      (detail ? 'No score is available because the scanner could not reach this website.' : 'No stored CiteTrust Trust Score for this domain.') +
      '</strong> Scores on this site come from a weekly automated rescan of listed domains. To score ' + esc(d) + ' now, run <code>npx github:KUSHALPURIRI7/citetrust-trust-scanner ' + esc(d) + '</code> or use the <a href="' + ACTION_REPO + '">CiteTrust Trust Score Action</a>.</div><p><a href="./">Back to the badge generator</a></p></div>';
    return;
  }
  const rows = detail.signals.map(s => '<tr><td class="' + (s.pass ? "pass" : "gap") + '">' + (s.pass ? "Pass" : "Gap") + '</td><td><strong>' + esc(s.label) + '</strong></td><td>' +
    (s.pass && s.evidence ? '<a href="' + esc(s.evidence) + '" rel="nofollow noopener" target="_blank">evidence</a>' : esc(s.fix)) + '</td></tr>').join("");
  const alt = "CiteTrust Trust Score " + detail.score + "/" + detail.max;
  root.innerHTML = '<div class="card"><p class="sub" style="margin:0">Verification for</p><h2 style="margin-top:4px">' + esc(d) + '</h2>' +
    '<div class="preview"><img class="big" src="' + esc(SITE + "badges/" + d + ".svg") + '" alt="' + esc(alt) + '"><div><div class="score">' + detail.score + '<small>/' + detail.max + '</small></div><div>' + grade(detail.score) + '</div></div></div>' +
    '<p>Scanned ' + esc((detail.scannedAt || "").replace("T", " ").slice(0, 16)) + ' UTC by the open-source <a href="' + SCANNER_REPO + '">CiteTrust Trust Scanner</a>. ' +
    (detail.stale ? 'The latest rescan could not reach this website, so this previous stored result is shown. ' : 'Listed domains are rescanned weekly. ') + '</p>' +
    '<div style="overflow:auto"><table><thead><tr><th>Result</th><th>Check</th><th>Evidence or fix</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="notice"><strong>Self-serve public-signal check.</strong> Automated check of public web pages only. This score was not requested or approved by ' + esc(d) + ' unless they display the badge themselves. It is not a SOC 2 attestation, ISO certification or security audit.</div>' +
    '<p style="margin-top:16px"><a class="btn alt" style="text-decoration:none;display:inline-block" href="./?domain=' + encodeURIComponent(d) + '#generate">Get the badge snippets</a></p></div>';
  document.title = d + ": " + alt + " | CiteTrust Verified";
}
initIndex();
initVerify();
