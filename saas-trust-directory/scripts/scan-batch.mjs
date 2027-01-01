import fs from "node:fs";
import path from "node:path";
import { scan } from "./scanner/scanner.js";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const SCANS_DIR = path.join(DATA_DIR, "scans");
fs.mkdirSync(SCANS_DIR, { recursive: true });

function parseArgs(argv) {
  const opts = {
    concurrency: 20,
    timeoutMs: 8000,
    delayMs: 300,
    limit: 0,
    rescanOldest: false,
    onlyMissing: true,
    domains: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--concurrency") opts.concurrency = Math.max(1, Number(argv[++i]) || 20);
    else if (a === "--timeout") opts.timeoutMs = Math.max(2000, Number(argv[++i]) || 8000);
    else if (a === "--delay") opts.delayMs = Math.max(100, Number(argv[++i]) || 300);
    else if (a === "--limit") opts.limit = Math.max(0, Number(argv[++i]) || 0);
    else if (a === "--rescan-oldest") { opts.rescanOldest = true; opts.onlyMissing = false; }
    else if (a === "--all") { opts.onlyMissing = false; }
    else if (a === "--domain") opts.domains.push(String(argv[++i] || "").toLowerCase());
  }
  return opts;
}

function sigFingerprint(scanObj) {
  if (!scanObj || !Array.isArray(scanObj.signals)) return "";
  return JSON.stringify(
    scanObj.signals.map((s) => ({
      id: s.id,
      pass: Boolean(s.pass),
      evidence: s.evidence || null,
    }))
  );
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const companies = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "companies.json"), "utf8"));

  let queue = [];
  if (opts.domains.length) {
    const set = new Set(opts.domains);
    queue = companies.filter((c) => set.has(c.domain));
  } else if (opts.onlyMissing) {
    queue = companies.filter((c) => !fs.existsSync(path.join(SCANS_DIR, c.domain + ".json")));
  } else if (opts.rescanOldest) {
    queue = companies.map((c) => {
      const p = path.join(SCANS_DIR, c.domain + ".json");
      let ts = 0;
      if (fs.existsSync(p)) {
        try {
          const d = JSON.parse(fs.readFileSync(p, "utf8"));
          ts = d.scannedAt ? Date.parse(d.scannedAt) || 0 : 0;
        } catch {}
      }
      return { ...c, _ts: ts };
    });
    queue.sort((a, b) => a._ts - b._ts);
  } else {
    queue = [...companies];
  }

  if (opts.limit > 0) queue = queue.slice(0, opts.limit);

  console.log(`Scanning ${queue.length} companies (concurrency=${opts.concurrency}, timeoutMs=${opts.timeoutMs}, delayMs=${opts.delayMs})`);
  const start = Date.now();
  let done = 0;
  let okCount = 0;
  let changedCount = 0;
  let errCount = 0;
  let idx = 0;

  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= queue.length) break;
      const c = queue[i];
      const outPath = path.join(SCANS_DIR, c.domain + ".json");
      let prev = null;
      if (fs.existsSync(outPath)) {
        try { prev = JSON.parse(fs.readFileSync(outPath, "utf8")); } catch {}
      }
      try {
        // Hard per-domain safety cap of 35s so a hanging host never stalls the batch
        const result = await Promise.race([
          scan(c.domain, { delayMs: opts.delayMs, timeoutMs: opts.timeoutMs }),
          new Promise((_, rej) => setTimeout(() => rej(new Error("Domain scan timed out (35s)")), 35000)),
        ]);
        const prevFp = sigFingerprint(prev);
        const newFp = sigFingerprint(result);
        // If rescanning an existing reachable company and the new scan failed transiently, keep prior data
        if (prev && prev.reachable && !result.reachable) {
          // skip overwriting good data with transient failure
        } else if (!prev || prevFp !== newFp || prev.reachable !== result.reachable) {
          fs.writeFileSync(outPath, JSON.stringify(result, null, 2));
          changedCount++;
        }
        if (result.reachable) okCount++;
      } catch (e) {
        errCount++;
        if (!prev) {
          const fallback = {
            tool: "citetrust-trust-scanner",
            version: "0.1.0",
            domain: c.domain,
            reachable: false,
            error: String(e && e.message || e),
            score: 0,
            maxScore: 12,
            signals: [],
            pagesChecked: [],
            notes: ["Automated check timed out or could not reach the host."],
            scannedAt: new Date().toISOString(),
          };
          fs.writeFileSync(outPath, JSON.stringify(fallback, null, 2));
          changedCount++;
        }
      }
      done++;
      if (done % 50 === 0 || done === queue.length) {
        const elapsed = ((Date.now() - start) / 1000).toFixed(1);
        console.log(`Progress: ${done}/${queue.length} | reachable=${okCount} | changed=${changedCount} | errors=${errCount} | ${elapsed}s`);
      }
    }
  }

  const workers = Array.from({ length: Math.min(opts.concurrency, Math.max(1, queue.length)) }, () => worker());
  await Promise.all(workers);
  console.log(`Done in ${((Date.now() - start) / 1000).toFixed(1)}s. reachable=${okCount}, changed=${changedCount}, errors=${errCount}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
