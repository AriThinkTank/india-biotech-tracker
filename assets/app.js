/* India Biotech Tracker — core: tabs, data loading, shared chart helpers */
const APP = { data: {}, from: {}, loaded: false, rendered: {} };
const TABS = [
  ["overview", "Overview"], ["union", "Union policy"], ["states", "States"], ["industry", "Industry map"],
  ["tracker", "Project tracker"], ["regulation", "Regulation"], ["money", "Money"], ["lab", "Pathways Lab"],
  ["method", "How it works"], ["sources", "Sources and data"]
];
const COL = {
  teal: "#3E8E87", sky: "#5B9BC6", lav: "#8F84C9", sage: "#7FAF7A", sand: "#DDB07A", coral: "#DE8E74", rose: "#D48DA0", slate: "#9AA5AD",
  ink: "#2F3B45", muted: "#6E7A82", line: "#E4E0D6"
};
const SEG = { BioIndustrial: COL.teal, BioPharma: COL.sky, BioServices: COL.lav, BioAgri: COL.sage };
const DOMAIN_COL = {
  "BioPharma": COL.sky, "BioAgri": COL.sage, "BioIndustrial": COL.teal, "BioServices": COL.lav, "Finance": COL.sand, "Cross-cutting": COL.rose
};
const STATUS_COL = {
  "Operational": "#5E9F6E", "Advanced stage": "#6FA8C9", "Under construction": "#DDA75E", "Under development": "#B79AD3",
  "Approved": "#8F84C9", "Announced": "#B9B3A6", "Not producing": "#D98068", "Moved out of Union scheme": "#A7AEB4"
};
const STATUS_ORDER = ["Operational", "Advanced stage", "Under construction", "Under development", "Approved", "Announced", "Not producing", "Moved out of Union scheme"];
const FAC_COL = {
  "Bulk drugs and APIs": "#DDA75E", "Fermentation APIs and KSMs": "#C98A5B", "Medical devices": "#6FA8C9", "Vaccines": "#D48DA0",
  "Advanced bioethanol": "#7FAF7A", "Biofoundries and shared R&D": "#8F84C9", "Clusters and parks": "#3E8E87",
  "Biosimilars and biologics": "#5B9BC6", "CRO, CDMO and services": "#A08CC4", "Agri-biotech seeds": "#9CBF6E"
};

/* ---------- utilities ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const el = (tag, attrs = {}, html = "") => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); e.innerHTML = html; return e; };
const num = v => { if (v === null || v === undefined) return NaN; const s = String(v).replace(/[,₹$\s]/g, ""); return s === "" ? NaN : +s; };
const has = v => !(v === null || v === undefined || String(v).trim() === "" || (typeof v === "number" && isNaN(v)));
const fmt = {
  bn: v => "$" + (v >= 1000 ? (v / 1000).toFixed(2) + " trillion" : (v >= 100 ? d3.format(",.0f")(v) : d3.format(",.1f")(v)) + " billion"),
  bnShort: v => "$" + (v >= 1000 ? (v / 1000).toFixed(1) + "tn" : (v >= 100 ? d3.format(",.0f")(v) : d3.format(",.1f")(v)) + "bn"),
  cr: v => "₹" + d3.format(",.0f")(v) + " crore",
  pct: (v, d = 1) => (v * 100).toFixed(d) + "%",
  int: v => d3.format(",")(Math.round(v)),
  date: s => { const d = parseDate(s); return d ? d3.timeFormat("%-d %b %Y")(d) : (s || "—"); },
  month: s => { const d = parseDate(s); return d ? d3.timeFormat("%b %Y")(d) : "—"; }
};
function parseDate(s) {
  if (!has(s)) return null;
  s = String(s).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^Date\((\d+),(\d+),(\d+)/); if (m) return new Date(+m[1], +m[2], +m[3]);           // gviz date
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[1] - 1, +m[2]);   // gviz m/d/yyyy
  m = s.match(/^(\d{4})$/); if (m) return new Date(+m[1], 0, 1);
  const d = new Date(s); return isNaN(d) ? null : d;
}
function linkify(url, text) { return has(url) ? `<a href="${url}" target="_blank" rel="noopener">${text || hostOf(url)}</a>` : ""; }
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } }

/* ---------- CSV ---------- */
function parseCSV(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim());
  return rows.filter(r => r.some(x => x.trim() !== "")).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

/* ---------- data loading: Google Sheet first, bundled CSV second ---------- */
async function loadTab(name, sheetId) {
  if (sheetId) {
    try {
      const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}&t=${Date.now()}`;
      const r = await fetch(url, { cache: "no-store" });
      if (r.ok) { const t = await r.text(); if (t && !t.trim().startsWith("<") && t.includes(",")) return { text: t, from: "sheet" }; }
    } catch (e) { /* fall through to the bundled copy */ }
  }
  const r = await fetch(`data/${name}.csv`, { cache: "no-cache" });
  return { text: await r.text(), from: "local" };
}
async function loadAll() {
  const cfg = window.TRACKER_CONFIG || { tabs: [] };
  const res = await Promise.all(cfg.tabs.map(t => loadTab(t, cfg.sheetId).then(r => [t, r])));
  let all = "";
  res.forEach(([t, r]) => { APP.data[t] = parseCSV(r.text); APP.from[t] = r.from; APP.text = APP.text || {}; APP.text[t] = r.text; all += r.text; });
  const live = Object.values(APP.from).filter(x => x === "sheet").length;
  const now = new Date();
  APP.loadedAt = now;
  // the date up to which the data have been updated is recorded in the sheet itself
  const meta = (APP.data.about_data || [])[0] || {};
  APP.meta = meta;
  APP.asOf = parseDate(meta.data_updated_to);
  const asOfTxt = APP.asOf ? d3.timeFormat("%-d %B %Y")(APP.asOf) : null;
  APP.asOfTxt = asOfTxt;
  $("#dataStatus").textContent = (asOfTxt ? `Data updated to ${asOfTxt}` : "Update date not recorded") + (live ? " · live sheet" : " · stored copy");
  $("#dataPill").title = live ? `Read from the live data sheet at ${d3.timeFormat("%H:%M on %-d %b %Y")(now)}` : "The live sheet is not configured or could not be reached, so the copy stored with the site is in use";
  $("#footStamp").textContent = (asOfTxt ? `Data updated to ${asOfTxt}` : "Update date not recorded") + (live ? ` · ${live} of ${res.length} datasets read from the live sheet` : " · using the copy of the data stored with the site");
  $$(".asof").forEach(n => n.textContent = asOfTxt || "the latest update");
  // tell returning readers when the data have changed since their last visit
  try {
    const h = hash(all), prev = localStorage.getItem("bt_hash"), prevAt = localStorage.getItem("bt_at");
    if (prev && prev !== h) {
      const n = $("#changeNotice"); n.style.display = "block";
      n.innerHTML = `The data have been updated since the last visit${prevAt ? " on " + d3.timeFormat("%-d %b %Y")(new Date(+prevAt)) : ""}. Charts and the tracker below use the new numbers.`;
    }
    localStorage.setItem("bt_hash", h); localStorage.setItem("bt_at", String(now.getTime()));
  } catch (e) { }
  APP.loaded = true;
}

/* ---------- tabs ---------- */
function buildTabs() {
  const nav = $("#tabs");
  TABS.forEach(([id, label], i) => {
    const b = el("button", { class: "tab", role: "tab", "aria-selected": "false", "data-id": id }, `<span class="n">${i + 1}</span>${label}`);
    b.onclick = () => showTab(id, true);
    nav.appendChild(b);
  });
  $$(".next").forEach(box => {
    const p = box.dataset.prev, n = box.dataset.next;
    const name = id => TABS.find(t => t[0] === id)[1];
    if (p) { const b = el("button", {}, `← Previous chapter<b>${name(p)}</b>`); b.onclick = () => showTab(p, true); box.appendChild(b); }
    if (n) { const b = el("button", { style: "text-align:right" }, `Next chapter →<b>${name(n)}</b>`); b.onclick = () => showTab(n, true); box.appendChild(b); }
  });
}
function showTab(id, scroll) {
  if (!TABS.find(t => t[0] === id)) id = "overview";
  $$(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.id === id ? "true" : "false"));
  $$(".panel").forEach(p => p.classList.toggle("active", p.id === id));
  if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
  if (APP.loaded && !APP.rendered[id] && typeof VIEWS !== "undefined" && VIEWS[id]) { APP.rendered[id] = true; try { VIEWS[id](); } catch (e) { console.error(id, e); } }
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  if (window.onTabShown) window.onTabShown(id);
}

/* ---------- tooltip ---------- */
const tip = {
  show(ev, html) { const t = $("#tip"); t.innerHTML = html; t.style.opacity = 1; this.move(ev); },
  move(ev) { const t = $("#tip"); const w = t.offsetWidth, h = t.offsetHeight; let x = ev.clientX + 14, y = ev.clientY + 14; if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y + h > innerHeight - 8) y = ev.clientY - h - 14; t.style.left = x + "px"; t.style.top = y + "px"; },
  hide() { $("#tip").style.opacity = 0; }
};

/* ---------- animated counter ---------- */
function countUp(node, to, f, dur = 1400) {
  const t0 = performance.now();
  function step(t) { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); node.textContent = f(to * e); if (k < 1) requestAnimationFrame(step); }
  requestAnimationFrame(step);
}

/* ---------- chart helpers ---------- */
const CH = {};
CH.frame = function (sel, w, h, m) {
  const host = typeof sel === "string" ? $(sel) : sel; host.innerHTML = "";
  const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("preserveAspectRatio", "xMidYMid meet");
  const g = svg.append("g").attr("transform", `translate(${m.l},${m.t})`);
  return { svg, g, iw: w - m.l - m.r, ih: h - m.t - m.b };
};
// horizontal bars: data [{label, value, color, title, url}]
CH.hbar = function (sel, data, o = {}) {
  const rowH = o.rowH || 30, m = { t: 6, r: o.r || 80, b: 6, l: o.l || 190 };
  const hostW = (typeof sel === "string" ? $(sel) : sel).clientWidth;
  const W = hostW > 300 ? hostW : (o.w || 640), H = m.t + m.b + data.length * rowH;
  const { svg, g, iw } = CH.frame(sel, W, H, m);
  const x = d3.scaleLinear().domain([0, o.max || d3.max(data, d => d.value) || 1]).range([0, iw]);
  const y = d3.scaleBand().domain(data.map(d => d.label)).range([0, data.length * rowH]).padding(0.28);
  g.selectAll("text.l").data(data).join("text").attr("class", "lbl").attr("x", -10).attr("y", d => y(d.label) + y.bandwidth() / 2).attr("dy", "0.35em").attr("text-anchor", "end").text(d => d.label);
  const bars = g.selectAll("rect").data(data).join("rect").attr("x", 0).attr("y", d => y(d.label)).attr("height", y.bandwidth()).attr("rx", 5)
    .attr("fill", d => d.color || o.color || COL.teal).attr("width", 0)
    .style("cursor", d => d.url ? "pointer" : "default")
    .on("mousemove", (ev, d) => tip.show(ev, d.title || `<b>${d.label}</b><br>${(o.fmt || fmt.int)(d.value)}`)).on("mouseleave", tip.hide)
    .on("click", (ev, d) => { if (d.url) window.open(d.url, "_blank"); if (o.onClick) o.onClick(d); });
  bars.transition().duration(900).delay((d, i) => i * 40).attr("width", d => Math.max(1, x(d.value)));
  g.selectAll("text.v").data(data).join("text").attr("class", "lbl-b num").attr("y", d => y(d.label) + y.bandwidth() / 2).attr("dy", "0.35em")
    .attr("x", 6).text(d => (o.fmt || fmt.int)(d.value)).transition().duration(900).delay((d, i) => i * 40).attr("x", d => x(d.value) + 6);
  return svg;
};
// line chart: series [{name, color, values:[{x,y,url,label}], dash, width, area:[{x,y0,y1}]}]
CH.line = function (sel, series, o = {}) {
  const hostW = (typeof sel === "string" ? $(sel) : sel).clientWidth;
  const W = hostW > 300 ? hostW : (o.w || 640), H = o.h || 320, m = Object.assign({ t: 16, r: 90, b: 34, l: 56 }, o.m || {});
  const { svg, g, iw, ih } = CH.frame(sel, W, H, m);
  const all = series.flatMap(s => s.values).concat((o.bands || []).flatMap(b => b.values.flatMap(v => [{ x: v.x, y: v.y0 }, { x: v.x, y: v.y1 }])));
  const x = d3.scaleLinear().domain(o.xDomain || d3.extent(all, d => d.x)).range([0, iw]);
  const yMax = o.yMax || d3.max(all, d => d.y) * 1.08;
  const y = o.log ? d3.scaleLog().domain([o.yMin || Math.max(1, d3.min(all, d => d.y) * 0.8), yMax]).range([ih, 0]).nice()
    : d3.scaleLinear().domain([o.yMin || 0, yMax]).range([ih, 0]).nice();
  g.append("g").attr("class", "grid-l").call(d3.axisLeft(y).ticks(5, o.log ? "~s" : undefined).tickSize(-iw).tickFormat(""));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(o.xTicks || 8).tickFormat(o.xFmt || d3.format("d")));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5).tickFormat(o.yFmt || (o.log ? d3.format("~s") : d3.format("~s"))));
  if (o.yLabel) g.append("text").attr("class", "lbl").attr("x", -m.l + 4).attr("y", -6).text(o.yLabel);
  (o.bands || []).forEach(b => {
    g.append("path").datum(b.values).attr("fill", b.color).attr("opacity", b.opacity || 0.18)
      .attr("d", d3.area().x(d => x(d.x)).y0(d => y(d.y0)).y1(d => y(d.y1)).curve(d3.curveMonotoneX));
  });
  (o.hlines || []).forEach(h => {
    g.append("line").attr("x1", 0).attr("x2", iw).attr("y1", y(h.y)).attr("y2", y(h.y)).attr("stroke", h.color || COL.coral).attr("stroke-dasharray", "5 5").attr("stroke-width", 1.5);
    g.append("text").attr("class", "lbl").attr("x", iw + 6).attr("y", y(h.y)).attr("dy", "0.35em").attr("fill", h.color || COL.coral).text(h.label);
  });
  series.forEach(s => {
    const line = d3.line().defined(d => has(d.y)).x(d => x(d.x)).y(d => y(d.y)).curve(s.step ? d3.curveStepAfter : d3.curveMonotoneX);
    const p = g.append("path").datum(s.values).attr("fill", "none").attr("stroke", s.color).attr("stroke-width", s.width || 2.6)
      .attr("stroke-dasharray", s.dash || null).attr("opacity", s.opacity || 1).attr("d", line);
    if (!s.dash && o.animate !== false) { const L = p.node().getTotalLength(); p.attr("stroke-dasharray", `${L} ${L}`).attr("stroke-dashoffset", L).transition().duration(1100).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0).on("end", function () { d3.select(this).attr("stroke-dasharray", null); }); }
    if (s.points) {
      g.selectAll(null).data(s.values.filter(d => has(d.y))).join("circle").attr("cx", d => x(d.x)).attr("cy", d => y(d.y)).attr("r", s.r || 5)
        .attr("fill", s.hollow ? "#fff" : s.color).attr("stroke", s.color).attr("stroke-width", 2).style("cursor", d => d.url ? "pointer" : "default")
        .on("mousemove", (ev, d) => tip.show(ev, d.label || `<b>${d.x}</b>: ${(o.tipFmt || d3.format(",.1f"))(d.y)}`)).on("mouseleave", tip.hide)
        .on("click", (ev, d) => d.url && window.open(d.url, "_blank"));
    }
    if (s.name && s.endLabel !== false) {
      const last = s.values.filter(d => has(d.y)).slice(-1)[0];
      if (last) g.append("text").attr("class", "lbl").attr("x", x(last.x) + 8).attr("y", y(last.y)).attr("dy", "0.35em").attr("fill", s.color).style("font-weight", 600).text(s.name);
    }
  });
  (o.notes || []).forEach(n => {
    g.append("line").attr("x1", x(n.x)).attr("x2", x(n.x)).attr("y1", 0).attr("y2", ih).attr("stroke", COL.line).attr("stroke-dasharray", "3 3");
    g.append("text").attr("class", "lbl").attr("x", x(n.x) + 4).attr("y", 12).text(n.text);
  });
  return { svg, g, x, y, iw, ih };
};
// donut
CH.donut = function (sel, data, o = {}) {
  const W = 420, H = 320, R = 130;
  const host = $(sel); host.innerHTML = "";
  const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${H}`);
  const g = svg.append("g").attr("transform", `translate(${W / 2 - 60},${H / 2})`);
  const pie = d3.pie().value(d => d.value).sort(null).padAngle(0.012);
  const arc = d3.arc().innerRadius(R * 0.58).outerRadius(R).cornerRadius(5);
  const arcH = d3.arc().innerRadius(R * 0.58).outerRadius(R + 8).cornerRadius(5);
  const total = d3.sum(data, d => d.value);
  const paths = g.selectAll("path").data(pie(data)).join("path").attr("fill", d => d.data.color).style("cursor", "pointer")
    .on("mousemove", (ev, d) => tip.show(ev, `<b>${d.data.label}</b><br>${fmt.bn(d.data.value)} · ${fmt.pct(d.data.value / total)}`))
    .on("mouseleave", tip.hide).on("click", (ev, d) => { paths.attr("d", arc); d3.select(ev.currentTarget).attr("d", arcH); o.onClick && o.onClick(d.data); });
  paths.transition().duration(1000).attrTween("d", d => { const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d); return t => arc(i(t)); });
  g.append("text").attr("text-anchor", "middle").attr("dy", "-0.2em").style("font", "600 26px Lora").attr("fill", COL.ink).text(fmt.bnShort(total));
  g.append("text").attr("text-anchor", "middle").attr("dy", "1.3em").attr("class", "lbl").text(o.centre || "");
  const lg = svg.append("g").attr("transform", `translate(${W / 2 + 95},${H / 2 - data.length * 16})`);
  data.forEach((d, i) => {
    const r = lg.append("g").attr("transform", `translate(0,${i * 32})`).style("cursor", "pointer").on("click", () => o.onClick && o.onClick(d));
    r.append("circle").attr("r", 7).attr("cy", 0).attr("fill", d.color);
    r.append("text").attr("x", 14).attr("dy", "0.35em").attr("class", "lbl-b").text(d.label);
    r.append("text").attr("x", 14).attr("y", 16).attr("dy", "0.35em").attr("class", "lbl").text(`${fmt.bnShort(d.value)} · ${fmt.pct(d.value / total, 0)}`);
  });
};

/* ---------- header animation: a slowly turning double helix ---------- */
function helix() {
  const svg = d3.select("#helix"); const W = 640, H = 170; svg.attr("viewBox", `0 0 ${W} ${H}`).attr("preserveAspectRatio", "xMaxYMid slice");
  const n = 34, g = svg.append("g");
  const rungs = d3.range(n).map(i => ({ i }));
  const L = g.selectAll("line").data(rungs).join("line").attr("stroke", "#BFD9D3").attr("stroke-width", 1.4);
  const A = g.selectAll("circle.a").data(rungs).join("circle").attr("class", "a").attr("r", 4.2).attr("fill", COL.teal).attr("opacity", .55);
  const B = g.selectAll("circle.b").data(rungs).join("circle").attr("class", "b").attr("r", 4.2).attr("fill", COL.lav).attr("opacity", .55);
  function frame(t) {
    const ph = t / 2400;
    rungs.forEach(d => { const x = 40 + d.i * (W - 60) / n, a = d.i * 0.42 + ph; d.x = x; d.y1 = H / 2 + Math.sin(a) * 52; d.y2 = H / 2 - Math.sin(a) * 52; d.z = Math.cos(a); });
    L.attr("x1", d => d.x).attr("x2", d => d.x).attr("y1", d => d.y1).attr("y2", d => d.y2).attr("opacity", d => 0.25 + 0.25 * Math.abs(d.z));
    A.attr("cx", d => d.x).attr("cy", d => d.y1).attr("r", d => 3 + 1.8 * (d.z + 1) / 2);
    B.attr("cx", d => d.x).attr("cy", d => d.y2).attr("r", d => 3 + 1.8 * (1 - d.z) / 2);
    if (!document.hidden) requestAnimationFrame(frame); else setTimeout(() => requestAnimationFrame(frame), 500);
  }
  requestAnimationFrame(frame);
}

/* ---------- start ---------- */
window.addEventListener("DOMContentLoaded", async () => {
  buildTabs(); helix();
  const first = (location.hash || "#overview").slice(1);
  showTab(first, false);
  try { await loadAll(); } catch (e) { $("#dataStatus").textContent = "Could not load data"; console.error(e); return; }
  APP.rendered = {}; showTab(first, false);
});
window.addEventListener("hashchange", () => showTab(location.hash.slice(1), false));
