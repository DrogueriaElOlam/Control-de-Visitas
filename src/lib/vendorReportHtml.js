// Generador autónomo del Reporte Diario / Periódico en HTML de Droguería El Olam
// - Formato clásico completo de página (como el lunes): se visualiza completo en pantalla del teléfono
//   y permite hacer zoom libre abriendo los dedos (pinch-to-zoom) sin botones artificiales.
// - Gráficas vectoriales SVG 100% autocontenidas (sin CDN externo) para que siempre aparezcan en el teléfono.

const DEFAULT_PALETTE = [
  '#1e40af',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
  '#64748b'
];

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatQ(num) {
  return Number(num || 0).toLocaleString('es-GT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatShortQ(num) {
  const n = Number(num || 0);
  if (n >= 1000000) return `Q${(n / 1000000).toFixed(1)}M`;
  if (n >= 100000) return `Q${Math.round(n / 1000)}k`;
  return `Q${n.toLocaleString('es-GT', { maximumFractionDigits: 0 })}`;
}

function buildGoalBarChartSvg({ commitmentGoal, totalSales, totalSalesPresencial, totalSalesTelemarketing, goalMet }) {
  const rows = [
    {
      label: 'Compromiso',
      value: Number(commitmentGoal) || 0,
      fill: '#2563eb',
      stroke: '#1d4ed8'
    },
    {
      label: 'Alcanzado Total',
      value: Number(totalSales) || 0,
      fill: goalMet ? '#10b981' : '#f59e0b',
      stroke: goalMet ? '#059669' : '#d97706'
    },
    {
      label: 'Venta Presencial',
      value: Number(totalSalesPresencial) || 0,
      fill: '#3b82f6',
      stroke: '#2563eb'
    },
    {
      label: 'Telemarketing',
      value: Number(totalSalesTelemarketing) || 0,
      fill: '#8b5cf6',
      stroke: '#7c3aed'
    }
  ];

  const maxVal = Math.max(1, ...rows.map(r => r.value));
  const svgWidth = 620;
  const svgHeight = 176;
  const labelRightX = 128;
  const barStartX = 138;
  const maxBarWidth = 330;
  const topOffset = 18;
  const rowStep = 34;
  const barHeight = 20;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(frac => {
    const gx = (barStartX + maxBarWidth * frac).toFixed(1);
    const val = maxVal * frac;
    return `
      <line x1="${gx}" y1="12" x2="${gx}" y2="${topOffset + rowStep * rows.length - 6}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="${frac === 0 ? '0' : '3,3'}" />
      <text x="${gx}" y="${svgHeight - 8}" text-anchor="middle" font-size="9.5" fill="#64748b" font-family="Arial, sans-serif">${escapeHtml(formatShortQ(val))}</text>
    `;
  }).join('');

  const barsSvg = rows.map((row, idx) => {
    const y = topOffset + idx * rowStep;
    const rawWidth = maxVal > 0 ? (row.value / maxVal) * maxBarWidth : 0;
    const barW = row.value > 0 ? Math.max(4, rawWidth) : 0;
    const valueX = Math.min(barStartX + maxBarWidth + 8, barStartX + barW + 8);
    const textCenterY = y + barHeight / 2 + 4;

    return `
      <text x="${labelRightX}" y="${textCenterY}" text-anchor="end" font-size="11" font-weight="700" fill="#1e293b" font-family="Arial, sans-serif">${escapeHtml(row.label)}</text>
      <rect x="${barStartX}" y="${y}" width="${maxBarWidth}" height="${barHeight}" rx="5" fill="#f1f5f9" />
      ${barW > 0 ? `<rect x="${barStartX}" y="${y}" width="${barW.toFixed(1)}" height="${barHeight}" rx="5" fill="${row.fill}" stroke="${row.stroke}" stroke-width="1" />` : ''}
      <text x="${valueX.toFixed(1)}" y="${textCenterY}" text-anchor="start" font-size="11" font-weight="800" fill="#0f172a" font-family="Arial, sans-serif">Q${escapeHtml(formatQ(row.value))}</text>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 ${svgWidth} ${svgHeight}" width="100%" height="auto" role="img" aria-label="Cumplimiento de Compromiso de Venta" style="display:block; max-width:100%; height:auto;">
      ${gridLines}
      ${barsSvg}
    </svg>
  `;
}

function buildDoughnutChartBlock({ title, totalLabelColor = '#1e40af', sectorMap = {}, paletteOffset = 0, emptyText = 'Sin registros en este período' }) {
  const entries = Object.entries(sectorMap || {})
    .map(([name, val]) => ({ name: String(name || 'General'), value: Number(val) || 0 }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = entries.reduce((sum, item) => sum + item.value, 0);
  const cx = 110;
  const cy = 110;
  const R = 86;
  const r = 52;
  const ringMidR = (R + r) / 2;
  const ringStrokeW = R - r;

  let slicesSvg = '';
  if (total <= 0 || entries.length === 0) {
    slicesSvg = `
      <circle cx="${cx}" cy="${cy}" r="${ringMidR}" fill="none" stroke="#e2e8f0" stroke-width="${ringStrokeW}" />
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b" font-family="Arial, sans-serif">Q0.00</text>
      <text x="${cx}" y="${cy + 13}" text-anchor="middle" font-size="9.5" fill="#94a3b8" font-family="Arial, sans-serif">Sin datos</text>
    `;
  } else {
    if (entries.length === 1) {
      const color = DEFAULT_PALETTE[paletteOffset % DEFAULT_PALETTE.length];
      slicesSvg = `<circle cx="${cx}" cy="${cy}" r="${ringMidR}" fill="none" stroke="${color}" stroke-width="${ringStrokeW}" />`;
    } else {
      let currentAngle = -Math.PI / 2;
      slicesSvg = entries.map((entry, idx) => {
        const color = DEFAULT_PALETTE[(idx + paletteOffset) % DEFAULT_PALETTE.length];
        const sliceAngle = (entry.value / total) * Math.PI * 2;
        if (sliceAngle <= 0.0001) return '';
        if (sliceAngle >= Math.PI * 1.999) {
          return `<circle cx="${cx}" cy="${cy}" r="${ringMidR}" fill="none" stroke="${color}" stroke-width="${ringStrokeW}" />`;
        }
        const endAngle = currentAngle + sliceAngle;
        const x1 = cx + R * Math.cos(currentAngle);
        const y1 = cy + R * Math.sin(currentAngle);
        const x2 = cx + R * Math.cos(endAngle);
        const y2 = cy + R * Math.sin(endAngle);
        const x3 = cx + r * Math.cos(endAngle);
        const y3 = cy + r * Math.sin(endAngle);
        const x4 = cx + r * Math.cos(currentAngle);
        const y4 = cy + r * Math.sin(currentAngle);
        const largeArc = sliceAngle > Math.PI ? 1 : 0;
        const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
        currentAngle = endAngle;
        return `<path d="${d}" fill="${color}" stroke="#ffffff" stroke-width="2" />`;
      }).join('');
    }

    const totalFormatted = `Q${formatQ(total)}`;
    const centerFontSize = totalFormatted.length > 12 ? 9.5 : (totalFormatted.length > 9 ? 11 : 12.5);
    slicesSvg += `
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="9" font-weight="700" fill="#64748b" font-family="Arial, sans-serif">TOTAL</text>
      <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="${centerFontSize}" font-weight="800" fill="${totalLabelColor}" font-family="Arial, sans-serif">${escapeHtml(totalFormatted)}</text>
    `;
  }

  const legendHtml = entries.length === 0
    ? `<div class="legend-empty">${escapeHtml(emptyText)}</div>`
    : `<div class="chart-legend">${entries.map((entry, idx) => {
        const color = DEFAULT_PALETTE[(idx + paletteOffset) % DEFAULT_PALETTE.length];
        const pct = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0.0';
        return `
          <div class="legend-row">
            <span class="legend-name">
              <span class="legend-dot" style="background:${color};"></span>
              <span>${escapeHtml(entry.name)}</span>
            </span>
            <span class="legend-val">Q${escapeHtml(formatQ(entry.value))} <span class="legend-pct">(${pct}%)</span></span>
          </div>
        `;
      }).join('')}</div>`;

  return `
    <div class="chart-box">
      <h3>${escapeHtml(title)}</h3>
      <div class="donut-wrap">
        <svg viewBox="0 0 220 220" width="175" height="175" role="img" aria-label="${escapeHtml(title)}" class="donut-svg">
          ${slicesSvg}
        </svg>
      </div>
      ${legendHtml}
    </div>
  `;
}

export function buildVendorReportHTML({
  periodTitle,
  selectedVendorName,
  dateRangeText,
  teamGoalInput,
  commitmentGoalInput,
  routeInput,
  filteredVisits = [],
  vendorCashReports = [],
  metrics,
  isAdmin = false,
  logoDataUri = '',
  resolveClientPhoneForVisit
}) {
  const safePeriodTitle = escapeHtml(periodTitle);
  const safeVendorName = escapeHtml(selectedVendorName);
  const safeDateRange = escapeHtml(dateRangeText);

  const rowsHtml = filteredVisits.map(v => {
    const saleVal = Number(v.saleAmount) || 0;
    const hasSaleBool = v.hasSale || saleVal > 0;
    const saleTypeLabel = hasSaleBool ? (v.saleType || (v.visitType === 'telemarketing' ? 'Telemarket.' : 'Presencial')) : 'No Compró';

    const cCash = Number(v.collectionCash) || 0;
    const cTrans = Number(v.collectionTransfer) || 0;
    const cCheck = Number(v.collectionCheck) || 0;
    const cBoleta = Number(v.collectionBoleta) || 0;
    const computedColl = cCash + cTrans + cCheck + cBoleta;
    const collVal = computedColl > 0 ? computedColl : (Number(v.collectionAmount) || 0);
    const hasCollBool = v.hasCollection || collVal > 0;

    let collTypeLabel = 'No Pagó';
    if (hasCollBool) {
      const types = [];
      if (cTrans > 0) types.push('Transferencia');
      if (cCheck > 0) types.push('Cheque');
      if (cBoleta > 0) types.push('Boleta');
      if (cCash > 0) types.push('Efectivo');
      collTypeLabel = types.length > 0 ? types.join(', ') : 'Cobro';
    }

    const coordLink = v.location?.lat && v.location?.lng
      ? `<a href="https://www.google.com/maps?q=${encodeURIComponent(v.location.lat)},${encodeURIComponent(v.location.lng)}" target="_blank" class="coord-link">${Number(v.location.lat).toFixed(6)}, ${Number(v.location.lng).toFixed(6)}</a>`
      : '<span style="color:#94a3b8">Sin coordenadas</span>';

    const vTypeLabel = (v.visitType || 'presencial').toLowerCase() === 'telemarketing' ? 'Telemarket.' : 'Presencial';
    const cTypeLabel = (v.clientType || 'propio').toLowerCase() === 'nuevo' ? 'Nuevo' : 'Propio';
    const periodLabel = (v.dayPeriod || 'mañana').toLowerCase().includes('tarde') || (v.dayPeriod || '').toUpperCase() === 'PM' ? 'PM' : 'AM';
    const resolvedPhone = resolveClientPhoneForVisit ? resolveClientPhoneForVisit(v) : { formatted: v.phone || '' };

    return `
      <tr>
        <td>${escapeHtml(v.clientCode || '0000')}</td>
        <td><strong>${escapeHtml(v.clientName || 'Cliente')}</strong></td>
        <td>${escapeHtml(resolvedPhone?.formatted || '—')}</td>
        <td>${escapeHtml(v.sector || v.route || routeInput || '—')}</td>
        <td>${escapeHtml(vTypeLabel)}</td>
        <td>${escapeHtml(cTypeLabel)}</td>
        <td>${escapeHtml(periodLabel)}</td>
        <td>${hasSaleBool ? 'Sí' : 'No'}</td>
        <td>${escapeHtml(saleTypeLabel)}</td>
        <td class="currency">Q${escapeHtml(formatQ(saleVal))}</td>
        <td>${hasCollBool ? 'Sí' : 'No'}</td>
        <td>${escapeHtml(collTypeLabel)}</td>
        <td class="currency">Q${escapeHtml(formatQ(collVal))}</td>
        <td>${escapeHtml(v.observations || '—')}</td>
        ${isAdmin ? `<td>${coordLink}</td>` : ''}
      </tr>
    `;
  }).join('');

  const cashReportsHtml = (vendorCashReports && vendorCashReports.length > 0) ? `
    <div style="margin-top: 25px; margin-bottom: 25px;">
      <div style="font-weight: 800; font-size: 13px; color: #1e40af; text-transform: uppercase; border-bottom: 2px solid #bfdbfe; padding-bottom: 6px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
        <span>Reporte Cobros en Efectivo (${vendorCashReports.length} ${vendorCashReports.length === 1 ? 'cuadro preparado' : 'cuadros preparados'})</span>
        <span style="font-size: 11px; color: #64748b; font-weight: normal;">Boletas &amp; Depósitos Bancarios</span>
      </div>

      <div class="cash-reports-grid ${vendorCashReports.length === 1 ? 'single-cash' : ''}">
        ${vendorCashReports.map((cr, idx) => {
          const items = cr.rows || cr.items || [];
          const totalMonto = items.reduce((acc, it) => acc + (Number(it.monto) || 0), 0);
          const obsText = cr.observations || cr.observaciones || 'Sin observaciones';
          return `
            <div class="cash-card">
              <div class="cash-card-header">
                <span>Reporte Cobros en Efectivo ${vendorCashReports.length > 1 ? `#${idx + 1}` : ''}</span>
                <span class="cash-date-pill">Fecha: ${escapeHtml(cr.date || '—')}</span>
              </div>

              <table class="cash-table">
                <thead>
                  <tr>
                    <th style="width: 45px; text-align: center;">No.</th>
                    <th>Boleta</th>
                    <th>Banco</th>
                    <th style="text-align: right;">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map(item => `
                    <tr>
                      <td style="text-align: center; font-weight: bold; color: #64748b;">${escapeHtml(item.no)}</td>
                      <td style="font-family: monospace; font-size: 12px;">${escapeHtml(item.boleta || '—')}</td>
                      <td>${escapeHtml(item.banco || '—')}</td>
                      <td style="text-align: right; font-weight: bold; color: #0f172a;">Q${escapeHtml(formatQ(item.monto || 0))}</td>
                    </tr>
                  `).join('')}
                  <tr class="cash-total-row">
                    <td colspan="3" style="text-align: right; text-transform: uppercase;">Total</td>
                    <td style="text-align: right; color: #059669; font-size: 13px;">Q${escapeHtml(formatQ(totalMonto))}</td>
                  </tr>
                </tbody>
              </table>

              <div class="cash-obs">
                <strong>Observaciones:</strong>
                <div style="margin-top: 4px; color: #475569; font-style: italic; white-space: pre-wrap;">${escapeHtml(obsText)}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';

  const goalSvg = buildGoalBarChartSvg({
    commitmentGoal: Number(commitmentGoalInput) || 0,
    totalSales: metrics.totalSales,
    totalSalesPresencial: metrics.totalSalesPresencial,
    totalSalesTelemarketing: metrics.totalSalesTelemarketing,
    goalMet: metrics.goalMet
  });

  const salesPresencialBlock = buildDoughnutChartBlock({
    title: `VENTAS PRESENCIALES POR SECTOR (Total: Q${formatQ(metrics.totalSalesPresencial)})`,
    totalLabelColor: '#1e40af',
    sectorMap: metrics.salesPresencialBySector,
    paletteOffset: 0,
    emptyText: 'Sin ventas presenciales en este período'
  });

  const salesTelemarketingBlock = buildDoughnutChartBlock({
    title: `VENTAS TELEMARKETING POR SECTOR (Total: Q${formatQ(metrics.totalSalesTelemarketing)})`,
    totalLabelColor: '#6d28d9',
    sectorMap: metrics.salesTelemarketingBySector,
    paletteOffset: 3,
    emptyText: 'Sin ventas por telemarketing en este período'
  });

  const collectionsPresencialBlock = buildDoughnutChartBlock({
    title: `COBROS PRESENCIALES POR SECTOR (Total: Q${formatQ(metrics.totalCollectionsPresencial)})`,
    totalLabelColor: '#059669',
    sectorMap: metrics.collectionsPresencialBySector,
    paletteOffset: 1,
    emptyText: 'Sin cobros presenciales en este período'
  });

  const collectionsTelemarketingBlock = buildDoughnutChartBlock({
    title: `COBROS TELEMARKETING POR SECTOR (Total: Q${formatQ(metrics.totalCollectionsTelemarketing)})`,
    totalLabelColor: '#d97706',
    sectorMap: metrics.collectionsTelemarketingBySector,
    paletteOffset: 4,
    emptyText: 'Sin cobros por telemarketing en este período'
  });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" id="reportViewportMeta" content="width=1040, initial-scale=0.35, minimum-scale=0.25, maximum-scale=5.0, user-scalable=yes">
  <title>${safePeriodTitle} - ${safeVendorName}</title>
  <script>
    (function() {
      try {
        var sw = (window.screen && window.screen.width) ? window.screen.width : 0;
        var meta = document.getElementById('reportViewportMeta');
        if (meta && sw > 0 && sw < 1040) {
          var s = Math.max(0.25, Math.min(1, Number(((sw - 4) / 1040).toFixed(3))));
          meta.setAttribute('content', 'width=1040, initial-scale=' + s + ', minimum-scale=0.25, maximum-scale=5.0, user-scalable=yes');
        }
      } catch (_) {}
    })();
  </script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      padding: 0;
      color: #1e293b;
      background: #fff;
      margin: 0;
      width: 100%;
      touch-action: pan-x pan-y pinch-zoom;
      -webkit-text-size-adjust: 100%;
    }
    #reportZoomStage {
      width: 100%;
      touch-action: pan-x pan-y pinch-zoom;
    }
    #reportSheet {
      width: 1040px;
      max-width: 1040px;
      margin: 0 auto;
      padding: 20px;
      background: #fff;
      transform-origin: top left;
    }
    .header {
      text-align: center;
      margin-bottom: 20px;
      border-bottom: 3px solid #1e40af;
      padding-bottom: 15px;
      position: relative;
    }
    .top-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-bottom: 15px;
      padding: 10px;
      background: #f1f5f9;
      border-radius: 8px;
    }
    .action-btn {
      background: #1e40af;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-weight: bold;
      cursor: pointer;
      font-size: 13px;
    }
    .action-btn:hover { background: #1d4ed8; }
    .logo {
      max-width: 150px;
      height: auto;
      margin: 0 auto 10px;
      display: block;
    }
    h1 { color: #1e40af; text-align: center; margin: 5px 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    h2 { color: #1e40af; text-align: center; margin-top: 0; font-size: 16px; font-weight: 600; text-transform: uppercase; }
    .info {
      margin: 20px 0;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 15px 20px;
      border-radius: 10px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
    }
    .info p { margin: 0; font-size: 13px; color: #334155; }
    .info strong { font-weight: 700; color: #0f172a; }
    table { width: 100%; table-layout: auto; border-collapse: collapse; margin: 20px 0; font-size: 8.5px; }
    th { background: #1e40af; color: white; padding: 7px 4px; text-align: left; font-size: 8.5px; font-weight: bold; text-transform: uppercase; white-space: nowrap; }
    td { border: 1px solid #cbd5e1; padding: 6px 4px; font-size: 8.5px; vertical-align: top; overflow-wrap: break-word; word-break: normal; }
    tr:nth-child(even) { background: #f8fafc; }
    .totals { background: #dbeafe !important; font-weight: bold; font-size: 11px; }
    .summary { background: #eff6ff; border: 1px solid #bfdbfe; padding: 16px; border-radius: 10px; margin: 20px 0; }
    .summary h3 { margin: 0 0 12px 0; color: #1e40af; font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .summary-item { text-align: center; padding: 10px 8px; background: white; border-radius: 8px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
    .summary-item .label { font-size: 10px; color: #64748b; display: block; margin-bottom: 4px; font-weight: 600; text-transform: uppercase; }
    .summary-item .value { font-size: 14px; font-weight: 800; color: #1e40af; }

    .cash-reports-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 18px;
    }
    .cash-reports-grid.single-cash { grid-template-columns: 1fr; }
    .cash-card { border: 2px solid #1e3a8a; border-radius: 8px; overflow: hidden; background: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .cash-card-header { background: #1e3a8a; color: white; padding: 9px 14px; font-weight: bold; font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
    .cash-date-pill { background: rgba(255,255,255,0.22); padding: 2px 8px; border-radius: 4px; font-size: 11px; }
    .cash-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 12px; margin: 0; }
    .cash-table th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; color: #1e293b; padding: 7px 10px; border-right: 1px solid #e2e8f0; font-size: 12px; text-transform: none; }
    .cash-table td { padding: 6px 10px; border-bottom: 1px solid #f1f5f9; border-right: 1px solid #e2e8f0; font-size: 12px; }
    .cash-table th:last-child, .cash-table td:last-child { border-right: none; }
    .cash-total-row { background: #f8fafc; border-top: 2px solid #cbd5e1; font-weight: bold; }
    .cash-obs { padding: 10px 14px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #334155; }

    .charts-container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin: 20px 0;
      page-break-inside: avoid;
    }
    .chart-box {
      background: white;
      padding: 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      text-align: center;
    }
    .chart-box h3 {
      color: #1e40af;
      margin: 0 0 10px 0;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .donut-wrap {
      display: flex;
      justify-content: center;
      align-items: center;
      margin: 4px 0 8px 0;
    }
    .donut-svg {
      max-width: 100%;
      height: auto;
      display: block;
    }
    .chart-legend {
      margin-top: 8px;
      border-top: 1px solid #e2e8f0;
      padding-top: 6px;
      text-align: left;
    }
    .legend-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 3px 2px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 10.5px;
      color: #334155;
    }
    .legend-row:last-child { border-bottom: none; }
    .legend-name {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      word-break: break-word;
      font-weight: 600;
    }
    .legend-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      flex-shrink: 0;
      display: inline-block;
    }
    .legend-val {
      font-weight: 800;
      color: #0f172a;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .legend-pct {
      color: #64748b;
      font-weight: 700;
    }
    .legend-empty {
      margin-top: 6px;
      font-size: 11px;
      color: #94a3b8;
      font-style: italic;
    }
    .goal-chart {
      background: white;
      padding: 16px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      margin: 20px auto;
      max-width: 600px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
      page-break-inside: avoid;
    }
    .goal-chart h3 {
      color: #1e40af;
      margin: 0 0 12px 0;
      font-size: 13px;
      font-weight: 800;
      text-align: center;
      text-transform: uppercase;
    }
    .currency { font-weight: bold; white-space: nowrap; }
    .coord-link {
      color: #2563eb;
      text-decoration: underline;
      cursor: pointer;
      font-size: 7.5px;
      word-break: break-word;
    }
    .footer {
      margin-top: 30px;
      padding-top: 15px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 10px;
      color: #94a3b8;
    }
    @media print {
      body { padding: 5px; }
      #reportZoomStage { overflow: visible !important; width: auto !important; height: auto !important; }
      #reportSheet { width: 100% !important; max-width: 100% !important; padding: 0 !important; transform: none !important; }
      .no-print { display: none !important; }
      .goal-chart, .charts-container { page-break-inside: avoid; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; page-break-after: auto; }
    }
  </style>
</head>
<body>

  <div id="reportZoomStage">
    <div id="reportSheet">
      <div class="top-actions no-print">
        <button class="action-btn" onclick="window.print()">🖨️ Imprimir / Guardar en PDF</button>
        <button class="action-btn" style="background:#059669;" onclick="window.close()">❌ Cerrar Ventana</button>
      </div>

      <div class="header">
        <img src="${logoDataUri}" alt="Droguería El Olam" class="logo" />
        <h1>DROGUERÍA EL OLAM</h1>
        <h2>${safePeriodTitle}</h2>
      </div>
      
      <div class="info">
        <p><strong>Vendedor:</strong> ${safeVendorName}</p>
        <p><strong>Período:</strong> ${safeDateRange}</p>
        <p><strong>Meta del Equipo:</strong> <span class="currency">Q${escapeHtml(formatQ(teamGoalInput))}</span></p>
        <p><strong>Compromiso de Venta:</strong> <span class="currency">Q${escapeHtml(formatQ(commitmentGoalInput))}</span></p>
        <p><strong>Efectividad en Ruta:</strong> <span class="currency" style="color:#059669;">${escapeHtml(metrics.effectivenessPercent)}%</span></p>
      </div>

      <h3 style="color:#1e40af; margin-bottom:8px; font-size:14px; font-weight:800;">DETALLE DE VISITAS (${metrics.totalVisits} Registros)</h3>
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Cliente</th>
            <th>Teléfono</th>
            <th>Sector</th>
            <th>Tipo Visita</th>
            <th>Tipo Cliente</th>
            <th>Horario</th>
            <th>Venta</th>
            <th>Tipo Venta</th>
            <th>Monto Venta</th>
            <th>Cobro</th>
            <th>Tipo Cobro</th>
            <th>Monto Cobro</th>
            <th>Observ.</th>
            ${isAdmin ? '<th>Coordenadas</th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="${isAdmin ? 15 : 14}" style="text-align:center; padding:15px; color:#64748b;">No se encontraron visitas registradas en este período.</td></tr>`}
          <tr class="totals">
            <td colspan="9" style="text-align: right; padding-right:8px;">TOTAL VENTAS:</td>
            <td class="currency">Q${escapeHtml(formatQ(metrics.totalSales))}</td>
            <td colspan="2" style="text-align: right; padding-right:8px;">TOTAL COBROS:</td>
            <td class="currency">Q${escapeHtml(formatQ(metrics.totalCollections))}</td>
            <td colspan="${isAdmin ? 2 : 1}"></td>
          </tr>
        </tbody>
      </table>

      <div class="summary">
        <h3>RESUMEN GENERAL Y MÉTRICAS DE EVALUACIÓN</h3>
        <div class="summary-grid">
          <div class="summary-item">
            <span class="label">Clientes Visitados</span>
            <span class="value">${metrics.clientsVisited}</span>
          </div>
          <div class="summary-item">
            <span class="label">Clientes Nuevos</span>
            <span class="value">${metrics.newClients}</span>
          </div>
          <div class="summary-item">
            <span class="label">Pedidos Personalmente</span>
            <span class="value">${metrics.ordersPersonal}</span>
          </div>
          <div class="summary-item">
            <span class="label">Pedidos por Teléfono</span>
            <span class="value">${metrics.ordersPhone}</span>
          </div>
          <div class="summary-item">
            <span class="label">Cobros en Efectivo</span>
            <span class="value currency">Q${escapeHtml(formatQ(metrics.collectionsCash))}</span>
          </div>
          <div class="summary-item">
            <span class="label">Boletas / Depósitos</span>
            <span class="value currency">Q${escapeHtml(formatQ(metrics.collectionsBoleta))}</span>
          </div>
          <div class="summary-item">
            <span class="label">Cobros Transferencia</span>
            <span class="value currency">Q${escapeHtml(formatQ(metrics.collectionsTransfer))}</span>
          </div>
          <div class="summary-item">
            <span class="label">Cobros con Cheque</span>
            <span class="value currency">Q${escapeHtml(formatQ(metrics.collectionsCheck))}</span>
          </div>
          <div class="summary-item">
            <span class="label">Llamadas (Telemarketing)</span>
            <span class="value">${metrics.telemarketingCalls}</span>
          </div>
          <div class="summary-item">
            <span class="label">Total Visitas</span>
            <span class="value">${metrics.totalVisits}</span>
          </div>
          <div class="summary-item">
            <span class="label">Visitas Efectivas</span>
            <span class="value">${metrics.effectiveVisits} (${escapeHtml(metrics.effectivenessPercent)}%)</span>
          </div>
          <div class="summary-item">
            <span class="label">Total Recaudado</span>
            <span class="value currency" style="color:#059669;">Q${escapeHtml(formatQ(metrics.totalCollections))}</span>
          </div>
        </div>
      </div>

      ${cashReportsHtml}

      <div class="goal-chart">
        <h3>CUMPLIMIENTO DE COMPROMISO DE VENTA</h3>
        <div>${goalSvg}</div>
        <div style="text-align: center; margin-top: 12px; font-size: 12px; background:#f8fafc; padding:10px; border-radius:8px; border:1px solid #e2e8f0;">
          <strong>Compromiso Indicado:</strong> <span class="currency">Q${escapeHtml(formatQ(commitmentGoalInput))}</span> | 
          <strong>Total Alcanzado:</strong> <span class="currency">Q${escapeHtml(formatQ(metrics.totalSales))}</span> | 
          <strong style="color: ${metrics.goalMet ? '#059669' : '#d97706'}; font-size:13px;">
            ${metrics.goalMet ? '✓ Meta Cumplida' : 'En Progreso'} (${escapeHtml(metrics.goalPercent)}%)
          </strong>
          <div style="font-size:11px; color:#64748b; margin-top:5px;">
            Presencial: <strong>Q${escapeHtml(formatQ(metrics.totalSalesPresencial))}</strong> &nbsp;&bull;&nbsp; 
            Telemarketing: <strong>Q${escapeHtml(formatQ(metrics.totalSalesTelemarketing))}</strong> &nbsp;&bull;&nbsp; 
            ${metrics.totalSales >= Number(commitmentGoalInput)
              ? `<span style="color:#059669; font-weight:bold;">¡Meta superada por Q${escapeHtml(formatQ(metrics.totalSales - Number(commitmentGoalInput)))}!</span>`
              : `<span style="color:#d97706; font-weight:bold;">Faltan Q${escapeHtml(formatQ(Number(commitmentGoalInput) - metrics.totalSales))}</span>`}
          </div>
        </div>
      </div>

      <div style="margin-top:22px; margin-bottom:8px; font-weight:800; font-size:12px; color:#1e40af; text-transform:uppercase; border-bottom:2px solid #bfdbfe; padding-bottom:4px;">
        VENTAS POR SECTOR (PRESENCIAL Y TELEMARKETING)
      </div>
      <div class="charts-container">
        ${salesPresencialBlock}
        ${salesTelemarketingBlock}
      </div>

      <div style="margin-top:22px; margin-bottom:8px; font-weight:800; font-size:12px; color:#059669; text-transform:uppercase; border-bottom:2px solid #bbf7d0; padding-bottom:4px;">
        COBROS POR SECTOR (PRESENCIAL Y TELEMARKETING)
      </div>
      <div class="charts-container">
        ${collectionsPresencialBlock}
        ${collectionsTelemarketingBlock}
      </div>

      <div class="footer">
        <p>Documento Oficial Generado por el Sistema de Control de Rendimiento &bull; Droguería El Olam &bull; Fecha de Emisión: ${escapeHtml(new Date().toLocaleString('es-GT'))}</p>
      </div>
    </div>
  </div>

  <script>
    (function() {
      var fallbackActive = false;
      var baseScale = 1;
      var currentScale = 1;
      var startDist = 0;
      var startScale = 1;

      function applyFallbackScale(scaleVal) {
        var stage = document.getElementById('reportZoomStage');
        var sheet = document.getElementById('reportSheet');
        if (!stage || !sheet) return;
        currentScale = Math.max(baseScale, Math.min(3.5, scaleVal));
        sheet.style.transform = 'scale(' + currentScale.toFixed(4) + ')';
        stage.style.width = Math.ceil(sheet.offsetWidth * currentScale) + 'px';
        stage.style.height = Math.ceil(sheet.offsetHeight * currentScale) + 'px';
      }

      function initMobileFitAndPinchFallback() {
        var stage = document.getElementById('reportZoomStage');
        var sheet = document.getElementById('reportSheet');
        if (!stage || !sheet) return;
        var vw = document.documentElement.clientWidth || window.innerWidth || 0;
        // Solo si el visor ignoró width=980 y forzó ancho de pantalla angosto (< 850px)
        if (vw > 0 && vw < 850 && sheet.offsetWidth > vw + 20) {
          fallbackActive = true;
          baseScale = Math.max(0.24, Math.min(1, (vw - 4) / sheet.offsetWidth));
          stage.style.overflow = 'visible';
          applyFallbackScale(baseScale);

          function touchDist(t1, t2) {
            var dx = t2.clientX - t1.clientX;
            var dy = t2.clientY - t1.clientY;
            return Math.sqrt(dx * dx + dy * dy);
          }

          var startScrollX = 0;
          var startScrollY = 0;
          var startMidX = 0;
          var startMidY = 0;

          document.addEventListener('touchstart', function(e) {
            if (!fallbackActive) return;
            if (e.touches && e.touches.length === 2) {
              startDist = touchDist(e.touches[0], e.touches[1]);
              startScale = currentScale;
              startScrollX = window.scrollX || window.pageXOffset || 0;
              startScrollY = window.scrollY || window.pageYOffset || 0;
              startMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
              startMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            }
          }, { passive: true });

          document.addEventListener('touchmove', function(e) {
            if (!fallbackActive) return;
            if (e.touches && e.touches.length === 2 && startDist > 0) {
              if (e.cancelable) e.preventDefault();
              var prevScale = currentScale;
              var dist = touchDist(e.touches[0], e.touches[1]);
              var ratio = dist / startDist;
              applyFallbackScale(startScale * ratio);
              if (prevScale > 0 && currentScale !== prevScale) {
                var factor = currentScale / startScale;
                var targetX = Math.max(0, (startScrollX + startMidX) * factor - startMidX);
                var targetY = Math.max(0, (startScrollY + startMidY) * factor - startMidY);
                window.scrollTo(targetX, targetY);
              }
            }
          }, { passive: false });

          document.addEventListener('touchend', function(e) {
            if (!e.touches || e.touches.length < 2) {
              startDist = 0;
            }
          }, { passive: true });

          window.addEventListener('resize', function() {
            var newVw = document.documentElement.clientWidth || window.innerWidth || 0;
            if (newVw > 0 && newVw < 850) {
              var wasAtBase = Math.abs(currentScale - baseScale) < 0.02;
              baseScale = Math.max(0.24, Math.min(1, (newVw - 4) / sheet.offsetWidth));
              applyFallbackScale(wasAtBase ? baseScale : currentScale);
            }
          });
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMobileFitAndPinchFallback);
      } else {
        initMobileFitAndPinchFallback();
      }
    })();
  </script>

</body>
</html>`;
}
