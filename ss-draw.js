(function () {
  const { C, inr, int, pct, fmts, monthLab, tip, measure, notReady, legend } = PP;
  const QC = { Stars: C.navy, 'Volume traps': C.terra, 'Margin gems': C.sage, 'Watch list': C.slate };

  function pickRow(el, rows) {
    if (el.dataset.row != null) return rows[+el.dataset.row];
    if (el.dataset.where) { const conds = el.dataset.where.split('&').map((c) => c.split('=').map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } })); return rows.find((r) => conds.every(([k, v]) => String(r[k]) === v)); }
    return rows[0];
  }
  dash.draw('kv', (el) => {
    const d = dash.data(el.dataset.source);
    if (d.status === 'loading') { el.classList.add('dash-skeleton'); return; }
    el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || d.data == null) { el.textContent = '—'; return; }
    let v = d.data;
    if (el.dataset.field) { const row = Array.isArray(v) ? pickRow(el, v) : v; v = row ? row[el.dataset.field] : null; }
    el.textContent = (fmts[el.dataset.fmt] || fmts.raw)(v);
  });
  dash.draw('scope', (el) => { const p = dash.params(); el.textContent = 'Figures in view: ' + (p.otype || 'all outlet types') + ' \u00B7 ' + (p.tier || 'all tiers') + ' \u00B7 ' + (p.fat || 'Low Fat and Regular'); });

  function svgFor(el, H, aria) { const W = Math.max(260, el.clientWidth); return { W, svg: d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria) }; }
  function yAxis(svg, y, ticks, x0, x1, fmt) { ticks.forEach((t) => { svg.append('line').attr('x1', x0).attr('x2', x1).attr('y1', y(t)).attr('y2', y(t)).style('stroke', C.grid); svg.append('text').attr('x', x0 - 8).attr('y', y(t)).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(fmt(t)); }); }

  function vbar(el, rows, o) {
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el); const H = o.height || 240;
    const { W, svg } = svgFor(el, H, o.aria);
    const y0 = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r[o.key]) || 1) * 1.12]).nice(4);
    const m = { l: measure(svg, y0.ticks(4).map(o.fmt || inr)) + 12, r: 8, t: o.ref != null ? 30 : 16, b: 24 };
    const x = d3.scaleBand().domain(rows.map((r) => r[o.label])).range([m.l, W - m.r]).padding(0.28);
    const y = y0.range([H - m.b, m.t]);
    yAxis(svg, y, y0.ticks(4), m.l, W - m.r, o.fmt || inr);
    if (o.ref != null) { svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(o.ref)).attr('y2', y(o.ref)).style('stroke', C.ink).style('stroke-dasharray', '4 3'); svg.append('text').attr('class', 'note').attr('x', W - m.r).attr('y', 10).attr('text-anchor', 'end').text('Dashed line: ' + o.refLabel); }
    rows.forEach((r) => {
      svg.append('rect').attr('x', x(r[o.label])).attr('y', y(r[o.key])).attr('width', x.bandwidth()).attr('height', Math.max(1, y(0) - y(r[o.key]))).style('fill', o.color ? o.color(r) : C.navy)
        .on('mousemove', (ev) => T.show(o.tip(r), ev)).on('mouseleave', T.hide);
      const lab = o.top ? o.top(r) : null;
      if (lab && x.bandwidth() > 22) svg.append('text').attr('class', 'v').attr('x', x(r[o.label]) + x.bandwidth() / 2).attr('y', y(r[o.key]) - 5).attr('text-anchor', 'middle').text(lab);
      svg.append('text').attr('x', x(r[o.label]) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text(r[o.label]);
    });
  }

  function hbar(el, rows, o) {
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el); const W = Math.max(260, el.clientWidth); const rowH = 22;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', rows.length * rowH + 4).attr('role', 'img').attr('aria-label', o.aria);
    const lw = Math.min(measure(svg, rows.map((r) => String(r[o.label]))) + 12, W * 0.4);
    const vw = measure(svg, rows.map((r) => o.valText(r)), 'v') + 10;
    const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[o.key]) || 1]).range([0, Math.max(40, W - lw - vw)]);
    rows.forEach((r, i) => {
      const g = svg.append('g').attr('transform', 'translate(0,' + (i * rowH + 2) + ')');
      const dim = o.dim && o.dim(r);
      g.append('text').attr('class', o.hl && o.hl(r) ? 'hl' : '').attr('x', lw - 8).attr('y', 8).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(r[o.label]);
      const w = Math.max(1, x(r[o.key]));
      g.append('rect').attr('x', lw).attr('y', 1).attr('width', w).attr('height', 14).style('fill', o.color ? o.color(r) : C.navy).style('opacity', dim ? 0.3 : 1).on('mousemove', (ev) => T.show(o.tip(r), ev)).on('mouseleave', T.hide);
      g.append('text').attr('class', 'v').attr('x', lw + w + 5).attr('y', 8).attr('dominant-baseline', 'middle').text(o.valText(r));
    });
  }

  const { inr2, dec4 } = PP;
  const FAT = { 'Low Fat': C.navy, Regular: C.ochre };

  /* top 4 vs rest: one 100% bar */
  dash.draw('ch_cr4', (el) => {
    const d = dash.data('cr4'); if (notReady(el, d)) return;
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el);
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;height:46px;border-radius:8px;overflow:hidden;margin:4px 0 10px'; bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', 'Share of sales from the top four categories versus the rest');
    const cols = [C.navy, '#B9C7C5'];
    d.data.forEach((r, i) => {
      const seg = document.createElement('div'); seg.style.cssText = 'height:100%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:' + (i ? '#1D1D1F' : '#fff'); seg.style.width = r.share_pct + '%'; seg.style.background = cols[i];
      seg.textContent = PP.pct(r.share_pct);
      seg.addEventListener('mousemove', (ev) => T.show([[r.group, ''], ['Sales', inr(r.sales)], ['Share', PP.pct(r.share_pct)]], ev)); seg.addEventListener('mouseleave', T.hide);
      bar.append(seg);
    });
    legend(el, d.data.map((r, i) => ({ name: r.group + ' · ' + inr(r.sales), color: cols[i] })));
    const names = document.createElement('p'); names.className = 'pp-cap'; names.textContent = 'Top 4: ' + d.data[0].names + '.';
    el.append(bar, names);
  });

  dash.draw('ch_cat', (el) => {
    const d = dash.data('by_cat'); if (notReady(el, d)) return;
    const n = d.data.length;
    hbar(el, d.data, { label: 'category', key: 'sales', aria: 'Total sales by category', color: (r) => (r.rank <= 4 ? C.navy : r.rank > n - 3 ? C.terra : C.slate), valText: (r) => inr(r.sales) + '  ·  ' + PP.pct(r.share_pct), tip: (r) => [[r.category, ''], ['Total sales', inr(r.sales)], ['Share', PP.pct(r.share_pct)], ['Records', int(r.records)], ['Average', inr2(r.avg)]] });
  });

  /* outlet type: total vs records vs average */
  dash.draw('ch_otype', (el) => {
    const d = dash.data('by_otype'); if (notReady(el, d)) return;
    hbar(el, d.data, { label: 'outlet_type', key: 'sales', aria: 'Total sales by outlet type', valText: (r) => inr(r.sales) + '  ·  ' + int(r.records) + ' records  ·  avg ' + inr2(r.avg), dim: (r) => { const t = dash.params().otype; return t && r.outlet_type !== t; }, tip: (r) => [[r.outlet_type, ''], ['Total sales', inr(r.sales)], ['Share', PP.pct(r.share_pct)], ['Records', int(r.records)], ['Average per record', inr2(r.avg)]] });
  });

  /* outlets x fat: stacked horizontal bars */
  dash.draw('ch_outlet_fat', (el) => {
    const d = dash.data('outlet_fat'); if (notReady(el, d)) return;
    const rows = d.data;
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el);
    legend(el, [{ name: 'Low Fat', color: FAT['Low Fat'] }, { name: 'Regular', color: FAT.Regular }]);
    const W = Math.max(260, el.clientWidth), rowH = 24;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', rows.length * rowH + 4).attr('role', 'img').attr('aria-label', 'Sales by outlet split into Low Fat and Regular');
    const labs = rows.map((r) => r.outlet + ' · ' + r.outlet_type.replace('Supermarket ', 'SM ') + ' · ' + r.tier);
    const lw = Math.min(measure(svg, labs) + 12, W * 0.48);
    const vw = measure(svg, rows.map((r) => inr(r.total)), 'v') + 10;
    const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.total) || 1]).range([0, Math.max(40, W - lw - vw)]);
    rows.forEach((r, i) => {
      const g = svg.append('g').attr('transform', 'translate(0,' + (i * rowH + 2) + ')');
      g.append('text').attr('x', lw - 8).attr('y', 9).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(labs[i]);
      const show = (ev) => T.show([[r.outlet, ''], ['Type', r.outlet_type], ['Tier', r.tier], ['Low Fat', inr(r.low_fat)], ['Regular', inr(r.regular)], ['Regular share', PP.pct(r.regular_pct)], ['Records', int(r.records)]], ev);
      g.append('rect').attr('x', lw).attr('y', 2).attr('width', Math.max(0, x(r.low_fat))).attr('height', 15).style('fill', FAT['Low Fat']).on('mousemove', show).on('mouseleave', T.hide);
      g.append('rect').attr('x', lw + x(r.low_fat)).attr('y', 2).attr('width', Math.max(0, x(r.regular))).attr('height', 15).style('fill', FAT.Regular).on('mousemove', show).on('mouseleave', T.hide);
      g.append('text').attr('class', 'v').attr('x', lw + x(r.total) + 5).attr('y', 9).attr('dominant-baseline', 'middle').text(inr(r.total));
    });
  });

  /* visibility deciles line */
  dash.draw('ch_vis_dec', (el) => {
    const d = dash.data('vis_deciles'); if (notReady(el, d)) return;
    const rows = d.data;
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el);
    const H = 240; const { W, svg } = svgFor(el, H, 'Average sales by visibility decile');
    const y0 = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r.avg_sales) || 1) * 1.15]).nice(4);
    const m = { l: measure(svg, y0.ticks(4).map(inr)) + 12, r: 10, t: 10, b: 36 };
    const x = d3.scalePoint().domain(rows.map((r) => r.decile)).range([m.l, W - m.r]).padding(0.4);
    const y = y0.range([H - m.b, m.t]);
    yAxis(svg, y, y0.ticks(4), m.l, W - m.r, inr);
    rows.forEach((r) => svg.append('text').attr('x', x(r.decile)).attr('y', H - 20).attr('text-anchor', 'middle').text(r.decile));
    svg.append('text').attr('class', 'note').attr('x', (m.l + W) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text('Visibility decile, lowest to highest →');
    svg.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.decile)).y((r) => y(r.avg_sales))).style('fill', 'none').style('stroke', C.navy).style('stroke-width', 2.2);
    rows.forEach((r) => {
      svg.append('circle').attr('cx', x(r.decile)).attr('cy', y(r.avg_sales)).attr('r', 4.5).style('fill', C.navy).on('mousemove', (ev) => T.show([[r.decile, ''], ['Visibility', (r.vis_from * 100).toFixed(1) + '% to ' + (r.vis_to * 100).toFixed(1) + '%'], ['Average sales', inr2(r.avg_sales)], ['Records', int(r.records)]], ev)).on('mouseleave', T.hide);
      if (x.step() > 34) svg.append('text').attr('class', 'v').attr('x', x(r.decile)).attr('y', y(r.avg_sales) - 9).attr('text-anchor', 'middle').text(Math.round(r.avg_sales));
    });
  });

  /* generic heat map */
  function heat(el, rows, o) {
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el);
    const H = o.height || 300; const { W, svg } = svgFor(el, H, o.aria);
    const xs = o.xDomain, ys = o.yDomain;
    const lw = o.yLab ? measure(svg, ys.map(o.yLab)) + 12 : 40;
    const m = { l: lw, r: 10, t: o.top || 8, b: 38 };
    const x = d3.scaleBand().domain(xs).range([m.l, W - m.r]).padding(0.05);
    const y = d3.scaleBand().domain(ys).range([H - m.b, m.t]).padding(0.05);
    const col = d3.scaleSequential(d3.interpolateRgb('#EEF4F3', C.navy)).domain([0, d3.max(rows, o.val) || 1]);
    rows.forEach((r) => {
      svg.append('rect').attr('x', x(o.xOf(r))).attr('y', y(o.yOf(r))).attr('width', x.bandwidth()).attr('height', y.bandwidth()).style('fill', col(o.val(r))).on('mousemove', (ev) => T.show(o.tip(r), ev)).on('mouseleave', T.hide);
      if (o.cellText && x.bandwidth() > 34 && y.bandwidth() > 13) svg.append('text').attr('x', x(o.xOf(r)) + x.bandwidth() / 2).attr('y', y(o.yOf(r)) + y.bandwidth() / 2).attr('text-anchor', 'middle').attr('dominant-baseline', 'middle').style('fill', o.val(r) > (d3.max(rows, o.val) * 0.55) ? '#fff' : C.ink).style('font-size', '10px').text(o.cellText(r));
    });
    xs.forEach((v, i) => { if (!o.xEvery || i % o.xEvery === 0) svg.append('text').attr('x', x(v) + x.bandwidth() / 2).attr('y', H - 22).attr('text-anchor', 'middle').text(o.xLab ? o.xLab(v) : v); });
    ys.forEach((v, i) => { if (!o.yEvery || i % o.yEvery === 0) svg.append('text').attr('x', m.l - 6).attr('y', y(v) + y.bandwidth() / 2).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(o.yLab ? o.yLab(v) : v); });
    if (o.xTitle) svg.append('text').attr('class', 'note').attr('x', (m.l + W) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text(o.xTitle);
  }
  dash.draw('ch_vis_heat', (el) => {
    const d = dash.data('vis_grid'); if (notReady(el, d)) return;
    heat(el, d.data, { aria: 'Heat map of records by visibility and sales', height: 280, xDomain: d3.range(0, 16), yDomain: d3.range(0, 12), xOf: (r) => r.vis_bin, yOf: (r) => r.sales_bin, val: (r) => r.records, xLab: (v) => v * 2 + '%', xEvery: 2, yLab: (v) => '₹' + v * 25, yEvery: 2, xTitle: 'Item visibility → (first column includes the 0% records)', tip: (r) => [['Visibility ' + r.vis_bin * 2 + '% to ' + (r.vis_bin * 2 + 2) + '%', ''], ['Sales ₹' + r.sales_bin * 25 + ' to ₹' + (r.sales_bin * 25 + 25), ''], ['Records', int(r.records)]] });
  });
  dash.draw('ch_cat_otype', (el) => {
    const d = dash.data('cat_otype'); if (notReady(el, d)) return;
    const types = [...new Set(d.data.map((r) => r.outlet_type))].sort();
    const cats = [...new Set(d.data.map((r) => r.category))].sort((a, b) => d3.sum(d.data.filter((r) => r.category === a), (r) => r.sales) - d3.sum(d.data.filter((r) => r.category === b), (r) => r.sales));
    heat(el, d.data, { aria: 'Share of each outlet type sales by category', height: 30 + cats.length * 22, xDomain: types, yDomain: cats, xOf: (r) => r.outlet_type, yOf: (r) => r.category, val: (r) => r.share_pct, xLab: (v) => v.replace('Supermarket ', 'SM '), yLab: (v) => v, cellText: (r) => r.share_pct.toFixed(1) + '%', tip: (r) => [[r.category, ''], [r.outlet_type, ''], ['Share of outlet type sales', PP.pct(r.share_pct)], ['Sales', inr(r.sales)]] });
  });

  /* histograms */
  dash.draw('ch_sales_hist', (el) => {
    const d = dash.data('sales_hist'), s = dash.data('desc'); if (notReady(el, d)) return;
    const rows = d.data, ds = s.status === 'ok' && s.data.length ? s.data[0] : null;
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el);
    legend(el, [{ name: 'Records', color: C.navy }, { name: 'Mean', color: C.terra, line: true }, { name: 'Median', color: C.ochre, line: true }]);
    const H = 250; const { W, svg } = svgFor(el, H, 'Histogram of sales values with mean and median');
    const y0 = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r.records) || 1) * 1.1]).nice(4);
    const m = { l: measure(svg, y0.ticks(4).map(int)) + 12, r: 10, t: 8, b: 36 };
    const x = d3.scaleLinear().domain([30, 270]).range([m.l, W - m.r]);
    const y = y0.range([H - m.b, m.t]);
    yAxis(svg, y, y0.ticks(4), m.l, W - m.r, int);
    rows.forEach((r) => svg.append('rect').attr('x', x(r.from) + 0.5).attr('y', y(r.records)).attr('width', Math.max(0, x(r.to) - x(r.from) - 1)).attr('height', Math.max(0, y(0) - y(r.records))).style('fill', C.navy).style('opacity', 0.85).on('mousemove', (ev) => T.show([['₹' + r.from + ' to ₹' + r.to, ''], ['Records', int(r.records)]], ev)).on('mouseleave', T.hide));
    d3.range(50, 271, 50).forEach((t) => svg.append('text').attr('x', x(t)).attr('y', H - 20).attr('text-anchor', 'middle').text('₹' + t));
    svg.append('text').attr('class', 'note').attr('x', (m.l + W) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text('Sales value per record →');
    if (ds) [[ds.mean, C.terra], [ds.median, C.ochre]].forEach(([v, c]) => svg.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', c).style('stroke-width', 2).style('stroke-dasharray', '5 3'));
  });
  dash.draw('ch_vis_hist', (el) => {
    const d = dash.data('vis_hist'); if (notReady(el, d)) return;
    vbar(el, d.data, { label: 'bin', key: 'records', fmt: int, aria: 'Histogram of item visibility, zero values highlighted', color: (r) => (r.zero ? C.terra : C.navy), tip: (r) => [[r.bin === '0 (missing)' ? 'Visibility exactly 0' : 'Visibility from ' + r.bin, ''], ['Records', int(r.records)]] });
  });

  /* forest plot of means with 95% CI */
  function forest(el, rows, labelKey, aria, overall) {
    el.replaceChildren(); el.classList.remove('dash-skeleton');
    const T = tip(el); const rowH = 24;
    const W = Math.max(260, el.clientWidth);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', rows.length * rowH + 34).attr('role', 'img').attr('aria-label', aria);
    const lw = Math.min(measure(svg, rows.map((r) => r[labelKey])) + 12, W * 0.42);
    const vw = measure(svg, ['₹000.00']) + 12;
    const lo = d3.min(rows, (r) => r.ci_low), hi = d3.max(rows, (r) => r.ci_high);
    const x = d3.scaleLinear().domain([Math.floor(lo - 3), Math.ceil(hi + 3)]).range([lw, W - vw]).nice();
    const H = rows.length * rowH + 34;
    x.ticks(5).forEach((t) => { svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', 4).attr('y2', H - 22).style('stroke', C.grid); svg.append('text').attr('x', x(t)).attr('y', H - 6).attr('text-anchor', 'middle').text('₹' + t); });
    if (overall != null) { svg.append('line').attr('x1', x(overall)).attr('x2', x(overall)).attr('y1', 4).attr('y2', H - 22).style('stroke', C.terra).style('stroke-dasharray', '4 3').style('stroke-width', 1.5); }
    rows.forEach((r, i) => {
      const cy = 10 + i * rowH + rowH / 2;
      const off = overall != null && (r.ci_high < overall || r.ci_low > overall);
      const g = svg.append('g').on('mousemove', (ev) => T.show([[r[labelKey], ''], ['Average', inr2(r.avg)], ['95% CI', inr2(r.ci_low) + ' to ' + inr2(r.ci_high)], ['Records', int(r.records)], ['Vs overall mean', off ? (r.avg > overall ? 'Above' : 'Below') : 'Not different']], ev)).on('mouseleave', T.hide);
      g.append('rect').attr('x', 0).attr('y', cy - rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent');
      g.append('text').attr('x', lw - 8).attr('y', cy).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(r[labelKey]);
      g.append('line').attr('x1', x(r.ci_low)).attr('x2', x(r.ci_high)).attr('y1', cy).attr('y2', cy).style('stroke', off ? C.terra : C.navy).style('stroke-width', 3).style('stroke-linecap', 'round').style('opacity', 0.7);
      g.append('circle').attr('cx', x(r.avg)).attr('cy', cy).attr('r', 5).style('fill', off ? C.terra : C.navy);
      g.append('text').attr('class', 'v').attr('x', W - 4).attr('y', cy).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').text(inr2(r.avg));
    });
  }
  const overallMean = () => { const s = dash.data('desc'); return s.status === 'ok' && s.data.length ? s.data[0].mean : null; };
  dash.draw('ch_forest_cat', (el) => { const d = dash.data('by_cat'); if (notReady(el, d)) return; forest(el, [...d.data].sort((a, b) => b.avg - a.avg), 'category', 'Average sales by category with 95% confidence intervals', overallMean()); });
  dash.draw('ch_forest_otype', (el) => { const d = dash.data('by_otype'); if (notReady(el, d)) return; forest(el, d.data, 'outlet_type', 'Average sales by outlet type with 95% confidence intervals', overallMean()); });
  dash.draw('ch_forest_tier', (el) => { const d = dash.data('by_tier'); if (notReady(el, d)) return; forest(el, d.data, 'tier', 'Average sales by location tier with 95% confidence intervals', overallMean()); });

  /* tables */
  function td(text, cls) { const c = document.createElement('td'); if (cls) c.className = cls; c.textContent = text; return c; }
  function emptyBody(tb, d, cols) { if (d.status === 'ok') return false; const tr = document.createElement('tr'); const c = td(d.status === 'loading' ? 'Loading…' : 'This table failed to load.'); c.colSpan = cols; tr.append(c); tb.replaceChildren(tr); return true; }
  dash.draw('tb_unusual', (tb) => {
    const d = dash.data('unusual'); if (emptyBody(tb, d, 5)) return;
    if (!d.data.length) { const tr = document.createElement('tr'); const c = td('No unusual records in view.'); c.colSpan = 5; tr.append(c); tb.replaceChildren(tr); return; }
    tb.replaceChildren(...d.data.map((r) => { const tr = document.createElement('tr'); tr.append(td(r.item), td(r.category), td(r.outlet), td(inr2(r.sales), 'n'), td(PP.dec3(r.z), 'n')); return tr; }));
  });
  dash.draw('tb_tests', (tb) => {
    const d = dash.data('stats'); if (emptyBody(tb, d, 5)) return;
    tb.replaceChildren(...d.data.map((r) => { const tr = document.createElement('tr'); const v = td(r.verdict); v.className = 'pp-verdict'; tr.append(td(r.group), td(r.statistic), td(r.value == null ? '—' : Math.abs(r.value) >= 100 ? int(r.value) : PP.dec3(r.value), 'n'), td(PP.pval(r.p_value), 'n'), v); return tr; }));
  });

  document.querySelectorAll('[data-param]').forEach((sel) => sel.addEventListener('change', () => dash.setParams({ [sel.dataset.param]: sel.value || null })));
  document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => { const t = document.getElementById(b.dataset.goto); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  dash.onData(() => { const p = dash.params(); document.querySelectorAll('[data-param]').forEach((sel) => { if (document.activeElement !== sel) sel.value = p[sel.dataset.param] || ''; }); });
})();
