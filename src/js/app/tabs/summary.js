/* ---------- Resumen (visual) ---------- */
/** Stacked bar of the open positions by weight, with how much the three largest concentrate. */
function mixBar(pos) {
  const tot = pos.reduce((s, p) => s + p.value, 0); if (pos.length < 2 || !(tot > 0)) return '';
  const top = pos.slice(0, 3), w3 = top.reduce((s, p) => s + p.value, 0) / tot; const nm = (p) => esc(p.asset.ticker || p.asset.name);
  return `<div class="mixbar-wrap"><div class="panel-h"><h3>By asset</h3><span class="small muted">the 3 largest are ${pct(w3, 0)} of what is invested</span></div>
    <div class="mixbar" role="img" aria-label="Weight of each position: ${pos.slice(0, 8).map((p) => `${nm(p)} ${pct(p.value / tot, 0)}`).join(', ')}${pos.length > 8 ? ` and ${pos.length - 8} more` : ''}">${pos.map((p) => `<span style="flex:${(p.value / tot).toFixed(4)} 1 0;background:${acolor(p.assetId)}" title="${nm(p)} · ${pct(p.value / tot, 1)}"></span>`).join('')}</div>
    <div class="mixbar-lg">${top.map((p) => `<span><span class="sw" style="background:${acolor(p.assetId)}"></span>${nm(p)} <span class="num muted">${pct(p.value / tot, 0)}</span></span>`).join('')}${pos.length > 3 ? `<span class="muted">+${pos.length - 3} more</span>` : ''}</div></div>`;
}
function vSummary() {
  if (!res || !res.series.length) return emptyState('Add assets and transactions to see your portfolio.');
  const t = res.totals; const y = ytdInfo(); const P = patrimony();
  const tile = (l, v, s, c) => `<div class="tile"><span class="l">${l}</span><span class="v ${c || ''}">${v}</span>${s ? `<span class="s">${s}</span>` : ''}</div>`;
  const al = classAlloc();
  const insAll = buildInsights(); const ins = insAll.slice(0, 3), insMore = insAll.slice(3);
  const openPos = res.positions.filter((p) => p.open && p.value > 0).sort((a, b) => b.value - a.value); const topPos = openPos.length <= 8 ? openPos : openPos.slice(0, 7); const moreN = openPos.length - topPos.length;
  const maxW = topPos.length ? topPos[0].value : 1;
  return `
  <section class="tiles">
    ${tile('Unrealized gain', eurS(t.unrealized, 0), pctS(t.costBasis ? t.unrealized / t.costBasis : null, 1) + ' on cost', cls(t.unrealized))}
    ${ok(t.xirr) ? tile('Annual IRR', pctS(t.xirr, 1), 'money-weighted', cls(t.xirr)) : tile('Annual TWR', pctS(t.twrAnn, 1), 'return of the strategy', cls(t.twrAnn))}
    ${tile(`In ${t.today.slice(0, 4)}`, y ? eurS(y.pnl, 0) : '—', y ? `TWR ${pctS(y.twr, 1)} · contributed ${eurS(y.invested, 0)}` : '', cls(y && y.pnl))}
    ${tile('Cash', eur(P.cash, 0), P.cash ? `${pct(P.total ? P.cash / P.total : 0, 0)} of net worth · AER ${pct(cashRate(), 2)}` : '<a href="#cash" data-goto="cash">Add accounts</a>')}
  </section>
  ${estPanel()}
  ${dropPanel()}
  ${goalPanel(true)}
  ${moveBreakdown()}
  <section class="panel">
    <div class="panel-h"><h2>Net worth over time</h2>${periodSeg(ui.period, 'p')}</div>
    <div class="evo-bar">${evoSeg()}<div class="legend" id="mainLegend"></div></div>
    <div class="chart tall"><canvas id="cMain" role="img" aria-label="Net worth over time"></canvas></div>
    <div class="small muted" id="mainFoot"></div>
  </section>
  <div class="grid g-2e">
    <section class="panel"><div class="panel-h"><h2>Allocation</h2><span class="small muted">${eur(P.total, 0)}</span></div>
      <div class="donut-wrap"><div class="chart donut"><canvas id="cAlloc" role="img" aria-label="Allocation by asset type"></canvas></div>
      <ul class="alloc-list">${al.map((a, i) => `<li data-di="${i}" tabindex="0"><span class="sw" style="background:${a.color}"></span><span>${a.label}</span><span class="num">${eur(a.value, 0)}</span><span class="num muted">${pct(a.weight, 0)}</span></li>`).join('')}</ul></div>
      ${mixBar(openPos)}
    </section>
    <section class="panel"><div class="panel-h"><h2>Highlights</h2></div>
      <div class="ins-list">${ins.map(insightCard).join('') || '<p class="muted">Nothing new.</p>'}</div>
      ${insMore.length ? `<details><summary>${insMore.length} more indicator${insMore.length === 1 ? '' : 's'}</summary><div class="ins-list" style="margin-top:10px">${insMore.map(insightCard).join('')}</div></details>` : ''}
    </section>
  </div>
  <section class="panel"><div class="panel-h"><h2>Top positions</h2><a href="#portfolio" data-goto="portfolio" class="small">See all</a></div>
    <div class="toppos">${topPos.map((p, i) => `<div class="tp-row"><div class="tp-name"><span class="sw" style="background:${acolor(p.assetId)}"></span><span>${esc(p.asset.name || p.asset.ticker)}</span></div><div class="tp-bar"><span style="--mj:${i};width:${(p.value / maxW * 100).toFixed(1)}%;background:${acolor(p.assetId)}"></span></div><span class="num tp-v" data-fv="t:${esc(p.assetId)}" data-fn="${p.value}">${eur(p.value, 0)}</span><span class="chip ${p.unrealized >= 0 ? 'inc' : 'sell'} num">${pctS(p.unrealizedPct, 1)}</span></div>`).join('')}${moreN > 0 ? `<a href="#portfolio" data-goto="portfolio" class="small">+${moreN} more</a>` : ''}</div>
  </section>
  ${aiPanel()}`;
}
const MB_W = [['S', 'Week', 7], ['M', 'Month', 30], ['A', 'Year', 0], ['N', 'Months', 0]];
/** Change of the patrimony in the last week / month / this year, split into market, interest, money that came in or went out,
 *  and the sales and buys that only move money between investments and cash. */
function moveBreakdown() {
  if (!res || !res.series.length || DEMO) return '';
  if (ui.mbw === 'N') return monthBreakdown();
  const k = MB_W.find((w) => w[0] === ui.mbw) || MB_W[0]; let today = res.totals.today;
  // "Week": the calendar week of the latest market closes (a trade of yours today doesn't move it), the same week as the drop warning
  const lp = lastMktDate();
  const from = k[0] === 'S' ? E.addDays(monOf(lp || today), -1) : k[2] ? E.addDays(today, -k[2]) : `${today.slice(0, 4) - 1}-12-31`;
  const S2 = res.series; const at = (d) => { let r = null; for (const q of S2) { if (q.date <= d) r = q; else break; } return r || { value: 0, invested: 0, pnl: 0 }; };
  if (k[0] === 'S' && lp && lp < today) today = lp; // the week stops at the latest close; what you record after it shows up next week
  const a = at(from), b = at(today);
  const dCash = cashAt(today) - cashAt(from); const dP = b.value - a.value + dCash;
  const market = b.pnl - a.pnl;
  const interest = cashList().flatMap((c) => cashMoves(c)).filter((m) => m.t === 'interest' && m.d > from && m.d <= today).reduce((t, m) => t + m.a, 0);
  const ext = dP - market - interest;
  const sold = res.realized.filter((r) => r.date > from && r.date <= today).reduce((t, r) => t + r.proceeds, 0);
  const bought = Object.values(S.txs).filter((x) => x.type === 'buy' && x.date > from && x.date <= today).reduce((t, x) => { const fa = assetById(x.assetId); const f = x.fx || (fa && fa.currency !== 'EUR' ? fxFor(fa.currency, x.date) : 1) || 1; return t + x.qty * x.price * f + (+x.fees || 0); }, 0);
  const row = (l, v, sub) => `<div class="stat"><span class="k">${l}${sub ? `<small>${sub}</small>` : ''}</span><span class="v num ${cls(v)}">${eurS(v, 0)}</span></div>`;
  return `<section class="panel"><div class="panel-h"><h2>What moved your net worth</h2><div class="seg" role="group" aria-label="Period">${MB_W.map(([id, l]) => `<button type="button" data-mbw="${id}" aria-pressed="${id === k[0]}">${id === 'A' ? today.slice(0, 4) : l}</button>`).join('')}</div></div>
    <div class="stats">
      ${row('Market', market, k[0] === 'S' ? (() => { const fl = {}; for (const x of Object.values(S.txs)) if ((x.type === 'buy' || x.type === 'sell') && x.date > from && x.date <= today && res.txEUR[x.id]) fl[x.assetId] = (fl[x.assetId] || 0) + (x.type === 'buy' ? 1 : -1) * Math.abs(res.txEUR[x.id].eur); const ah = a.holdings || {}, bh = b.holdings || {}; const by = [...new Set([...Object.keys(ah), ...Object.keys(bh)])].map((id) => ({ id, m: (bh[id] || 0) - (ah[id] || 0) - (fl[id] || 0) })).filter((r) => Math.abs(r.m) >= 1).sort((x, y) => Math.abs(y.m) - Math.abs(x.m)).slice(0, 3); return `from the price of your investments${by.length ? `: ${by.map((r) => `${esc(assetById(r.id)?.ticker || r.id)} ${eurS(r.m, 0)}`).join(' · ')}` : ''}`; })() : 'from the price of your investments')}
      ${interest ? row('Interest on cash', interest, 'recorded in Cash') : ''}
      ${row('Money in or out', ext, 'deposits, withdrawals and buys with outside money')}
      <div class="stat"><span class="k"><b>Change in net worth</b><small>${k[0] === 'S' ? `week of ${fdate(E.addDays(from, 1), { year: undefined })}` : `since ${fdate(from)}`}</small></span><span class="v num ${cls(dP)}"><b>${eurS(dP, 0)}</b></span></div>${k[0] === 'S' && today < res.totals.today ? (() => { const after = Object.values(S.txs).filter((x) => x.date > today && ['buy', 'sell'].includes(x.type)).map((x) => `${x.type === 'buy' ? 'buy' : 'sale'} ${esc(assetById(x.assetId)?.ticker || '')} ${eur(Math.abs((res.txEUR[x.id] || {}).eur || 0), 0)}`).concat(cashList().flatMap((c) => cashMoves(c)).filter((m) => m.d > today && m.t !== 'open' && !/^sale\b/i.test(m.n || '')).map((m) => `${m.t === 'interest' ? 'interest' : m.a >= 0 ? 'deposit' : 'withdrawal'} ${eurS(m.a, 0)}`)); return after.length ? `<p class="small muted" style="margin:8px 0 0">Recorded after the close of ${fdate(today, { year: undefined })}: ${after.join(' · ')}. It counts in the following week.</p>` : ''; })() : ''}
    </div>
    ${sold > 0.5 || bought > 0.5 ? `<p class="small muted" style="margin:8px 0 0">${sold > 0.5 ? `You sold <b class="num">${eur(sold, 0)}</b>` : ''}${sold > 0.5 && bought > 0.5 ? ' and ' : ''}${bought > 0.5 ? `${sold > 0.5 ? 'bought' : 'You bought'} <b class="num">${eur(bought, 0)}</b>` : ''}.${ib('Buys and sales', '<p>Moving money between sales, Cash and buys does not change net worth; only money coming in from outside counts.</p>')}</p>` : ''}
  </section>`;
}
vSummary.after = function () {
  if (!res || !res.series.length) return;
  const from = periodFrom(ui.period); const { base, pts } = sliceFrom(from);
  let foot = '';
  const cash = pts.map((p) => cashAt(p.date));
  const C = chartBase(); if (!C) return;
  const evoCh = evoView() === 'class' ? evoByType(pts, cash) : evoTotal(pts, cash); heroScrub(evoCh, pts, cash);
  const last = pts[pts.length - 1], b = base || { pnl: 0 };
  const firstCash = cashList().map((c) => (cashPts(c)[0] || [])[0]).filter(Boolean).sort()[0];
  foot = `In the period your investments gained <b class="${cls(last.pnl - b.pnl)} num">${eurS(last.pnl - b.pnl, 0)}</b>.` + ib('How to read the chart', `<p>${evoView() === 'class' ? 'Each band is an asset class, from less to more risk going up; the top edge is your total net worth.' : 'The solid line is your net worth (investments + cash) and the dashed one is the money you have put in. The band between them is what you have gained or lost on top of what you put in.'}</p><p>Selling does not change net worth: the money moves to cash.</p>${firstCash && firstCash > (pts[0] || {}).date ? `<p>Cash counts from when you recorded it (${fdate(firstCash)}).</p>` : ''}<p class="muted">Slide your finger (or move the mouse) over the chart to see each day's net worth up top, in the big figure.</p>`);
  $('#mainFoot').innerHTML = foot;
  const al = classAlloc();
  donutLegend(mkDonut($('#cAlloc'), al.map((a) => a.label), al.map((a) => a.value), al.map((a) => a.color)), $('.alloc-list'));
};
/* ---------- Resumen: patrimony over time ---------- */
const evoView = () => { if (ui.evo == null) { try { ui.evo = localStorage.getItem('portfolio-evo') || 'total'; } catch (e) { ui.evo = 'total'; } } return ui.evo === 'class' ? 'class' : 'total'; };
// 'class' splits the chart by asset class, like the Allocation donut
function evoSeg() { const v = evoView(); return `<div class="seg" role="group" aria-label="Chart view" id="evoSeg">${[['total', 'Total'], ['class', 'By class']].map(([k, l]) => `<button type="button" data-evo="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`; }
/** Total: what you have (investments + cash) against what you put in; the band between them is the gain or loss. */
function evoTotal(pts, cash) {
  const acc = cssv('--accent'), ink2 = cssv('--chart-base'), g = cssv('--accent'), l = cssv('--loss'), k = darkUI() ? .16 : .12;
  const tot = pts.map((p, i) => p.value + cash[i]), ap = pts.map((p, i) => p.invested + cash[i]);
  const ch = mkLine($('#cMain'), pts.map((p) => p.date), [
    { label: 'Money contributed', data: ap, borderColor: ink2, borderDash: [4, 4], borderWidth: 1.6, stepped: true },
    { label: 'Net worth', data: tot, borderColor: acc, borderWidth: 2.4, fill: { target: 0, above: alpha(g, k), below: alpha(l, k) } },
  ], { endDots: [1], clean: true, tooltip: {
    itemSort: (x, y) => y.datasetIndex - x.datasetIndex,
    callbacks: { footer: (it) => { if (!it.length) return ''; const p = pts[it[0].dataIndex], d = p.value - p.invested; return `${d >= 0 ? 'Gained' : 'Lost'}: ${eurS(d, 0)}`; } } } });
  $('#mainLegend').innerHTML = `<span><i class="line" style="background:${acc}"></i>Net worth <span class="muted">(investments + cash)</span></span><span><i class="dash" style="border-color:${ink2}"></i>Money contributed</span><span><i style="background:${alpha(g, .18)};box-shadow:inset 0 0 0 1px ${acc}"></i>Gain</span>`;
  return ch;
}
// Bottom to top: from the steadiest to the most volatile
const EVO_ORDER = ['cash', 'rf', 'oro', 'otro', 'rv', 'cripto'];
/** Daily value of each asset class (cash accounts included) over the given series points; layers add up to value + cash. */
function evoLayers(pts, cash) {
  const cl = {}; for (const a of assetList()) cl[a.id] = clsOf(a);
  const L2 = Object.fromEntries(EVO_ORDER.map((k) => [k, pts.map(() => 0)]));
  pts.forEach((p, i) => { for (const [id, v] of Object.entries(p.holdings || {})) L2[L2[cl[id]] ? cl[id] : 'otro'][i] += v; L2.cash[i] += cash ? cash[i] : cashAt(p.date); });
  return EVO_ORDER.filter((k) => L2[k].some((v) => Math.abs(v) > 0.005)).map((k) => ({ key: k, label: CLS_LABEL[k], color: clsColor(k), data: L2[k] }));
}
function evoByType(pts, cash) {
  const lay = evoLayers(pts, cash), a = darkUI() ? .42 : .3;
  // soft fills with a crisp top edge per layer; same colours as the Allocation donut
  const ds = lay.map((l, i) => ({ label: l.label, data: l.data, borderColor: l.color, borderWidth: 1.5, backgroundColor: alpha(l.color, a), fill: i ? '-1' : 'origin', stack: 'p' }));
  const ch = mkLine($('#cMain'), pts.map((p) => p.date), ds, { stacked: true, suggestedMin: 0, clean: true, tooltip: {
    filter: (c) => Math.abs(c.parsed.y) > 0.005,
    itemSort: (x, y) => y.datasetIndex - x.datasetIndex,
    callbacks: {
      label: (c) => { const t = lay.reduce((s, l) => s + l.data[c.dataIndex], 0); return ` ${c.dataset.label}: ${eur(c.parsed.y, 0)} · ${pct(t ? c.parsed.y / t : 0, 0)}`; },
      footer: (it) => { if (!it.length) return ''; const i = it[0].dataIndex; return `Total: ${eur(lay.reduce((s, l) => s + l.data[i], 0), 0)}`; },
    } } });
  const k = pts.length - 1, t = lay.reduce((s, l) => s + l.data[k], 0);
  $('#mainLegend').innerHTML = lay.slice().reverse().map((l) => `<span><i style="background:${l.color}"></i>${l.label}${l.data[k] > 0.5 ? ` <span class="num muted">${pct(t ? l.data[k] / t : 0, 0)}</span>` : ''}</span>`).join('');
  return ch;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-evo]'); if (!b || b.disabled || b.getAttribute('aria-pressed') === 'true') return; ui.evo = b.dataset.evo; try { localStorage.setItem('portfolio-evo', ui.evo); } catch (er) {} render(); });
/** Legend rows drive the donut: hover (or tap) pulls that slice out, shows it in the centre and dims the rest. */
function donutLegend(ch, ul) {
  if (!ch || !ul) return;
  const base = ch.data.datasets[0].backgroundColor.slice(); let cur = null, fT = 0;
  const hl = (i) => { if (i === cur) return; cur = i; ul.classList.toggle('hl', i != null); $$('li', ul).forEach((li) => li.classList.toggle('on', +li.dataset.di === i)); ch.data.datasets[0].backgroundColor = base.map((c, k) => (i == null || k === i ? c : alpha(c, .3))); ch.setActiveElements(i == null ? [] : [{ datasetIndex: 0, index: i }]); ch.update('active'); };
  ul.addEventListener('pointerover', (e) => { const li = e.target.closest('li[data-di]'); if (li && e.pointerType === 'mouse') hl(+li.dataset.di); });
  ul.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hl(null); });
  ul.addEventListener('focusin', (e) => { const li = e.target.closest('li[data-di]'); if (li && cur !== +li.dataset.di) { fT = 1; hl(+li.dataset.di); } });
  ul.addEventListener('focusout', (e) => { fT = 0; if (!ul.contains(e.relatedTarget)) hl(null); });
  ul.addEventListener('click', (e) => { const li = e.target.closest('li[data-di]'); if (!li || e.pointerType === 'mouse') return; if (fT) { fT = 0; return; } hl(cur === +li.dataset.di ? null : +li.dataset.di); });
}


/** Yahoo-style scrub: while the finger (or mouse) moves over the evolution chart, the big hero figure shows that day's net worth. */
function heroScrub(ch, pts, cash) {
  const cv = ch && ch.canvas, hv = $('#heroValue'), hd = $('#heroDay'); if (!cv || !hv || !pts.length) return;
  let saved = null;
  const show = (ev) => {
    const el = ch.getElementsAtEventForMode(ev, 'index', { intersect: false }, false); if (!el.length) return;
    const i = el[0].index, p = pts[i]; if (!p) return;
    if (!saved) saved = { v: hv.textContent, d: hd.textContent, dc: hd.className, dh: hd.hidden };
    const tot = p.value + cash[i], inv = p.invested + cash[i];
    hv.textContent = eur(tot); hd.hidden = false; hd.className = 'pill ' + (cls(tot - inv) || 'flat');
    hd.textContent = `${fdate(p.date)} · ${tot - inv >= 0 ? 'gained' : 'lost'} ${eurS(tot - inv, 0)}`;
    document.body.classList.add('scrubbing');
  };
  const back = () => { if (!saved) return; hv.textContent = saved.v; hd.textContent = saved.d; hd.className = saved.dc; hd.hidden = saved.dh; saved = null; document.body.classList.remove('scrubbing'); };
  cv.addEventListener('pointermove', show); cv.addEventListener('pointerdown', show);
  cv.addEventListener('pointerleave', back); cv.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') back(); }); cv.addEventListener('pointercancel', back);
}
