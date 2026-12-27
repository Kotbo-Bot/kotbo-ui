;// Composants d'analyse : tuiles-onglets, classements et carte graphique. Délégation sur `document`.
(() => {
  const PAGE = 50;
  const DAY = 24 * 3600 * 1000;
  const locale = () => document.documentElement.lang || 'fr';
  const emit = (target, name, detail) => target.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
  const press = (button, pressed) => button.setAttribute('aria-pressed', pressed);

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) if (value != null) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }

  // --- Tuiles-onglets ---

  function selectMetric(tab, focus) {
    for (const other of tab.parentElement.querySelectorAll('[role="radio"]')) {
      const selected = other === tab;
      other.setAttribute('aria-checked', selected);
      other.tabIndex = selected ? 0 : -1;
      const color = selected ? other.dataset.color : 'var(--series-neutral, #8a9bb0)';
      const line = other.querySelector('.sparkline polyline');
      const area = other.querySelector('.sparkline path');
      if (line) line.style.stroke = color;
      if (area) area.style.fill = color;
    }
    if (focus) tab.focus();
    emit(tab, 'kotbo:metric-change', { id: tab.dataset.kotboMetric });
  }

  // --- Classements ---

  function paginate(modal, page) {
    const query = modal.querySelector('[data-kotbo-top-search]').value.trim().toLowerCase();
    const rows = [...modal.querySelectorAll('.top-rows > li')];
    const found = rows.filter((row) => row.dataset.name.toLowerCase().includes(query));
    const pages = Math.max(1, Math.ceil(found.length / PAGE));
    page = Math.min(pages, Math.max(1, page));
    const shown = new Set(found.slice((page - 1) * PAGE, page * PAGE));
    for (const row of rows) row.hidden = !shown.has(row);
    modal.dataset.page = page;
    modal.querySelector('[data-kotbo-top-empty]').hidden = found.length > 0;
    modal.querySelector('[data-kotbo-pager]').hidden = pages < 2;
    modal.querySelector('.top-modal-page').textContent = `${page} / ${pages}`;
    modal.querySelector('[data-kotbo-page="-1"]').disabled = page <= 1;
    modal.querySelector('[data-kotbo-page="1"]').disabled = page >= pages;
  }

  // --- Carte graphique ---

  const cards = new WeakMap();
  const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
  const round = (v) => Math.round(v * 10) / 10;
  const number = (v) => v.toLocaleString(locale());
  const formatter = (metric) => (v) => `${number(v)}${metric.unit ? ` ${metric.unit}` : ''}`;
  const pad = (n) => new Array(Math.max(0, n)).fill(null);
  const shortDate = (key) => new Date(`${key}T12:00:00Z`).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

  function movingAverage(values, size) {
    return values.map((_, i) => {
      const slice = values.slice(Math.max(0, i - size + 1), i + 1).filter(isNumber);
      return slice.length ? round(slice.reduce((s, v) => s + v, 0) / slice.length) : null;
    });
  }

  function trendPct(values) {
    if (values.length < 4) return null;
    const n = Math.min(7, Math.floor(values.length / 2));
    const mean = (slice) => slice.reduce((s, v) => s + v, 0) / n;
    const first = mean(values.slice(0, n));
    const last = mean(values.slice(-n));
    if (first === 0) return last === 0 ? 0 : null;
    return ((last - first) / first) * 100;
  }

  function fmtDelta(delta) {
    if (delta === null) return 'nouveau';
    const rounded = round(delta);
    if (rounded === 0) return '=';
    return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded).toLocaleString(locale(), { maximumFractionDigits: 1 })} %`;
  }

  const canForecast = (metric) => metric.can_forecast !== false && (Boolean(metric.forecast) || metric.values.filter(isNumber).length >= 2);

  function projectionOf(metric) {
    if (metric.forecast) return { ...metric.forecast, labels: metric.forecast.labels ?? metric.forecast.dates.map(shortDate) };
    const [before, last] = metric.values.filter(isNumber).slice(-2);
    const step = (last - before) * 0.5;
    return { labels: ['+1', '+2', '+3'], values: [1, 2, 3].map((k) => Math.max(0, round(last + step * k))) };
  }

  // Même composition que `AnalyticsChartCard.svelte`.
  function seriesOf({ spec, state }, metric) {
    const projection = state.forecast && state.view !== 'bar' && canForecast(metric) ? projectionOf(metric) : null;
    const extend = (values) => (projection ? [...values, ...pad(projection.values.length)] : values);
    const series = {
      labels: projection ? [...spec.labels, ...projection.labels] : spec.labels,
      mode: state.view === 'bar' ? 'bar' : 'line',
      main: { label: metric.label, color: metric.color ?? 'var(--series-1, #2a78d6)', values: extend(metric.values) },
      previous: {},
      smoothed: {},
      projection: {},
      stacks: [],
      markers: spec.markers,
      unit: metric.unit || '',
    };
    if (state.compare && metric.previous_values?.length) series.previous = { label: 'Période précédente', values: extend(metric.previous_values) };
    if (state.smooth && state.view !== 'bar') series.smoothed = { label: 'Moyenne mobile', values: extend(movingAverage(metric.values, spec.window)) };
    if (projection) {
      const last = metric.values.at(-1) ?? 0;
      const lead = pad(metric.values.length - 1);
      const join = (values) => (values ? [...lead, last, ...values] : undefined);
      series.projection = { label: 'Prévision', values: join(projection.values), low: join(projection.low), high: join(projection.high) };
    }
    return series;
  }

  function table(columns, labels, format, props = {}) {
    const head = el('tr', {}, el('th', { scope: 'col' }, 'Période'), ...columns.map((c) => el('th', { scope: 'col', class: 'num' }, c.label)));
    const rows = labels.map((label, i) =>
      el('tr', {}, el('th', { scope: 'row' }, label), ...columns.map((c) => el('td', { class: c.muted ? 'num chart-card__muted' : 'num' }, isNumber(c.values[i]) ? format(c.values[i]) : props.missing ?? ''))),
    );
    return el('table', props.class ? { class: props.class } : {}, ...(props.caption ? [el('caption', {}, props.caption)] : []), el('thead', {}, head), el('tbody', {}, ...rows));
  }

  function drawPlot(card, data, metric) {
    const { spec, state } = data;
    const plot = card.querySelector('[data-kotbo-plot]');
    const custom = !['line', 'bar', 'table'].includes(state.view);
    const serverTable = card.querySelector('[data-kotbo-table]');
    if (serverTable) serverTable.hidden = state.view !== 'table';
    for (const view of card.querySelectorAll('[data-kotbo-custom] [data-kotbo-view]')) view.hidden = view.dataset.kotboView !== state.view;
    plot.hidden = custom || (state.view === 'table' && Boolean(serverTable));
    if (plot.hidden) return plot.replaceChildren();

    if (state.view === 'table') {
      const columns = [{ label: metric.label, values: metric.values }];
      if (state.compare && metric.previous_values) columns.push({ label: 'Période préc.', values: metric.previous_values, muted: true });
      return plot.replaceChildren(el('div', { class: 'table-wrap chart-card__table-wrap' }, table(columns, spec.labels, formatter(metric), { class: 'data-table', missing: 'N/A' })));
    }
    const series = seriesOf(data, metric);
    const canvas = el('canvas', { 'aria-hidden': 'true', 'data-kotbo-series': JSON.stringify(series) });
    const columns = [series.main, series.previous, series.smoothed, series.projection].filter((c) => c.values);
    plot.replaceChildren(
      el('div', { class: 'chart-container', style: `height: ${spec.height}px` }, canvas),
      el('div', { class: 'sr-only' }, table(columns, series.labels, formatter(metric), { caption: metric.label })),
    );
    window.kotboCharts?.(plot);
  }

  function drawFacts(card, { spec }, metric) {
    if (spec.facts) return;
    const list = card.querySelector('.facts');
    const format = formatter(metric);
    const valid = metric.values.map((v, i) => ({ v, i })).filter((x) => isNumber(x.v));
    list.hidden = !valid.length;
    if (!valid.length) return list.replaceChildren();
    const total = valid.reduce((s, x) => s + x.v, 0);
    const average = round(total / valid.length);
    const peak = valid.reduce((a, b) => (b.v > a.v ? b : a));
    const low = valid.reduce((a, b) => (b.v < a.v ? b : a));
    const sum = (metric.aggregate ?? 'sum') === 'sum';
    const trend = trendPct(valid.map((x) => x.v));
    const facts = [{ label: sum ? 'Total' : 'Moyenne', value: format(sum ? total : average) }];
    if (sum) facts.push({ label: 'Moyenne', value: format(average) });
    facts.push({ label: 'Pic', value: format(peak.v), sub: spec.labels[peak.i] });
    if (!sum) facts.push({ label: 'Minimum', value: format(low.v), sub: spec.labels[low.i] });
    const tone = trend === null || Math.abs(trend) < 0.05 ? null : (trend > 0) !== Boolean(metric.invert) ? 'success' : 'error';
    facts.push({ label: 'Tendance', value: fmtDelta(trend), sub: 'vs début', tone, title: 'vs début' });
    list.replaceChildren(
      ...facts.map((fact) =>
        el('div', { class: 'facts__item' },
          el('dt', { title: fact.title }, fact.label),
          el('dd', { class: fact.tone && `facts__val--${fact.tone}` }, fact.value, ...(fact.sub ? [' ', el('span', { class: 'facts__sub' }, fact.sub)] : []))),
      ),
    );
  }

  function render(card) {
    const data = cards.get(card);
    const { spec, state } = data;
    const metric = spec.metrics.find((m) => m.id === state.active) ?? spec.metrics[0];
    for (const button of card.querySelectorAll('[data-kotbo-card-view]')) press(button, button.dataset.kotboCardView === state.view);
    for (const node of card.querySelectorAll('[data-kotbo-compare]')) node.hidden = !state.compare;
    if (!metric) return;

    const custom = !['line', 'bar', 'table'].includes(state.view);
    const allowed = canForecast(metric);
    for (const button of card.querySelectorAll('[data-kotbo-layer]')) {
      const layer = button.dataset.kotboLayer;
      if (layer === 'forecast') {
        button.hidden = metric.can_forecast === false;
        button.disabled = custom || state.view !== 'line' || !allowed;
        button.title = allowed ? '' : 'Prévision indisponible sur cette période';
        press(button, state.forecast && allowed);
      } else {
        button.disabled = layer === 'smooth' ? custom || state.view !== 'line' : custom;
        press(button, state[layer]);
      }
    }
    drawPlot(card, data, metric);
    drawFacts(card, data, metric);
  }

  function init(card) {
    if (cards.has(card)) return;
    const spec = JSON.parse(card.dataset.kotboCard);
    const state = { active: spec.active, view: spec.view, compare: spec.compare, smooth: spec.smooth, forecast: spec.forecast };
    if (spec.storageKey) {
      try {
        const saved = JSON.parse(localStorage.getItem(spec.storageKey) ?? '{}');
        const views = [...card.querySelectorAll('[data-kotbo-card-view]:not([disabled])')].map((b) => b.dataset.kotboCardView);
        if (views.includes(saved.view)) state.view = saved.view;
        if (typeof saved.smooth === 'boolean') state.smooth = saved.smooth;
        if (typeof saved.forecast === 'boolean') state.forecast = saved.forecast;
      } catch {
        /* stockage indisponible */
      }
    }
    cards.set(card, { spec, state });
    render(card);
  }

  function change(card, patch) {
    init(card);
    const { spec, state } = cards.get(card);
    Object.assign(state, patch);
    if (spec.storageKey) {
      try {
        localStorage.setItem(spec.storageKey, JSON.stringify({ view: state.view, smooth: state.smooth, forecast: state.forecast }));
      } catch {
        /* stockage indisponible */
      }
    }
    render(card);
  }

  window.kotboAnalytics = (root = document) => {
    if (root.matches?.('[data-kotbo-card]')) init(root);
    for (const card of root.querySelectorAll('[data-kotbo-card]')) init(card);
  };

  document.addEventListener('kotbo:metric-change', (event) => {
    const card = event.target.closest('[data-kotbo-card]');
    if (card) change(card, { active: event.detail.id });
  });

  document.addEventListener('click', (event) => {
    const hit = (selector) => event.target.closest(selector);
    let node;
    if ((node = hit('[data-kotbo-metrics] [role="radio"]'))) return selectMetric(node);

    if ((node = hit('[data-kotbo-card-view]'))) return change(node.closest('[data-kotbo-card]'), { view: node.dataset.kotboCardView });
    if ((node = hit('[data-kotbo-layer]'))) {
      const card = node.closest('[data-kotbo-card]');
      const layer = node.dataset.kotboLayer;
      const pressed = node.getAttribute('aria-pressed') !== 'true';
      change(card, { [layer]: pressed });
      if (layer === 'compare') emit(card, 'kotbo:compare-change', { compare: pressed });
      return;
    }
    if ((node = hit('[data-kotbo-period]'))) {
      for (const other of node.parentElement.children) press(other, other === node);
      return emit(node, 'kotbo:period-change', { value: node.dataset.kotboPeriod });
    }

    if ((node = hit('[data-kotbo-top-view]'))) {
      const list = node.closest('[data-kotbo-top]');
      const view = node.dataset.kotboTopView;
      for (const button of list.querySelectorAll('[data-kotbo-top-view]')) press(button, button === node);
      for (const panel of list.querySelectorAll('[data-kotbo-panel]')) panel.hidden = panel.dataset.kotboPanel !== view;
      return;
    }
    if ((node = hit('[data-kotbo-select]'))) {
      const list = node.closest('[data-kotbo-top]')?.dataset.kotboTop ?? node.closest('[data-kotbo-top-modal]')?.dataset.kotboTopModal;
      return emit(node, 'kotbo:select', { list, id: node.dataset.kotboSelect, name: node.dataset.name, value: Number(node.dataset.value) });
    }
    if ((node = hit('[data-kotbo-top-full]'))) {
      const modal = document.querySelector(`[data-kotbo-top-modal="${CSS.escape(node.dataset.kotboTopFull)}"]`);
      if (!modal) return;
      modal.querySelector('[data-kotbo-top-search]').value = '';
      return paginate(modal, 1);
    }
    if ((node = hit('[data-kotbo-page]'))) {
      const modal = node.closest('[data-kotbo-top-modal]');
      paginate(modal, Number(modal.dataset.page || 1) + Number(node.dataset.kotboPage));
      return modal.querySelector('.top-list--modal').scrollIntoView({ block: 'nearest' });
    }
    if ((node = hit('[data-kotbo-export]'))) {
      const rows = node.closest('[data-kotbo-top-modal]').querySelectorAll('.top-rows > li');
      const items = [...rows].map((row) => ({ id: row.dataset.id, name: row.dataset.name, value: Number(row.dataset.value) }));
      return emit(node, 'kotbo:export', { list: node.dataset.kotboExport, items });
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.matches('[data-kotbo-top-search]')) paginate(event.target.closest('[data-kotbo-top-modal]'), 1);
  });

  document.addEventListener('keydown', (event) => {
    const tab = event.target.closest?.('[data-kotbo-metrics] [role="radio"]');
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!tab || !step) return;
    event.preventDefault();
    const tabs = [...tab.parentElement.querySelectorAll('[role="radio"]')];
    selectMetric(tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length], true);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => window.kotboAnalytics());
  else window.kotboAnalytics();
})();
