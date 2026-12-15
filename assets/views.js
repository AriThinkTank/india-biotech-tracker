/* India Biotech Tracker — chapter views */
const D = n => APP.data[n] || [];
const H = key => { const r = D("headlines").find(x => x.key === key); return r ? Object.assign({}, r, { v: num(r.value) }) : { v: NaN, label: key, note: "", source_url: "" }; };

const VIEWS = {};

/* ================= 1. OVERVIEW ================= */
VIEWS.overview = function () {
  const k = $("#kpis"); k.innerHTML = "";
  const cards = [
    ["bioeconomy_2025", "teal", v => "$" + v.toFixed(1) + "bn"],
    ["share_gdp_2025", "sky", v => v.toFixed(1) + "%"],
    ["growth_2025", "sand", v => v.toFixed(0) + "%"],
    ["startups_2025", "lav", v => fmt.int(v)],
    ["target_2047", "sage", v => "$" + (v / 1000).toFixed(1) + "tn"]
  ];
  cards.forEach(([key, cls, f]) => {
    const h = H(key);
    const c = el("div", { class: `card kpi ${cls}` }, `<div class="v num">0</div><div class="l">${h.label}</div><div class="s">${h.note} ${linkify(h.source_url, "source")}</div>`);
    k.appendChild(c); if (!isNaN(h.v)) countUp(c.querySelector(".v"), h.v, f);
  });

  // series
  const ser = D("bioeconomy_series").map(r => ({ x: +r.year, y: num(r.value_usd_bn), url: r.source_url, label: `<b>${r.year}</b>: ${fmt.bn(num(r.value_usd_bn))}<br><span class="small">${r.note}</span>` })).sort((a, b) => a.x - b.x);
  const tg = D("targets").map(r => ({ x: +r.year, y: num(r.value_usd_bn), url: r.source_url, label: `<b>${r.year} · ${r.by}</b>: ${fmt.bn(num(r.value_usd_bn))}<br><span class="small">${r.note}</span>` })).sort((a, b) => a.x - b.x);
  const last = ser[ser.length - 1];
  const drawSeries = log => CH.line("#chSeries", [
    { name: "Reported", color: COL.teal, values: ser, points: true },
    { name: "Official goals", color: COL.coral, values: [last].concat(tg), dash: "6 5", points: true, hollow: true }
  ], { log, h: 330, yFmt: v => (v >= 1000 ? "$" + (v / 1000) + "tn" : "$" + v + "bn"), xDomain: [2014, 2047], yLabel: "US$ billion" });
  drawSeries(false);
  $$("#seriesScale .chip").forEach(b => b.onclick = () => { $$("#seriesScale .chip").forEach(x => x.classList.remove("on")); b.classList.add("on"); drawSeries(b.dataset.s === "log"); });

  // donut + sub-segments
  const latestYear = d3.max(D("segments"), r => +r.year);
  const segs = D("segments").filter(r => +r.year === latestYear).map(r => ({ label: r.segment, value: num(r.value_usd_bn), color: SEG[r.segment] || COL.slate }));
  const showSub = seg => {
    const subs = D("subsegments").filter(r => r.segment === seg.label).map(r => ({ label: r.subsegment, value: num(r.value_usd_bn_2025), color: seg.color })).sort((a, b) => b.value - a.value);
    $("#subList").innerHTML = `<h4 style="margin-top:8px">${seg.label}: ${fmt.bn(seg.value)}</h4><div class="chart" id="chSub"></div>`;
    CH.hbar("#chSub", subs.map(d => Object.assign(d, { label: d.label.split(" (")[0] })), { fmt: v => "$" + v.toFixed(1) + "bn", l: 220, w: 470, rowH: 30, r: 60 });
  };
  CH.donut("#chDonut", segs, { centre: `in ${latestYear}`, onClick: showSub });
  showSub(segs[0]);

  // value-added slider
  const B = H("bioeconomy_2025").v, sh = H("share_gdp_2025").v / 100, gdp = B / sh;
  const drawVA = () => {
    const r = +$("#vaRange").value; $("#vaOut").textContent = Math.round(r * 100) + "%";
    const va = B * r / gdp;
    $("#vaFormula").innerHTML = `<span class="term">value-added share</span> = <span class="term">${B.toFixed(1)}</span> × <span class="term new">${r.toFixed(2)}</span> ÷ <span class="term">${d3.format(",.0f")(gdp)}</span> = <b>${fmt.pct(va)}</b>`;
    CH.hbar("#chVA", [
      { label: "Output basis (official)", value: sh * 100, color: COL.teal },
      { label: "Value-added basis", value: va * 100, color: COL.sky },
      { label: "Output share needed for 10% value added", value: 10 / r, color: COL.sand },
      { label: "2047 goal (output basis)", value: 10, color: COL.coral }
    ], { fmt: v => v.toFixed(1) + "%", l: 250, w: 520, rowH: 46, max: 34 });
  };
  $("#vaRange").oninput = drawVA; drawVA();

  // journey
  const J = [["union", "Chapter 2", "Union policy", "Forty years of decisions, from the 1989 biosafety rules to BioE3 and the 2047 roadmap."],
  ["states", "Chapter 3", "States", "Which states have biotech policies, and how output and start-ups are spread."],
  ["industry", "Chapter 4", "Industry map", "A map of projects, biofoundries and large sites, and what the industry makes."],
  ["tracker", "Chapter 5", "Project tracker", "Announced parks, plants and refineries, with their target dates and progress."],
  ["regulation", "Chapter 6", "Regulation", "Who approves what, step by step, for each kind of product."],
  ["money", "Chapter 7", "Money", "Where investment goes, where it does not, and how much capital 2047 needs."],
  ["lab", "Chapter 8", "Pathways Lab", "A system dynamics model to try out choices and see 2047 change."],
  ["method", "Chapter 9", "How it works", "The model's equation, built up one term at a time."]];
  $("#journey").innerHTML = "";
  J.forEach(([id, k2, t, p]) => { const c = el("div", { class: "jcard" }, `<div class="k">${k2}</div><h4>${t}</h4><p>${p}</p>`); c.onclick = () => showTab(id, true); $("#journey").appendChild(c); });
};

/* ================= 2. UNION POLICY ================= */
VIEWS.union = function () {
  const rows = D("union_policies").map(r => Object.assign({}, r, { d: parseDate(r.date), out: num(r.outlay_cr) })).filter(r => r.d).sort((a, b) => a.d - b.d);
  const domains = ["BioPharma", "BioAgri", "BioIndustrial", "BioServices", "Finance", "Cross-cutting"].filter(d => rows.some(r => r.domain === d))
    .concat([...new Set(rows.map(r => r.domain))].filter(d => !["BioPharma", "BioAgri", "BioIndustrial", "BioServices", "Finance", "Cross-cutting"].includes(d)));
  const typeCol = { Policy: COL.teal, Scheme: COL.sand, Regulation: COL.lav, Institution: COL.sky, Milestone: COL.sage, Report: COL.slate, Budget: COL.coral };
  // swimlane
  const W = 1100, Hh = 60 + domains.length * 46, m = { t: 20, r: 20, b: 30, l: 120 };
  const { g, iw, ih } = CH.frame("#chSwim", W, Hh, m);
  const x = d3.scaleTime().domain([new Date(1985, 0, 1), new Date(2027, 11, 31)]).range([0, iw]);
  const y = d3.scalePoint().domain(domains).range([10, ih - 10]);
  const rr = d3.scaleSqrt().domain([0, d3.max(rows, r => r.out || 0) || 1]).range([6, 26]);
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(d3.timeYear.every(5)));
  domains.forEach(dm => { g.append("line").attr("x1", 0).attr("x2", iw).attr("y1", y(dm)).attr("y2", y(dm)).attr("stroke", COL.line); g.append("text").attr("class", "lbl-b").attr("x", -12).attr("y", y(dm)).attr("dy", "0.35em").attr("text-anchor", "end").text(dm); });
  g.selectAll("circle").data(rows).join("circle").attr("cx", r => x(r.d)).attr("cy", r => y(r.domain)).attr("r", 0)
    .attr("fill", r => DOMAIN_COL[r.domain] || COL.slate).attr("fill-opacity", .7).attr("stroke", "#fff").attr("stroke-width", 1.5).style("cursor", "pointer")
    .on("mousemove", (ev, r) => tip.show(ev, `<b>${r.title}</b><br>${fmt.date(r.date)} · ${r.type}${r.out ? "<br>" + fmt.cr(r.out) : ""}`)).on("mouseleave", tip.hide)
    .on("click", (ev, r) => { const c = document.getElementById("pc-" + r.id); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.style.boxShadow = "0 0 0 3px " + COL.sand; setTimeout(() => c.style.boxShadow = "", 1600); } })
    .transition().duration(700).delay((r, i) => i * 35).attr("r", r => r.out ? rr(r.out) : 6);

  // filters + timeline
  let dom = "All", newest = true;
  const fbox = $("#domFilter"); fbox.innerHTML = "";
  ["All"].concat(domains).forEach(dm => { const b = el("button", { class: "chip" + (dm === "All" ? " on" : "") }, dm); b.onclick = () => { dom = dm; $$("#domFilter .chip").forEach(c => c.classList.remove("on")); b.classList.add("on"); draw(); }; fbox.appendChild(b); });
  const ord = el("button", { class: "chip" }, "Oldest first"); ord.onclick = () => { newest = !newest; ord.textContent = newest ? "Oldest first" : "Newest first"; draw(); }; fbox.appendChild(ord);
  $("#typeLegend").innerHTML = Object.entries(typeCol).map(([t, c]) => `<span><span class="sw" style="background:${c}"></span>${t}</span>`).join("");
  function draw() {
    const list = rows.filter(r => dom === "All" || r.domain === dom).slice(); if (newest) list.reverse();
    const box = $("#timeline"); box.innerHTML = ""; let yr = null;
    list.forEach(r => {
      const Y = r.d.getFullYear(); if (Y !== yr) { yr = Y; box.appendChild(el("div", { class: "tl-year" }, String(Y))); }
      const c = el("div", { class: "tl-item", id: "pc-" + r.id }, `
        <div class="meta"><span class="badge" style="background:${typeCol[r.type] || COL.slate}22;color:${typeCol[r.type] || COL.ink}">${r.type}</span>
        <span class="badge" style="background:${(DOMAIN_COL[r.domain] || COL.slate)}22">${r.domain}</span><span>${fmt.date(r.date)}</span>${r.out ? `<span class="num">${fmt.cr(r.out)}</span>` : ""}</div>
        <h4>${r.title}</h4><div>${r.summary}</div>${has(r.what_changed) ? `<div class="changed"><b>What followed:</b> ${r.what_changed}</div>` : ""}
        <div class="src" style="margin-top:6px">${linkify(r.source_url, "Source: " + hostOf(r.source_url))}</div>`);
      box.appendChild(c);
    });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
    $$(".tl-item").forEach(n => io.observe(n));
  }
  draw();
};

/* ================= 3. STATES ================= */
VIEWS.states = function () {
  const sp = D("state_policies").map(r => Object.assign({}, r, { a: +r.year_start, b: has(r.year_end) ? +r.year_end : null }));
  const stCol = { "In force": COL.teal, "Superseded": COL.slate, "Announced": COL.sand };
  const rowsG = sp.sort((p, q) => p.state.localeCompare(q.state) || p.a - q.a);
  const W = 760, rh = 28, m = { t: 10, r: 20, b: 30, l: 230 };
  const { g, iw } = CH.frame("#chGantt", W, m.t + m.b + rowsG.length * rh, m);
  const x = d3.scaleLinear().domain([2000, 2032]).range([0, iw]);
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${rowsG.length * rh})`).call(d3.axisBottom(x).ticks(8).tickFormat(d3.format("d")));
  const ref = APP.asOf || new Date(); const now = ref.getFullYear() + ref.getMonth() / 12;
  g.append("line").attr("x1", x(now)).attr("x2", x(now)).attr("y1", 0).attr("y2", rowsG.length * rh).attr("stroke", COL.coral).attr("stroke-dasharray", "4 4");
  g.append("text").attr("class", "lbl").attr("x", x(now) + 4).attr("y", -1).attr("fill", COL.coral).text(APP.asOf ? "data updated to" : "today");
  let prev = null;
  rowsG.forEach((r, i) => {
    const yy = i * rh;
    if (r.state !== prev) { g.append("text").attr("class", "lbl-b").attr("x", -m.l + 4).attr("y", yy + rh / 2).attr("dy", "0.35em").text(r.state); prev = r.state; if (i) g.append("line").attr("x1", -m.l).attr("x2", iw).attr("y1", yy).attr("y2", yy).attr("stroke", COL.line); }
    const end = r.b || Math.max(r.a + 1, 2031);
    g.append("rect").attr("x", x(r.a)).attr("y", yy + 6).attr("height", rh - 12).attr("rx", 6).attr("fill", stCol[r.status] || COL.lav).attr("opacity", r.b ? .9 : .5).attr("width", 0)
      .style("cursor", "pointer").on("mousemove", ev => tip.show(ev, `<b>${r.policy}</b><br>${r.a}${r.b ? "–" + r.b : " onwards"} · ${r.status}<br>${r.focus}${has(r.headline_incentive) ? "<br><i>" + r.headline_incentive + "</i>" : ""}`)).on("mouseleave", tip.hide)
      .on("click", () => r.source_url && window.open(r.source_url, "_blank")).transition().duration(800).delay(i * 30).attr("width", Math.max(6, x(end) - x(r.a)));
    g.append("text").attr("class", "lbl").attr("x", -m.l + 120).attr("y", yy + rh / 2).attr("dy", "0.35em").text(r.policy.length > 16 ? r.a + (r.b ? "–" + String(r.b).slice(2) : "") : "");
  });

  // waffle of regions
  const reg = D("regions").map(r => ({ label: r.region, v: num(r.share_pct) }));
  const regCol = [COL.teal, COL.sky, COL.lav, COL.sand, COL.sage];
  const cells = []; reg.forEach((r, i) => { for (let k = 0; k < Math.round(r.v); k++) cells.push(i); });
  while (cells.length < 100) cells.push(reg.length - 1); cells.length = 100;
  const Wf = 420, s = 30;
  const fr = CH.frame("#chWaffle", Wf, 10 * s + 110, { t: 4, r: 4, b: 4, l: 4 });
  fr.g.selectAll("rect").data(cells).join("rect").attr("x", (d, i) => (i % 10) * s).attr("y", (d, i) => Math.floor(i / 10) * s).attr("width", s - 4).attr("height", s - 4).attr("rx", 6)
    .attr("fill", d => regCol[d]).attr("opacity", 0).on("mousemove", (ev, d) => tip.show(ev, `<b>${reg[d].label}</b>: ${reg[d].v}% of output`)).on("mouseleave", tip.hide)
    .transition().delay((d, i) => i * 12).duration(300).attr("opacity", .9);
  reg.forEach((r, i) => { const yy = 10 * s + 16 + i * 22; fr.g.append("rect").attr("x", 0).attr("y", yy - 9).attr("width", 14).attr("height", 14).attr("rx", 3).attr("fill", regCol[i]); fr.g.append("text").attr("class", "lbl").attr("x", 22).attr("y", yy).attr("dy", "0.1em").text(`${r.label}: ${r.v}%`); });

  // compare metric bars
  const sm = D("state_metrics"), ms = D("metric_sources");
  const mbox = $("#stateMetric"); mbox.innerHTML = "";
  const drawMetric = mdef => {
    $$("#stateMetric .chip").forEach(c => c.classList.toggle("on", c.dataset.k === mdef.metric));
    const data = sm.filter(r => has(r[mdef.metric])).map(r => ({ label: r.state, value: num(r[mdef.metric]), color: COL.teal })).sort((a, b) => b.value - a.value);
    CH.hbar("#chStateBars", data, { l: 300, w: 900, rowH: 28, fmt: v => d3.format(",.4~f")(v) + " " + (mdef.unit.length < 14 ? mdef.unit : "") });
    $("#stateMetricNote").innerHTML = `${mdef.note} ${linkify(mdef.source_url, "Source")}`;
  };
  ms.forEach(mdef => { const b = el("button", { class: "chip", "data-k": mdef.metric }, mdef.label); b.onclick = () => drawMetric(mdef); mbox.appendChild(b); });
  if (ms[0]) drawMetric(ms[0]);

  // profiles
  const names = [...new Set(sp.map(r => r.state).concat(sm.filter(r => ms.some(m2 => has(r[m2.metric]))).map(r => r.state)))].sort();
  const sel = $("#stateSelect"); sel.innerHTML = names.map(n => `<option>${n}</option>`).join("");
  sel.value = names.includes("Karnataka") ? "Karnataka" : names[0];
  const prof = () => renderStateProfile(sel.value, "#stateProfile");
  sel.onchange = prof; prof();
};
function renderStateProfile(st, target) {
  const sm = D("state_metrics").find(r => r.state === st) || {}, ms = D("metric_sources");
  const pol = D("state_policies").filter(r => r.state === st).sort((a, b) => +b.year_start - +a.year_start);
  const prj = D("tracker").filter(r => r.state === st), anc = D("map_anchors").filter(r => r.state === st);
  const metrics = ms.filter(m => has(sm[m.metric])).map(m => `<div style="display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line-2);padding:6px 0"><span>${m.label}</span><b class="num">${d3.format(",.4~f")(num(sm[m.metric]))}</b></div>`).join("") || `<p class="small">No state-level figures reported in the current datasets.</p>`;
  const pols = pol.map(p => `<div style="margin:8px 0"><b>${p.policy}</b> <span class="badge" style="background:var(--line-2)">${p.status}</span><br><span class="small">${p.focus}${has(p.headline_incentive) ? " · " + p.headline_incentive : ""} ${linkify(p.source_url, "source")}</span></div>`).join("") || `<p class="small">No state biotechnology policy recorded yet.</p>`;
  const prjs = prj.map(p => `<div style="margin:6px 0"><span class="pill-status" style="background:${STATUS_COL[p.status] || COL.slate}">${p.status}</span> ${p.project}</div>`).join("") || `<p class="small">No tracked projects.</p>`;
  const ancs = anc.map(a => `<li>${a.name} <span class="small">(${a.domain})</span></li>`).join("");
  $(target).innerHTML = `<div class="card"><h3>${st}</h3>${metrics}<h4 style="margin-top:16px">Policies</h4>${pols}</div>
    <div class="card"><h4>Tracked projects</h4>${prjs}${ancs ? `<h4 style="margin-top:14px">Selected large sites</h4><ul>${ancs}</ul>` : ""}
    <div class="how">More detail on each project is in the Project tracker chapter.</div></div>`;
}

/* ================= 4. INDUSTRY & MAP ================= */
VIEWS.industry = async function () {
  const geo = await fetch("data/india_states.geojson").then(r => r.json());
  const sm = D("state_metrics"), ms = D("metric_sources");
  const tracker = D("tracker").filter(r => has(r.lat)).map(r => ({ kind: "Project", name: r.project, domain: r.domain, state: r.state, lat: num(r.lat), lon: num(r.lon), status: r.status, url: r.source_1, row: r }));
  const anchors = D("map_anchors").filter(r => has(r.lat)).map(r => ({ kind: "Large site", name: r.name, domain: r.domain, state: r.state, lat: num(r.lat), lon: num(r.lon), url: r.source_url, row: r }));
  const pts = tracker.concat(anchors);
  const domains = [...new Set(pts.map(p => p.domain))];
  const on = new Set(domains);
  const metrics = ms.map(m => ({ key: m.metric, label: m.label, unit: m.unit, note: m.note, url: m.source_url }))
    .concat([{ key: "_proj", label: "Projects in the tracker", unit: "projects", note: "Count of tracked projects by state." }]);
  const msel = $("#mapMetric"); msel.innerHTML = metrics.map(m => `<option value="${m.key}">${m.label}</option>`).join("");
  const val = (st, key) => key === "_proj" ? (D("tracker").filter(r => r.state === st).length || NaN) : num((sm.find(r => r.state === st) || {})[key]);

  const W = 760, Hm = 820;
  const host = $("#indiaMap"); host.innerHTML = "";
  const svg = d3.select(host).append("svg").attr("viewBox", `0 0 ${W} ${Hm}`);
  const proj = d3.geoMercator().fitSize([W - 10, Hm - 10], geo);
  const path = d3.geoPath(proj);
  const gS = svg.append("g"), gP = svg.append("g");
  const states = gS.selectAll("path").data(geo.features).join("path").attr("class", "state").attr("d", path).attr("fill", "#EEEBE3")
    .on("mousemove", (ev, f) => { const k = msel.value, v = val(f.properties.ST_NM, k); tip.show(ev, `<b>${f.properties.ST_NM}</b><br>${metrics.find(m => m.key === k).label}: ${isNaN(v) ? "not reported" : d3.format(",.4~f")(v)}`); })
    .on("mouseleave", tip.hide)
    .on("click", (ev, f) => { states.classed("sel", d => d === f); sideState(f.properties.ST_NM); });
  function colour() {
    const k = msel.value, vals = geo.features.map(f => val(f.properties.ST_NM, k)).filter(v => !isNaN(v));
    const c = d3.scaleSequentialSqrt().domain([0, d3.max(vals) || 1]).interpolator(d3.interpolateRgb("#EEF3EA", "#2F7F78"));
    states.transition().duration(600).attr("fill", f => { const v = val(f.properties.ST_NM, k); return isNaN(v) ? "#F1EEE8" : c(v); });
    const m = metrics.find(x => x.key === k);
    $("#mapLegend").innerHTML = `<span><span class="sw" style="background:#EEF3EA"></span>low</span><span><span class="sw" style="background:#2F7F78"></span>${d3.format(",.4~f")(d3.max(vals) || 0)} ${m.unit}</span><span><span class="sw" style="background:#F1EEE8;border:1px solid #ddd"></span>not reported</span>`;
  }
  msel.onchange = colour; colour();
  function drawPts() {
    const vis = pts.filter(p => on.has(p.domain));
    const gsel = gP.selectAll("g.p").data(vis, d => d.name).join(enter => {
      const gg = enter.append("g").attr("class", "p").attr("transform", d => { const [x, y] = proj([d.lon, d.lat]); return `translate(${x},${y})`; });
      gg.filter(d => d.kind === "Project" && d.status !== "Operational").append("circle").attr("class", "pt-ring").attr("r", 7).attr("stroke", d => FAC_COL[d.domain] || COL.ink);
      gg.append(d => document.createElementNS("http://www.w3.org/2000/svg", d.kind === "Project" ? "circle" : "rect"))
        .attr("class", "pt").attr("r", 6.5).attr("x", -5.5).attr("y", -5.5).attr("width", 11).attr("height", 11).attr("rx", 2)
        .attr("fill", d => FAC_COL[d.domain] || COL.ink)
        .on("mousemove", (ev, d) => tip.show(ev, `<b>${d.name}</b><br>${d.domain}${d.status ? " · " + d.status : ""}`)).on("mouseleave", tip.hide)
        .on("click", (ev, d) => sidePoint(d));
      gg.attr("opacity", 0).transition().duration(500).delay((d, i) => i * 25).attr("opacity", 1);
      return gg;
    }, upd => upd, ex => ex.transition().duration(300).attr("opacity", 0).remove());
  }
  const lb = $("#mapLayers"); lb.innerHTML = "";
  domains.forEach(dm => {
    const b = el("button", { class: "chip on" }, `<span class="sw" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${FAC_COL[dm] || COL.ink};margin-right:6px"></span>${dm}`);
    b.onclick = () => { on.has(dm) ? on.delete(dm) : on.add(dm); b.classList.toggle("on"); drawPts(); }; lb.appendChild(b);
  });
  lb.appendChild(el("span", { class: "small", style: "align-self:center" }, "● tracked project &nbsp; ■ selected large site &nbsp; rings mark projects not yet operating"));
  drawPts();
  function sideState(st) {
    const box = $("#mapSide"); const tmp = el("div", { id: "tmpProfile" }); box.innerHTML = ""; box.appendChild(tmp);
    renderStateProfile(st, "#tmpProfile"); tmp.className = ""; tmp.querySelectorAll(".card").forEach(c => { c.classList.remove("card"); c.style.marginBottom = "14px"; });
  }
  function sidePoint(d) {
    const r = d.row;
    $("#mapSide").innerHTML = d.kind === "Project" ? `<div class="chapter-kicker">Tracked project</div><h3>${r.project}</h3>
      <p><span class="pill-status" style="background:${STATUS_COL[r.status] || COL.slate}">${r.status}</span> <span class="small">${r.domain}</span></p>
      <p class="small">${r.district}, ${r.state} · ${r.scheme} · ${r.sponsor}</p>
      ${has(r.total_cost_cr) ? `<p>Project cost: <b>${fmt.cr(num(r.total_cost_cr))}</b>${has(r.central_support_cr) ? `; Union support ${fmt.cr(num(r.central_support_cr))}` : ""}</p>` : ""}
      ${has(r.capacity) ? `<p>Capacity: ${r.capacity}</p>` : ""}
      <p>${r.progress_note}</p><p class="src">${linkify(r.source_1)} ${linkify(r.source_2)}</p>`
      : `<div class="chapter-kicker">Selected large site</div><h3>${r.name}</h3><p class="small">${r.domain} · ${r.city}, ${r.state}</p><p>Operated by ${r.operator}. Listed to show where established capacity sits; it is not a tracked government project.</p><p class="src">${linkify(r.source_url, "Company website")}</p>`;
  }

  // treemap
  const sub = D("subsegments");
  const root = d3.hierarchy({ children: [...new Set(sub.map(s => s.segment))].map(sg => ({ name: sg, children: sub.filter(s => s.segment === sg).map(s => ({ name: s.subsegment, value: num(s.value_usd_bn_2025), seg: sg })) })) }).sum(d => d.value || 0).sort((a, b) => b.value - a.value);
  const TW = 1100, TH = 470;
  d3.treemap().size([TW, TH]).paddingInner(3).paddingOuter(4).paddingTop(22).round(true)(root);
  const tf = CH.frame("#chTree", TW, TH, { t: 0, r: 0, b: 0, l: 0 });
  tf.g.selectAll("text.seg").data(root.children).join("text").attr("class", "lbl-b").attr("x", d => d.x0 + 6).attr("y", d => d.y0 + 15).text(d => `${d.data.name} · ${fmt.bnShort(d.value)}`);
  const leaf = tf.g.selectAll("g.leaf").data(root.leaves()).join("g").attr("class", "leaf").attr("transform", d => `translate(${d.x0},${d.y0})`);
  leaf.append("rect").attr("width", 0).attr("height", d => d.y1 - d.y0).attr("rx", 6).attr("fill", d => SEG[d.data.seg] || COL.slate).attr("opacity", .82)
    .on("mousemove", (ev, d) => tip.show(ev, `<b>${d.data.name}</b><br>${fmt.bn(d.value)} (${d.data.seg})`)).on("mouseleave", tip.hide)
    .transition().duration(800).delay((d, i) => i * 30).attr("width", d => d.x1 - d.x0);
  leaf.append("text").attr("x", 6).attr("y", 18).style("font", "600 13.5px 'Source Sans 3'").attr("fill", "#fff")
    .text(d => (d.x1 - d.x0) > 90 && (d.y1 - d.y0) > 26 ? d.data.name.split(" (")[0] : "").each(function (d) { const w = d.x1 - d.x0 - 10; let t = d3.select(this).text(); while (this.getComputedTextLength && this.getComputedTextLength() > w && t.length > 3) { t = t.slice(0, -2); d3.select(this).text(t + "…"); } });
  leaf.append("text").attr("x", 6).attr("y", 35).style("font", "13px 'Source Sans 3'").attr("fill", "#fff").text(d => (d.x1 - d.x0) > 60 && (d.y1 - d.y0) > 42 ? fmt.bnShort(d.value) : "");

  // slope chart
  const segs = D("segments"); const yrs = [...new Set(segs.map(s => +s.year))].sort();
  const a = yrs[0], b = yrs[yrs.length - 1];
  const sf = CH.frame("#chSlope", 560, 330, { t: 20, r: 170, b: 30, l: 60 });
  const yS = d3.scaleLinear().domain([0, d3.max(segs, s => num(s.value_usd_bn)) * 1.1]).range([sf.ih, 0]);
  sf.g.append("g").attr("class", "axis").call(d3.axisLeft(yS).ticks(5));
  [a, b].forEach((yr, i) => sf.g.append("text").attr("class", "lbl-b").attr("x", i * sf.iw).attr("y", sf.ih + 22).attr("text-anchor", "middle").text(yr));
  [...new Set(segs.map(s => s.segment))].forEach(sg => {
    const v1 = num((segs.find(s => s.segment === sg && +s.year === a) || {}).value_usd_bn), v2 = num((segs.find(s => s.segment === sg && +s.year === b) || {}).value_usd_bn);
    sf.g.append("line").attr("x1", 0).attr("x2", 0).attr("y1", yS(v1)).attr("y2", yS(v1)).attr("stroke", SEG[sg]).attr("stroke-width", 3).transition().duration(1000).attr("x2", sf.iw).attr("y2", yS(v2));
    sf.g.append("circle").attr("cx", 0).attr("cy", yS(v1)).attr("r", 5).attr("fill", SEG[sg]);
    sf.g.append("circle").attr("cx", sf.iw).attr("cy", yS(v2)).attr("r", 5).attr("fill", SEG[sg]);
    sf.g.append("text").attr("class", "lbl").attr("x", sf.iw + 10).attr("y", yS(v2)).attr("dy", "0.35em").attr("fill", SEG[sg]).style("font-weight", 600).text(`${sg} +${fmt.pct(v2 / v1 - 1, 0)}`);
  });

  // ethanol
  const eth = sm.filter(r => has(r.ethanol_capacity_cr_litres)).map(r => ({ label: r.state, value: num(r.ethanol_capacity_cr_litres), color: COL.sage, title: `<b>${r.state}</b><br>${num(r.ethanol_capacity_cr_litres)} crore litres${has(r.ethanol_distilleries) ? "<br>" + r.ethanol_distilleries + " distilleries" : ""}` })).sort((p, q) => q.value - p.value);
  CH.hbar("#chEthanol", eth, { l: 150, w: 560, rowH: 26, fmt: v => v + " cr L" });

  // facts
  const facts = [["pharma_units", COL.sky], ["device_makers", COL.lav], ["pli_bd_capacity", COL.sand], ["core_workforce", COL.teal], ["bioenablers", COL.rose], ["incubators", COL.sage]];
  $("#industryFacts").innerHTML = "";
  facts.forEach(([key, c]) => { const h = H(key); const n = el("div", { class: "card kpi", style: `border-top:4px solid ${c}` }, `<div class="v num">0</div><div class="l">${h.label}${/MT|litres/.test(h.unit) ? " (" + h.unit + ")" : ""}</div><div class="s">${h.note} ${linkify(h.source_url, "source")}</div>`); $("#industryFacts").appendChild(n); countUp(n.querySelector(".v"), h.v, v => fmt.int(v)); });
};

/* ================= 5. TRACKER ================= */
function slippage(r) {
  const t = parseDate(r.original_target); if (!t) return null;
  if (r.status === "Moved out of Union scheme") return null;
  let end = parseDate(r.current_or_actual);
  const today = APP.asOf || new Date();   // status is known only up to the date the data were updated
  if (!end) { if (r.status === "Operational") return null; end = today > t ? today : t; }
  return Math.max(0, Math.round((end - t) / 864e5 / 30.44 * 10) / 10);
}
const slipBadge = s => s === null ? `<span class="small">no target date</span>` : s === 0 ? `<span class="badge" style="background:var(--sage-l)">On schedule</span>` : s < 6 ? `<span class="badge" style="background:var(--sand-l)">${s} months behind</span>` : `<span class="badge" style="background:var(--coral-l)">${s} months behind</span>`;
VIEWS.tracker = function () {
  const rows = D("tracker").map(r => Object.assign({}, r, { slip: slippage(r), cost: num(r.total_cost_cr), rel: num(r.released_cr), ann: parseDate(r.announced) }));
  // KPIs
  const withSlip = rows.filter(r => r.slip !== null);
  const k = [
    [rows.length, "Projects tracked", "Across " + new Set(rows.map(r => r.state)).size + " states and UTs", COL.teal, fmt.int],
    [d3.sum(rows, r => r.cost || 0), "Published project cost (₹ crore)", rows.filter(r => r.cost).length + " projects publish a cost", COL.sky, v => d3.format(",.0f")(v)],
    [rows.filter(r => r.status === "Operational").length, "Operational", "Producing or open to users", COL.sage, fmt.int],
    [rows.filter(r => ["Under construction", "Advanced stage", "Under development"].includes(r.status)).length, "Being built", "Under construction, advanced or in development", COL.sand, fmt.int],
    [withSlip.length ? d3.median(withSlip, r => r.slip) : 0, "Median gap to first target (months)", withSlip.length + " projects have a target date", COL.coral, v => v.toFixed(1)]
  ];
  $("#trkKpis").innerHTML = "";
  k.forEach(([v, l, s, c, f]) => { const n = el("div", { class: "card kpi", style: `border-top:4px solid ${c}` }, `<div class="v num">0</div><div class="l">${l}</div><div class="s">${s}</div>`); $("#trkKpis").appendChild(n); countUp(n.querySelector(".v"), v, f); });

  // status bar
  const counts = STATUS_ORDER.map(s => ({ s, n: rows.filter(r => r.status === s).length })).filter(d => d.n).concat([...new Set(rows.map(r => r.status))].filter(s => !STATUS_ORDER.includes(s)).map(s => ({ s, n: rows.filter(r => r.status === s).length })));
  const sf = CH.frame("#chStatus", 1100, 96, { t: 6, r: 6, b: 6, l: 6 });
  const xs = d3.scaleLinear().domain([0, rows.length]).range([0, sf.iw]); let acc = 0;
  counts.forEach((c, i) => {
    const x0 = acc; acc += c.n;
    sf.g.append("rect").attr("x", xs(x0)).attr("y", 0).attr("height", 44).attr("rx", 6).attr("fill", STATUS_COL[c.s] || COL.slate).attr("width", 0)
      .on("mousemove", ev => tip.show(ev, `<b>${c.s}</b>: ${c.n} projects`)).on("mouseleave", tip.hide).style("cursor", "pointer").on("click", () => { $("#trkStatus").value = c.s; draw(); })
      .transition().duration(700).delay(i * 80).attr("width", Math.max(2, xs(c.n) - 3));
    sf.g.append("text").attr("class", "lbl").attr("x", xs(x0) + 4).attr("y", 64).text(xs(c.n) > 70 ? `${c.s} (${c.n})` : c.n);
  });

  // filters
  const opt = (sel, label, vals) => { $(sel).innerHTML = `<option value="">${label}</option>` + vals.map(v => `<option>${v}</option>`).join(""); };
  opt("#trkDomain", "All domains", [...new Set(rows.map(r => r.domain))].sort());
  opt("#trkStatus", "All statuses", STATUS_ORDER.filter(s => rows.some(r => r.status === s)));
  opt("#trkState", "All states", [...new Set(rows.map(r => r.state))].sort());
  ["#trkSearch", "#trkDomain", "#trkStatus", "#trkState"].forEach(s => $(s).oninput = draw);
  function filtered() {
    const q = $("#trkSearch").value.toLowerCase(), dm = $("#trkDomain").value, st = $("#trkStatus").value, sa = $("#trkState").value;
    return rows.filter(r => (!dm || r.domain === dm) && (!st || r.status === st) && (!sa || r.state === sa) && (!q || (r.project + r.state + r.scheme + r.district + r.domain).toLowerCase().includes(q)));
  }
  function draw() {
    const list = filtered().sort((a, b) => (a.ann || 0) - (b.ann || 0));
    $("#trkCount").textContent = `${list.length} of ${rows.length} projects`;
    // gantt
    const rh = 26, m = { t: 24, r: 30, b: 30, l: 360 }, W = 1100;
    const { g, iw } = CH.frame("#chGanttTrk", W, m.t + m.b + Math.max(1, list.length) * rh, m);
    const today = APP.asOf || new Date();
    const x = d3.scaleTime().domain([new Date(2011, 6, 1), new Date(2028, 11, 31)]).range([0, iw]);
    g.append("g").attr("class", "axis").attr("transform", `translate(0,${list.length * rh})`).call(d3.axisBottom(x).ticks(d3.timeYear.every(2)));
    g.append("line").attr("x1", x(today)).attr("x2", x(today)).attr("y1", -10).attr("y2", list.length * rh).attr("stroke", COL.coral).attr("stroke-dasharray", "4 4");
    g.append("text").attr("class", "lbl").attr("x", x(today) + 4).attr("y", -12).attr("fill", COL.coral).text(APP.asOf ? "data updated to" : "today");
    list.forEach((r, i) => {
      const yy = i * rh + rh / 2, t = parseDate(r.original_target), c = parseDate(r.current_or_actual);
      const col = STATUS_COL[r.status] || COL.slate;
      g.append("text").attr("class", "lbl").attr("x", -10).attr("y", yy).attr("dy", "0.35em").attr("text-anchor", "end").text(r.project.length > 52 ? r.project.slice(0, 50) + "…" : r.project);
      const a = r.ann || t || c; if (!a) return;
      const end = c || (r.status === "Operational" ? a : today);
      g.append("line").attr("x1", x(a)).attr("x2", x(a)).attr("y1", yy).attr("y2", yy).attr("stroke", col).attr("stroke-width", 5).attr("stroke-linecap", "round").attr("opacity", .35).transition().duration(800).delay(i * 25).attr("x2", x(end));
      g.append("circle").attr("cx", x(a)).attr("cy", yy).attr("r", 4).attr("fill", "#fff").attr("stroke", COL.muted);
      if (t) { g.append("circle").attr("cx", x(t)).attr("cy", yy).attr("r", 6).attr("fill", "#fff").attr("stroke", COL.ink).attr("stroke-width", 2); }
      if (c) g.append("circle").attr("cx", x(c)).attr("cy", yy).attr("r", 6).attr("fill", col);
      g.append("rect").attr("x", -m.l).attr("y", yy - rh / 2).attr("width", W).attr("height", rh).attr("fill", "transparent")
        .on("mousemove", ev => tip.show(ev, `<b>${r.project}</b><br>Announced or approved: ${fmt.date(r.announced)}<br>First target: ${fmt.date(r.original_target)}<br>Latest date: ${has(r.current_or_actual) ? fmt.date(r.current_or_actual) : "not published"}<br>${r.status}${r.slip ? " · " + r.slip + " months behind" : ""}`)).on("mouseleave", tip.hide);
    });
    // table
    const T = $("#trkTable");
    T.innerHTML = `<thead><tr><th>Project</th><th>State</th><th>Domain</th><th>Status</th><th>Announced</th><th>First target</th><th>Latest date</th><th>Timeliness</th><th>Cost (₹ cr)</th></tr></thead>`;
    const tb = el("tbody"); T.appendChild(tb);
    list.forEach(r => {
      const tr = el("tr", { class: "clickable" }, `<td><b>${r.project}</b><br><span class="small">${r.scheme}</span></td><td>${r.state}</td><td>${r.domain}</td>
        <td><span class="pill-status" style="background:${STATUS_COL[r.status] || COL.slate}">${r.status}</span></td><td class="num">${fmt.month(r.announced)}</td>
        <td class="num">${fmt.month(r.original_target)}</td><td class="num">${has(r.current_or_actual) ? fmt.month(r.current_or_actual) : "—"}</td><td>${slipBadge(r.slip)}</td><td class="num">${has(r.total_cost_cr) ? d3.format(",.0f")(r.cost) : "—"}</td>`);
      const det = el("tr", { class: "detail", style: "display:none" }, `<td colspan="9"><b>Progress:</b> ${r.progress_note}<br>
        ${has(r.capacity) ? `<b>Capacity:</b> ${r.capacity} · ` : ""}<b>Sponsor:</b> ${r.sponsor}${has(r.central_support_cr) ? ` · <b>Union support:</b> ${fmt.cr(num(r.central_support_cr))}` : ""}${has(r.released_cr) ? ` · <b>Released:</b> ${fmt.cr(num(r.released_cr))}` : ""}
        <br><span class="src">${linkify(r.source_1, "Source 1: " + hostOf(r.source_1))} ${has(r.source_2) ? " · " + linkify(r.source_2, "Source 2: " + hostOf(r.source_2)) : ""}</span></td>`);
      tr.onclick = () => det.style.display = det.style.display === "none" ? "" : "none";
      tb.appendChild(tr); tb.appendChild(det);
    });
  }
  draw();

  // programmes
  const pr = D("programmes").map(r => Object.assign({}, r, { o: num(r.outlay_cr) })).sort((a, b) => b.o - a.o);
  CH.hbar("#chProg", pr.map(r => ({ label: r.programme, value: r.o, color: r.programme.includes("proposed") ? COL.slate : COL.sand, url: r.source_url, title: `<b>${r.programme}</b><br>${fmt.cr(r.o)}<br>${r.period}` })), { l: 330, w: 1000, rowH: 30, fmt: v => fmt.cr(v) });
  $("#progTable").innerHTML = `<thead><tr><th>Scheme</th><th>Ministry</th><th>Period</th><th>Outlay</th><th>Latest reported progress</th></tr></thead><tbody>` +
    pr.map(r => `<tr><td><b>${r.programme}</b></td><td>${r.ministry}</td><td>${r.period}</td><td class="num">${fmt.cr(r.o)}</td><td>${r.progress} ${linkify(r.source_url, "source")}</td></tr>`).join("") + "</tbody>";
};

/* ================= 6. REGULATION ================= */
VIEWS.regulation = function () {
  const R = D("regulators").map(r => Object.assign({}, r, { o: +r.order }));
  const domains = [...new Set(R.map(r => r.domain))];
  const box = $("#regDomains"); box.innerHTML = "";
  const show = dm => {
    $$("#regDomains .chip").forEach(c => c.classList.toggle("on", c.textContent === dm));
    $("#regTitle").textContent = dm;
    const steps = R.filter(r => r.domain === dm).sort((a, b) => a.o - b.o);
    $("#regFlow").innerHTML = steps.map((s, i) => `<div class="reg-step" style="animation:fadeUp .4s ${i * 0.08}s both"><div class="ix">${i + 1}</div><div class="box"><div class="st">${s.stage}</div><b>${s.body}</b><div class="small">${s.ministry} · ${s.law}</div><div>${s.decides}</div><div class="src">${linkify(s.source_url)}</div></div></div>`).join("");
  };
  domains.forEach(dm => { const b = el("button", { class: "chip" }, dm); b.onclick = () => show(dm); box.appendChild(b); });
  show(domains[0]);
  const cnt = domains.map(dm => {
    const mins = new Set(); R.filter(r => r.domain === dm).forEach(r => r.ministry.split("/").forEach(x => mins.add(x.trim())));
    return { label: dm, value: mins.size, color: COL.lav, title: `<b>${dm}</b><br>${[...mins].join(", ")}` };
  }).sort((a, b) => b.value - a.value);
  CH.hbar("#chRegCount", cnt, { l: 250, w: 560, rowH: 30, fmt: v => v + (v === 1 ? " body" : " bodies") });
  $("#reformList").innerHTML = D("reforms").sort((a, b) => b.date.localeCompare(a.date)).map(r => `<div style="border-left:3px solid var(--lav);padding:4px 12px;margin:10px 0"><span class="small">${fmt.date(r.date)} · ${r.domain}</span><br><b>${r.change}</b><br>${r.effect} ${linkify(r.source_url, "source")}</div>`).join("");
  govDiagram();
};
function govDiagram() {
  const W = 1100, Hh = 560; const { g } = CH.frame("#chGov", W, Hh, { t: 10, r: 10, b: 10, l: 10 });
  const N = {
    council: { x: 540, y: 30, w: 380, h: 58, t: "National Bioeconomy Council", s: "Sets direction; ministers and states", c: COL.teal },
    office: { x: 540, y: 140, w: 460, h: 64, t: "Biotechnology Office", s: "Public Action Register: owner, instrument, deadline, monthly status", c: COL.sky },
    gate: { x: 170, y: 290, w: 270, h: 74, t: "Product approval gateway", s: "One entry point; risk tiers; decision clocks", c: COL.lav },
    bios: { x: 170, y: 430, w: 270, h: 64, t: "Biosafety authority", s: "Containment, lab registration, dual use", c: COL.lav },
    infra: { x: 500, y: 290, w: 230, h: 74, t: "Infrastructure unit", s: "Facility standards; access terms", c: COL.sand },
    feed: { x: 760, y: 290, w: 230, h: 74, t: "Feedstock unit", s: "Led with Agriculture", c: COL.sage },
    mkt: { x: 1000, y: 290, w: 190, h: 74, t: "Market unit", s: "Led with Commerce", c: COL.coral },
    promo: { x: 160, y: 140, w: 260, h: 64, t: "Promotion arm", s: "DBT, BIRAC, missions fund and build", c: COL.slate },
    states: { x: 760, y: 430, w: 300, h: 64, t: "Union–State council", s: "Land, power, water, feedstock, ocean leases", c: COL.sage },
    acc: { x: 1000, y: 140, w: 190, h: 64, t: "Parliament", s: "Annual report and appeals", c: COL.slate }
  };
  const E = [["council", "office"], ["office", "gate"], ["office", "infra"], ["office", "feed"], ["office", "mkt"], ["gate", "bios"], ["feed", "states"], ["infra", "states"], ["council", "promo"], ["office", "acc"]];
  const pos = k => N[k];
  E.forEach(([a, b], i) => {
    const A = pos(a), B = pos(b);
    const p = g.append("path").attr("d", `M${A.x},${A.y + A.h / 2} C${A.x},${(A.y + B.y) / 2 + 20} ${B.x},${(A.y + B.y) / 2 - 20} ${B.x},${B.y - B.h / 2}`)
      .attr("fill", "none").attr("stroke", COL.line).attr("stroke-width", 2).attr("stroke-dasharray", a === "council" && b === "promo" ? "6 6" : null);
    const L = p.node().getTotalLength();
    const dot = g.append("circle").attr("r", 4).attr("fill", COL.teal).attr("opacity", .75);
    (function loop() { dot.attr("transform", null).transition().duration(2200 + i * 120).ease(d3.easeLinear).attrTween("transform", () => t => { const q = p.node().getPointAtLength(t * L); return `translate(${q.x},${q.y})`; }).on("end", loop); })();
  });
  Object.values(N).forEach(n => {
    const gg = g.append("g").attr("transform", `translate(${n.x - n.w / 2},${n.y - n.h / 2})`);
    gg.append("rect").attr("width", n.w).attr("height", n.h).attr("rx", 12).attr("fill", "#fff").attr("stroke", n.c).attr("stroke-width", 2);
    gg.append("rect").attr("width", 6).attr("height", n.h).attr("rx", 3).attr("fill", n.c);
    gg.append("text").attr("x", 16).attr("y", 24).attr("class", "lbl-b").text(n.t);
    gg.append("text").attr("x", 16).attr("y", 44).attr("class", "lbl").text(n.s);
  });
  g.append("text").attr("class", "lbl").attr("x", 30).attr("y", 548).text("Dashed line: the promotion arm reports to the council but sits outside the rule-making chain, so the bodies that fund projects do not also approve them.");
}

/* ================= 7. MONEY ================= */
VIEWS.money = function () {
  const ks = [["risk_capital_2025", "sky", v => "$" + v.toFixed(2) + "bn"], ["early_stage_share", "coral", v => v.toFixed(1) + "%"], ["pe_exits", "sand", v => "$" + v.toFixed(2) + "bn"], ["incubators", "sage", fmt.int], ["startups_2025", "lav", fmt.int]];
  $("#moneyKpis").innerHTML = "";
  ks.forEach(([key, cls, f]) => { const h = H(key); const n = el("div", { class: `card kpi ${cls}` }, `<div class="v num">0</div><div class="l">${h.label}</div><div class="s">${h.note} ${linkify(h.source_url, "source")}</div>`); $("#moneyKpis").appendChild(n); countUp(n.querySelector(".v"), h.v, f); });

  // funding ladder
  const st = D("investment_stage"); const get = l => num((st.find(r => r.label.toLowerCase().startsWith(l)) || {}).usd_mn) || 0;
  const rungs = [
    ["Idea and lab work", "Grants: BIRAC BIG, DBT, ANRF, philanthropy", null, COL.sage],
    ["Early stage", "Seed and early venture funds, BIRAC SEED and LEAP", get("early"), COL.coral],
    ["Growth stage", "Venture and growth funds", get("growth"), COL.sand],
    ["Late stage", "Late venture, private equity, strategic partners", get("late"), COL.sky],
    ["Listed and mature", "Public markets (PIPE), buyouts, banks", get("pipe") + get("buyouts"), COL.teal]
  ];
  const W = 1100, rh = 74, Hh = rungs.length * rh + 30; const { g } = CH.frame("#chLadder", W, Hh, { t: 10, r: 10, b: 10, l: 10 });
  const mx = d3.max(rungs, r => r[2] || 0); const wS = d3.scaleSqrt().domain([0, mx]).range([40, 600]);
  rungs.forEach((r, i) => {
    const y = i * rh, w = r[2] === null ? 40 : wS(r[2]);
    g.append("rect").attr("x", 650 - w / 2).attr("y", y + 8).attr("height", rh - 22).attr("rx", 10).attr("fill", r[3]).attr("opacity", .85).attr("width", 0)
      .transition().duration(900).delay(i * 120).attr("width", w);
    g.append("text").attr("class", "lbl-b").attr("x", 10).attr("y", y + 30).text(r[0]);
    g.append("text").attr("class", "lbl").attr("x", 10).attr("y", y + 50).text(r[1]);
    g.append("text").attr("class", "lbl-b num").attr("x", 650).attr("y", y + 8 + (rh - 22) / 2).attr("dy", "0.35em").attr("text-anchor", "middle").attr("fill", "#fff")
      .text(r[2] === null ? "not counted" : "$" + d3.format(",")(r[2]) + "m");
  });
  const gy = 1 * rh + 8;
  g.append("text").attr("class", "lbl").attr("x", 1000).attr("y", gy + 26).attr("text-anchor", "middle").attr("fill", COL.coral).style("font-weight", 600).text("The narrow rung:");
  g.append("text").attr("class", "lbl").attr("x", 1000).attr("y", gy + 44).attr("text-anchor", "middle").attr("fill", COL.coral).text("firms before revenue");

  const hb = (sel, name, c) => CH.hbar(sel, D(name).map(r => ({ label: r.label, value: num(r.usd_mn), color: c, title: `<b>${r.label}</b><br>$${d3.format(",")(num(r.usd_mn))} million in ${r.deals} deals` })).sort((a, b) => b.value - a.value), { l: 170, w: 460, rowH: 30, fmt: v => "$" + d3.format(",")(v) + "m" });
  hb("#chInvSector", "investment_sector", COL.sky); hb("#chInvRegion", "investment_region", COL.teal); hb("#chInvCity", "investment_city", COL.lav);

  // DBT budget
  const db = D("dbt_budget").map(r => ({ y: r.year, be: num(r.budget_estimate_cr), re: num(r.revised_estimate_cr), ac: num(r.actual_cr), url: r.source_url }));
  const f = CH.frame("#chDBT", 760, 360, { t: 20, r: 60, b: 34, l: 56 });
  const x0 = d3.scaleBand().domain(db.map(d => d.y)).range([0, f.iw]).padding(0.2), x1 = d3.scaleBand().domain(["be", "re", "ac"]).range([0, x0.bandwidth()]).padding(0.08);
  const yv = d3.scaleLinear().domain([0, d3.max(db, d => d3.max([d.be, d.re, d.ac].filter(v => !isNaN(v)))) * 1.1]).range([f.ih, 0]);
  f.g.append("g").attr("class", "grid-l").call(d3.axisLeft(yv).ticks(5).tickSize(-f.iw).tickFormat(""));
  f.g.append("g").attr("class", "axis").attr("transform", `translate(0,${f.ih})`).call(d3.axisBottom(x0));
  f.g.append("g").attr("class", "axis").call(d3.axisLeft(yv).ticks(5).tickFormat(d3.format(",")));
  const cc = { be: "#CFE6E2", re: "#86C0B8", ac: COL.teal }, nm = { be: "Budget estimate", re: "Revised estimate", ac: "Actual" };
  db.forEach(d => ["be", "re", "ac"].forEach(k => { if (isNaN(d[k])) return; f.g.append("rect").attr("x", x0(d.y) + x1(k)).attr("width", x1.bandwidth()).attr("y", f.ih).attr("height", 0).attr("rx", 3).attr("fill", cc[k])
    .on("mousemove", ev => tip.show(ev, `<b>${d.y}</b> · ${nm[k]}<br>${fmt.cr(d[k])}`)).on("mouseleave", tip.hide).style("cursor", "pointer").on("click", () => window.open(d.url, "_blank"))
    .transition().duration(800).attr("y", yv(d[k])).attr("height", f.ih - yv(d[k])); }));
  const ut = db.filter(d => !isNaN(d.be) && !isNaN(d.ac)).map(d => ({ y: d.y, r: d.ac / d.be }));
  const yr = d3.scaleLinear().domain([0, 1.1]).range([f.ih, 0]);
  f.g.append("g").attr("class", "axis").attr("transform", `translate(${f.iw},0)`).call(d3.axisRight(yr).ticks(5).tickFormat(d3.format(".0%")));
  f.g.append("path").datum(ut).attr("fill", "none").attr("stroke", COL.coral).attr("stroke-width", 2.5).attr("d", d3.line().x(d => x0(d.y) + x0.bandwidth() / 2).y(d => yr(d.r)));
  f.g.selectAll("circle.u").data(ut).join("circle").attr("cx", d => x0(d.y) + x0.bandwidth() / 2).attr("cy", d => yr(d.r)).attr("r", 5).attr("fill", COL.coral)
    .on("mousemove", (ev, d) => tip.show(ev, `<b>${d.y}</b>: ${fmt.pct(d.r, 0)} of the budget estimate spent`)).on("mouseleave", tip.hide);
  f.g.append("text").attr("class", "lbl").attr("x", f.iw - 4).attr("y", -6).attr("text-anchor", "end").attr("fill", COL.coral).text("share spent →");

  $("#biracList").innerHTML = D("birac_programmes").map(r => `<div style="border-bottom:1px solid var(--line-2);padding:8px 0"><b>${r.programme}</b><br><span class="small">${r.results}</span></div>`).join("") + `<p class="src" style="margin-top:8px">${linkify(H("incubators").source_url, "Source: India BioEconomy Report 2026")}</p>`;

  // capital calculator
  const B0 = H("bioeconomy_2025").v, R0 = num((D("model_parameters").find(r => r.key === "R0") || {}).value) || 17.5;
  const calc = () => {
    const T = +$("#capTarget").value, k = +$("#capRatio").value, g = +$("#capRg").value;
    $("#capTargetOut").textContent = fmt.bn(T); $("#capRatioOut").textContent = k.toFixed(2); $("#capRgOut").textContent = fmt.pct(g, 1);
    const extra = (T - B0) * k, perYr = extra / 22, cagr = Math.pow(T / B0, 1 / 22) - 1;
    const R30 = R0 * Math.pow(1 + g, 5), need30 = 0.069 * R30;
    $("#capFormula1").innerHTML = `<span class="term">extra capital</span> = (<span class="term new">${d3.format(",.0f")(T)}</span> − ${B0.toFixed(1)}) × <span class="term new">${k.toFixed(2)}</span> = <b>$${d3.format(",.0f")(extra)} billion</b>`;
    $("#capFormula2").innerHTML = `<span class="term">risk capital in 2030</span> ≈ 0.069 × ${R0} × (1 + <span class="term new">${g.toFixed(3)}</span>)<sup>5</sup> = <b>$${need30.toFixed(1)} billion a year</b>`;
    $("#capText").innerHTML = `<p>Reaching ${fmt.bn(T)} by 2047 means growing about <b>${fmt.pct(cagr, 1)} a year</b> from ${fmt.bn(B0)} in 2025. On the chosen capital ratio, firms would need to invest roughly <b>$${d3.format(",.0f")(perYr)} billion a year</b> on top of what they already have. Most of that is plant and working capital that banks already lend for.</p>
      <p>The research-intensive part, about $${R0} billion today, would need about <b>$${need30.toFixed(1)} billion a year</b> of risk capital by 2030 if it grows at ${fmt.pct(g, 1)}. The whole sector raised $${H("risk_capital_2025").v} billion in 2025, which is where the shortage lies.</p>
      <p class="small">The 0.069 multiplier is the risk money needed per dollar of research-part output. It is set so that the research part, growing at 20 per cent a year, needs about $3 billion a year by 2030.</p>`;
  };
  ["#capTarget", "#capRatio", "#capRg"].forEach(s => $(s).oninput = calc); calc();
};

/* ================= 10. SOURCES ================= */
VIEWS.sources = function () {
  const cfg = window.TRACKER_CONFIG || {};
  const live = Object.entries(APP.from).filter(([, v]) => v === "sheet").length;
  const m = APP.meta || {};
  $("#dataState").innerHTML = `<div class="card kpi teal" style="margin-bottom:14px"><div class="v">${APP.asOfTxt || "Not recorded"}</div><div class="l">Data updated to</div><div class="s">${has(m.update_note) ? m.update_note : ""}${has(m.updated_by) ? " Updated by " + m.updated_by + "." : ""}</div></div><p class="notice">${cfg.sheetId ? (live ? `${live} of ${Object.keys(APP.from).length} datasets came from the live Google Sheet at ${d3.timeFormat("%H:%M on %-d %b %Y")(APP.loadedAt)}.` : "A Google Sheet is configured but could not be reached, so the stored copy is in use.") : "No Google Sheet is configured yet, so the stored copy of the data is in use."}</p>`;
  $("#dlList").innerHTML = Object.keys(APP.data).map(n => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line-2);padding:6px 0"><span>${n.replace(/_/g, " ")} <span class="small">(${APP.data[n].length} rows · ${APP.from[n] === "sheet" ? "live" : "stored"})</span></span><a href="#" data-n="${n}" class="dl">Download CSV</a></div>`).join("");
  $$(".dl").forEach(a => a.onclick = e => { e.preventDefault(); const n = a.dataset.n; const b = new Blob([APP.text[n]], { type: "text/csv" }); const u = URL.createObjectURL(b); const x = el("a", { href: u, download: n + ".csv" }); document.body.appendChild(x); x.click(); x.remove(); });
  const urls = new Map();
  Object.entries(APP.data).forEach(([n, rows]) => rows.forEach(r => Object.entries(r).forEach(([k, v]) => { if (/source|url/.test(k) && /^https?:/.test(v)) { if (!urls.has(v)) urls.set(v, new Set()); urls.get(v).add(n.replace(/_/g, " ")); } })));
  const groups = d3.group([...urls.keys()], u => hostOf(u));
  const trade = ["medicaldialogues.in", "chinimandi.com", "chemindigest.com", "pharmatutor.org", "biospectrumindia.com", "indianpharmapost.com", "thehansindia.com", "uniindia.com"];
  $("#srcList").innerHTML = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).map(([h, list]) => `<div style="margin:12px 0"><b>${h}</b>${trade.includes(h) ? ` <span class="badge" style="background:var(--sand-l)">trade or news report of an official statement</span>` : ""}<ul style="margin:4px 0 0">${list.map(u => `<li class="src">${linkify(u, decodeURI(u).replace(/^https?:\/\//, "").slice(0, 110))} <span class="small">· used in ${[...urls.get(u)].join(", ")}</span></li>`).join("")}</ul></div>`).join("");
};
