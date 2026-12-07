const seriesStyles = {
  downside: { color: '#a95532', dash: [5, 5] },
  base: { color: '#6540d9', dash: [] },
  upside: { color: '#12765f', dash: [2, 4] }
};

const pounds = new Intl.NumberFormat('en-GB', {
  style: 'currency', currency: 'GBP', maximumFractionDigits: 0
});

const shortNumber = new Intl.NumberFormat('en-GB', {
  notation: 'compact', maximumFractionDigits: 1
});

function tickLabel(number) {
  return `${number < 0 ? '−' : ''}£${shortNumber.format(Math.abs(number))}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const chartCss = `
.cash-chart {
  color: #615d73;
  font-size: .875rem;
  min-width: 0;
}
.cash-chart__legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .5rem 1.25rem;
  list-style: none;
  margin: 0 0 .375rem;
  padding: 0;
}
.cash-chart__legend li {
  display: flex;
  align-items: center;
  gap: .45rem;
}
.cash-chart__legend [data-active="true"] {
  font-weight: 700;
  color: #211b37;
}
.cash-chart__swatch {
  width: 1.12rem;
  border-top: 2px solid var(--line);
  border-radius: 2px;
}
.cash-chart__legend [data-series="downside"] .cash-chart__swatch {
  border-top-style: dashed;
}
.cash-chart__legend [data-series="upside"] .cash-chart__swatch {
  border-top-style: dotted;
}
.cash-chart__canvas {
  display: block;
  width: 100%;
  height: clamp(12rem, 23vw, 15rem);
  touch-action: pan-y;
}
.cash-chart__inspector {
  border: 1px solid #e6e1f0;
  border-radius: .7rem;
  background: #faf8ff;
  margin-top: .35rem;
  padding: .7rem .85rem .5rem;
}
.cash-chart__readout {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: .2rem .85rem;
}
.cash-chart__label {
  font-weight: 700;
  color: #211b37;
}
.cash-chart__value {
  color: var(--line);
  font-variant-numeric: tabular-nums;
}
.cash-chart__value strong {
  white-space: nowrap;
}
.cash-chart__range {
  display: block;
  width: 100%;
  min-height: 1.5rem;
  margin: .15rem 0 0;
  accent-color: #6540d9;
  cursor: pointer;
}
.cash-chart__range:focus-visible {
  outline: 2px solid #6540d9;
  outline-offset: 2px;
  border-radius: .25rem;
}
`;

export function createCashChart(root, summaries, activeKey, options = {}) {
  const active = summaries.find(summary => summary.key === activeKey) ?? summaries[0];
  const lastMonth = active.series.at(-1).month;
  let selectedMonth = Math.min(lastMonth, Math.max(0, Math.round(options.initialMonth ?? lastMonth)));
  let plot;

  const chart = element('div', 'cash-chart');
  const legend = element('ul', 'cash-chart__legend');
  legend.setAttribute('aria-label', 'Scenarios shown');
  const canvas = element('canvas', 'cash-chart__canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const inspector = element('div', 'cash-chart__inspector');
  const readout = element('div', 'cash-chart__readout');
  const monthLabel = element('span', 'cash-chart__label');

  const values = summaries.map(({ key, label }) => {
    const { color } = seriesStyles[key];
    const legendItem = element('li', '');
    legendItem.dataset.active = String(key === active.key);
    legendItem.dataset.series = key;
    legendItem.style.setProperty('--line', color);
    legendItem.append(element('span', 'cash-chart__swatch'), document.createTextNode(label));
    legend.append(legendItem);

    const value = element('span', 'cash-chart__value');
    value.style.setProperty('--line', color);
    const amount = element('strong', '');
    value.append(document.createTextNode(`${label} `), amount);
    readout.append(value);
    return amount;
  });

  readout.prepend(monthLabel);
  const slider = element('input', 'cash-chart__range');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(lastMonth);
  slider.value = String(selectedMonth);
  slider.setAttribute('aria-label', 'Month for cumulative cash flow');
  inspector.append(readout, slider);
  chart.append(legend, canvas, inspector);
  root.replaceChildren(chart);

  const context = canvas.getContext('2d');
  const results = summaries.flatMap(({ series }) => series.map(({ cumulative }) => cumulative));
  const bottom = Math.min(0, ...results);
  const top = Math.max(0, ...results);
  const rawStep = Math.max(top - bottom, 10) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map(unit => magnitude * unit).find(unit => unit >= rawStep);
  const min = Math.floor(bottom / step) * step;
  const max = Math.max(Math.ceil(top / step) * step, min + step);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 },
    (_, index) => Number((min + index * step).toPrecision(12)));
  const ordered = [...summaries.filter(summary => summary !== active), active];
  const xAt = month => plot.left + (month / lastMonth) * (plot.right - plot.left);
  const yAt = value => plot.bottom - ((value - min) / (max - min)) * (plot.bottom - plot.top);

  function draw() {
    if (!context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 96 || height < 100) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.font = '12px ' + getComputedStyle(root).fontFamily;
    const tickWidth = Math.max(...ticks.map(tick => context.measureText(tickLabel(tick)).width));
    plot = { left: tickWidth + 15, top: 12, right: width - 13, bottom: height - 28 };

    context.textBaseline = 'middle';
    context.textAlign = 'right';
    context.fillStyle = '#615d73';
    context.lineWidth = 1;
    for (const tick of ticks) {
      const y = yAt(tick);
      context.strokeStyle = tick === 0 ? '#afa7c3' : '#ece8f4';
      context.beginPath();
      context.moveTo(plot.left, y);
      context.lineTo(plot.right, y);
      context.stroke();
      context.fillText(tickLabel(tick), plot.left - 7, y);
    }

    context.textAlign = 'center';
    const monthInterval = width > 450 ? 6 : 12;
    for (let month = 0; month <= lastMonth; month += monthInterval) {
      context.fillText(`M${month}`, xAt(month), plot.bottom + 17);
    }

    const activeColor = seriesStyles[active.key].color;
    const area = context.createLinearGradient(0, plot.top, 0, plot.bottom);
    area.addColorStop(0, activeColor + '24');
    area.addColorStop(1, activeColor + '05');
    context.beginPath();
    active.series.forEach(({ month, cumulative }, index) => {
      if (index === 0) context.moveTo(xAt(month), yAt(cumulative));
      else context.lineTo(xAt(month), yAt(cumulative));
    });
    context.lineTo(xAt(lastMonth), yAt(0));
    context.lineTo(plot.left, yAt(0));
    context.closePath();
    context.fillStyle = area;
    context.fill();

    for (const summary of ordered) {
      const { color, dash } = seriesStyles[summary.key];
      context.strokeStyle = color;
      context.lineWidth = summary === active ? 2.75 : 1.65;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.setLineDash(dash);
      context.beginPath();
      summary.series.forEach(({ month, cumulative }, index) => {
        if (index === 0) context.moveTo(xAt(month), yAt(cumulative));
        else context.lineTo(xAt(month), yAt(cumulative));
      });
      context.stroke();
    }

    const cursor = xAt(selectedMonth);
    context.strokeStyle = '#a79abf';
    context.lineWidth = 1;
    context.setLineDash([3, 4]);
    context.beginPath();
    context.moveTo(cursor, plot.top);
    context.lineTo(cursor, plot.bottom);
    context.stroke();
    context.setLineDash([]);
    for (const summary of ordered) {
      const { cumulative } = summary.series[selectedMonth];
      context.beginPath();
      context.arc(cursor, yAt(cumulative), summary === active ? 4.5 : 3.25, 0, 2 * Math.PI);
      context.fillStyle = seriesStyles[summary.key].color;
      context.fill();
      context.lineWidth = 1.5;
      context.strokeStyle = '#fff';
      context.stroke();
    }
  }

  function showMonth(month) {
    selectedMonth = month;
    const monthText = `Month ${month}`;
    monthLabel.textContent = monthText;
    slider.value = String(month);
    const descriptions = summaries.map((summary, index) => {
      const amount = pounds.format(summary.series[month].cumulative);
      values[index].textContent = amount;
      return `${summary.label} ${amount}`;
    });
    slider.setAttribute('aria-valuetext', [monthText, ...descriptions].join(', '));
    draw();
  }

  function inspectPointer(event) {
    if (!plot) return;
    const localX = event.clientX - canvas.getBoundingClientRect().left;
    const fraction = (localX - plot.left) / (plot.right - plot.left);
    const month = Math.round(Math.max(0, Math.min(1, fraction)) * lastMonth);
    if (month !== selectedMonth) showMonth(month);
  }

  function movePointer(event) {
    if (event.pointerType === 'mouse') inspectPointer(event);
  }

  function moveSlider() {
    showMonth(Number(slider.value));
  }

  slider.addEventListener('input', moveSlider);
  canvas.addEventListener('pointermove', movePointer);
  canvas.addEventListener('pointerdown', inspectPointer);
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  showMonth(selectedMonth);
  return () => {
    observer.disconnect();
    slider.removeEventListener('input', moveSlider);
    canvas.removeEventListener('pointermove', movePointer);
    canvas.removeEventListener('pointerdown', inspectPointer);
    chart.remove();
  };
}
