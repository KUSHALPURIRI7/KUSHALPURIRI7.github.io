
import json, os, html, shutil
from PIL import Image, ImageDraw, ImageFont

BASE = "/workspace/citetrust/trusted-100"
OUT = BASE + "/repo"
SITE = "https://kushalpuriri7.github.io/citetrust-trusted-100"
APP = "https://citetrust-app.cloud.run"
SCANNER = "https://github.com/KUSHALPURIRI7/citetrust-trust-scanner"
KIT = "https://github.com/KUSHALPURIRI7/trust-center-kit"
ISSUES = "https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io/issues/new?template=trusted-64-correction-or-removal.yml"
REPO = "https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io/tree/main/citetrust-trusted-100"

rows = json.load(open(BASE + "/rescored.json"))
cands = {c["domain"]: c for c in json.load(open(BASE + "/candidates.json"))}
listed = [r for r in rows if r["fin"] >= 11 and not r["excluded"]]
for r in listed:
    r["domain"] = r["d"]
    r["scan"] = json.load(open(BASE + "/scans/" + r["domain"] + ".json"))
    r["tier"] = "Platinum" if r["fin"] == 12 else "Gold"
    r["slug"] = r["domain"]
    c = cands.get(r["domain"], {})
    r["country"] = c.get("country") or "Not stated"
    if r["country"] in ("Remote", "Unknown"): r["country"] = "Remote / not stated"
    r["segment"] = c.get("segment") or "SaaS"
listed.sort(key=lambda r: (0 if r["tier"] == "Platinum" else 1, r["name"].lower()))
N = len(listed)
TITLE = "CiteTrust Trusted %d (2027)" % N
NP = sum(1 for r in listed if r["tier"] == "Platinum")
NG = N - NP
assert N < 100

SIGNALS = [
 ("trust_center_or_security_page", "Trust center or security page", "A public trust center, security or trust page."),
 ("soc2_claim", "SOC 2 claim", "The company publicly states a SOC 2 report or attestation."),
 ("iso27001_claim", "ISO/IEC 27001 claim", "The company publicly states ISO/IEC 27001 certification."),
 ("subprocessor_list", "Subprocessor list", "A public list of subprocessors."),
 ("dpa_available", "Data Processing Addendum", "A DPA is offered or linked publicly."),
 ("gdpr_mention", "GDPR mention", "Public pages explain handling of personal data under the GDPR."),
 ("ccpa_cpra_mention", "CCPA/CPRA mention", "Public pages address California privacy rights (CCPA/CPRA)."),
 ("ai_data_disclosure", "AI data-use disclosure", "Public pages say something about customer data and AI or model training."),
 ("data_retention_stated", "Data retention stated", "Public pages explain how long data is kept."),
 ("breach_notification", "Breach notification", "Public pages describe notifying customers or authorities of a breach."),
 ("security_contact_or_vdp", "Security contact or disclosure program", "A security.txt, security contact or vulnerability disclosure program."),
 ("data_residency_stated", "Data residency stated", "Public pages say where data is hosted or stored."),
]
SLABEL = {s[0]: s[1] for s in SIGNALS}

def e(s): return html.escape(str(s if s is not None else ""), quote=True)

def verified_signals(r):
    out = []
    pages = r["scan"].get("pages") or {}
    for s in r["scan"]["signals"]:
        if s["pass"] and s["id"] not in r["drops"]:
            ev = s.get("evidence") or ""
            if "login" in ev.lower() or "/auth/" in ev.lower():
                alt = pages.get("security")
                if alt and "login" not in alt.lower(): ev = alt
            out.append({"id": s["id"], "label": SLABEL.get(s["id"], s["label"]), "evidence": ev, "quote": (s.get("quote") or "").strip()})
    return out

FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


CSS = """
:root{--bg:#070b18;--panel:#0e1530;--panel2:#121b3d;--line:#22305f;--text:#eef2ff;--muted:#a6b0d6;--gold:#f2c14e;--gold2:#ffe29a;--plat:#dfe7ff;--accent:#6ea8ff;--green:#5ee0a8}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:radial-gradient(1200px 600px at 80% -10%,#1b2a66 0%,transparent 60%),radial-gradient(900px 500px at -10% 10%,#2a1d5c 0%,transparent 55%),var(--bg);color:var(--text);font-family:"Noto Sans",Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.55}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1160px;margin:0 auto;padding:0 22px}
header.top{position:sticky;top:0;z-index:10;background:rgba(7,11,24,.82);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav{display:flex;align-items:center;justify-content:space-between;height:64px;gap:16px}
.brand{display:flex;align-items:center;gap:10px;color:var(--text);font-weight:700;letter-spacing:.2px}
.brand .mark{width:30px;height:30px}
.nav nav{display:flex;gap:18px;flex-wrap:wrap}.nav nav a{color:var(--muted);font-size:15px}.nav nav a:hover{color:var(--text)}
.btn{display:inline-block;padding:11px 18px;border-radius:12px;font-weight:700;border:1px solid var(--line);color:var(--text);background:var(--panel2)}
.btn.primary{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#1a1404;border-color:transparent}
.btn:hover{text-decoration:none;filter:brightness(1.08)}
.hero{padding:72px 0 40px;display:grid;grid-template-columns:1.3fr .7fr;gap:36px;align-items:center}
.eyebrow{color:var(--gold);text-transform:uppercase;letter-spacing:.18em;font-size:13px;font-weight:700;margin:0 0 12px}
h1{font-size:clamp(36px,5.4vw,64px);line-height:1.05;margin:0 0 18px;letter-spacing:-.02em}
h1 .g{background:linear-gradient(135deg,var(--gold2),var(--gold) 60%,#c98b1b);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{font-size:19px;color:#cfd6f5;max-width:680px}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}
.seal{display:flex;justify-content:center}
.seal svg{width:min(300px,70vw);height:auto;filter:drop-shadow(0 20px 40px rgba(242,193,78,.25))}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:18px 0 8px}
.stat{background:linear-gradient(180deg,var(--panel2),var(--panel));border:1px solid var(--line);border-radius:16px;padding:18px}
.stat b{display:block;font-size:32px;line-height:1.1}.stat span{color:var(--muted);font-size:14px}
.stat.p b{color:var(--plat)}.stat.g b{color:var(--gold)}
section{padding:34px 0}
h2{font-size:30px;margin:0 0 8px;letter-spacing:-.01em}
.sub{color:var(--muted);margin:0 0 18px}
.bars{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px}
.card h3{margin:0 0 12px;font-size:18px}
.bar{display:grid;grid-template-columns:150px 1fr 36px;gap:10px;align-items:center;margin:7px 0;font-size:14px}
.bar i{display:block;height:10px;border-radius:6px;background:linear-gradient(90deg,#6ea8ff,#f2c14e)}
.bar span{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 18px}
.filters select,.filters input{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:15px}
.filters input{min-width:220px;flex:1}
.tierhead{display:flex;align-items:center;gap:12px;margin:26px 0 12px}
.tierhead h3{margin:0;font-size:22px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:999px;font-weight:700;font-size:13px;border:1px solid}
.pill.Platinum{color:#0d1430;background:linear-gradient(135deg,#fff,#c9d5ff);border-color:#c9d5ff}
.pill.Gold{color:#2a1f02;background:linear-gradient(135deg,var(--gold2),var(--gold));border-color:var(--gold)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.co{display:block;background:linear-gradient(180deg,var(--panel2),var(--panel));border:1px solid var(--line);border-radius:16px;padding:16px;color:var(--text);transition:transform .15s,border-color .15s}
.co:hover{text-decoration:none;transform:translateY(-2px);border-color:var(--gold)}
.co .nm{font-weight:700;font-size:17px}.co .meta{color:var(--muted);font-size:13px;margin-top:4px}
.co .row{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.score{font-weight:800;color:var(--gold)}
table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid var(--line);text-align:left}
.signals{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.sig{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px}
.sig b{display:block;margin-bottom:6px}.sig b::before{content:"✓ ";color:var(--green)}
.sig .q{display:block;color:#cfd6f5;font-size:14px;border-left:3px solid var(--line);padding-left:10px;margin:6px 0}
.sig small{color:var(--muted);word-break:break-all}
.badgebox{display:grid;grid-template-columns:280px 1fr;gap:20px;align-items:center}
.badgebox img{width:260px;height:auto}
pre{background:#060a16;border:1px solid var(--line);border-radius:12px;padding:14px;overflow:auto;font-size:13px;white-space:pre-wrap;word-break:break-all}
.note{border-left:4px solid var(--gold);background:rgba(242,193,78,.08);padding:12px 16px;border-radius:10px;color:#e9e3cf}
ol.m,ul.m{padding-left:22px}ol.m li,ul.m li{margin:6px 0}
footer{border-top:1px solid var(--line);margin-top:40px;padding:28px 0;color:var(--muted);font-size:14px}
.crumb{color:var(--muted);font-size:14px;margin:22px 0 0}
@media (max-width:820px){.hero{grid-template-columns:1fr;padding-top:40px}.stats{grid-template-columns:repeat(2,1fr)}.bars,.signals,.badgebox{grid-template-columns:1fr}.nav nav{display:none}}
"""

def mark_svg():
    return '<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3l24 9v17c0 15-10 27-24 32C18 56 8 44 8 29V12z" fill="#f2c14e"/><path d="M20 32l8 8 16-17" fill="none" stroke="#0b1024" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'

def seal_svg(n):
    return ('<svg viewBox="0 0 320 320" role="img" aria-label="CiteTrust Trusted %d 2027 seal"><defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset=".55" stop-color="#f2c14e"/><stop offset="1" stop-color="#b97d12"/></linearGradient></defs>'
      '<circle cx="160" cy="160" r="150" fill="url(#gd)"/><circle cx="160" cy="160" r="134" fill="#0b1024" stroke="#ffe29a" stroke-width="3"/><circle cx="160" cy="160" r="124" fill="none" stroke="#f2c14e" stroke-width="1.5" stroke-dasharray="3 6"/>'
      '<text x="160" y="92" text-anchor="middle" fill="#ffe29a" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="22" letter-spacing="5">CITETRUST</text>'
      '<text x="160" y="178" text-anchor="middle" fill="#ffffff" font-family="DejaVu Serif, serif" font-weight="700" font-size="84">%d</text>'
      '<text x="160" y="212" text-anchor="middle" fill="#f2c14e" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="15" letter-spacing="2">TRUSTED COMPANIES</text>'
      '<text x="160" y="250" text-anchor="middle" fill="#cfd6f5" font-family="DejaVu Sans, sans-serif" font-size="16" letter-spacing="6">2027</text></svg>') % (n, n)

def badge_svg(tier):
    if tier == "Platinum":
        c1, c2 = "#ffffff", "#b9c6f2"
    else:
        c1, c2 = "#ffe29a", "#d49a1f"
    label = "CiteTrust Trusted 2027 · " + tier
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="64" viewBox="0 0 260 64" role="img" aria-label="%s"><title>%s</title><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>'
      '<rect x="1" y="1" width="258" height="62" rx="14" fill="#0b1024" stroke="url(#b)" stroke-width="2"/><path d="M32 12l16 6v11c0 10-7 18-16 21-9-3-16-11-16-21V18z" fill="url(#b)"/><path d="M24 31l6 6 11-12" fill="none" stroke="#0b1024" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
      '<text x="60" y="28" fill="#ffffff" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="15">CiteTrust Trusted 2027</text><text x="60" y="48" fill="url(#b)" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="14" letter-spacing="1.5">%s · PUBLIC TRUST TRANSPARENCY</text></svg>') % (e(label), e(label), c1, c2, tier.upper())


def page(title, desc, path, body, og, jsonld=None, depth=0):
    canon = SITE + "/" + path
    up = "../" * depth
    ld = '<script type="application/ld+json">%s</script>' % json.dumps(jsonld, ensure_ascii=False).replace("</", "<\\/") if jsonld else ""
    return """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(title)s</title><meta name="description" content="%(desc)s">
<link rel="canonical" href="%(canon)s"><link rel="icon" href="%(up)sassets/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:site_name" content="CiteTrust"><meta property="og:title" content="%(title)s"><meta property="og:description" content="%(desc)s"><meta property="og:url" content="%(canon)s"><meta property="og:image" content="%(site)s/%(og)s"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="%(title)s"><meta name="twitter:description" content="%(desc)s"><meta name="twitter:image" content="%(site)s/%(og)s">
<link rel="stylesheet" href="%(up)sassets/style.css">%(ld)s</head>
<body><header class="top"><div class="wrap nav"><a class="brand" href="%(up)sindex.html">%(mark)s<span>CiteTrust Trusted %(n)d</span></a><nav><a href="%(up)sindex.html#leaderboard">Leaderboard</a><a href="%(up)smethodology.html">Methodology</a><a href="%(up)sindex.html#check">Check your score</a><a href="%(up)smethodology.html#corrections">Corrections</a><a href="%(app)s">CiteTrust</a></nav></div></header>
%(body)s
<footer><div class="wrap"><p><strong>%(listtitle)s</strong> is an independent, non-paid, automated review of public web pages by <a href="%(app)s">CiteTrust</a>. It measures public trust transparency only, not the security of any company. Listed companies are shown alphabetically within each tier.</p><p><a href="%(up)smethodology.html">Methodology</a> · <a href="%(repo)s">Source and evidence on GitHub</a> · <a href="%(issues)s">Request a correction or removal</a> · <a href="%(scanner)s">Trust Scanner</a> · <a href="%(kit)s">Trust Center Kit</a></p></div></footer>
</body></html>""" % dict(title=e(title), desc=e(desc), canon=e(canon), up=up, site=SITE, og=og, ld=ld, mark=mark_svg(), n=N, app=APP, body=body, listtitle=e(TITLE), repo=REPO, issues=ISSUES, scanner=SCANNER, kit=KIT)

def og_image(path, kicker, title, sub, tier=None):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), "#070b18")
    d = ImageDraw.Draw(img)
    for i in range(H):
        t = i / H
        d.line([(0, i), (W, i)], fill=(int(7 + 14 * (1 - t)), int(11 + 18 * (1 - t)), int(24 + 48 * (1 - t))))
    d.ellipse([820, -260, 1420, 340], fill="#16235a")
    d.rectangle([0, H - 14, W, H], fill="#f2c14e")
    sx, sy, sc = 90, 80, 1.4
    pts = [(32, 3), (56, 12), (56, 29), (32, 61), (8, 29), (8, 12)]
    d.polygon([(sx + x * sc, sy + y * sc) for x, y in pts], fill="#f2c14e")
    d.line([(sx + 20 * sc, sy + 32 * sc), (sx + 28 * sc, sy + 40 * sc), (sx + 44 * sc, sy + 23 * sc)], fill="#0b1024", width=8)
    f_k = ImageFont.truetype(FONT_B, 30)
    f_t = ImageFont.truetype(FONT_B, 76)
    f_s = ImageFont.truetype(FONT_R, 32)
    d.text((190, 92), kicker.upper(), font=f_k, fill="#f2c14e")
    words = title.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=f_t) > 1020 and cur:
            lines.append(cur); cur = w
        else:
            cur = trial
    lines.append(cur)
    if len(lines) > 2:
        f_t = ImageFont.truetype(FONT_B, 58)
    y = 210
    for ln in lines[:3]:
        d.text((90, y), ln, font=f_t, fill="#ffffff"); y += int(f_t.size * 1.18)
    y += 14
    for ln in sub:
        d.text((90, y), ln, font=f_s, fill="#cfd6f5"); y += 44
    if tier:
        col = "#dfe7ff" if tier == "Platinum" else "#f2c14e"
        fb = ImageFont.truetype(FONT_B, 30)
        tw = d.textlength(tier.upper(), font=fb)
        by = 520
        d.rounded_rectangle([90, by, 90 + tw + 48, by + 54], radius=27, fill=col)
        d.text((114, by + 10), tier.upper(), font=fb, fill="#10162e")
    img.save(path, optimize=True)


def build():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    for p in ["assets", "company", "badges", "og", "evidence"]:
        os.makedirs(os.path.join(OUT, p), exist_ok=True)
    open(OUT + "/assets/style.css", "w").write(CSS)
    open(OUT + "/assets/favicon.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 3l24 9v17c0 15-10 27-24 32C18 56 8 44 8 29V12z" fill="#f2c14e"/><path d="M20 32l8 8 16-17" fill="none" stroke="#0b1024" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    for t in ("Platinum", "Gold"):
        open(OUT + "/badges/%s.svg" % t.lower(), "w").write(badge_svg(t))
    open(OUT + "/.nojekyll", "w").write("")

    for r in listed:
        ev = {
            "company": r["name"], "domain": r["domain"], "tier": r["tier"],
            "scannerScore": r["raw"], "verifiedScore": r["fin"], "maxScore": 12,
            "evidenceCorrections": [{"signal": k, "reason": v} for k, v in r["drops"].items()],
            "verifiedSignals": verified_signals(r),
            "scannerResult": r["scan"],
        }
        json.dump(ev, open(OUT + "/evidence/%s.json" % r["domain"], "w"), indent=1, ensure_ascii=False)

    def counts(key):
        o = {}
        for r in listed: o[r[key]] = o.get(r[key], 0) + 1
        return sorted(o.items(), key=lambda kv: (-kv[1], kv[0]))
    countries, segments = counts("country"), counts("segment")
    def bars(items):
        mx = max(v for _, v in items)
        return "".join('<div class="bar"><span title="%s">%s</span><i style="width:%d%%"></i><b>%d</b></div>' % (e(k), e(k), max(6, round(100*v/mx)), v) for k, v in items)
    def card(r):
        return '<a class="co" href="company/%s.html" data-tier="%s" data-country="%s" data-segment="%s" data-name="%s"><div class="row"><span class="pill %s">%s</span><span class="score">%d/12</span></div><div class="nm">%s</div><div class="meta">%s · %s</div></a>' % (e(r["slug"]), r["tier"], e(r["country"]), e(r["segment"]), e(r["name"].lower()), r["tier"], r["tier"], r["fin"], e(r["name"]), e(r["country"]), e(r["segment"]))
    plat = [r for r in listed if r["tier"] == "Platinum"]
    gold = [r for r in listed if r["tier"] == "Gold"]
    opts = lambda items: "".join('<option value="%s">%s (%d)</option>' % (e(k), e(k), v) for k, v in sorted(items, key=lambda kv: kv[0]))

    desc = "%s: %d SaaS, AI and fintech companies with the most transparent public trust and security information, re-checked on 1 January 2027. %d Platinum, %d Gold." % (TITLE, N, NP, NG)
    body = """<main class="wrap">
<section class="hero"><div><p class="eyebrow">CiteTrust awards · 2027 edition</p><h1>CiteTrust <span class="g">Trusted %(n)d</span> <span style="font-size:.5em;color:var(--muted)">(2027)</span></h1>
<p class="lead">The SaaS, AI and fintech companies with the most transparent <strong>public</strong> trust and security information. Every company here was re-checked on 1 January 2027 with the open-source CiteTrust Trust Scanner, and only companies scoring 11 or 12 out of 12 after an evidence review are listed.</p>
<div class="actions"><a class="btn primary" href="#leaderboard">See the leaderboard</a><a class="btn" href="methodology.html">How it was measured</a></div></div><div class="seal">%(seal)s</div></section>
<div class="note">This list recognises public transparency only. It is not a security audit, certification or judgement of how secure any company is. It is an independent, non-paid, automated review by CiteTrust, and no company paid to be listed.</div>
<section id="stats"><h2>At a glance</h2><p class="sub">Counts come from the %(n)d listed companies, checked on 1 January 2027.</p>
<div class="stats"><div class="stat"><b>%(n)d</b><span>companies listed</span></div><div class="stat p"><b>%(np)d</b><span>Platinum · 12/12</span></div><div class="stat g"><b>%(ng)d</b><span>Gold · 11/12</span></div><div class="stat"><b>%(nc)d</b><span>countries / locations</span></div></div>
<div class="bars" style="margin-top:18px"><div class="card"><h3>By country</h3>%(cbars)s</div><div class="card"><h3>By segment</h3>%(sbars)s</div></div></section>
<section id="leaderboard"><h2>Leaderboard</h2><p class="sub">Companies are listed alphabetically within each tier. The order is not a ranking.</p>
<div class="filters"><input id="q" type="search" placeholder="Search company…" aria-label="Search company"><select id="tier" aria-label="Filter by tier"><option value="">All tiers</option><option>Platinum</option><option>Gold</option></select><select id="country" aria-label="Filter by country"><option value="">All countries</option>%(copts)s</select><select id="segment" aria-label="Filter by segment"><option value="">All segments</option>%(sopts)s</select></div>
<p class="sub" id="shown"></p>
<div class="tierblock" data-tier="Platinum"><div class="tierhead"><span class="pill Platinum">Platinum</span><h3>Platinum · 12/12 <span style="color:var(--muted);font-weight:400">(%(np)d)</span></h3></div><div class="grid">%(plat)s</div></div>
<div class="tierblock" data-tier="Gold"><div class="tierhead"><span class="pill Gold">Gold</span><h3>Gold · 11/12 <span style="color:var(--muted);font-weight:400">(%(ng)d)</span></h3></div><div class="grid">%(gold)s</div></div>
</section>
<section id="check"><h2>Check your own score</h2><p class="sub">See how transparent your own public trust information is, then publish more of it.</p>
<div class="bars"><div class="card"><h3>CiteTrust Trust Scanner</h3><p>Free, open-source CLI and GitHub Action that scores a company's public trust signals out of 12. It is the same tool used for this list.</p><pre>npx github:KUSHALPURIRI7/citetrust-trust-scanner example.com</pre><a class="btn" href="%(scanner)s">Open the Trust Scanner</a></div>
<div class="card"><h3>CiteTrust Trust Center Kit</h3><p>Launch a public trust center on GitHub Pages in about 5 minutes from one config file.</p><a class="btn" href="%(kit)s">Open the Trust Center Kit</a></div></div>
<div class="card" style="margin-top:18px"><h3>Answer security questionnaires with cited answers</h3><p>CiteTrust drafts answers to security questionnaires with exact quotes from your own policies and lets you publish a public Trust Center.</p><a class="btn primary" href="%(app)s">Try CiteTrust</a></div></section>
</main>
<script>
(function(){var q=document.getElementById('q'),t=document.getElementById('tier'),c=document.getElementById('country'),s=document.getElementById('segment'),cards=[].slice.call(document.querySelectorAll('.co')),shown=document.getElementById('shown');
function f(){var n=0,qq=q.value.trim().toLowerCase();cards.forEach(function(el){var ok=(!qq||el.dataset.name.indexOf(qq)>-1)&&(!t.value||el.dataset.tier===t.value)&&(!c.value||el.dataset.country===c.value)&&(!s.value||el.dataset.segment===s.value);el.style.display=ok?'':'none';if(ok)n++;});
document.querySelectorAll('.tierblock').forEach(function(b){var any=[].slice.call(b.querySelectorAll('.co')).some(function(el){return el.style.display!=='none'});b.style.display=any?'':'none';});
shown.textContent=n+' of %(n)d companies shown';}
[q,t,c,s].forEach(function(el){el.addEventListener('input',f);el.addEventListener('change',f)});f();})();
</script>""" % dict(n=N, np=NP, ng=NG, nc=len(countries), seal=seal_svg(N), cbars=bars(countries), sbars=bars(segments), copts=opts(countries), sopts=opts(segments), plat="".join(card(r) for r in plat), gold="".join(card(r) for r in gold), scanner=SCANNER, kit=KIT, app=APP)
    ld = {"@context": "https://schema.org", "@type": "ItemList", "name": TITLE, "description": desc, "numberOfItems": N,
          "itemListOrder": "https://schema.org/ItemListUnordered",
          "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": r["name"], "url": "%s/company/%s.html" % (SITE, r["slug"])} for i, r in enumerate(listed)]}
    og_image(OUT + "/og/home.png", "CiteTrust awards · 2027", TITLE, ["%d Platinum (12/12) · %d Gold (11/12)" % (NP, NG), "Public trust transparency, re-checked 1 January 2027"])
    open(OUT + "/index.html", "w").write(page("%s | Most transparent SaaS, AI and fintech companies" % TITLE, desc, "", body, "og/home.png", ld))
    build_rest(countries, segments)


def build_rest(countries, segments):
    checked = sum(1 for f in os.listdir(BASE + "/scans") if f.endswith(".json"))
    sig_rows = "".join("<tr><td>%d</td><td><strong>%s</strong></td><td>%s</td></tr>" % (i+1, e(l), e(dsc)) for i, (k, l, dsc) in enumerate(SIGNALS))
    mbody = """<main class="wrap"><p class="crumb"><a href="index.html">← Leaderboard</a></p>
<section><p class="eyebrow">Methodology</p><h1 style="font-size:44px">How the %(t)s was built</h1>
<p class="lead">An independent, non-paid, automated review by CiteTrust of public web pages. It measures how much trust and security information a company publishes, not how secure the company is.</p></section>
<section><h2>The 12 signals</h2><p class="sub">Each signal is worth one point, for a score out of 12. These are the same 12 signals used by the open-source <a href="%(scanner)s">CiteTrust Trust Scanner</a> and the Global SaaS Trust Readiness Report 2027.</p>
<div class="card"><table><thead><tr><th>#</th><th>Signal</th><th>What counts</th></tr></thead><tbody>%(sig)s</tbody></table></div></section>
<section><h2>Candidate pool and re-checks</h2><ul class="m">
<li>Candidates came from companies whose public pages CiteTrust had already scanned for its earlier research: the Global SaaS Trust Readiness Report 2027, a scan of verified Y Combinator directory companies, and the India DPDP Readiness Report 2027. This is not a census of all companies.</li>
<li>Candidates that could plausibly reach the top were re-checked on <strong>1 January 2027</strong> by running the CiteTrust Trust Scanner (v0.1.0) on each domain: %(checked)d domains were scanned successfully. The scanner respects robots.txt and rate-limits its requests.</li>
<li>Three candidate domains did not finish scanning before the time limit, so they could not be re-verified and are not listed.</li>
<li>Only public pages were checked. No logins, forms or private documents were used, and no company was contacted.</li></ul></section>
<section><h2>Evidence review</h2><ul class="m">
<li>A signal counted by the scanner was removed when its captured quote was only navigation text or a generic menu label, for example a trust-center menu entry such as "data breach notifications · view more", or a footer link labelled "DPA".</li>
<li>A SOC 2 or ISO 27001 signal was removed when the quote did not support a claim by that company, for example "in progress", "coming soon", "roadmap", "not certified", "not an ISO 27001 certificate", or a certification held by hosting providers.</li>
<li>Each listed company's scanner output and the signals removed, with reasons, are published as evidence JSON in the <a href="https://github.com/KUSHALPURIRI7/KUSHALPURIRI7.github.io/tree/main/citetrust-trusted-100/evidence">evidence folder</a>.</li></ul></section>
<section><h2>Tiers and selection</h2><ul class="m">
<li><strong>Platinum</strong>: verified score 12/12 (%(np)d companies). <strong>Gold</strong>: verified score 11/12 (%(ng)d companies).</li>
<li>Only companies with a verified score of 11/12 or higher are eligible.</li>
<li>%(n)d companies qualified after the evidence review. Because that is fewer than 100, the list uses the real count, <strong>Trusted %(n)d</strong>, instead of adding companies with lower scores.</li>
<li>If more than 100 companies had qualified, the Gold entries would have been ranked by the number of evidence-verified certifications (SOC 2, ISO 27001 and similar, supported by their own quote), then by the number of verified signals with exact-quote evidence, then alphabetically, and the list would have been cut at 100.</li>
<li>Within each tier, companies are listed alphabetically. The order is not a ranking.</li>
<li>Only companies that qualified are named. The list does not name or rank companies that scored lower.</li></ul></section>
<section><h2>Limits</h2><ul class="m">
<li>The score reflects what was publicly visible on the check date. Pages change, and some trust information sits behind request forms that an automated check cannot see.</li>
<li>Automated text matching can miss disclosures or misread them. The evidence review reduces this but cannot remove it entirely.</li>
<li>A public claim of SOC 2 or ISO 27001 is recorded as a published statement; CiteTrust did not verify certificates or audit reports.</li>
<li>The list says nothing about the actual security of any company.</li></ul></section>
<section id="corrections"><h2>Request a correction or removal</h2><p>If your company is listed and you believe a detail is wrong, or you would like your company removed, please <a href="%(issues)s">open a GitHub issue</a> in the <a href="%(issues)s">KUSHALPURIRI7.github.io repository</a>. Include the company name and what should change. Requests are reviewed and the list and evidence are updated when a correction is confirmed.</p></section>
</main>""" % dict(t=e(TITLE), scanner=SCANNER, sig=sig_rows, checked=checked, repo=REPO, np=NP, ng=NG, n=N, issues=ISSUES)
    og_image(OUT + "/og/methodology.png", "Methodology", TITLE, ["12 public trust signals · checked 1 January 2027", "Independent, non-paid, automated review by CiteTrust"])
    open(OUT + "/methodology.html", "w").write(page("Methodology | " + TITLE, "How the %s was measured: the 12 signals, check dates, evidence review, tiers, limits and corrections." % TITLE, "methodology.html", mbody, "og/methodology.png",
        {"@context": "https://schema.org", "@type": "WebPage", "name": "Methodology | " + TITLE, "url": SITE + "/methodology.html"}))

    for r in listed:
        vs = verified_signals(r)
        date = "1 January 2027"
        website = "https://" + r["domain"]
        sig_html = "".join('<div class="sig"><b>%s</b>%s<small>Evidence: <a href="%s" rel="nofollow noopener">%s</a></small></div>' % (e(s["label"]), ('<span class="q">"%s"</span>' % e(s["quote"])) if s["quote"] else "", e(s["evidence"]), e(s["evidence"])) for s in vs)
        page_url = "%s/company/%s.html" % (SITE, r["slug"])
        badge = "%s/badges/%s.svg" % (SITE, r["tier"].lower())
        embed = '<a href="%s"><img src="%s" width="260" height="64" alt="CiteTrust Trusted 2027 · %s"></a>' % (page_url, badge, r["tier"])
        md = "[![%s · CiteTrust Trusted 2027 · %s](%s)](%s)" % (r["name"], r["tier"], badge, page_url)
        cbody = """<main class="wrap"><p class="crumb"><a href="../index.html">← Leaderboard</a></p>
<section><div class="tierhead"><span class="pill %(tier)s">%(tier)s</span><span class="score" style="font-size:20px">%(fin)d/12</span></div>
<h1 style="font-size:48px">%(name)s</h1><p class="lead"><a href="%(web)s" rel="nofollow noopener">%(dom)s</a> · %(country)s · %(segment)s</p>
<p class="sub">Recognised in the %(t)s for public trust transparency. Checked on %(date)s with the CiteTrust Trust Scanner. This reflects public information only, not a security audit.</p></section>
<section><h2>Verified public trust signals (%(nv)d of 12)</h2><p class="sub">Only signals confirmed by the fresh check and the evidence review are shown, each with its source page.</p><div class="signals">%(sigs)s</div>
<p class="sub" style="margin-top:14px">Full scanner output and review notes: <a href="../evidence/%(dom)s.json">evidence/%(dom)s.json</a></p></section>
<section><h2>%(name)s badge</h2><p class="sub">Listed companies may display this badge and link it to this page.</p>
<div class="card badgebox"><img src="../badges/%(tl)s.svg" width="260" height="64" alt="CiteTrust Trusted 2027 · %(tier)s badge"><div><p><strong>HTML embed</strong></p><pre>%(embed)s</pre><p><strong>Markdown</strong></p><pre>%(md)s</pre><p><a href="../badges/%(tl)s.svg" download>Download badge (SVG)</a></p></div></div></section>
<section><h2>Check your own score</h2><p>Run the free <a href="%(scanner)s">CiteTrust Trust Scanner</a> on any domain, or publish a trust center with the <a href="%(kit)s">Trust Center Kit</a>. <a href="%(app)s">CiteTrust</a> drafts security-questionnaire answers with exact quotes from your own policies.</p>
<p class="sub">Something wrong? <a href="%(issues)s">Request a correction or removal</a>.</p></section></main>""" % dict(tier=r["tier"], fin=r["fin"], name=e(r["name"]), web=website, dom=e(r["domain"]), country=e(r["country"]), segment=e(r["segment"]), t=e(TITLE), date=date, nv=len(vs), sigs=sig_html, tl=r["tier"].lower(), embed=e(embed), md=e(md), scanner=SCANNER, kit=KIT, app=APP, issues=ISSUES)
        og_rel = "og/%s.png" % r["slug"]
        og_image(OUT + "/" + og_rel, TITLE, r["name"], ["%s · %d/12 public trust signals" % (r["tier"], r["fin"]), "%s · %s · checked %s" % (r["country"], r["segment"], date)], r["tier"])
        ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "%s | %s" % (r["name"], TITLE), "url": page_url,
              "about": {"@type": "Organization", "name": r["name"], "url": website},
              "award": "%s · %s" % (TITLE, r["tier"]), "dateModified": date}
        cdesc = "%s is a %s company in the %s, with %d/12 public trust transparency signals verified on %s." % (r["name"], r["tier"], TITLE, r["fin"], date)
        open(OUT + "/company/%s.html" % r["slug"], "w").write(page("%s | %s" % (r["name"], TITLE), cdesc, "company/%s.html" % r["slug"], cbody, og_rel, ld, depth=1))

    urls = [SITE + "/", SITE + "/methodology.html"] + ["%s/company/%s.html" % (SITE, r["slug"]) for r in listed]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join("  <url><loc>%s</loc><lastmod>2027-01-01</lastmod></url>\n" % u for u in urls) + "</urlset>\n"
    open(OUT + "/sitemap.xml", "w").write(sm)
    open(OUT + "/robots.txt", "w").write("User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % SITE)
    llms = "# %s\n\n> %d SaaS, AI and fintech companies with the most transparent public trust and security information, re-checked on 1 January 2027. %d Platinum, %d Gold.\n\n" % (TITLE, N, NP, NG)
    llms += "The %s is an independent, non-paid, automated review by CiteTrust (%s) of public web pages. It measures public trust transparency only, not the security of any company. Companies are listed alphabetically within each tier; the order is not a ranking.\n\n" % (TITLE, APP)
    llms += "Tiers: Platinum = 12/12 verified signals (%d companies). Gold = 11/12 verified signals (%d companies). Only companies scoring 11/12 or higher after an evidence review are listed. Fewer than 100 qualified, so the list uses the real count.\n\n## Pages\n- [Leaderboard](%s/): all %d listed companies, filterable by tier, country and segment\n- [Methodology](%s/methodology.html): the 12 signals, check date (1 January 2027), evidence review, limits, and how to request a correction or removal\n\n## Listed companies\n" % (NP, NG, SITE, N, SITE)
    llms += "\n".join("- [%s](%s/company/%s.html): %s, %d/12, %s, %s" % (r["name"], SITE, r["slug"], r["tier"], r["fin"], r["country"], r["segment"]) for r in listed)
    llms += "\n\n## Related\n- [CiteTrust](%s)\n- [CiteTrust Trust Scanner](%s)\n- [CiteTrust Trust Center Kit](%s)\n" % (APP, SCANNER, KIT)
    open(OUT + "/llms.txt", "w").write(llms)
    bt = chr(96)
    open(OUT + "/README.md", "w").write("# %s\n\nLive site: %s/\n\n- %sindex.html%s: leaderboard with filters by tier, country and segment\n- %scompany/%s: one page per listed company, with verified signals, evidence links and badge embed code\n- %smethodology.html%s: the 12 signals, check date, evidence review, tiers, limits and corrections\n- %sevidence/%s: scanner output and review notes for each listed company\n- %sbadges/%s: Platinum and Gold SVG badges\n\nCorrections or removal requests: [open an issue](%s).\n\nCiteTrust: %s\n" % (TITLE, SITE, bt, bt, bt, bt, bt, bt, bt, bt, bt, bt, ISSUES, APP))
    json.dump({"title": TITLE, "count": N, "platinum": NP, "gold": NG, "companies": [{"name": r["name"], "domain": r["domain"], "tier": r["tier"], "score": r["fin"], "country": r["country"], "segment": r["segment"]} for r in listed]}, open(OUT + "/listed.json", "w"), indent=1, ensure_ascii=False)
    print("built", N, NP, NG)

build()

