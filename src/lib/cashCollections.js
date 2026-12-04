// Cash Collections & Bank Deposits layer for Droguería El Olam
// Manages "Reporte Cobros en Efectivo" with correlative, boleta, bank selection, amounts, and observations.
import { getLocalDateString } from './dateUtils';
import { supabase } from './supabase';
import { updateVisitSalesAndCollections } from './db';

export const BANK_OPTIONS = [
  'Banco Agromercantil (BAM)',
  'Banco Industrial (Bi)',
  'Banco G&T Continental (G&T)',
  'Banco de America Central (BAC)'
];

const STORAGE_KEY = 'olam_cash_collection_reports_v2';
const CLOUD_SYNC_DATE = '2026-10-01';
const CLOUD_SYNC_TIPO = 'cash_collection_reports_master';

export function getAllCashReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(r => {
          const rows = (r.rows || r.items || []).map((row, idx) => ({
            ...row,
            no: idx + 1,
            monto: Number(row.monto) || 0,
            boleta: String(row.boleta || '').replace(/\D/g, '')
          }));
          const total = rows.reduce((acc, row) => acc + (Number(row.monto) || 0), 0);
          const obs = r.observaciones || r.observations || '';
          return {
            ...r,
            rows,
            items: rows,
            total,
            observaciones: obs,
            observations: obs
          };
        });
      }
    }
  } catch (e) {
    console.error('Error reading cash reports:', e);
  }
  return [];
}

export function saveAllCashReports(reports, silent = false) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const normalized = (reports || []).map(r => {
      const rows = (r.rows || r.items || []).map((row, idx) => ({
        ...row,
        no: idx + 1,
        monto: Number(row.monto) || 0,
        boleta: String(row.boleta || '').replace(/\D/g, '')
      }));
      const total = rows.reduce((acc, row) => acc + (Number(row.monto) || 0), 0);
      const obs = r.observaciones || r.observations || '';
      return {
        ...r,
        rows,
        items: rows,
        total,
        observaciones: obs,
        observations: obs
      };
    });
    const serialized = JSON.stringify(normalized);
    // Si no hay cambios reales en los datos, evitar escrituras y eventos redundantes
    if (raw === serialized) {
      return;
    }
    localStorage.setItem(STORAGE_KEY, serialized);
    if (!silent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('olam_cash_reports_changed', { detail: normalized }));
    }
    // Sincronizar automáticamente en la nube de Supabase
    syncCashReportsToCloud(normalized).catch(() => {});
  } catch (e) {
    console.error('Error saving cash reports:', e);
  }
}

export function isCashReportSaved(report) {
  if (!report || typeof report !== 'object') return false;
  if (report.savedExplicit === true || report.isSaved === true) return true;
  if (report.isDraft === true || report.savedExplicit === false) return false;
  // Compatibilidad con cuadros históricos previos donde saveCashReport marcaba isModifiedByAdmin: true
  if (report.isModifiedByAdmin === true) {
    const rows = report.rows || report.items || [];
    const total = Number(report.total) || rows.reduce((s, r) => s + (Number(r.monto) || 0), 0);
    return total > 0 || rows.some(r => String(r.boleta || '').trim().length > 0);
  }
  return false;
}

// Get reports filtered by vendor, optional date, and optional onlySaved flag
export function getCashReportsForVendor(vendorName, date = null, options = {}) {
  const { onlySaved = false } = options || {};
  let all = getAllCashReports();
  if (onlySaved) {
    all = all.filter(isCashReportSaved);
  }
  if (!vendorName) return all;

  const normVendor = vendorName.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  return all.filter(rep => {
    const repNorm = (rep.vendorName || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const vendorMatch = repNorm === normVendor || repNorm.includes(normVendor) || normVendor.includes(repNorm);
    if (!vendorMatch) return false;
    if (date) {
      return rep.date === date;
    }
    return true;
  });
}

// Build an in-memory unsaved draft without writing empty records to localStorage or Supabase
export function buildEmptyCashDraft(vendorName, date = null) {
  const reportDate = date || getLocalDateString();
  const rows = [
    {
      id: `row_${Date.now()}_1`,
      no: 1,
      boleta: '',
      banco: 'Banco Industrial (Bi)',
      monto: 0,
      clientName: ''
    }
  ];
  return {
    id: `cash_rep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: 'Reporte Cobros en Efectivo',
    vendorName: vendorName || 'General',
    date: reportDate,
    rows,
    items: rows,
    total: 0,
    observaciones: '',
    observations: '',
    savedExplicit: false,
    isSaved: false,
    isDraft: true,
    isModifiedByAdmin: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

// Create an empty new report structure (opt-in persist)
export function createNewCashReport(vendorName, date = null, persist = true) {
  const newReport = buildEmptyCashDraft(vendorName, date);
  if (persist) {
    const all = getAllCashReports();
    all.push(newReport);
    saveAllCashReports(all);
  }
  return newReport;
}

function upsertCashRowIntoReports(allReports, { vendorName, visitDate, monto, clientName, boleta = '', observations = '', visitId = '' }) {
  const cashNum = Number(monto) || 0;
  if (cashNum <= 0) return { report: null, changed: false };

  const date = visitDate || getLocalDateString();
  const vendor = vendorName || 'General';
  const normVendor = vendor.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  let rep = allReports.find(r => {
    const rDate = r.date;
    const rVendor = (r.vendorName || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return rDate === date && (rVendor === normVendor || rVendor.includes(normVendor) || normVendor.includes(rVendor));
  });

  if (!rep) {
    rep = {
      id: `cash_rep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: 'Reporte Cobros en Efectivo',
      vendorName: vendor,
      date: date,
      rows: [
        {
          id: `row_${Date.now()}_1`,
          no: 1,
          boleta: String(boleta || '').replace(/\D/g, ''),
          banco: 'Banco Industrial (Bi)',
          monto: cashNum,
          clientName: clientName || '',
          visitId: visitId || `vis_${Date.now()}`
        }
      ],
      total: cashNum,
      observaciones: observations ? `Cobro recaudado: ${clientName || 'Cliente'}` : '',
      observations: observations ? `Cobro recaudado: ${clientName || 'Cliente'}` : '',
      // Permanece como borrador hasta que el vendedor presione explícitamente "Guardar Reporte"
      savedExplicit: false,
      isSaved: false,
      isDraft: true,
      isModifiedByAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    rep.items = rep.rows;
    allReports.push(rep);
    return { report: rep, changed: true };
  }

  rep.rows = rep.rows || rep.items || [];
  let changed = false;

  if (rep.rows.length === 1 && (Number(rep.rows[0].monto) === 0 || !rep.rows[0].monto) && !rep.rows[0].boleta) {
    rep.rows[0].monto = cashNum;
    rep.rows[0].clientName = clientName || '';
    rep.rows[0].boleta = String(boleta || '').replace(/\D/g, '');
    rep.rows[0].visitId = visitId || `vis_${Date.now()}`;
    changed = true;
  } else {
    const exists = rep.rows.some(r =>
      (visitId && r.visitId && String(r.visitId) === String(visitId)) ||
      (clientName && r.clientName && r.clientName.trim().toLowerCase() === clientName.trim().toLowerCase() && (r.isModified || Math.abs((Number(r.monto) || 0) - cashNum) < 0.01))
    );
    if (!exists) {
      rep.rows.push({
        id: `row_${Date.now()}_${rep.rows.length + 1}`,
        no: rep.rows.length + 1,
        boleta: String(boleta || '').replace(/\D/g, ''),
        banco: 'Banco Industrial (Bi)',
        monto: cashNum,
        clientName: clientName || '',
        visitId: visitId || `vis_${Date.now()}`
      });
      changed = true;
    }
  }

  if (changed) {
    rep.rows = rep.rows.map((r, idx) => ({ ...r, no: idx + 1 }));
    rep.total = rep.rows.reduce((sum, r) => sum + (Number(r.monto) || 0), 0);
    rep.items = rep.rows;
    rep.observations = rep.observaciones;
    rep.updatedAt = new Date().toISOString();
  }
  return { report: rep, changed };
}

// Directly record a cash collection coming from a registered visit (stays as draft until Guardar Reporte)
export function addCashRecordFromVisit({ vendorName, visitDate, monto, clientName, boleta = '', observations = '', visitId = '', silent = false }) {
  const allReports = getAllCashReports();
  const { report, changed } = upsertCashRowIntoReports(allReports, { vendorName, visitDate, monto, clientName, boleta, observations, visitId });
  if (changed) {
    saveAllCashReports(allReports, silent);
  }
  return report;
}

// Save or update an existing report (explicit user/admin Save publishes it for that date's General Report)
export function saveCashReport(report, isByAdmin = false) {
  if (!report || !report.id) return null;
  const all = getAllCashReports();
  
  const rows = (report.rows || report.items || []).map((r, idx) => ({
    ...r,
    no: idx + 1,
    monto: Number(r.monto) || 0,
    boleta: String(r.boleta || '').replace(/\D/g, ''),
    banco: r.banco || BANK_OPTIONS[1],
    isModified: isByAdmin ? true : !!r.isModified
  }));

  const total = rows.reduce((sum, r) => sum + r.monto, 0);
  const obs = report.observaciones || report.observations || '';
  const nowIso = new Date().toISOString();

  const updatedReport = {
    ...report,
    rows,
    items: rows,
    total,
    observaciones: obs,
    observations: obs,
    savedExplicit: true,
    isSaved: true,
    isDraft: false,
    savedAt: report.savedAt || nowIso,
    isModifiedByAdmin: isByAdmin ? true : !!report.isModifiedByAdmin,
    modifiedAt: nowIso,
    updatedAt: nowIso
  };

  const idx = all.findIndex(r => r.id === report.id);
  if (idx !== -1) {
    all[idx] = updatedReport;
  } else {
    all.push(updatedReport);
  }

  saveAllCashReports(all);

  // Si alguna fila modificada tiene visitId vinculado, actualizar la visita en el historial local y Supabase
  if (isByAdmin) {
    rows.forEach(row => {
      if (row.visitId) {
        try {
          updateVisitSalesAndCollections(row.visitId, {
            collectionCash: Number(row.monto) || 0,
            collectionBoleta: Number(row.boleta) || 0
          }).catch(() => {});
        } catch (_) {}
      }
    });
  }

  return updatedReport;
}

// Sincronización en la nube (Supabase daily_supervision_history)
export async function syncCashReportsToCloud(reports) {
  try {
    if (!supabase) return;
    const payload = {
      date: CLOUD_SYNC_DATE,
      vendor_name: 'Reportes Maestros Cobros en Efectivo',
      supervision_data: {
        tipo: CLOUD_SYNC_TIPO,
        reports: reports,
        updated_at: new Date().toISOString()
      }
    };

    const { data: existing } = await supabase
      .from('daily_supervision_history')
      .select('id')
      .eq('date', CLOUD_SYNC_DATE)
      .limit(1);

    if (existing && existing.length > 0) {
      await supabase
        .from('daily_supervision_history')
        .update(payload)
        .eq('id', existing[0].id);
    } else {
      await supabase
        .from('daily_supervision_history')
        .insert([payload]);
    }
  } catch (err) {
    console.warn('[CashCollections] Error syncing cash reports to cloud:', err);
  }
}

// Descargar cuadros de cobros en efectivo desde la nube para soporte multidispositivo
export async function fetchCashReportsFromCloud() {
  try {
    if (!supabase) return getAllCashReports();
    const { data, error } = await supabase
      .from('daily_supervision_history')
      .select('*')
      .eq('date', CLOUD_SYNC_DATE)
      .order('id', { ascending: false })
      .limit(1);

    const row = data && data[0];
    const rowPayload = row?.supervision_data || row?.datos;

    if (!error && row && Array.isArray(rowPayload?.reports)) {
      const cloudReports = rowPayload.reports;
      const localReports = getAllCashReports();
      
      const map = new Map();
      localReports.forEach(r => map.set(r.id, r));
      cloudReports.forEach(r => {
        if (!map.has(r.id)) {
          map.set(r.id, r);
        } else {
          const loc = map.get(r.id);
          const cTime = new Date(r.updatedAt || r.modifiedAt || 0).getTime();
          const lTime = new Date(loc.updatedAt || loc.modifiedAt || 0).getTime();
          if (cTime >= lTime) {
            map.set(r.id, r);
          }
        }
      });
      const merged = Array.from(map.values());
      const raw = localStorage.getItem(STORAGE_KEY);
      const ser = JSON.stringify(merged);
      if (raw !== ser) {
        localStorage.setItem(STORAGE_KEY, ser);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('olam_cash_reports_changed', { detail: merged }));
        }
      }
      return merged;
    }
  } catch (e) {
    console.warn('[CashCollections] Error fetching cloud reports:', e);
  }
  return getAllCashReports();
}

// Delete a report
export function deleteCashReport(reportId) {
  const all = getAllCashReports();
  const filtered = all.filter(r => r.id !== reportId);
  saveAllCashReports(filtered);
  return filtered;
}

// Automatically sync cash collections recorded in visits into cash drafts (single batched write)
export function syncCashFromVisits(visits = [], currentVendorName = null, silent = false) {
  if (!Array.isArray(visits) || visits.length === 0) return getAllCashReports();

  const cashVisits = visits.filter(v => {
    const cash = Number(v.collectionCash || v.collectionAmounts?.efectivo || 0);
    return cash > 0;
  });
  if (cashVisits.length === 0) return getAllCashReports();

  const allReports = getAllCashReports();
  let anyChanged = false;

  cashVisits.forEach(v => {
    const vendor = v.vendorName || currentVendorName || 'General';
    const date = v.visitDate || (v.created_at ? v.created_at.split('T')[0] : getLocalDateString());
    const cashAmount = Number(v.collectionCash || v.collectionAmounts?.efectivo || 0);
    const visitId = String(v.id || v.clientName);

    const { changed } = upsertCashRowIntoReports(allReports, {
      vendorName: vendor,
      visitDate: date,
      monto: cashAmount,
      clientName: v.clientName,
      boleta: v.collectionBoleta || '',
      observations: v.observations || '',
      visitId: visitId
    });
    if (changed) anyChanged = true;
  });

  if (anyChanged) {
    saveAllCashReports(allReports, silent);
  }

  return getAllCashReports();
}
