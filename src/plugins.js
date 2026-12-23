// Chart.js-Plugins der MeteoNexa Card: Zeitmarker, Jetzt-Markierung, Nachtschattierung.

/** Vertical line at the hovered/touched forecast slot. */
export const crosshairPlugin = {
  id: 'mnCrosshair',
  afterDatasetsDraw(chart, _args, options) {
    if (!options?.enabled) return;
    const active = chart.tooltip?.getActiveElements?.() || [];
    if (!active.length) return;
    const x = active[0].element.x;
    const { top, bottom } = chart.chartArea;
    const { ctx } = chart;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom);
    ctx.lineWidth = 1; ctx.strokeStyle = options.color || 'rgba(128,128,128,.8)';
    ctx.stroke(); ctx.restore();
  },
};

/** Marks the current time on an hourly chart (interpolated between two slots). */
export const nowPlugin = {
  id: 'mnNow',
  afterDatasetsDraw(chart, _args, options) {
    if (!options?.enabled || !options.times?.length) return;
    const times = options.times;
    const now = options.now ?? Date.now();
    if (now < times[0] || now > times[times.length - 1]) return;
    let index = times.findIndex((time, i) => time <= now && (i === times.length - 1 || now < times[i + 1]));
    if (index < 0) return;
    const next = Math.min(index + 1, times.length - 1);
    const fraction = next === index ? 0 : (now - times[index]) / (times[next] - times[index]);
    const scale = chart.scales.x;
    const x = scale.getPixelForValue(index) + (scale.getPixelForValue(next) - scale.getPixelForValue(index)) * fraction;
    const { top, bottom } = chart.chartArea;
    const { ctx } = chart;
    ctx.save();
    ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5; ctx.strokeStyle = options.color || '#00dcc8';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    if (options.label) {
      ctx.setLineDash([]); ctx.fillStyle = options.color || '#00dcc8';
      ctx.font = `${options.fontSize || 10}px sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(options.label, x + 3, bottom - 3);
    }
    ctx.restore();
  },
};

/** Shades the night slots (options.night: boolean per slot). */
export const nightPlugin = {
  id: 'mnNight',
  beforeDatasetsDraw(chart, _args, options) {
    if (!options?.night?.some(Boolean)) return;
    const scale = chart.scales.x;
    const count = options.night.length;
    const { top, bottom, left, right } = chart.chartArea;
    const centre = i => scale.getPixelForValue(i);
    const width = count > 1 ? Math.abs(centre(1) - centre(0)) : right - left;
    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = options.color || 'rgba(60,70,110,.14)';
    options.night.forEach((isNight, i) => {
      if (!isNight) return;
      const from = Math.max(left, centre(i) - width / 2);
      const to = Math.min(right, centre(i) + width / 2);
      ctx.fillRect(from, top, to - from, bottom - top);
    });
    ctx.restore();
  },
};

/** Soft band behind today's column of a daily chart (options.index: category index, -1 = none). */
export const todayPlugin = {
  id: 'mnToday',
  beforeDatasetsDraw(chart, _args, options) {
    if (!options?.enabled || !(options.index >= 0)) return;
    const scale = chart.scales.x;
    const { top, bottom, left, right } = chart.chartArea;
    const centre = scale.getPixelForValue(options.index);
    const next = options.index + 1 < (options.count || 0) ? scale.getPixelForValue(options.index + 1) : undefined;
    const previous = options.index > 0 ? scale.getPixelForValue(options.index - 1) : undefined;
    const width = next !== undefined ? Math.abs(next - centre) : previous !== undefined ? Math.abs(centre - previous) : right - left;
    const from = Math.max(left, centre - width / 2);
    const to = Math.min(right, centre + width / 2);
    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = options.color || 'rgba(127,127,127,0.12)';
    ctx.fillRect(from, top, to - from, bottom - top);
    ctx.restore();
  },
};
