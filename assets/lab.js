/* Pathways Lab and the step-by-step formula builder */
const LAB = { p: {}, pins: [], fan: true, mc: null, mcTimer: null };

function modelBase() {
  // read starting values from the data sheet where they exist
  const mp = Object.fromEntries(D("model_parameters").map(r => [r.key, num(r.value)]));
  const map = { B0: "B0", R0: "R0", share2025: "gdp_share_2025", gdp2031: "gdp_2031", vaRatio: "va_ratio", capPerOutput: "capital_per_output", supply0: "risk_cap_2025", deployRate: "deploy_rate" };
  const p = {}; Object.entries(map).forEach(([k, v]) => { if (!isNaN(mp[v])) p[k] = mp[v]; });
  return p;
}
const CTRL = [
  { g: "Money for research-stage firms", items: [
    { k: "listing", type: "toggle", label: "Let pre-revenue biotech firms list", hint: "A listing route that accepts a paying licence partner or a completed first-in-human trial as proof of value. Investors can then exit, so their money comes back for the next firm." },
    { k: "listingYear", type: "range", label: "Year the listing route opens", min: 2026, max: 2034, step: 1, f: v => v, hint: "Its effect starts two years later and builds up over three years." },
    { k: "royalty", type: "toggle", label: "Allow Indian funds to buy royalty and milestone income", hint: "Firms can raise money against future licence payments without giving up equity." },
    { k: "savings", type: "range", label: "Insurance and pension money via specialist managers (US$ bn a year)", min: 0, max: 3, step: 0.1, f: v => "$" + (+v).toFixed(1) + "bn", hint: "Starts in 2027 and grows with the economy." },
    { k: "publicRisk", type: "range", label: "Public risk money allocated to biotech (US$ bn a year)", min: 0.1, max: 1.2, step: 0.05, f: v => "$" + (+v).toFixed(2) + "bn", hint: "Grants and fund-of-funds money aimed at research-stage firms." },
    { k: "deployRate", type: "range", label: "Share of allocated public money actually spent", min: 0.5, max: 1, step: 0.01, f: v => Math.round(v * 100) + "%", hint: "DBT spent 78 per cent of its budget estimates on average from 2020-21 to 2024-25." }
  ]},
  { g: "Rules", items: [
    { k: "regMonths", type: "range", label: "Average months to a regulatory decision", min: 3, max: 36, step: 1, f: v => v + " months", hint: "Covers approvals for trials, products and organisms. Shorter clocks shorten the time before a firm earns revenue." }
  ]},
  { g: "Shared infrastructure", items: [
    { k: "infraStatus", type: "toggle", label: "Give shared pilot plants and test labs infrastructure status", hint: "Opens long-tenor loans and infrastructure investors to these facilities. Adds 5 points a year to capacity growth." },
    { k: "infraGrowth", type: "range", label: "Growth of shared pilot, testing and fermentation capacity", min: 0.03, max: 0.16, step: 0.005, f: v => (v * 100).toFixed(1) + "%", hint: "When capacity grows more slowly than the sector, firms queue for scale-up and growth slows." }
  ]},
  { g: "Economy", items: [
    { k: "gdpGrowthLate", type: "range", label: "India's GDP growth in dollars after 2031", min: 0.06, max: 0.11, step: 0.0025, f: v => (v * 100).toFixed(2) + "%", hint: "Until 2031 the model follows the IMF projection. Faster GDP growth means the bioeconomy has to grow faster to reach a 10 per cent share." },
    { k: "gO", type: "range", label: "Growth of the established part", min: 0.07, max: 0.12, step: 0.0025, f: v => (v * 100).toFixed(2) + "%", hint: "Fermentation, vaccines, biosimilars, ethanol, feed and enzymes. About 10 per cent a year in recent years, net of new categories." }
  ]},
  { g: "Advanced settings", adv: true, items: [
    { k: "alpha", type: "range", label: "How strongly money coverage drives growth (α)", min: 0.2, max: 1, step: 0.05, f: v => (+v).toFixed(2), hint: "0.5 means doubling coverage raises research-part growth by about 41 per cent." },
    { k: "beta", type: "range", label: "How strongly the regulatory clock drives growth (β)", min: 0, max: 0.4, step: 0.01, f: v => (+v).toFixed(2), hint: "0.15 means halving the clock raises research-part growth by about 11 per cent." },
    { k: "gamma", type: "range", label: "How strongly infrastructure shortfall drags growth (γ)", min: 0, max: 0.6, step: 0.05, f: v => (+v).toFixed(2), hint: "Applied to the research part; half of it applies to the established part." }
  ]}
];
const PRESETS = {
  "Current course": {},
  "Listing route only": { listing: true },
  "All money reforms": { listing: true, royalty: true, savings: 1, deployRate: 0.95 },
  "Money, rules and infrastructure": { listing: true, royalty: true, savings: 1, deployRate: 0.95, regMonths: 9, infraStatus: true },
  "Full reform, slower economy": { listing: true, royalty: true, savings: 1.5, deployRate: 0.95, regMonths: 6, infraStatus: true, gdpGrowthLate: 0.07 }
};

VIEWS.lab = function () {
  LAB.base = Object.assign({}, BioModel.DEFAULTS, modelBase());
  LAB.p = Object.assign({}, LAB.base);
  const box = $("#labControls"); box.innerHTML = `<h3>Controls</h3><p class="small">Start from a preset, then adjust. Each control explains what it stands for.</p><div class="presets" id="presets"></div>`;
  Object.keys(PRESETS).forEach(n => { const b = el("button", { class: "chip" }, n); b.onclick = () => { LAB.p = Object.assign({}, LAB.base, PRESETS[n]); syncControls(); update(true); $$("#presets .chip").forEach(c => c.classList.toggle("on", c === b)); }; $("#presets").appendChild(b); });
  CTRL.forEach(grp => {
    const wrap = grp.adv ? el("details", { class: "adv ctrl-group" }, `<summary>${grp.g}</summary>`) : el("div", { class: "ctrl-group" }, `<h4>${grp.g}</h4>`);
    grp.items.forEach(c => {
      if (c.type === "toggle") {
        const t = el("label", { class: "toggle" }, `<input type="checkbox" data-k="${c.k}"> ${c.label}`); wrap.appendChild(t);
      } else {
        wrap.appendChild(el("label", { class: "ctl" }, c.label));
        const r = el("div", { class: "rng" }, `<input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}"><output data-o="${c.k}"></output>`); wrap.appendChild(r);
      }
      wrap.appendChild(el("div", { class: "hint" }, c.hint));
    });
    box.appendChild(wrap);
  });
  $$("#labControls input").forEach(inp => inp.oninput = () => { const k = inp.dataset.k; LAB.p[k] = inp.type === "checkbox" ? inp.checked : +inp.value; syncControls(); update(false); $$("#presets .chip").forEach(c => c.classList.remove("on")); });
  $("#presets .chip").classList.add("on");
  $$("#fanToggle .chip").forEach(b => b.onclick = () => { LAB.fan = b.dataset.v === "1"; $$("#fanToggle .chip").forEach(x => x.classList.toggle("on", x === b)); drawShare(); });
  $("#pinBtn").onclick = () => { if (LAB.pins.length >= 3) LAB.pins.shift(); LAB.pins.push({ r: LAB.r, name: "Pin " + (LAB.pins.length + 1) }); drawSize(); drawShare(); };
  $("#clearPins").onclick = () => { LAB.pins = []; drawSize(); drawShare(); };
  $("#sfYear").oninput = () => { $("#sfYearOut").textContent = $("#sfYear").value; drawSF(); };
  buildSF(); syncControls(); update(true);
};
function syncControls() {
  CTRL.forEach(g => g.items.forEach(c => {
    const inp = document.querySelector(`#labControls input[data-k="${c.k}"]`); if (!inp) return;
    if (c.type === "toggle") inp.checked = !!LAB.p[c.k]; else { inp.value = LAB.p[c.k]; const o = document.querySelector(`output[data-o="${c.k}"]`); if (o) o.textContent = c.f(LAB.p[c.k]); }
  }));
  const ly = document.querySelector('input[data-k="listingYear"]'); if (ly) ly.disabled = !LAB.p.listing;
}
function update(full) {
  LAB.r = BioModel.run(LAB.p);
  clearTimeout(LAB.mcTimer);
  LAB.mcTimer = setTimeout(() => { LAB.mc = BioModel.monteCarlo(LAB.p, 400, 11); drawShare(); drawKpis(); drawNarr(); }, full ? 0 : 180);
  drawKpis(); drawSize(); drawShare(); drawSF(); drawNarr();
}
function drawKpis() {
  const r = LAB.r, L = r.last;
  const items = [
    [fmt.bnShort(L.B), "Bioeconomy in 2047", `${fmt.pct(Math.pow(L.B / r.series[0].B, 1 / 22) - 1, 1)} a year from 2025`, "teal"],
    [fmt.pct(L.share, 1), "Share of GDP in 2047", `about ${fmt.pct(L.vaShare, 1)} in value-added terms`, L.share >= 0.1 ? "sage" : "sky"],
    [r.hitYear ? String(r.hitYear) : "After 2047", "Year 10 per cent is reached", LAB.mc ? `${Math.round(LAB.mc.prob * 100)} in 100 simulated futures reach it by 2047` : "simulating…", "lav"],
    ["$" + d3.format(",.0f")(r.extraCapital) + "bn", "Extra capital needed by 2047", `${fmt.pct(L.R / L.B, 0)} of output from the research-intensive part`, "sand"]
  ];
  $("#labKpis").innerHTML = items.map(([v, l, s, c]) => `<div class="card kpi ${c}"><div class="v num">${v}</div><div class="l">${l}</div><div class="s">${s}</div></div>`).join("");
}
function nitiPath() { const pts = [[2025, 195.3], [2035, 691], [2047, 2600]]; const out = []; for (let y = 2025; y <= 2047; y++) { const i = y <= 2035 ? 0 : 1; const [y0, v0] = pts[i], [y1, v1] = pts[i + 1]; out.push({ x: y, y: v0 * Math.pow(v1 / v0, (y - y0) / (y1 - y0)) }); } return out; }
const PIN_COL = [COL.lav, COL.sand, COL.rose];
function drawSize() {
  const s = [{ name: "NITI path", color: COL.coral, dash: "6 5", values: nitiPath() }];
  LAB.pins.forEach((p, i) => s.push({ name: p.name, color: PIN_COL[i], width: 2, values: p.r.series.map(d => ({ x: d.year, y: d.B })), opacity: .9 }));
  s.push({ name: "This pathway", color: COL.teal, width: 3.2, values: LAB.r.series.map(d => ({ x: d.year, y: d.B })) });
  CH.line("#chSize", s, { h: 330, yFmt: v => (v >= 1000 ? "$" + (v / 1000) + "tn" : "$" + v + "bn"), animate: false, xTicks: 6, m: { r: 96 } });
}
function drawShare() {
  if (!LAB.r) return;
  const s = [];
  LAB.pins.forEach((p, i) => s.push({ name: p.name, color: PIN_COL[i], width: 2, values: p.r.series.map(d => ({ x: d.year, y: d.share * 100 })) }));
  s.push({ name: "This pathway", color: COL.teal, width: 3.2, values: LAB.r.series.map(d => ({ x: d.year, y: d.share * 100 })) });
  const bands = LAB.fan && LAB.mc ? [{ color: COL.teal, opacity: .14, values: LAB.mc.bands.map(b => ({ x: b.year, y0: b.p10 * 100, y1: b.p90 * 100 })) }, { color: COL.teal, opacity: .14, values: LAB.mc.bands.map(b => ({ x: b.year, y0: b.p25 * 100, y1: b.p75 * 100 })) }] : [];
  CH.line("#chShare", s, { h: 330, yFmt: v => v + "%", yMax: 14, animate: false, xTicks: 6, bands, hlines: [{ y: 10, label: "10% goal" }], m: { r: 96 } });
}

/* ---------- stock and flow diagram ---------- */
function buildSF() {
  const W = 1000, Hh = 440; const host = $("#chSF"); host.innerHTML = "";
  const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${Hh}`); LAB.sf = { svg };
  const defs = svg.append("defs");
  defs.append("marker").attr("id", "arr").attr("viewBox", "0 0 10 10").attr("refX", 9).attr("refY", 5).attr("markerWidth", 7).attr("markerHeight", 7).attr("orient", "auto-start-reverse").append("path").attr("d", "M0,0L10,5L0,10z").attr("fill", COL.muted);
  const g = svg.append("g").attr("transform", "translate(0,36)");
  // pipes (flows) into the two stocks
  const pipes = [
    { id: "fR", d: "M40,110 L330,110", c: COL.lav },
    { id: "fO", d: "M40,290 L330,290", c: COL.teal },
    { id: "fB1", d: "M480,110 C560,110 560,200 640,200", c: COL.lav },
    { id: "fB2", d: "M480,290 C560,290 560,200 640,200", c: COL.teal }
  ];
  pipes.forEach(p => { g.append("path").attr("id", p.id).attr("d", p.d).attr("fill", "none").attr("stroke", p.c).attr("stroke-width", 14).attr("opacity", .18).attr("stroke-linecap", "round"); });
  // valves
  [[185, 110, "vR"], [185, 290, "vO"]].forEach(([x, y, id]) => { g.append("path").attr("d", `M${x - 14},${y - 16} L${x + 14},${y + 16} L${x + 14},${y - 16} L${x - 14},${y + 16} Z`).attr("fill", "#fff").attr("stroke", COL.ink).attr("stroke-width", 1.4); g.append("text").attr("id", id).attr("class", "lbl-b").attr("x", x).attr("y", y + 36).attr("text-anchor", "middle"); });
  g.append("text").attr("class", "lbl").attr("x", 185).attr("y", 70).attr("text-anchor", "middle").text("growth of research part");
  g.append("text").attr("class", "lbl").attr("x", 185).attr("y", 340).attr("text-anchor", "middle").text("growth of established part");
  // stocks
  const stock = (x, y, w, h, t, id, c) => { g.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("rx", 12).attr("fill", "#fff").attr("stroke", c).attr("stroke-width", 2.4); g.append("text").attr("class", "lbl").attr("x", x + w / 2).attr("y", y + 22).attr("text-anchor", "middle").text(t); g.append("text").attr("id", id).attr("x", x + w / 2).attr("y", y + 50).attr("text-anchor", "middle").style("font", "600 22px Lora").attr("fill", COL.ink); };
  stock(330, 75, 150, 70, "Research-intensive part", "sR", COL.lav);
  stock(330, 255, 150, 70, "Established part", "sO", COL.teal);
  stock(640, 160, 160, 80, "Bioeconomy", "sB", COL.ink);
  // converters
  const conv = (x, y, t, id) => { g.append("circle").attr("cx", x).attr("cy", y).attr("r", 30).attr("fill", "#FBFAF6").attr("stroke", COL.muted); g.append("text").attr("class", "lbl").attr("x", x).attr("y", y - 38).attr("text-anchor", "middle").text(t); g.append("text").attr("id", id).attr("class", "lbl-b").attr("x", x).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "middle"); };
  conv(70, 30, "money coverage", "cC"); conv(190, 30, "regulatory clock", "cT"); conv(310, 30, "shared capacity", "cI");
  conv(890, 110, "GDP", "cG"); conv(890, 300, "share of GDP", "cS");
  const arrow = (x1, y1, x2, y2) => g.append("path").attr("d", `M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 + 12} ${x2},${y2}`).attr("fill", "none").attr("stroke", COL.muted).attr("stroke-width", 1.2).attr("marker-end", "url(#arr)");
  arrow(85, 58, 175, 94); arrow(190, 60, 186, 92); arrow(295, 58, 197, 94); arrow(320, 60, 200, 272);
  arrow(800, 190, 862, 300); arrow(890, 140, 890, 268); arrow(405, 145, 405, 252);
  g.append("text").attr("class", "lbl").attr("x", 412).attr("y", 205).text("research results feed");
  g.append("text").attr("class", "lbl").attr("x", 412).attr("y", 221).text("the established part");
  LAB.sf.g = g; LAB.sf.dots = g.append("g");
  // moving dots along pipes
  pipes.forEach((p, i) => {
    const path = svg.select("#" + p.id).node(), L = path.getTotalLength();
    for (let k = 0; k < 5; k++) {
      const q0 = path.getPointAtLength(0); const dot = LAB.sf.dots.append("circle").attr("r", 5).attr("fill", p.c).attr("opacity", .85).attr("transform", `translate(${q0.x},${q0.y})`);
      const loop = () => { const sp = LAB.sfSpeed ? LAB.sfSpeed[p.id.startsWith("fR") || p.id === "fB1" ? 0 : 1] : 0.1; const dur = Math.max(700, 5200 - sp * 22000); dot.transition().duration(dur).ease(d3.easeLinear).attrTween("transform", () => t => { const q = path.getPointAtLength(t * L); return `translate(${q.x},${q.y})`; }).on("end", loop); };
      setTimeout(loop, k * 900 + i * 200);
    }
  });
}
function drawSF() {
  if (!LAB.r || !LAB.sf) return;
  const yr = +$("#sfYear").value, s = LAB.r.series.find(d => d.year === yr) || LAB.r.series[0];
  LAB.sfSpeed = [s.gR, s.gO];
  const t = (id, v) => LAB.sf.svg.select("#" + id).text(v);
  t("sR", fmt.bnShort(s.R)); t("sO", fmt.bnShort(s.O)); t("sB", fmt.bnShort(s.B));
  t("vR", fmt.pct(s.gR, 1)); t("vO", fmt.pct(s.gO, 1));
  t("cC", s.C.toFixed(2)); t("cT", LAB.p.regMonths + "m"); t("cI", s.infra.toFixed(2)); t("cG", fmt.bnShort(s.gdp)); t("cS", fmt.pct(s.share, 1));
}

/* ---------- written reading and recommendations ---------- */
function drawNarr() {
  const r = LAB.r, L = r.last, p = LAB.p, s35 = r.series.find(d => d.year === 2035);
  const maxC = Math.pow(1.5, p.alpha), maxT = Math.pow(p.regRef / 3, p.beta), maxI = Math.pow(1.2, p.gamma);
  const tight = [["money", s35.Fcap / maxC], ["rules", s35.Freg / maxT], ["infra", s35.Finf / maxI]].sort((a, b) => a[1] - b[1])[0][0];
  const gap = 0.10 - L.share;
  let h = `<h4>What this pathway says</h4>`;
  h += `<p>On these settings the bioeconomy grows from ${fmt.bn(r.series[0].B)} in 2025 to <b>${fmt.bn(L.B)}</b> in 2047, which would be <b>${fmt.pct(L.share, 1)} of GDP</b> on the official, output basis and about ${fmt.pct(L.vaShare, 1)} in value-added terms. `;
  h += r.hitYear ? `The 10 per cent goal is reached in <b>${r.hitYear}</b>. ` : `That leaves the 10 per cent goal about ${fmt.pct(gap, 1)} of GDP short in 2047. `;
  h += `By 2035 the sector would be ${fmt.bn(s35.B)}, against the ${fmt.bn(691)} in NITI Aayog's roadmap.</p>`;
  if (LAB.mc) h += `<p>When growth rates are allowed to vary around these settings, ${Math.round(LAB.mc.prob * 100)} out of 100 simulated futures reach 10 per cent by 2047. Half of them end between ${fmt.pct(LAB.mc.bands.slice(-1)[0].p25, 1)} and ${fmt.pct(LAB.mc.bands.slice(-1)[0].p75, 1)}.</p>`;
  const tightText = {
    money: `In 2035 the tightest constraint on the research-intensive part is <b>money</b>. Risk capital reaching research-stage firms covers ${Math.round(s35.C * 100)} per cent of what the model says they need, so firms grow more slowly than their science allows.`,
    rules: `In 2035 the tightest constraint on the research-intensive part is the <b>regulatory clock</b>. At ${p.regMonths} months a decision, firms wait longer for revenue, and investors price that wait into every round.`,
    infra: `In 2035 the tightest constraint is <b>shared infrastructure</b>. Pilot, testing and fermentation capacity stands at ${Math.round(s35.infra * 100)} per cent of what a sector of that size needs, so firms queue to scale up.`
  };
  h += `<p>${tightText[tight]}</p>`;
  const recs = [];
  if (!p.listing) recs.push(["money", "Open a listing route for pre-revenue biotech firms", "Let firms list once they have a paying licence partner or a completed first-in-human trial. Hong Kong, Shanghai and Seoul list pre-revenue biotech at scale. SEBI's working group on the Innovators Growth Platform, set up on 4 November 2026, is the natural place to do this.", "https://www.sebi.gov.in/sebi_data/attachdocs/nov-2026/1793796577714.pdf"]);
  if (!p.royalty) recs.push(["money", "Let Indian funds buy royalty and milestone income", "Licensing is the largest capital event for Indian biotech firms. Allowing funds to buy future licence payments gives firms money without selling equity at the earliest, cheapest stage.", null]);
  if (p.deployRate < 0.9) recs.push(["money", "Put a deploy-or-return clock on public risk money", `On these settings only ${Math.round(p.deployRate * 100)} per cent of allocated public money reaches firms. More fund managers for the ₹1 lakh crore RDI Scheme, each with a deadline to invest or return the money, would raise that share.`, "https://pib.gov.in/PressReleasePage.aspx?PRID=2150818"]);
  if (p.savings < 0.5) recs.push(["money", "Open a life-science window for insurance and pension money", "Long-term savers have no track record to commit against. A window run by specialist managers, inside existing investment limits, would build that record.", null]);
  if (!p.infraStatus) recs.push(["infra", "Give shared pilot plants, GLP test labs and BSL-3 labs infrastructure status", "Most of the capital the 2047 goal needs is ordinary, bankable capital. Adding these facilities to the Harmonised Master List of infrastructure opens long loans and infrastructure investors to them. Expanding the BioE3 bio-enabler pilot network alongside would let start-ups move from flask to pilot scale.", "https://pib.gov.in/PressReleasePage.aspx?PRID=2248433"]);
  if (tight === "infra" || !p.infraStatus) recs.push(["infra", "Publish access terms for national instruments", "List every publicly funded cryo-EM, sequencer, mass spectrometer and BSL-3 lab on the I-STEM portal with hourly rates, keep a share of hours for start-ups and industry, and let host institutes keep the fees to pay technicians.", null]);
  if (p.regMonths > 9) recs.push(["rules", "Route product approvals through one gateway with decision clocks", `At ${p.regMonths} months a decision, a single entry point with risk tiers and a published clock for each tier would cut waiting without lowering safety standards. A public action register with named owners and deadlines would show where decisions stall.`, "https://pib.gov.in/PressReleasePage.aspx?PRID=2219422"]);
  recs.push(["measure", "Measure the goal in value added as well", "The 10 per cent goal is set on revenue. A bioeconomy satellite account from MoSPI, in value-added terms and published alongside BIRAC's report, would show how much of each year's growth comes from new output and how much from new categories in the count.", null]);
  if (recs.length === 1 && !r.hitYear) recs.unshift(["money", "The levers in this model are all switched on", "The remaining gap has to come from faster growth of the established part (fermentation, vaccines, biosimilars) or from levers outside this model, such as exports, feedstock supply and skills.", null]);
  h += `<h4 style="margin-top:14px">What would help, on these settings</h4>` + recs.map(([c, t, b, u]) => `<div class="rec ${c}"><b>${t}</b><br>${b} ${u ? linkify(u, "source") : ""}</div>`).join("");
  $("#labNarr").innerHTML = h;
}

/* ================= 9. METHOD: building the formula ================= */
VIEWS.method = function () {
  const base = Object.assign({}, BioModel.DEFAULTS, modelBase());
  const gdpPath = BioModel.run(base).series.map(d => d.gdp);
  const simple = g => { const out = []; let B = base.B0; for (let i = 0; i <= 22; i++) { out.push({ x: 2025 + i, y: B }); B *= 1 + g; } return out; };
  const twoPart = (gR, gO) => { const out = []; let R = base.R0, O = base.B0 - base.R0; for (let i = 0; i <= 22; i++) { out.push({ x: 2025 + i, y: R + O }); R *= 1 + gR; O *= 1 + gO; } return out; };
  const toB = r => r.series.map(d => ({ x: d.year, y: d.B }));
  const toS = r => r.series.map(d => ({ x: d.year, y: d.share * 100 }));
  const Freg0 = Math.pow(base.regRef / base.regMonths, base.beta);
  const steps = [
    { t: "1. One growth rate",
      f: `B<sub>t+1</sub> = B<sub>t</sub> × (1 + <span class="term new">g</span>)`,
      x: `<p>Start with the simplest possible model: the bioeconomy, B, grows by the same percentage every year. With g at 10 per cent, roughly the underlying pace once newly counted categories are set aside, the sector reaches about ${fmt.bnShort(simple(0.10)[22].y)} in 2047.</p><p>To hit NITI Aayog's $2.6 trillion, g would need to be about 12.5 per cent every year for 22 years. The rest of the model asks what it would take to lift growth by those two and a half points.</p>`,
      s: () => [{ name: "g = 10%", color: COL.teal, values: simple(0.10) }, { name: "g = 12.5% (meets NITI path)", color: COL.sand, values: simple(0.125), dash: "5 4" }], noNiti: true },
    { t: "2. Two parts",
      f: `B = <span class="term new">R</span> + <span class="term new">O</span>,&nbsp; R<sub>t+1</sub> = R<sub>t</sub>(1 + g<sub>R</sub>),&nbsp; O<sub>t+1</sub> = O<sub>t</sub>(1 + g<sub>O</sub>)`,
      x: `<p>Split B into R, the research-intensive firms (new biologics, research services, data platforms), worth about $${base.R0} billion, and O, the established industry, worth the remaining $${(base.B0 - base.R0).toFixed(0)} billion.</p><p>The two grow at different speeds. If R grows at 14.7 per cent and O at 9.7 per cent, the whole sector starts at about 10.1 per cent and speeds up slowly as R becomes a bigger share. Splitting the sector matters because the policies that help R are not the ones that help O.</p>`,
      s: () => [{ name: "two parts", color: COL.teal, values: twoPart(0.147, 0.097) }, { name: "one rate (10%)", color: COL.slate, values: simple(0.10), dash: "4 4" }] },
    { t: "3. Money coverage",
      f: `g<sub>R</sub> = g<sub>max</sub> × <span class="term new">C<sup>α</sup></span>,&nbsp; C = money reaching research firms ÷ money they need`,
      x: `<p>Research firms without revenue grow only as fast as someone pays for their trials and pilot runs. C is the ratio of risk money that reaches them to what they need. In 2025 about $${base.supply0} billion was raised by the whole sector; the model assumes ${Math.round(base.phi * 100)} per cent of it reaches research-stage firms and adds public money at ${Math.round(base.deployRate * 100)} per cent of what is allocated. Need is set at 6.9 cents per dollar of R's output, which gives about $3 billion a year by 2030 if R grows at 20 per cent. That puts C at about 0.75 today.</p><p>The exponent α is 0.5. Growth responds to money, but with diminishing returns: doubling C lifts growth by about 41 per cent. g<sub>max</sub> is 20 per cent, the growth R would need to reach the 2047 goal, and is set so that today's C and regulatory clock reproduce R's current pace of about 14.7 per cent.</p><p>The dashed line shows the same model when a listing route opens in 2027: money recycles from exits, C stops falling, and R keeps growing faster.</p>`,
      s: () => { const a = BioModel.run(Object.assign({}, base, { gRmax: base.gRmax * Freg0, beta: 0, gamma: 0, gammaO: 0 })); const b = BioModel.run(Object.assign({}, base, { gRmax: base.gRmax * Freg0, beta: 0, gamma: 0, gammaO: 0, listing: true })); return [{ name: "with money", color: COL.teal, values: toB(a) }, { name: "with listing route", color: COL.sky, values: toB(b), dash: "6 4" }]; } },
    { t: "4. Regulatory clock",
      f: `g<sub>R</sub> = g<sub>max</sub> × C<sup>α</sup> × <span class="term new">(6 ÷ T)<sup>β</sup></span>`,
      x: `<p>T is the average number of months to a regulatory decision. Each month of waiting is a month of spending without revenue, which raises the money a firm needs and lowers what investors will pay. The factor equals 1 when decisions take six months.</p><p>β is 0.15, a gentle effect: halving the clock lifts R's growth by about 11 per cent. It is deliberately smaller than α, because faster decisions help only once a firm has a product to submit. At the default of 18 months the factor is ${Freg0.toFixed(2)}. The dashed line shows a nine-month clock.</p>`,
      s: () => { const a = BioModel.run(Object.assign({}, base, { gamma: 0, gammaO: 0 })); const b = BioModel.run(Object.assign({}, base, { gamma: 0, gammaO: 0, regMonths: 9 })); return [{ name: "18 months", color: COL.teal, values: toB(a) }, { name: "9 months", color: COL.lav, values: toB(b), dash: "6 4" }]; } },
    { t: "5. Shared capacity",
      f: `g<sub>R</sub> = g<sub>max</sub> × C<sup>α</sup> × (6 ÷ T)<sup>β</sup> × <span class="term new">(I ÷ Q)<sup>γ</sup></span>,&nbsp; g<sub>O</sub> = g<sub>O,base</sub> × (I ÷ Q)<sup>γ/2</sup>`,
      x: `<p>I is shared pilot, testing and fermentation capacity, as an index that starts at 1. Q is the capacity the sector needs, which grows with output. When capacity grows more slowly than the sector, I ÷ Q falls below 1 and firms queue to scale up.</p><p>γ is 0.3 for the research part and half that for the established part, which mostly owns its plants. Capacity grows 8 per cent a year by default, a little slower than the sector, so the factor slowly drags growth. Infrastructure status adds 5 points a year, shown by the dashed line.</p>`,
      s: () => { const a = BioModel.run(base); const b = BioModel.run(Object.assign({}, base, { infraStatus: true })); return [{ name: "8% capacity growth", color: COL.teal, values: toB(a) }, { name: "with infrastructure status", color: COL.sand, values: toB(b), dash: "6 4" }]; } },
    { t: "6. Share of GDP",
      f: `share<sub>t</sub> = (R<sub>t</sub> + O<sub>t</sub>) ÷ <span class="term new">GDP<sub>t</sub></span>`,
      x: `<p>The goal is a share of GDP, so GDP has to grow too. GDP in 2025 is the bioeconomy divided by its reported share (${fmt.bnShort(base.B0 / base.share2025)}). It then follows the IMF projection to $${(base.gdp2031 / 1000).toFixed(1)} trillion in 2031 and grows by ${(base.gdpGrowthLate * 100).toFixed(1)} per cent a year in dollars after that, reaching about ${fmt.bnShort(gdpPath[22])} in 2047.</p><p>This is why the goal is demanding: a sector that grows at 10 per cent a year barely gains share on an economy growing at 8.5 per cent. On the default settings the share reaches about ${fmt.pct(BioModel.run(base).last.share, 1)} in 2047.</p>`,
      s: () => [{ name: "share of GDP", color: COL.teal, values: toS(BioModel.run(base)) }], share: true },
    { t: "7. Uncertainty",
      f: `400 runs with g<sub>O</sub>, g<sub>max</sub>, GDP growth and α each drawn around their settings`,
      x: `<p>No one knows next decade's growth rates. The model therefore runs 400 times. In each run, the established part's growth, g<sub>max</sub>, GDP growth and α are drawn from bell curves centred on the chosen settings (standard deviations of 1.4, 2, 1.2 and 10 points respectively), and each year carries a small random wobble.</p><p>The shaded band holds the middle 80 per cent of the runs. The share of runs above 10 per cent in 2047 is the chance the lab reports. On default settings it is ${Math.round(BioModel.monteCarlo(base, 400, 11).prob * 100)} in 100.</p>`,
      s: () => [{ name: "share of GDP", color: COL.teal, values: toS(BioModel.run(base)) }], share: true, band: true }
  ];
  const sp = $("#stepper"); sp.innerHTML = "";
  let cur = 0;
  steps.forEach((s, i) => { const b = el("button", {}, s.t); b.onclick = () => go(i); sp.appendChild(b); });
  const nxt = el("button", { style: "border-color:var(--teal);color:var(--teal)" }, "Next step →"); nxt.onclick = () => go((cur + 1) % steps.length); sp.appendChild(nxt);
  function go(i) {
    cur = i; $$("#stepper button").forEach((b, j) => b.classList.toggle("on", j === i));
    $("#buildFormula").innerHTML = steps[i].f; $("#buildText").innerHTML = steps[i].x;
    const st = steps[i];
    if (st.share) {
      const bands = st.band ? (mc => [{ color: COL.teal, opacity: .15, values: mc.bands.map(b => ({ x: b.year, y0: b.p10 * 100, y1: b.p90 * 100 })) }])(BioModel.monteCarlo(base, 400, 11)) : [];
      CH.line("#chBuild", st.s(), { h: 330, yFmt: v => v + "%", yMax: 12, hlines: [{ y: 10, label: "10% goal" }], bands, xTicks: 6, m: { r: 110 } });
    } else {
      CH.line("#chBuild", st.s().concat(st.noNiti ? [] : [{ name: "NITI path", color: COL.coral, dash: "2 4", width: 2, values: nitiPath() }]), { h: 330, yFmt: v => (v >= 1000 ? "$" + (v / 1000) + "tn" : "$" + v + "bn"), xTicks: 6, yMax: 2900, m: { r: 150 } });
    }
  }
  go(0);

  // exponent explorer
  const drawExp = () => {
    const a = +$("#expRange").value; $("#expOut").textContent = a.toFixed(2);
    const xs = d3.range(0.1, 2.01, 0.05);
    CH.line("#chExp", [{ name: "exponent 1", color: COL.slate, dash: "4 4", width: 2, values: xs.map(x => ({ x, y: x })) }, { name: "exponent " + a.toFixed(2), color: COL.teal, values: xs.map(x => ({ x, y: Math.pow(x, a) })) }],
      { h: 280, xDomain: [0, 2], yMax: 2.1, yFmt: d3.format(".1f"), xFmt: d3.format(".1f"), animate: false, xTicks: 5, m: { r: 110 }, notes: [{ x: 1, text: "today's level" }] });
    $("#chExp").insertAdjacentHTML("beforeend", `<p class="small">Horizontal axis: the factor (for example, money coverage). Vertical axis: its effect on growth. With exponent ${a.toFixed(2)}, doubling the factor multiplies growth by ${Math.pow(2, a).toFixed(2)}.</p>`);
  };
  $("#expRange").oninput = drawExp; drawExp();

  $("#paramTable").innerHTML = `<thead><tr><th>Value</th><th>Number</th><th>Kind</th><th>Basis</th></tr></thead><tbody>` + D("model_parameters").map(r => `<tr><td>${r.label}</td><td class="num">${r.value} <span class="small">${r.unit}</span></td><td>${r.kind}</td><td class="small">${r.basis} ${linkify(r.source_url, "source")}</td></tr>`).join("") + "</tbody>";
};
