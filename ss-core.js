window.PP = (function () {
  const C = { navy: '#0E5E6F', terra: '#C4572F', sage: '#6A994E', ochre: '#C49A2C', slate: '#7A8794', ink: '#1D1D1F', mut: '#7A7568', rule: '#D9D2C1', grid: '#E7E0CF' };
  const inr = (v) => {
    if (v == null || isNaN(v)) return '—';
    const a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1e7) return s + '₹' + (a / 1e7).toFixed(2) + ' Cr';
    if (a >= 1e5) return s + '₹' + (a / 1e5).toFixed(2) + ' L';
    return s + '₹' + Math.round(a).toLocaleString('en-IN');
  };
  const int = (v) => (v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('en-IN'));
  const pct = (v) => (v == null || isNaN(v) ? '—' : (+v).toFixed(1) + '%');
  const chg = (v) => (v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%');
  const dec3 = (v) => (v == null || isNaN(v) ? '—' : (+v).toFixed(3));
  const dec2 = (v) => (v == null || isNaN(v) ? '—' : (+v).toFixed(2));
  const pval = (v) => (v == null || isNaN(v) ? '—' : v < 0.001 ? '< 0.001' : (+v).toFixed(3));
  const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
  const inr2 = (v) => (v == null || isNaN(v) ? '\u2014' : '\u20B9' + (+v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const dec4 = (v) => (v == null || isNaN(v) ? '\u2014' : (+v).toFixed(4));
  const fmts = { inr, inr2, int, pct, chg, dec3, dec2, dec4, pval, raw: (v) => (v == null ? '—' : String(v)) };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLab = (m) => MON[+m.slice(5, 7) - 1] + ' ' + m.slice(2, 4);
  const scope = (o, p, skip) => (skip === 'year' || !p.year || o.year === String(p.year)) && (skip === 'cat' || !p.category || o.cat === p.category) && (skip === 'region' || !p.region || o.region === p.region);
  function group(rows, keyFn) {
    const m = new Map();
    rows.forEach((o) => { const k = keyFn(o); let g = m.get(k); if (!g) { g = { name: k, sales: 0, profit: 0, orders: 0, disc: 0 }; m.set(k, g); } g.sales += o.sales; g.profit += o.profit; g.orders += 1; g.disc += o.disc; });
    const tot = [...m.values()].reduce((s, g) => s + g.sales, 0);
    return [...m.values()].map((g) => ({ name: g.name, sales: g.sales, profit: r2(g.profit), orders: g.orders, margin_pct: g.sales ? r2((g.profit / g.sales) * 100) : 0, share_pct: tot ? r1((g.sales / tot) * 100) : 0 })).sort((a, b) => b.sales - a.sales);
  }
  function quadrants(rows) {
    if (!rows.length) return rows;
    const ms = d3.median(rows, (r) => r.sales), mm = d3.median(rows, (r) => r.margin_pct);
    return rows.map((r) => ({ ...r, quadrant: r.sales >= ms ? (r.margin_pct >= mm ? 'Stars' : 'Volume traps') : (r.margin_pct >= mm ? 'Margin gems' : 'Watch list'), median_sales: ms, median_margin: mm }));
  }
  function tip(el) {
    let t = el.querySelector(':scope > .pp-tip');
    if (!t) { t = document.createElement('div'); t.className = 'pp-tip'; el.appendChild(t); }
    return {
      show(lines, ev) {
        t.replaceChildren(...lines.map(([a, b]) => { const d = document.createElement('div'); const s1 = document.createElement('span'); s1.textContent = a; const s2 = document.createElement('span'); s2.textContent = b == null ? '' : b; d.append(s1, s2); return d; }));
        t.style.display = 'block';
        const r = el.getBoundingClientRect();
        let x = ev.clientX - r.left + 14, y = ev.clientY - r.top + 14;
        if (x + t.offsetWidth > r.width) x = Math.max(0, ev.clientX - r.left - t.offsetWidth - 14);
        if (y + t.offsetHeight > r.height + 40) y = Math.max(0, ev.clientY - r.top - t.offsetHeight - 10);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.style.display = 'none'; },
    };
  }
  function measure(svg, texts, cls) { const g = svg.append('g'); let w = 0; texts.forEach((s) => { const t = g.append('text').attr('class', cls || '').text(s); w = Math.max(w, t.node().getComputedTextLength() || String(s).length * 6.5); }); g.remove(); return w; }
  function notReady(el, d) {
    if (d.status === 'ok') return false;
    if (d.status === 'loading') { el.classList.add('dash-skeleton'); return true; }
    el.classList.remove('dash-skeleton');
    if (d.status === 'error' || d.status === 'missing') { const p = document.createElement('p'); p.className = 'pp-fail'; p.textContent = 'This chart failed to load.'; el.replaceChildren(p); }
    else el.replaceChildren(document.createTextNode('—'));
    return true;
  }
  function legend(el, series) { const lg = document.createElement('div'); lg.className = 'pp-legend'; series.forEach((s) => { const sp = document.createElement('span'); const i = document.createElement('i'); i.style.background = s.color; if (s.line) i.className = 'ln'; sp.append(i, document.createTextNode(s.name)); lg.append(sp); }); el.append(lg); }
  return { C, inr, inr2, dec4, int, pct, chg, dec3, pval, r1, r2, fmts, MON, monthLab, scope, group, quadrants, tip, measure, notReady, legend };
})();


/* ---------- Calculations ---------- */
window.SS = {
  pick: (recs, p, skip) => recs.filter((o) => (skip === 'otype' || !p.otype || o.otype === p.otype) && (skip === 'tier' || !p.tier || o.tier === p.tier) && (skip === 'fat' || !p.fat || o.fat === p.fat)),
  agg(rows, keyFn) {
    const m = new Map();
    rows.forEach((o) => { const k = keyFn(o); let g = m.get(k); if (!g) { g = { name: k, sum: 0, n: 0, ss: 0 }; m.set(k, g); } g.sum += o.sales; g.n += 1; g.ss += o.sales * o.sales; });
    const tot = d3.sum([...m.values()], (g) => g.sum);
    return [...m.values()].map((g) => { const mean = g.sum / g.n; const sd = g.n > 1 ? Math.sqrt((g.ss - g.n * mean * mean) / (g.n - 1)) : 0; const h = 1.96 * sd / Math.sqrt(g.n); return { name: g.name, sales: PP.r2(g.sum), records: g.n, avg: PP.r2(mean), ci_low: PP.r2(mean - h), ci_high: PP.r2(mean + h), share_pct: tot ? PP.r2((g.sum / tot) * 100) : 0 }; }).sort((a, b) => b.sales - a.sales);
  },
};

dash.calc('recs', { inputs: ['raw'], title: 'Records, typed',
  fn: (raw) => raw.map((r) => ({ item: r['Item Identifier'], cat: r['Item Type'], outlet: r['Outlet Identifier'], otype: r['Outlet Type'], tier: r['Outlet Location Type'], size: r['Outlet Size'], year: +r['Outlet Establishment Year'], vis: +r['Item Visibility'], sales: +r.Sales, rating: +r.Rating, fat: r.Fat, zero_vis: +r.Zero_Visibility, z: +r.Z_Score, flag: r.Flag || '' })) });

dash.calc('kpi', { inputs: ['recs'], title: 'Headline figures',
  fn: (recs) => {
    const r = SS.pick(recs, dash.params());
    return [{ total_sales: PP.r2(d3.sum(r, (o) => o.sales)), avg_sales: PP.r2(d3.mean(r, (o) => o.sales)), avg_vis: Math.round(d3.mean(r, (o) => o.vis) * 10000) / 10000, avg_vis_nonzero: Math.round(d3.mean(r.filter((o) => o.vis > 0), (o) => o.vis) * 10000) / 10000, records: r.length, items: new Set(r.map((o) => o.item)).size, outlets: new Set(r.map((o) => o.outlet)).size, avg_rating: PP.r2(d3.mean(r, (o) => o.rating)), zero_vis: d3.sum(r, (o) => o.zero_vis) }];
  } });

dash.calc('desc', { inputs: ['recs'], title: 'Descriptive statistics of Sales',
  fn: (recs) => {
    const v = SS.pick(recs, dash.params()).map((o) => o.sales).sort((a, b) => a - b);
    if (!v.length) return [];
    const mean = d3.mean(v), sd = d3.deviation(v) || 0, q1 = d3.quantile(v, 0.25), q3 = d3.quantile(v, 0.75);
    return [{ mean: PP.r2(mean), median: PP.r2(d3.median(v)), min: PP.r2(v[0]), max: PP.r2(v[v.length - 1]), sd: PP.r2(sd), cv_pct: PP.r2((sd / mean) * 100), q1: PP.r2(q1), q3: PP.r2(q3), iqr: PP.r2(q3 - q1), range: PP.r2(v[v.length - 1] - v[0]), lo_fence: PP.r2(q1 - 1.5 * (q3 - q1)), hi_fence: PP.r2(q3 + 1.5 * (q3 - q1)), outliers: v.filter((x) => x < q1 - 1.5 * (q3 - q1) || x > q3 + 1.5 * (q3 - q1)).length }];
  } });

dash.calc('by_cat', { inputs: ['recs'], title: 'Categories', fn: (recs) => SS.agg(SS.pick(recs, dash.params()), (o) => o.cat).map((g, i) => ({ category: g.name, rank: i + 1, ...g })) });

dash.calc('cr4', { inputs: ['by_cat'], title: 'Top 4 categories vs the rest',
  fn: (by_cat) => { const t = d3.sum(by_cat, (r) => r.sales); const a = d3.sum(by_cat.slice(0, 4), (r) => r.sales); return t ? [{ group: 'Top 4 categories', sales: PP.r2(a), share_pct: PP.r2((a / t) * 100), names: by_cat.slice(0, 4).map((r) => r.category).join(', ') }, { group: 'Other ' + Math.max(0, by_cat.length - 4) + ' categories', sales: PP.r2(t - a), share_pct: PP.r2(((t - a) / t) * 100), names: '' }] : []; } });

dash.calc('by_otype', { inputs: ['recs'], title: 'Outlet types', fn: (recs) => SS.agg(SS.pick(recs, dash.params(), 'otype'), (o) => o.otype).map((g) => ({ outlet_type: g.name, ...g })) });
dash.calc('by_tier', { inputs: ['recs'], title: 'Location tiers', fn: (recs) => SS.agg(SS.pick(recs, dash.params(), 'tier'), (o) => o.tier).sort((a, b) => (a.name < b.name ? -1 : 1)).map((g) => ({ tier: g.name, ...g })) });

dash.calc('outlet_fat', { inputs: ['recs'], title: 'Outlet sales by fat content',
  fn: (recs) => {
    const r = SS.pick(recs, dash.params(), 'fat');
    const m = d3.rollup(r, (v) => ({ low: d3.sum(v.filter((o) => o.fat === 'Low Fat'), (o) => o.sales), reg: d3.sum(v.filter((o) => o.fat === 'Regular'), (o) => o.sales), n: v.length, otype: v[0].otype, tier: v[0].tier }), (o) => o.outlet);
    return [...m].map(([k, v]) => ({ outlet: k, outlet_type: v.otype, tier: v.tier, low_fat: PP.r2(v.low), regular: PP.r2(v.reg), total: PP.r2(v.low + v.reg), records: v.n, regular_pct: PP.r1((v.reg / (v.low + v.reg)) * 100) })).sort((a, b) => b.total - a.total);
  } });

dash.calc('vis_deciles', { inputs: ['recs'], title: 'Average sales by visibility decile',
  fn: (recs) => {
    const r = SS.pick(recs, dash.params()).filter((o) => o.vis > 0).sort((a, b) => a.vis - b.vis);
    const k = 10, n = r.length; const out = [];
    for (let i = 0; i < k; i++) { const s = r.slice(Math.floor((i * n) / k), Math.floor(((i + 1) * n) / k)); if (s.length) out.push({ decile: 'D' + (i + 1), vis_from: Math.round(s[0].vis * 1000) / 1000, vis_to: Math.round(s[s.length - 1].vis * 1000) / 1000, avg_sales: PP.r2(d3.mean(s, (o) => o.sales)), records: s.length }); }
    return out;
  } });

dash.calc('vis_r', { inputs: ['recs'], title: 'Visibility vs sales correlation in view',
  fn: (recs) => { const r = SS.pick(recs, dash.params()); const mx = d3.mean(r, (o) => o.vis), my = d3.mean(r, (o) => o.sales); const a = d3.sum(r, (o) => (o.vis - mx) * (o.sales - my)), b = d3.sum(r, (o) => (o.vis - mx) ** 2), c = d3.sum(r, (o) => (o.sales - my) ** 2); return b && c ? Math.round((a / Math.sqrt(b * c)) * 1000) / 1000 : null; } });

dash.calc('vis_grid', { inputs: ['recs'], title: 'Visibility by sales grid',
  fn: (recs) => { const m = new Map(); SS.pick(recs, dash.params()).forEach((o) => { const vb = Math.min(15, Math.floor(o.vis / 0.02)); const sb = Math.min(11, Math.floor(o.sales / 25)); const k = vb + '|' + sb; m.set(k, (m.get(k) || 0) + 1); }); return [...m].map(([k, n]) => ({ vis_bin: +k.split('|')[0], sales_bin: +k.split('|')[1], records: n })); } });

dash.calc('cat_otype', { inputs: ['recs'], title: 'Category share of each outlet type',
  fn: (recs) => {
    const r = SS.pick(recs, dash.params(), 'otype');
    const tot = d3.rollup(r, (v) => d3.sum(v, (o) => o.sales), (o) => o.otype);
    const m = d3.rollup(r, (v) => d3.sum(v, (o) => o.sales), (o) => o.cat, (o) => o.otype);
    const out = []; m.forEach((byT, cat) => byT.forEach((s, t) => out.push({ category: cat, outlet_type: t, sales: PP.r2(s), share_pct: PP.r2((s / tot.get(t)) * 100) })));
    return out;
  } });

dash.calc('sales_hist', { inputs: ['recs'], title: 'Sales distribution (bins of 10)',
  fn: (recs) => { const r = SS.pick(recs, dash.params()); const bins = d3.range(30, 270, 10).map((b) => ({ from: b, to: b + 10, records: 0 })); r.forEach((o) => { const i = Math.min(bins.length - 1, Math.max(0, Math.floor((o.sales - 30) / 10))); bins[i].records++; }); return bins; } });

dash.calc('vis_hist', { inputs: ['recs'], title: 'Visibility distribution',
  fn: (recs) => { const r = SS.pick(recs, dash.params()); const out = [{ bin: '0 (missing)', records: r.filter((o) => o.vis === 0).length, zero: true }]; d3.range(0, 0.34, 0.02).forEach((b) => out.push({ bin: (b * 100).toFixed(0) + '%', records: r.filter((o) => o.vis > 0 && o.vis >= b && o.vis < b + 0.02).length, zero: false })); return out; } });

dash.calc('unusual', { inputs: ['recs'], title: 'Unusual records (|z| > 2)',
  fn: (recs) => SS.pick(recs, dash.params()).filter((o) => o.flag).sort((a, b) => b.z - a.z).map((o) => ({ item: o.item, category: o.cat, outlet: o.outlet, sales: o.sales, z: o.z, flag: o.flag })) });
