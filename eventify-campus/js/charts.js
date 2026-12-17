window.Eventify = window.Eventify || {};

window.Eventify.Charts = (function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Renders a grouped/single SVG bar chart with interactive hover tooltips.
   * items: [{ label, value, secondaryValue?, tooltip? }]
   */
  function renderBarChart(container, items, opts = {}) {
    if (!container) return;
    if (!items || items.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:28px">Belum ada data grafik untuk ditampilkan.</div>`;
      return;
    }

    const height = opts.height || 240;
    const width = Math.max(container.clientWidth || 520, 420);
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 46;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxVal = Math.max(
      10,
      ...items.map((d) => Math.max(d.value || 0, d.secondaryValue || 0))
    );
    const niceMax = Math.ceil(maxVal / 5) * 5 || 10;
    const hasSecondary = items.some((d) => typeof d.secondaryValue === 'number');

    const groupW = plotW / items.length;
    const barW = hasSecondary ? Math.min(24, groupW * 0.32) : Math.min(36, groupW * 0.48);

    let gridSvg = '';
    for (let i = 0; i <= 4; i++) {
      const val = Math.round((niceMax / 4) * i);
      const y = padT + plotH - (plotH * i) / 4;
      gridSvg += `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#94A3B8">${val}</text>
      `;
    }

    let barsSvg = '';
    items.forEach((d, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const h1 = (Math.max(0, d.value || 0) / niceMax) * plotH;
      const y1 = padT + plotH - h1;
      const x1 = hasSecondary ? cx - barW - 2 : cx - barW / 2;
      const shortLabel = d.label.length > 14 ? d.label.slice(0, 12) + '…' : d.label;

      barsSvg += `
        <g class="chart-bar-group" data-idx="${idx}" style="cursor:pointer">
          <rect x="${x1}" y="${y1}" width="${barW}" height="${Math.max(2, h1)}" rx="5" fill="#6C4CE3" opacity="0.92" />
      `;
      if (hasSecondary) {
        const h2 = (Math.max(0, d.secondaryValue || 0) / niceMax) * plotH;
        const y2 = padT + plotH - h2;
        const x2 = cx + 2;
        barsSvg += `<rect x="${x2}" y="${y2}" width="${barW}" height="${Math.max(2, h2)}" rx="5" fill="#A78BFA" opacity="0.7" />`;
      }
      barsSvg += `
          <text x="${cx}" y="${height - 16}" text-anchor="middle" font-size="11" fill="#64748B">${escapeHtml(shortLabel)}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <div class="chart-wrap">
        <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="overflow:visible">
          ${gridSvg}
          ${barsSvg}
        </svg>
        <div class="chart-tooltip"></div>
      </div>
    `;

    const wrap = container.querySelector('.chart-wrap');
    const tooltip = container.querySelector('.chart-tooltip');
    wrap.querySelectorAll('.chart-bar-group').forEach((g) => {
      g.addEventListener('mouseenter', (e) => {
        const idx = Number(g.dataset.idx);
        const item = items[idx];
        tooltip.innerHTML = item.tooltip || `<strong>${escapeHtml(item.label)}</strong><br/>${opts.primaryLabel || 'Peserta'}: ${item.value}${hasSecondary ? `<br/>${opts.secondaryLabel || 'Check-in'}: ${item.secondaryValue}` : ''}`;
        tooltip.style.opacity = '1';
      });
      g.addEventListener('mousemove', (e) => {
        const rect = wrap.getBoundingClientRect();
        tooltip.style.left = Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left + 12)) + 'px';
        tooltip.style.top = Math.max(4, e.clientY - rect.top - 36) + 'px';
      });
      g.addEventListener('mouseleave', () => {
        tooltip.style.opacity = '0';
      });
    });
  }

  /**
   * Renders a clean SVG Donut Chart with legend.
   * slices: [{ label, value, color }]
   */
  function renderDonutChart(container, slices) {
    if (!container) return;
    const total = slices.reduce((s, x) => s + (x.value || 0), 0);
    if (!total) {
      container.innerHTML = `<div class="empty-state" style="padding:28px">Belum ada data distribusi.</div>`;
      return;
    }

    const r = 56;
    const cx = 76;
    const cy = 76;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    let arcs = '';
    slices.forEach((s) => {
      if (!s.value) return;
      const frac = s.value / total;
      const len = frac * circ;
      arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="20" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += len;
    });

    const legend = slices
      .map(
        (s) => `
      <div class="flex items-center justify-between gap-3 text-sm">
        <div class="flex items-center gap-2">
          <span style="width:10px;height:10px;border-radius:3px;background:${s.color};display:inline-block"></span>
          <span class="text-secondary">${escapeHtml(s.label)}</span>
        </div>
        <span class="font-semibold tabular-nums">${s.value} <span class="text-xs text-muted">(${Math.round((s.value / total) * 100)}%)</span></span>
      </div>
    `
      )
      .join('');

    container.innerHTML = `
      <div class="flex items-center gap-6 flex-wrap">
        <svg width="152" height="152" viewBox="0 0 152 152" style="flex-shrink:0">
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="20" font-weight="700" fill="#0F172A">${total}</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" fill="#64748B">Total</text>
        </svg>
        <div class="flex-col gap-2 flex-1" style="min-width:160px">${legend}</div>
      </div>
    `;
  }

  return { renderBarChart, renderDonutChart };
})();
