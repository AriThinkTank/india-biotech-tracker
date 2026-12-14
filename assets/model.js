/* Bioeconomy pathways model.
   One yearly loop from 2025 to 2047. The bioeconomy is split into two parts:
   R, the research-intensive part (new biologics, research services, data platforms),
   and O, the established part (fermentation, vaccines, biosimilars, ethanol, feed, enzymes).
   Each part grows at its own rate. Those rates depend on four things readers can change:
   money for research-stage firms, the regulatory clock, shared infrastructure and GDP growth. */
(function (root) {
  const DEFAULTS = {
    B0: 195.3,            // bioeconomy output 2025, US$ bn (IBER 2026)
    R0: 17.5,             // research-intensive part 2025, US$ bn (estimate)
    share2025: 0.048,     // bioeconomy / GDP in 2025 (IBER 2026)
    gdp2031: 6700,        // IMF projection, US$ bn
    gdpGrowthLate: 0.085, // nominal US$ GDP growth after 2031
    gO: 0.097,            // growth of the established part
    gRmax: 0.20,          // research part's growth when money, rules and infrastructure all sit at today's "fully covered" level
    alpha: 0.5,           // how strongly money coverage feeds growth
    beta: 0.15,           // how strongly the regulatory clock feeds growth
    gamma: 0.30,          // how strongly infrastructure shortfall drags the research part
    gammaO: 0.15,         // ... and the established part
    regMonths: 18,        // average months to a regulatory decision
    regRef: 6,            // reference clock at which the regulatory factor equals 1
    infraGrowth: 0.08,    // yearly growth of shared pilot, testing and fermentation capacity
    supply0: 1.58,        // risk capital raised in 2025, US$ bn (IBER 2026)
    supplyGrowth: 0.06,   // yearly growth of that pool
    phi: 0.40,            // share of the pool that reaches research-stage firms
    k: 0.069,             // risk capital needed per US$ of research-part output (calibrated to ~$3 bn need in 2030 on the target path)
    publicRisk: 0.35,     // public risk money allocated a year, US$ bn
    deployRate: 0.78,     // share of allocated public money actually spent (DBT 2020-25 average)
    listing: false, listingYear: 2027,
    royalty: false,
    savings: 0,           // US$ bn a year from insurers and pension funds via specialist managers
    infraStatus: false,
    vaRatio: 0.343, capPerOutput: 0.58,
    years: 22
  };

  function run(p, rng) {
    p = Object.assign({}, DEFAULTS, p || {});
    const noise = rng ? () => rng() : () => 0;
    const gdp0 = p.B0 / p.share2025;
    const gEarly = Math.pow(p.gdp2031 / gdp0, 1 / 6) - 1;
    let R = p.R0, O = p.B0 - p.R0, S = p.supply0, I = 1, gdp = gdp0;
    const out = [];
    let cumNeed = 0, cumSupply = 0;
    for (let i = 0; i <= p.years; i++) {
      const year = 2025 + i;
      const B = R + O;
      // levers switch on with a lag, and ramp in over three years
      const ramp = (start, lag) => Math.max(0, Math.min(1, (year - start - lag + 1) / 3));
      const lst = p.listing ? ramp(p.listingYear, 2) : 0;
      const roy = p.royalty ? ramp(2027, 1) : 0;
      const sav = p.savings * ramp(2027, 1) * (gdp / gdp0);   // grows with the economy
      const phi = Math.min(0.9, p.phi + 0.10 * lst + 0.08 * roy);
      const eff = phi * S + p.publicRisk * p.deployRate + sav;
      const need = p.k * R;
      const C = eff / need;
      const Fcap = Math.pow(Math.min(C, 1.5), p.alpha);
      const Freg = Math.pow(p.regRef / Math.max(p.regMonths, 1), p.beta);
      const Q = B / p.B0;                      // capacity the sector needs, as an index
      const ratio = I / Q;
      const Finf = Math.pow(Math.min(ratio, 1.2), p.gamma);
      const FinfO = Math.pow(Math.min(ratio, 1.2), p.gammaO);
      const gR = p.gRmax * Fcap * Freg * Finf + noise() * 0.02;
      const gO = p.gO * FinfO + noise() * 0.012;
      out.push({ year, B, R, O, gdp, share: B / gdp, vaShare: B * p.vaRatio / gdp, C, Fcap, Freg, Finf, gR, gO,
        g: (R * gR + O * gO) / B, eff, need, infra: ratio });
      cumNeed += need; cumSupply += Math.min(eff, need);
      // step forward
      R = R * (1 + gR); O = O * (1 + gO);
      let gS = p.supplyGrowth + 0.06 * lst + 0.01 * roy;
      // once firms can list before revenue, investors who exit put money back in,
      // so the pool keeps pace with the research part it finances
      if (lst > 0) gS = Math.max(gS, lst * gR + (1 - lst) * gS);
      S = S * (1 + gS);
      I = I * (1 + p.infraGrowth + (p.infraStatus ? 0.05 : 0));
      const gg = (year < 2031 ? gEarly : p.gdpGrowthLate) + noise() * 0.008;
      gdp = gdp * (1 + gg);
    }
    const last = out[out.length - 1];
    const hit = out.find(r => r.share >= 0.10);
    return { series: out, last, hitYear: hit ? hit.year : null,
      extraCapital: (last.B - p.B0) * p.capPerOutput, gap: cumNeed - cumSupply, params: p };
  }

  // Box-Muller normal draws from a seeded uniform generator
  function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function normal(u) { return () => { let a = u(), b = u(); return Math.sqrt(-2 * Math.log(a || 1e-9)) * Math.cos(2 * Math.PI * b); }; }

  function monteCarlo(p, n, seed) {
    const u = mulberry(seed || 7); const z = normal(u);
    const runs = []; let hits = 0;
    for (let k = 0; k < (n || 400); k++) {
      const q = Object.assign({}, p, {
        gO: (p.gO ?? DEFAULTS.gO) + z() * 0.014,
        gRmax: (p.gRmax ?? DEFAULTS.gRmax) + z() * 0.020,
        gdpGrowthLate: (p.gdpGrowthLate ?? DEFAULTS.gdpGrowthLate) + z() * 0.012,
        alpha: Math.max(0.2, (p.alpha ?? DEFAULTS.alpha) + z() * 0.1)
      });
      const r = run(q, z);
      runs.push(r.series.map(s => s.share));
      if (r.last.share >= 0.10) hits++;
    }
    const years = runs[0].length, bands = [];
    for (let i = 0; i < years; i++) {
      const col = runs.map(r => r[i]).sort((a, b) => a - b);
      const q = f => col[Math.floor(f * (col.length - 1))];
      bands.push({ year: 2025 + i, p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9) });
    }
    return { bands, prob: hits / (n || 400), runs };
  }

  root.BioModel = { DEFAULTS, run, monteCarlo };
  if (typeof module !== "undefined") module.exports = root.BioModel;
})(typeof window !== "undefined" ? window : globalThis);
