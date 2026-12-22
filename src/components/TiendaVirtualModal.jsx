import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  ShoppingBag,
  Phone,
  Save,
  Copy,
  Check,
  Share2,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  Users,
  Eye,
  RefreshCw,
  Download,
  Trash2,
  ArrowLeft,
  Smartphone,
  Monitor,
  Globe,
  BarChart3,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Package,
  MessageCircle,
  Filter,
  EyeOff,
  DollarSign,
  Headset,
  Pencil,
  Clock,
  Flame,
  Hourglass,
  Send,
  Plus,
  Minus,
  CheckSquare,
  Square,
  Layers,
  Scissors,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { DEFAULT_VENDORS, normalizeVendorName } from '../lib/db';
import {
  canAccessCatalogAdmin,
  getVendorWhatsAppPhone,
  saveVendorWhatsAppPhone,
  saveBatchVendorWhatsAppPhones,
  syncVendorPhonesFromCloud,
  buildPublicCatalogUrl,
  normalizeWatermarkOpacity,
  buildVendorSellersPayload,
  buildAllVendorsPayload,
  sanitizeWhatsAppPhone,
  getCanonicalPhoneKey,
  getStoredVisibilityConfig,
  syncVisibilityConfigFromCloud,
  saveVisibilityConfigToCloud,
  resolveVisibilityForVendor,
  getStoredTelemarketingTeam,
  syncTelemarketingTeamFromCloud,
  saveTelemarketingTeamToCloud,
  createShareLinkRecord,
  fetchShareLinksFromCloud,
  extendShareLinkInCloud,
  burnShareLinkInCloud,
  requestShareLinkExtensionInCloud,
  deleteBurnedShareLinksInCloud,
  computeShareLinkStatus
} from '../lib/tiendaVendors';
import { loadModuleRecoveryState, saveModuleRecoveryState } from '../lib/crashRecovery';
import {
  fetchTiendaViewLogs,
  computeTiendaAnalytics,
  clearTiendaViewLogs,
  exportTiendaLogsToExcel
} from '../lib/tiendaAnalytics';
import {
  fetchTiendaOrders,
  updateTiendaOrderStatus,
  deleteTiendaOrder,
  computeTiendaOrdersStats,
  exportTiendaOrdersToExcel,
  DEFAULT_MINEGOCIO_MAX_LINES,
  clampBatchMaxLines,
  splitOrderIntoMiNegocioBatches,
  splitRawOrderTextIntoBatches,
  cleanForMiNegocioText
} from '../lib/tiendaOrders';

const STORAGE_BATCH_LIMIT_KEY = 'olam_tienda_minegocio_max_lines_v1';
const STORAGE_COPIED_BATCHES_KEY = 'olam_tienda_copied_batches_v1';

export default function TiendaVirtualModal({ isOpen, onClose, currentUser, vendors = [] }) {
  const canAdmin = canAccessCatalogAdmin(currentUser);
  const myCanonicalName = normalizeVendorName(currentUser?.name || '');

  const availableVendors = useMemo(() => {
    const source = Array.isArray(vendors) && vendors.length > 0 ? vendors : DEFAULT_VENDORS;
    const map = new Map();
    source.forEach((v) => {
      if (!v?.name || v.active === false) return;
      const canon = normalizeVendorName(v.name);
      const key = canon.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { ...v, name: canon });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [vendors]);

  const savedTiendaUi = loadModuleRecoveryState('tienda_virtual_ui', currentUser) || {};

  // Para vendedores regulares: siempre bloqueado a SU propio perfil.
  // Para Supervisor (Antonio Celada): inicia con su propio perfil y puede cambiar a cualquier vendedor o Catálogo General.
  // Para Administrador: inicia en Catálogo General y puede seleccionar cualquier vendedor.
  const defaultSelectedVendor = currentUser?.role === 'admin' ? '' : myCanonicalName;
  const [selectedVendorName, setSelectedVendorName] = useState(() => (
    canAdmin && typeof savedTiendaUi.selectedVendorName === 'string'
      ? savedTiendaUi.selectedVendorName
      : defaultSelectedVendor
  ));
  const [phoneInput, setPhoneInput] = useState('');
  const [savedPhone, setSavedPhone] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const [phonesVersion, setPhonesVersion] = useState(0);
  const iframeRef = useRef(null);

  // Control centralizado de visibilidad (Solo Admin / Supervisor -> Supabase -> Vendedores y Clientes)
  const [catalogLabs, setCatalogLabs] = useState([]);
  const [visibilityConfig, setVisibilityConfig] = useState(() => getStoredVisibilityConfig());
  const latestVisibilityRef = useRef(visibilityConfig);
  useEffect(() => {
    latestVisibilityRef.current = visibilityConfig;
  }, [visibilityConfig]);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [priceAutoSaveFeedback, setPriceAutoSaveFeedback] = useState('');
  const [showShareFilterModal, setShowShareFilterModal] = useState(() => Boolean(canAdmin && savedTiendaUi.showShareFilterModal));
  const [visibilityModalTab, setVisibilityModalTab] = useState(() => savedTiendaUi.visibilityModalTab || 'prices'); // 'prices' | 'labs' | 'timer'
  const [visibilityEditTarget, setVisibilityEditTarget] = useState(() => savedTiendaUi.visibilityEditTarget || '__global__'); // '__global__' | nombre del vendedor | tm:<id>
  const [labFilterSearch, setLabFilterSearch] = useState(() => savedTiendaUi.labFilterSearch || '');

  // Control de Enlaces Temporales (Temporizador por vendedor, quemado y solicitudes de extensión)
  const [shareLinks, setShareLinks] = useState([]);
  const [loadingShareLinks, setLoadingShareLinks] = useState(false);
  const [linkActionBusyId, setLinkActionBusyId] = useState(null);
  const [linkFilterMode, setLinkFilterMode] = useState(() => savedTiendaUi.linkFilterMode || 'all'); // 'all' | 'requests' | 'active' | 'burned'
  const [customHoursByVendor, setCustomHoursByVendor] = useState({});
  const [customExtendHoursByLink, setCustomExtendHoursByLink] = useState({});
  const [selectedTimerVendorKeys, setSelectedTimerVendorKeys] = useState([]);
  const [bulkTimerHours, setBulkTimerHours] = useState('2');
  const [globalTimerDraftHours, setGlobalTimerDraftHours] = useState('2');
  const [showVendorLinksModal, setShowVendorLinksModal] = useState(() => Boolean(savedTiendaUi.showVendorLinksModal));
  const [vendorRequestHours, setVendorRequestHours] = useState({});
  const [vendorRequestNote, setVendorRequestNote] = useState({});
  const [lastTimedShareUrl, setLastTimedShareUrl] = useState('');
  const [mintingShareLink, setMintingShareLink] = useState(false);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());

  // Directorio independiente de Equipo de Telemarketing (almacenado en nube con ID fijo reutilizable)
  const [telemarketingTeam, setTelemarketingTeam] = useState(() => getStoredTelemarketingTeam());
  const [showTelemarketingModal, setShowTelemarketingModal] = useState(() => Boolean(canAdmin && savedTiendaUi.showTelemarketingModal));
  const [tmFormName, setTmFormName] = useState('');
  const [tmFormPhone, setTmFormPhone] = useState('');
  const [tmEditingId, setTmEditingId] = useState(null);
  const [savingTelemarketing, setSavingTelemarketing] = useState(false);
  const [tmModalFeedback, setTmModalFeedback] = useState('');

  // Panel activo (solo Admin / Supervisor pueden cambiar a 'orders' o 'logs')
  const [activePanel, setActivePanel] = useState(() => (
    canAdmin && (savedTiendaUi.activePanel === 'orders' || savedTiendaUi.activePanel === 'logs')
      ? savedTiendaUi.activePanel
      : 'catalog'
  ));

  // Estado del Log y Contador de Visualizaciones (solo Admin / Supervisor)
  const [viewLogs, setViewLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logSourceFilter, setLogSourceFilter] = useState(() => savedTiendaUi.logSourceFilter || 'all'); // all | cliente_link | app_interna
  const [logSellerFilter, setLogSellerFilter] = useState(() => savedTiendaUi.logSellerFilter || '');
  const [logDateFilter, setLogDateFilter] = useState(() => savedTiendaUi.logDateFilter || '');
  const [logSearch, setLogSearch] = useState(() => savedTiendaUi.logSearch || '');

  // Estado del Historial de Pedidos de la Tienda (solo Admin / Supervisor)
  const [ordersList, setOrdersList] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState(() => savedTiendaUi.orderStatusFilter || 'all'); // all | Pendiente | Atendido | Anulado
  const [orderSourceFilter, setOrderSourceFilter] = useState(() => savedTiendaUi.orderSourceFilter || 'all'); // all | cliente_link | app_interna
  const [orderSellerFilter, setOrderSellerFilter] = useState(() => savedTiendaUi.orderSellerFilter || '');
  const [orderDateFilter, setOrderDateFilter] = useState(() => savedTiendaUi.orderDateFilter || '');
  const [orderSearch, setOrderSearch] = useState(() => savedTiendaUi.orderSearch || '');
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  // Copiado por lotes para compatibilidad con límite de líneas de MiNegocio (~90 líneas)
  const [batchMaxLines, setBatchMaxLines] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BATCH_LIMIT_KEY);
      return saved ? clampBatchMaxLines(saved) : DEFAULT_MINEGOCIO_MAX_LINES;
    } catch (_) {
      return DEFAULT_MINEGOCIO_MAX_LINES;
    }
  });
  const [includeBatchTagInName, setIncludeBatchTagInName] = useState(false);
  const [copiedBatchesMap, setCopiedBatchesMap] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_COPIED_BATCHES_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (_) {
      return {};
    }
  });
  const [showRawBatchModal, setShowRawBatchModal] = useState(false);
  const [rawPasteOrderText, setRawPasteOrderText] = useState('');

  const batchCloudSaveTimerRef = useRef(null);

  const updateBatchMaxLines = (val) => {
    const safe = clampBatchMaxLines(val);
    setBatchMaxLines(safe);
    try {
      localStorage.setItem(STORAGE_BATCH_LIMIT_KEY, String(safe));
    } catch (_) {}

    if (canAdmin) {
      setVisibilityConfig((prev) => {
        const nextCfg = {
          ...prev,
          global: {
            ...(prev.global || {}),
            batchMaxLines: safe
          }
        };
        latestVisibilityRef.current = nextCfg;
        return nextCfg;
      });
      if (batchCloudSaveTimerRef.current) {
        clearTimeout(batchCloudSaveTimerRef.current);
      }
      batchCloudSaveTimerRef.current = setTimeout(() => {
        const cfgToSave = {
          ...(latestVisibilityRef.current || {}),
          global: {
            ...((latestVisibilityRef.current && latestVisibilityRef.current.global) || {}),
            batchMaxLines: safe
          }
        };
        latestVisibilityRef.current = cfgToSave;
        saveVisibilityConfigToCloud(cfgToSave)
          .then((savedCfg) => {
            latestVisibilityRef.current = savedCfg;
            setVisibilityConfig(savedCfg);
            setStatusMsg(`Límite de ${safe} líneas/lote sincronizado en la nube (WhatsApp de clientes y MiNegocio).`);
            setTimeout(() => setStatusMsg((curr) => (curr.includes('líneas/lote') ? '' : curr)), 4000);
          })
          .catch(() => {});
      }, 380);
    }
  };

  const copyTextReliable = async (text) => {
    const content = String(text || '');
    if (!content) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(content);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = content;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  };

  const makeBatchStorageKey = (scopeId, limitVal, batchNum) => `${scopeId}::lim${limitVal}::b${batchNum}`;

  const markBatchAsCopied = (scopeId, limitVal, batchNum) => {
    const key = makeBatchStorageKey(scopeId, limitVal, batchNum);
    const timeLabel = new Date().toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' });
    setCopiedBatchesMap((prev) => {
      const next = { ...prev, [key]: { copiedAt: Date.now(), timeLabel } };
      try {
        // Conservar los últimos 250 registros para no llenar localStorage
        const entries = Object.entries(next);
        if (entries.length > 250) {
          entries.sort((a, b) => (a[1]?.copiedAt || 0) - (b[1]?.copiedAt || 0));
          const trimmed = Object.fromEntries(entries.slice(entries.length - 250));
          localStorage.setItem(STORAGE_COPIED_BATCHES_KEY, JSON.stringify(trimmed));
          return trimmed;
        }
        localStorage.setItem(STORAGE_COPIED_BATCHES_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  const clearCopiedBatchesForScope = (scopeId) => {
    const prefix = `${scopeId}::`;
    setCopiedBatchesMap((prev) => {
      const next = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith(prefix)) next[k] = v;
      });
      try {
        localStorage.setItem(STORAGE_COPIED_BATCHES_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  const rawParsedBatches = useMemo(
    () => splitRawOrderTextIntoBatches(rawPasteOrderText, batchMaxLines, { includeBatchTagInName }),
    [rawPasteOrderText, batchMaxLines, includeBatchTagInName]
  );

  useEffect(() => {
    if (!isOpen) return;
    saveModuleRecoveryState('tienda_virtual_ui', {
      selectedVendorName: canAdmin ? selectedVendorName : myCanonicalName,
      activePanel: canAdmin ? activePanel : 'catalog',
      showShareFilterModal: canAdmin ? showShareFilterModal : false,
      visibilityModalTab,
      visibilityEditTarget,
      labFilterSearch,
      linkFilterMode,
      showVendorLinksModal,
      showTelemarketingModal: canAdmin ? showTelemarketingModal : false,
      logSourceFilter,
      logSellerFilter,
      logDateFilter,
      logSearch,
      orderStatusFilter,
      orderSourceFilter,
      orderSellerFilter,
      orderDateFilter,
      orderSearch
    }, currentUser);
  }, [
    isOpen,
    currentUser,
    canAdmin,
    myCanonicalName,
    selectedVendorName,
    activePanel,
    showShareFilterModal,
    visibilityModalTab,
    visibilityEditTarget,
    labFilterSearch,
    linkFilterMode,
    showVendorLinksModal,
    showTelemarketingModal,
    logSourceFilter,
    logSellerFilter,
    logDateFilter,
    logSearch,
    orderStatusFilter,
    orderSourceFilter,
    orderSellerFilter,
    orderDateFilter,
    orderSearch
  ]);

  const loadViewLogs = async () => {
    if (!canAdmin) return;
    setLoadingLogs(true);
    try {
      const list = await fetchTiendaViewLogs({ limit: 2000 });
      setViewLogs(list);
    } catch (_) {
    } finally {
      setLoadingLogs(false);
    }
  };

  const loadOrdersHistory = async () => {
    if (!canAdmin) return;
    setLoadingOrders(true);
    try {
      const list = await fetchTiendaOrders({ limit: 2000 });
      setOrdersList(list);
    } catch (_) {
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadShareLinks = async () => {
    setLoadingShareLinks(true);
    try {
      const list = await fetchShareLinksFromCloud({ limit: 300 });
      setShareLinks(list);
    } catch (_) {
    } finally {
      setLoadingShareLinks(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (!(showShareFilterModal && visibilityModalTab === 'timer') && !showVendorLinksModal) return;
    setNowTickMs(Date.now());
    const id = setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isOpen, showShareFilterModal, visibilityModalTab, showVendorLinksModal]);

  const analytics = useMemo(() => computeTiendaAnalytics(viewLogs), [viewLogs]);
  const ordersStats = useMemo(() => computeTiendaOrdersStats(ordersList), [ordersList]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return viewLogs.filter((l) => {
      if (logSourceFilter !== 'all' && l.source !== logSourceFilter) return false;
      if (logSellerFilter && l.sellerName !== logSellerFilter) return false;
      if (logDateFilter && l.date !== logDateFilter) return false;
      if (q) {
        const hay = `${l.sellerName} ${l.device} ${l.referrer} ${l.visitorId} ${l.date} ${l.time}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [viewLogs, logSourceFilter, logSellerFilter, logDateFilter, logSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return ordersList.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (orderSourceFilter !== 'all' && o.source !== orderSourceFilter) return false;
      if (orderSellerFilter && o.sellerName !== orderSellerFilter) return false;
      if (orderDateFilter && o.date !== orderDateFilter) return false;
      if (q) {
        const itemsText = (o.items || []).map((it) => `${it.code} ${it.name}`).join(' ');
        const hay = `${o.orderNumber} ${o.clientName} ${o.sellerName} ${o.device} ${o.date} ${itemsText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ordersList, orderStatusFilter, orderSourceFilter, orderSellerFilter, orderDateFilter, orderSearch]);

  const activeProfileName = canAdmin ? selectedVendorName : myCanonicalName;
  const isTelemarketingProfile = typeof activeProfileName === 'string' && activeProfileName.startsWith('tm:');
  const activeTelemarketingMember = useMemo(() => {
    if (!isTelemarketingProfile) return null;
    const targetId = activeProfileName.slice(3);
    return telemarketingTeam.find((m) => String(m.id) === String(targetId)) || null;
  }, [isTelemarketingProfile, activeProfileName, telemarketingTeam]);

  const activeProfileDisplayName = activeTelemarketingMember
    ? activeTelemarketingMember.name
    : activeProfileName;
  const activeProfileRoleLabel = activeTelemarketingMember
    ? 'Ejecutiva de Telemarketing'
    : 'Ejecutivo de ventas';

  const resolveProfileWhatsAppPhone = (profileKey, vendorsList = availableVendors, tmList = telemarketingTeam) => {
    const rawKey = String(profileKey || '').trim();
    if (!rawKey) return '';
    if (rawKey.startsWith('tm:')) {
      const targetId = rawKey.slice(3);
      const found = (Array.isArray(tmList) ? tmList : []).find((m) => String(m.id) === String(targetId));
      return found ? sanitizeWhatsAppPhone(found.phone) : '';
    }
    return getVendorWhatsAppPhone(rawKey, vendorsList);
  };

  useEffect(() => {
    if (!isOpen) return;
    setSelectedVendorName(defaultSelectedVendor);
    setActivePanel('catalog');
    setStatusMsg('');
    setErrorMsg('');

    if (canAdmin) {
      loadViewLogs();
      loadOrdersHistory();
    }
    loadShareLinks();
    setLastTimedShareUrl('');

    syncVisibilityConfigFromCloud().then((cloudVis) => {
      if (cloudVis) {
        latestVisibilityRef.current = cloudVis;
        setVisibilityConfig(cloudVis);
        if (cloudVis.global?.batchMaxLines != null) {
          const syncedLimit = clampBatchMaxLines(cloudVis.global.batchMaxLines);
          setBatchMaxLines(syncedLimit);
          try {
            localStorage.setItem(STORAGE_BATCH_LIMIT_KEY, String(syncedLimit));
          } catch (_) {}
        }
      }
    });

    syncTelemarketingTeamFromCloud().then((cloudTm) => {
      if (Array.isArray(cloudTm)) {
        setTelemarketingTeam(cloudTm);
      }
    });

    syncVendorPhonesFromCloud(availableVendors).then(() => {
      const targetName = defaultSelectedVendor;
      if (targetName) {
        const p = resolveProfileWhatsAppPhone(targetName, availableVendors);
        setPhoneInput(p);
        setSavedPhone(p);
      } else {
        setPhoneInput('');
        setSavedPhone('');
      }
    });
  }, [isOpen, canAdmin, myCanonicalName, availableVendors]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeProfileName) {
      const p = resolveProfileWhatsAppPhone(activeProfileName, availableVendors, telemarketingTeam);
      setPhoneInput(p);
      setSavedPhone(p);
    } else {
      setPhoneInput('');
      setSavedPhone('');
    }
    setStatusMsg('');
    setErrorMsg('');
    setLastTimedShareUrl('');
  }, [activeProfileName, isOpen, availableVendors, telemarketingTeam]);

  // Visibilidad efectiva para el perfil activo (vendedor actual o seleccionado por Admin / Telemarketing)
  const activeEffectiveVisibility = useMemo(
    () => resolveVisibilityForVendor(
      visibilityConfig,
      activeTelemarketingMember
        ? { id: activeTelemarketingMember.id, name: activeTelemarketingMember.name }
        : (activeProfileName || '')
    ),
    [visibilityConfig, activeProfileName, activeTelemarketingMember]
  );

  const sendAuthContextToIframe = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    const allVendorsPayload = buildAllVendorsPayload(availableVendors, telemarketingTeam);
    const sellersPayload = allVendorsPayload.filter((v) => Boolean(v.phone));
    const activePhone = activeProfileName
      ? (savedPhone || resolveProfileWhatsAppPhone(activeProfileName, availableVendors, telemarketingTeam))
      : '';

    const activeTimerBadge = timerSummaryStats.pendingRequestsCount > 0
      ? `${timerSummaryStats.pendingRequestsCount} sol.`
      : (timerSummaryStats.timedVendorsCount > 0
        ? `${timerSummaryStats.timedVendorsCount} ven.`
        : (timerSummaryStats.globalHours > 0 ? `${timerSummaryStats.globalHours}h` : 'Ilimitado'));

    const activeCopyLabelBase = mintingShareLink
      ? 'Generando...'
      : (copied
        ? 'Copiado'
        : (activeProfileName ? 'Copiar mi link' : 'Copiar link general'));
    const activeCopyLabel = `${activeCopyLabelBase}${!mintingShareLink && !copied && activeEffectiveVisibility.timerHours > 0 ? ` (${activeEffectiveVisibility.timerHours}h)` : ''}`;

    win.postMessage(
      {
        type: 'OLAM_CATALOG_AUTH',
        // REGLA ESTRICTA: solo Administrador y Supervisor (Antonio Celada) tienen acceso al botón Administrar y a controlar visibilidad
        allowAdmin: canAdmin,
        vendorName: activeProfileDisplayName || '',
        vendorRoleLabel: activeProfileRoleLabel,
        tmId: activeTelemarketingMember?.id || '',
        vendorPhone: activePhone || '',
        lockVendor: !canAdmin,
        sellersList: sellersPayload,
        allVendorsList: allVendorsPayload,
        watermarkEnabled: visibilityConfig.global?.watermarkEnabled !== false,
        watermarkOpacity: normalizeWatermarkOpacity(visibilityConfig.global?.watermarkOpacity),
        batchMaxLines: clampBatchMaxLines(visibilityConfig.global?.batchMaxLines ?? batchMaxLines),
        allVisibilityConfig: visibilityConfig,
        shareTimerMode: activeEffectiveVisibility.timerMode || 'unlimited',
        shareTimerHours: Number(activeEffectiveVisibility.timerHours) || 0,
        adminToolbarStats: canAdmin
          ? {
              telemarketingCount: telemarketingTeam.length,
              pricesBadge: pricesButtonBadgeText,
              pricesAnyHidden: pricesSummaryStats.hiddenCount > 0 || pricesSummaryStats.globalHidden,
              visibilityBadge: shareFilterBadgeText,
              visibilityFiltered: activeExcludedValidCount > 0 || activeEffectiveVisibility.hideZeroPrice || activeEffectiveVisibility.hideCentPrice || activeEffectiveVisibility.hideDisponibleCodes || customVendorsCount > 0,
              timerBadge: activeTimerBadge,
              timerPendingCount: timerSummaryStats.pendingRequestsCount,
              timerActive: timerSummaryStats.timedVendorsCount > 0 || timerSummaryStats.globalHours > 0,
              copyLinkLabel: activeCopyLabel,
              mintingShareLink,
              copied
            }
          : null,
        // Para vendedores regulares: impone las reglas de visibilidad en su propia tienda y en los enlaces que compartan
        enforcedVisibility: !canAdmin
          ? {
              excludedIds: activeEffectiveVisibility.excludedIds,
              hideZeroPrice: activeEffectiveVisibility.hideZeroPrice,
              hideCentPrice: activeEffectiveVisibility.hideCentPrice,
              hideDisponibleCodes: activeEffectiveVisibility.hideDisponibleCodes,
              hidePrices: activeEffectiveVisibility.hidePrices,
              watermarkEnabled: visibilityConfig.global?.watermarkEnabled !== false,
              watermarkOpacity: normalizeWatermarkOpacity(visibilityConfig.global?.watermarkOpacity),
              batchMaxLines: clampBatchMaxLines(visibilityConfig.global?.batchMaxLines ?? batchMaxLines),
              timerMode: activeEffectiveVisibility.timerMode || 'unlimited',
              timerHours: Number(activeEffectiveVisibility.timerHours) || 0
            }
          : null,
        // Para Admin/Supervisor: sincroniza la preferencia del enlace que genere desde dentro de la tienda
        shareFilterPrefs: canAdmin
          ? {
              excludedIds: activeEffectiveVisibility.excludedIds,
              hideZeroPrice: activeEffectiveVisibility.hideZeroPrice,
              hideCentPrice: activeEffectiveVisibility.hideCentPrice,
              hideDisponibleCodes: activeEffectiveVisibility.hideDisponibleCodes,
              hidePrices: activeEffectiveVisibility.hidePrices,
              watermarkEnabled: visibilityConfig.global?.watermarkEnabled !== false,
              watermarkOpacity: normalizeWatermarkOpacity(visibilityConfig.global?.watermarkOpacity),
              batchMaxLines: clampBatchMaxLines(visibilityConfig.global?.batchMaxLines ?? batchMaxLines),
              timerMode: activeEffectiveVisibility.timerMode || 'unlimited',
              timerHours: Number(activeEffectiveVisibility.timerHours) || 0
            }
          : null
      },
      window.location.origin
    );
  };

  const iframeActionHandlersRef = useRef({});

  // Escuchar mensajes del iframe: handshake READY y acciones del apartado Administrar (SOLO Admin/Supervisor)
  useEffect(() => {
    if (!isOpen) return;
    const handleIframeMessage = async (ev) => {
      if (ev.origin !== window.location.origin) return;
      const msg = ev.data;
      if (!msg || !msg.type) return;

      if (msg.type === 'OLAM_CATALOG_READY') {
        if (Array.isArray(msg.labs) && msg.labs.length > 0) {
          setCatalogLabs(msg.labs.map((l) => ({ id: String(l.id), name: String(l.name || '') })));
        }
        setIframeReady(true);
        iframeActionHandlersRef.current.sendAuthContext?.();
        return;
      }

      if (msg.type === 'OLAM_CATALOG_LABS_UPDATED') {
        if (Array.isArray(msg.labs) && msg.labs.length > 0) {
          setCatalogLabs(msg.labs.map((l) => ({ id: String(l.id), name: String(l.name || '') })));
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_SHARE_PREFS_CHANGED') {
        if (!canAdmin) return; // Bloqueo estricto: vendedores nunca modifican visibilidad
        // Solo actualizar reglas globales de laboratorios si el Admin está en Catálogo General
        // y nunca sobrescribir global.hidePrices ni watermarkEnabled desde #modShare interno
        if (activeProfileName) return;
        const nextEx = Array.isArray(msg.excludedIds) ? msg.excludedIds.map((x) => String(x)) : [];
        const nextNz = Boolean(msg.hideZeroPrice);
        const nextN01 = Boolean(msg.hideCentPrice);
        const nextNd = Boolean(msg.hideDisponibleCodes);
        setVisibilityConfig((prev) => {
          const nextCfg = {
            ...prev,
            global: {
              ...(prev.global || {}),
              excludedIds: nextEx,
              hideZeroPrice: nextNz,
              hideCentPrice: nextN01,
              hideDisponibleCodes: nextNd,
              hidePrices: Boolean(prev.global?.hidePrices),
              watermarkEnabled: prev.global?.watermarkEnabled !== false,
              watermarkOpacity: normalizeWatermarkOpacity(prev.global?.watermarkOpacity)
            }
          };
          latestVisibilityRef.current = nextCfg;
          saveVisibilityConfigToCloud(nextCfg).catch(() => {});
          return nextCfg;
        });
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_LOGS') {
        if (canAdmin) {
          setActivePanel('logs');
          loadViewLogs();
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_ORDERS') {
        if (canAdmin) {
          setActivePanel('orders');
          loadOrdersHistory();
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_TELEMARKETING') {
        if (canAdmin) {
          setTmFormName('');
          setTmFormPhone('');
          setTmEditingId(null);
          setTmModalFeedback('');
          setShowTelemarketingModal(true);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_PRICES') {
        if (canAdmin) {
          setVisibilityModalTab('prices');
          setShowShareFilterModal(true);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_VISIBILITY') {
        if (canAdmin) {
          setLabFilterSearch('');
          setVisibilityEditTarget(iframeActionHandlersRef.current.selectedVendorName || '__global__');
          setVisibilityModalTab('labs');
          setShowShareFilterModal(true);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_OPEN_TIMER') {
        if (canAdmin) {
          loadShareLinks();
          setVisibilityModalTab('timer');
          setShowShareFilterModal(true);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_TOGGLE_WATERMARK') {
        if (canAdmin) {
          iframeActionHandlersRef.current.onToggleWatermark?.();
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_PREVIEW_WATERMARK_OPACITY') {
        if (canAdmin && msg.opacity != null) {
          iframeActionHandlersRef.current.onPreviewWatermarkOpacity?.(Number(msg.opacity));
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_SET_WATERMARK_OPACITY') {
        if (canAdmin && msg.opacity != null) {
          iframeActionHandlersRef.current.onPersistWatermarkOpacity?.(Number(msg.opacity));
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_COPY_LINK') {
        if (canAdmin) {
          iframeActionHandlersRef.current.onCopyShareLinkFromIframe?.();
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_SAVE_BATCH_LIMIT') {
        if (canAdmin && msg.maxLines != null) {
          updateBatchMaxLines(msg.maxLines);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_ORDER_CREATED') {
        if (canAdmin) {
          setTimeout(() => loadOrdersHistory(), 600);
        }
        return;
      }

      if (msg.type === 'OLAM_CATALOG_LINK_CREATED') {
        setTimeout(() => loadShareLinks(), 500);
        return;
      }

      if (msg.type !== 'OLAM_CATALOG_SAVE_PHONES') return;
      if (!canAdmin) return; // Bloqueo estricto: solo Admin / Supervisor pueden guardar teléfonos

      try {
        const entries = Array.isArray(msg.entries) ? msg.entries : [];
        await saveBatchVendorWhatsAppPhones(entries, availableVendors);
        setPhonesVersion((v) => v + 1);
        if (activeProfileName) {
          const updatedPhone = getVendorWhatsAppPhone(activeProfileName, availableVendors);
          setPhoneInput(updatedPhone);
          setSavedPhone(updatedPhone);
        }
        setStatusMsg('Teléfonos de vendedores actualizados y sincronizados en la nube.');
        setTimeout(() => setStatusMsg(''), 4000);
      } catch (err) {
        setErrorMsg(err?.message || 'Error al sincronizar teléfonos de vendedores.');
      }
    };

    window.addEventListener('message', handleIframeMessage);
    return () => window.removeEventListener('message', handleIframeMessage);
  }, [isOpen, canAdmin, availableVendors, activeProfileName]);

  const allLabIds = useMemo(() => catalogLabs.map((l) => l.id), [catalogLabs]);

  // Datos del objetivo actualmente seleccionado dentro del modal "Controlar qué ven" (solo Admin/Supervisor)
  const isEditingGlobalTarget = visibilityEditTarget === '__global__';
  const isEditingTelemarketingTarget = !isEditingGlobalTarget && String(visibilityEditTarget).startsWith('tm:');
  const editTelemarketingMember = isEditingTelemarketingTarget
    ? telemarketingTeam.find((m) => `tm:${m.id}` === visibilityEditTarget || m.id === String(visibilityEditTarget).slice(3)) || null
    : null;
  const visibilityEditTargetLabel = isEditingGlobalTarget
    ? 'todos los vendedores y equipo (Regla General)'
    : (editTelemarketingMember
      ? `${editTelemarketingMember.name} (Ejecutiva de Telemarketing)`
      : visibilityEditTarget);
  const editVendorKey = isEditingGlobalTarget
    ? ''
    : (isEditingTelemarketingTarget
      ? String(visibilityEditTarget).slice(3)
      : getCanonicalPhoneKey(visibilityEditTarget));
  const editVendorEntry = !isEditingGlobalTarget && editVendorKey ? visibilityConfig.perVendor?.[editVendorKey] : null;
  const editUsesCustomRule = isEditingGlobalTarget ? true : Boolean(editVendorEntry?.useCustom);

  const editExcludedIds = useMemo(() => {
    if (isEditingGlobalTarget) return visibilityConfig.global?.excludedIds || [];
    if (editUsesCustomRule) return editVendorEntry?.excludedIds || [];
    return visibilityConfig.global?.excludedIds || [];
  }, [isEditingGlobalTarget, editUsesCustomRule, editVendorEntry, visibilityConfig]);

  const editHideZeroPrice = isEditingGlobalTarget
    ? Boolean(visibilityConfig.global?.hideZeroPrice)
    : (editUsesCustomRule ? Boolean(editVendorEntry?.hideZeroPrice) : Boolean(visibilityConfig.global?.hideZeroPrice));

  const editHideCentPrice = isEditingGlobalTarget
    ? Boolean(visibilityConfig.global?.hideCentPrice)
    : (editUsesCustomRule ? Boolean(editVendorEntry?.hideCentPrice) : Boolean(visibilityConfig.global?.hideCentPrice));

  const editHideDisponibleCodes = isEditingGlobalTarget
    ? Boolean(visibilityConfig.global?.hideDisponibleCodes)
    : (editUsesCustomRule ? Boolean(editVendorEntry?.hideDisponibleCodes) : Boolean(visibilityConfig.global?.hideDisponibleCodes));

  const editExcludedSet = useMemo(() => new Set(editExcludedIds), [editExcludedIds]);
  const editIncludedCount = useMemo(() => {
    if (!catalogLabs.length) return 1;
    return catalogLabs.filter((l) => !editExcludedSet.has(l.id)).length;
  }, [catalogLabs, editExcludedSet]);
  const editExcludedValidCount = useMemo(() => {
    if (!catalogLabs.length) return editExcludedIds.length;
    return catalogLabs.filter((l) => editExcludedSet.has(l.id)).length;
  }, [catalogLabs, editExcludedSet, editExcludedIds]);

  const activeExcludedSet = useMemo(() => new Set(activeEffectiveVisibility.excludedIds || []), [activeEffectiveVisibility]);
  const activeIncludedCount = useMemo(() => {
    if (!catalogLabs.length) return 1;
    return catalogLabs.filter((l) => !activeExcludedSet.has(l.id)).length;
  }, [catalogLabs, activeExcludedSet]);
  const activeExcludedValidCount = useMemo(() => {
    if (!catalogLabs.length) return (activeEffectiveVisibility.excludedIds || []).length;
    return catalogLabs.filter((l) => activeExcludedSet.has(l.id)).length;
  }, [catalogLabs, activeExcludedSet, activeEffectiveVisibility]);

  const customVendorsCount = useMemo(() => {
    return Object.values(visibilityConfig.perVendor || {}).filter((v) => v?.useCustom).length;
  }, [visibilityConfig]);

  const filteredLabsForPicker = useMemo(() => {
    const q = labFilterSearch.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return catalogLabs;
    return catalogLabs.filter((l) =>
      l.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)
    );
  }, [catalogLabs, labFilterSearch]);

  const applyDraftVisibilityRule = (
    nextExcluded,
    nextHideZero,
    nextHideDisponible,
    forceUseCustom = true,
    nextHideCent = editHideCentPrice
  ) => {
    const cleanEx = Array.from(new Set((nextExcluded || []).map((x) => String(x)).filter(Boolean)));
    const cleanNz = Boolean(nextHideZero);
    const cleanN01 = Boolean(nextHideCent);
    const cleanNd = Boolean(nextHideDisponible);
    setVisibilityConfig((prev) => {
      if (isEditingGlobalTarget) {
        return {
          ...prev,
          global: {
            ...(prev.global || {}),
            excludedIds: cleanEx,
            hideZeroPrice: cleanNz,
            hideCentPrice: cleanN01,
            hideDisponibleCodes: cleanNd
          }
        };
      }
      if (!editVendorKey) return prev;
      const existingVendor = prev.perVendor?.[editVendorKey] || {};
      return {
        ...prev,
        perVendor: {
          ...(prev.perVendor || {}),
          [editVendorKey]: {
            ...existingVendor,
            useCustom: Boolean(forceUseCustom),
            excludedIds: cleanEx,
            hideZeroPrice: cleanNz,
            hideCentPrice: cleanN01,
            hideDisponibleCodes: cleanNd
          }
        }
      };
    });
  };

  const handleToggleVendorCustomMode = (enableCustom) => {
    if (isEditingGlobalTarget || !editVendorKey) return;
    setVisibilityConfig((prev) => {
      const existing = prev.perVendor?.[editVendorKey] || {};
      return {
        ...prev,
        perVendor: {
          ...(prev.perVendor || {}),
          [editVendorKey]: {
            ...existing,
            useCustom: Boolean(enableCustom),
            excludedIds: existing?.excludedIds || prev.global?.excludedIds || [],
            hideZeroPrice: existing?.hideZeroPrice != null ? Boolean(existing.hideZeroPrice) : Boolean(prev.global?.hideZeroPrice),
            hideCentPrice: existing?.hideCentPrice != null ? Boolean(existing.hideCentPrice) : Boolean(prev.global?.hideCentPrice),
            hideDisponibleCodes: existing?.hideDisponibleCodes != null ? Boolean(existing.hideDisponibleCodes) : Boolean(prev.global?.hideDisponibleCodes)
          }
        }
      };
    });
  };

  // Helper centralizado para guardar cambios de precios al instante en Supabase sin depender de un segundo clic
  const persistPriceConfigChange = async (buildNextConfig, successLabel) => {
    if (!canAdmin) return;
    const baseCfg = latestVisibilityRef.current || visibilityConfig || {};
    const nextCfg = buildNextConfig(baseCfg);
    latestVisibilityRef.current = nextCfg;
    setVisibilityConfig(nextCfg);
    setSavingVisibility(true);
    setErrorMsg('');
    setPriceAutoSaveFeedback('');
    try {
      const saved = await saveVisibilityConfigToCloud(nextCfg);
      latestVisibilityRef.current = saved;
      setVisibilityConfig(saved);
      setPriceAutoSaveFeedback(successLabel);
      setStatusMsg(successLabel);
      setTimeout(() => {
        setPriceAutoSaveFeedback((curr) => (curr === successLabel ? '' : curr));
        setStatusMsg((curr) => (curr === successLabel ? '' : curr));
      }, 4500);
    } catch (err) {
      const errText = err?.message || 'Error al guardar la visibilidad de precios en Supabase.';
      setErrorMsg(errText);
      setPriceAutoSaveFeedback(`Error: ${errText}`);
    } finally {
      setSavingVisibility(false);
    }
  };

  // Control rápido de precios: global (todos) o por vendedor individual (con auto-guardado en Supabase)
  const handleSetAllPricesVisibility = (shouldHideAll) => {
    const label = shouldHideAll
      ? 'Precios OCULTOS para TODOS guardados en la nube.'
      : 'Precios VISIBLES para TODOS guardados en la nube.';
    return persistPriceConfigChange((prev) => {
      const nextPerVendor = {};
      Object.entries(prev.perVendor || {}).forEach(([k, val]) => {
        nextPerVendor[k] = {
          ...(val || {}),
          priceMode: 'inherit'
        };
      });
      return {
        ...prev,
        global: {
          ...(prev.global || {}),
          hidePrices: Boolean(shouldHideAll)
        },
        perVendor: nextPerVendor
      };
    }, label);
  };

  const handleToggleGlobalCatalogPriceVisibility = (shouldHide) => {
    const label = shouldHide
      ? 'Catálogo General actualizado en la nube: Precios OCULTOS.'
      : 'Catálogo General actualizado en la nube: Precios VISIBLES.';
    return persistPriceConfigChange((prev) => ({
      ...prev,
      global: {
        ...(prev.global || {}),
        hidePrices: Boolean(shouldHide)
      }
    }), label);
  };

  const handleToggleSingleVendorPriceVisibility = (vendorName, shouldShowPrice) => {
    const key = getCanonicalPhoneKey(vendorName || '');
    if (!key) return;
    const label = `Precios ${shouldShowPrice ? 'VISIBLES' : 'OCULTOS'} para ${vendorName} guardados en la nube.`;
    return persistPriceConfigChange((prev) => {
      const existing = prev.perVendor?.[key] || {};
      return {
        ...prev,
        perVendor: {
          ...(prev.perVendor || {}),
          [key]: {
            ...existing,
            useCustom: Boolean(existing.useCustom),
            excludedIds: Array.isArray(existing.excludedIds) ? existing.excludedIds : (prev.global?.excludedIds || []),
            hideZeroPrice: existing.hideZeroPrice != null ? Boolean(existing.hideZeroPrice) : Boolean(prev.global?.hideZeroPrice),
            hideCentPrice: existing.hideCentPrice != null ? Boolean(existing.hideCentPrice) : Boolean(prev.global?.hideCentPrice),
            hideDisponibleCodes: existing.hideDisponibleCodes != null ? Boolean(existing.hideDisponibleCodes) : Boolean(prev.global?.hideDisponibleCodes),
            priceMode: shouldShowPrice ? 'show' : 'hide'
          }
        }
      };
    }, label);
  };

  // --- CONTROLES DE TEMPORIZADOR DE ENLACES POR VENDEDOR (AUTO-GUARDADO INMEDIATO EN SUPABASE) ---
  const stepHoursValue = (rawVal, delta) => {
    const cur = Number(rawVal);
    if (!Number.isFinite(cur) || cur <= 0) {
      return delta > 0 ? '1' : '0.5';
    }
    let next;
    if (delta > 0) {
      next = cur < 1 ? 1 : Math.floor(cur) + 1;
    } else {
      if (cur <= 0.5) next = 0.5;
      else if (cur <= 1) next = 0.5;
      else next = Math.max(0.5, Math.ceil(cur) - 1);
    }
    return String(Math.min(720, Math.round(next * 100) / 100));
  };

  const timerSelectableItems = useMemo(() => {
    const items = [];
    availableVendors.forEach((v) => {
      const k = getCanonicalPhoneKey(v.name);
      if (k) items.push({ selectKey: `v:${k}`, type: 'vendor', mapKey: k, name: v.name });
    });
    telemarketingTeam.forEach((tm) => {
      if (tm?.id) items.push({ selectKey: `tm:${tm.id}`, type: 'telemarketing', mapKey: tm.id, name: tm.name });
    });
    return items;
  }, [availableVendors, telemarketingTeam]);

  const toggleSelectTimerTarget = (selectKey) => {
    if (!canAdmin) return;
    setSelectedTimerVendorKeys((prev) =>
      prev.includes(selectKey) ? prev.filter((k) => k !== selectKey) : [...prev, selectKey]
    );
  };

  const handleSelectAllTimerTargets = () => {
    if (!canAdmin) return;
    setSelectedTimerVendorKeys(timerSelectableItems.map((it) => it.selectKey));
  };

  const handleDeselectAllTimerTargets = () => {
    if (!canAdmin) return;
    setSelectedTimerVendorKeys([]);
  };

  const handleApplyTimerToSelected = (mode, hours = 0) => {
    if (!canAdmin) return;
    const selectedSet = new Set(selectedTimerVendorKeys);
    const chosen = timerSelectableItems.filter((it) => selectedSet.has(it.selectKey));
    if (chosen.length === 0) {
      setErrorMsg('Marca al menos un vendedor/ejecutiva o presiona "Seleccionar todo".');
      return;
    }
    const cleanHrs = mode === 'hours' ? Math.max(0.5, Math.min(720, Number(hours) || 2)) : 0;
    const nextTimerMode = mode === 'hours' ? 'hours' : 'unlimited';
    const label = nextTimerMode === 'hours'
      ? `Temporizador de ${cleanHrs} hora(s) aplicado a ${chosen.length} seleccionado(s) en Supabase.`
      : `Enlaces configurados como Ilimitados para ${chosen.length} seleccionado(s) en Supabase.`;

    return persistPriceConfigChange((prev) => {
      const nextPerVendor = { ...(prev.perVendor || {}) };
      chosen.forEach((item) => {
        const ex = nextPerVendor[item.mapKey] || (item.type === 'telemarketing' ? nextPerVendor[`tm:${item.mapKey}`] : null) || {};
        nextPerVendor[item.mapKey] = {
          ...ex,
          useCustom: Boolean(ex.useCustom),
          excludedIds: Array.isArray(ex.excludedIds) ? ex.excludedIds : (prev.global?.excludedIds || []),
          hideZeroPrice: ex.hideZeroPrice != null ? Boolean(ex.hideZeroPrice) : Boolean(prev.global?.hideZeroPrice),
          hideCentPrice: ex.hideCentPrice != null ? Boolean(ex.hideCentPrice) : Boolean(prev.global?.hideCentPrice),
          hideDisponibleCodes: ex.hideDisponibleCodes != null ? Boolean(ex.hideDisponibleCodes) : Boolean(prev.global?.hideDisponibleCodes),
          priceMode: ex.priceMode || 'inherit',
          timerMode: nextTimerMode,
          timerHours: cleanHrs
        };
      });
      const allSelected = chosen.length === timerSelectableItems.length;
      return {
        ...prev,
        global: (nextTimerMode === 'unlimited' && allSelected)
          ? { ...(prev.global || {}), timerMode: 'unlimited', timerHours: 0 }
          : (prev.global || {}),
        perVendor: nextPerVendor
      };
    }, label);
  };

  const handleSetGlobalTimer = (mode, hours = 0) => {
    const cleanHrs = mode === 'hours' ? Math.max(0.25, Math.min(720, Number(hours) || 2)) : 0;
    const label = mode === 'hours'
      ? `Regla General de enlaces actualizada en la nube: ${cleanHrs} hora(s) (inicia al abrir el cliente).`
      : 'Regla General de enlaces actualizada en la nube: Ilimitado.';
    return persistPriceConfigChange((prev) => ({
      ...prev,
      global: {
        ...(prev.global || {}),
        timerMode: mode === 'hours' ? 'hours' : 'unlimited',
        timerHours: cleanHrs
      }
    }), label);
  };

  const handleSetSingleVendorTimer = (targetKeyRaw, displayName, mode, hours = 0) => {
    const cleanKey = String(targetKeyRaw || '').startsWith('tm:')
      ? String(targetKeyRaw).slice(3).trim().toLowerCase()
      : getCanonicalPhoneKey(targetKeyRaw || '');
    if (!cleanKey) return;
    const cleanHrs = mode === 'hours' ? Math.max(0.25, Math.min(720, Number(hours) || 2)) : 0;
    const nextTimerMode = mode === 'hours' ? 'hours' : (mode === 'inherit' ? 'inherit' : 'unlimited');
    const desc = nextTimerMode === 'hours'
      ? `${cleanHrs} hora(s)`
      : (nextTimerMode === 'inherit' ? 'Regla General' : 'Ilimitado');
    const label = `Temporizador de ${displayName} guardado en Supabase: ${desc}.`;
    return persistPriceConfigChange((prev) => {
      const existing = prev.perVendor?.[cleanKey] || {};
      return {
        ...prev,
        perVendor: {
          ...(prev.perVendor || {}),
          [cleanKey]: {
            ...existing,
            useCustom: Boolean(existing.useCustom),
            excludedIds: Array.isArray(existing.excludedIds) ? existing.excludedIds : (prev.global?.excludedIds || []),
            hideZeroPrice: existing.hideZeroPrice != null ? Boolean(existing.hideZeroPrice) : Boolean(prev.global?.hideZeroPrice),
            hideCentPrice: existing.hideCentPrice != null ? Boolean(existing.hideCentPrice) : Boolean(prev.global?.hideCentPrice),
            hideDisponibleCodes: existing.hideDisponibleCodes != null ? Boolean(existing.hideDisponibleCodes) : Boolean(prev.global?.hideDisponibleCodes),
            priceMode: existing.priceMode || 'inherit',
            timerMode: nextTimerMode,
            timerHours: cleanHrs
          }
        }
      };
    }, label);
  };

  const handleExtendLink = async (link, { addHours = 0, makeUnlimited = false } = {}) => {
    if (!canAdmin || !link?.cloudRowId) return;
    setLinkActionBusyId(String(link.cloudRowId));
    setErrorMsg('');
    try {
      const updated = await extendShareLinkInCloud(link.cloudRowId, {
        addHours,
        makeUnlimited,
        grantedBy: myCanonicalName || 'Admin / Supervisor'
      });
      setShareLinks((prev) => prev.map((l) => (l.cloudRowId === link.cloudRowId ? updated : l)));
      const msg = makeUnlimited
        ? `∞ Enlace ${link.token} de ${link.sellerName} configurado como ILIMITADO.`
        : `⏱️ Autorizadas +${addHours} hora(s) extra al enlace ${link.token} de ${link.sellerName}.`;
      setPriceAutoSaveFeedback(msg);
      setStatusMsg(msg);
    } catch (err) {
      setPriceAutoSaveFeedback(`Error: ${err.message || 'No se pudo extender el enlace.'}`);
    } finally {
      setLinkActionBusyId(null);
    }
  };

  const handleBurnLink = async (link) => {
    if (!canAdmin || !link?.cloudRowId) return;
    setLinkActionBusyId(String(link.cloudRowId));
    setErrorMsg('');
    try {
      const updated = await burnShareLinkInCloud(link.cloudRowId, 'manual_admin');
      setShareLinks((prev) => prev.map((l) => (l.cloudRowId === link.cloudRowId ? updated : l)));
      const msg = `🔥 Enlace ${link.token} de ${link.sellerName} QUEMADO al instante. Ya no puede abrirse.`;
      setPriceAutoSaveFeedback(msg);
      setStatusMsg(msg);
    } catch (err) {
      setPriceAutoSaveFeedback(`Error: ${err.message || 'No se pudo quemar el enlace.'}`);
    } finally {
      setLinkActionBusyId(null);
    }
  };

  const handleClearBurnedLinks = async () => {
    if (!canAdmin) return;
    const burnedIds = shareLinks
      .filter((l) => {
        const st = computeShareLinkStatus(l, nowTickMs).status;
        return st === 'burned' || st === 'expired';
      })
      .map((l) => l.cloudRowId)
      .filter(Boolean);
    if (burnedIds.length === 0) return;
    if (!window.confirm(`¿Depurar del registro ${burnedIds.length} enlace(s) ya quemados/expirados?`)) return;
    setLoadingShareLinks(true);
    try {
      await deleteBurnedShareLinksInCloud(burnedIds);
      await loadShareLinks();
      setPriceAutoSaveFeedback(`✓ ${burnedIds.length} enlace(s) quemados limpiados del historial.`);
    } catch (err) {
      setPriceAutoSaveFeedback(`Error: ${err.message}`);
    } finally {
      setLoadingShareLinks(false);
    }
  };

  const handleVendorRequestMoreTime = async (link, hrsRequested, note = '') => {
    if (!link?.cloudRowId) return;
    setLinkActionBusyId(String(link.cloudRowId));
    setErrorMsg('');
    try {
      const updated = await requestShareLinkExtensionInCloud(link.cloudRowId, {
        requestedBy: myCanonicalName || link.sellerName,
        requestedHours: hrsRequested,
        note
      });
      setShareLinks((prev) => prev.map((l) => (l.cloudRowId === link.cloudRowId ? updated : l)));
      setStatusMsg(`📩 Solicitud enviada al Administrador/Supervisor para autorizar +${hrsRequested} hora(s) al enlace ${link.token}.`);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo enviar la solicitud.');
    } finally {
      setLinkActionBusyId(null);
    }
  };

  const timerSummaryStats = useMemo(() => {
    let timedVendorsCount = 0;
    availableVendors.forEach((v) => {
      const r = resolveVisibilityForVendor(visibilityConfig, v.name);
      if (r.timerHours > 0) timedVendorsCount++;
    });
    telemarketingTeam.forEach((tm) => {
      const r = resolveVisibilityForVendor(visibilityConfig, { id: tm.id, name: tm.name, type: 'telemarketing' });
      if (r.timerHours > 0) timedVendorsCount++;
    });
    let pendingRequestsCount = 0;
    let activeCount = 0;
    let burnedCount = 0;
    shareLinks.forEach((l) => {
      if (l.extensionRequest?.status === 'pending') pendingRequestsCount++;
      const st = computeShareLinkStatus(l, nowTickMs).status;
      if (st === 'burned' || st === 'expired') burnedCount++;
      else if (st === 'active' || st === 'pending') activeCount++;
    });
    return {
      timedVendorsCount,
      pendingRequestsCount,
      activeCount,
      burnedCount,
      globalHours: Number(visibilityConfig.global?.timerHours) || 0
    };
  }, [availableVendors, telemarketingTeam, visibilityConfig, shareLinks, nowTickMs]);

  const myVendorShareLinks = useMemo(() => {
    const myKey = getCanonicalPhoneKey(myCanonicalName || '');
    return shareLinks.filter((l) => {
      if (!myKey) return false;
      return getCanonicalPhoneKey(l.sellerName || '') === myKey || l.sellerKey === myKey;
    });
  }, [shareLinks, myCanonicalName]);

  const pricesSummaryStats = useMemo(() => {
    const total = availableVendors.length + telemarketingTeam.length;
    let visibleCount = 0;
    let hiddenCount = 0;
    availableVendors.forEach((v) => {
      const resolved = resolveVisibilityForVendor(visibilityConfig, v.name);
      if (resolved.hidePrices) hiddenCount++;
      else visibleCount++;
    });
    telemarketingTeam.forEach((tm) => {
      const resolved = resolveVisibilityForVendor(visibilityConfig, { id: tm.id, name: tm.name });
      if (resolved.hidePrices) hiddenCount++;
      else visibleCount++;
    });
    const globalHidden = Boolean(visibilityConfig.global?.hidePrices);
    return { total, visibleCount, hiddenCount, globalHidden };
  }, [availableVendors, telemarketingTeam, visibilityConfig]);

  const pricesButtonBadgeText = useMemo(() => {
    if (pricesSummaryStats.total === 0) return pricesSummaryStats.globalHidden ? 'Ocultos' : 'Visibles';
    if (pricesSummaryStats.hiddenCount === pricesSummaryStats.total && pricesSummaryStats.globalHidden) return 'Ocultos';
    if (pricesSummaryStats.hiddenCount === 0 && !pricesSummaryStats.globalHidden) return 'Visibles';
    return `${pricesSummaryStats.visibleCount}/${pricesSummaryStats.total} ven`;
  }, [pricesSummaryStats]);

  const toggleLabExcluded = (labId) => {
    if (!isEditingGlobalTarget && !editUsesCustomRule) return;
    const next = new Set(editExcludedIds);
    if (next.has(labId)) next.delete(labId);
    else next.add(labId);
    applyDraftVisibilityRule(Array.from(next), editHideZeroPrice, editHideDisponibleCodes, true, editHideCentPrice);
  };

  const handleHideInternalLabsQuick = () => {
    if (!isEditingGlobalTarget && !editUsesCustomRule) return;
    const internalIds = catalogLabs
      .filter((l) => {
        const nm = l.name.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return nm === 'disponible' || nm === 'especiales' || nm.startsWith('disponible');
      })
      .map((l) => l.id);
    applyDraftVisibilityRule(internalIds, editHideZeroPrice, editHideDisponibleCodes, true, editHideCentPrice);
  };

  const isWatermarkEnabled = visibilityConfig.global?.watermarkEnabled !== false;
  const watermarkOpacity = normalizeWatermarkOpacity(visibilityConfig.global?.watermarkOpacity);
  const watermarkOpacityPct = Math.round(watermarkOpacity * 100);

  const handleToggleWatermark = () => {
    const nextEnabled = !isWatermarkEnabled;
    const label = nextEnabled
      ? `🛡️ Marca de agua centrada (${watermarkOpacityPct}%) y bloqueo de descarga ACTIVADOS en toda la tienda.`
      : 'Marca de agua DESACTIVADA: las imágenes se muestran limpias en toda la tienda y enlaces.';
    return persistPriceConfigChange((prev) => ({
      ...prev,
      global: {
        ...(prev.global || {}),
        watermarkEnabled: nextEnabled
      }
    }), label);
  };

  const handlePreviewWatermarkOpacity = (nextVal) => {
    if (!canAdmin) return;
    const clean = normalizeWatermarkOpacity(nextVal);
    setVisibilityConfig((prev) => {
      const nextCfg = {
        ...prev,
        global: {
          ...(prev.global || {}),
          watermarkEnabled: true,
          watermarkOpacity: clean
        }
      };
      latestVisibilityRef.current = nextCfg;
      return nextCfg;
    });
  };

  const handlePersistWatermarkOpacity = (nextVal) => {
    if (!canAdmin) return;
    const clean = normalizeWatermarkOpacity(nextVal);
    const pct = Math.round(clean * 100);
    const desc = pct <= 22 ? 'más clara' : (pct >= 50 ? 'más oscura' : 'intermedia');
    return persistPriceConfigChange((prev) => ({
      ...prev,
      global: {
        ...(prev.global || {}),
        watermarkEnabled: true,
        watermarkOpacity: clean
      }
    }), `Marca de agua ajustada al ${pct}% (${desc}) y sincronizada en toda la tienda.`);
  };

  const handleSaveVisibilityToCloud = async () => {
    if (!canAdmin) return;
    if (catalogLabs.length > 0 && editIncludedCount === 0 && (isEditingGlobalTarget || editUsesCustomRule)) {
      setErrorMsg('Deja al menos 1 laboratorio visible antes de guardar.');
      return;
    }
    setSavingVisibility(true);
    setErrorMsg('');
    try {
      const targetCfg = latestVisibilityRef.current || visibilityConfig;
      const saved = await saveVisibilityConfigToCloud(targetCfg);
      latestVisibilityRef.current = saved;
      setVisibilityConfig(saved);
      setStatusMsg('¡Control de visibilidad guardado en la nube! Ya aplica automáticamente a tus vendedores y enlaces.');
      setTimeout(() => setStatusMsg(''), 4500);
      setShowShareFilterModal(false);
    } catch (err) {
      setErrorMsg(err?.message || 'Error al guardar la configuración de visibilidad en la nube.');
    } finally {
      setSavingVisibility(false);
    }
  };

  const shareFilterBadgeText = useMemo(() => {
    const globalExCount = (visibilityConfig.global?.excludedIds || []).length;
    const globalNz = Boolean(visibilityConfig.global?.hideZeroPrice);
    const globalN01 = Boolean(visibilityConfig.global?.hideCentPrice);
    const globalNd = Boolean(visibilityConfig.global?.hideDisponibleCodes);
    if (activeExcludedValidCount > 0 || activeEffectiveVisibility.hideZeroPrice || activeEffectiveVisibility.hideCentPrice || activeEffectiveVisibility.hideDisponibleCodes) {
      const parts = [];
      if (activeExcludedValidCount > 0) {
        parts.push(
          catalogLabs.length > 0 && activeIncludedCount <= catalogLabs.length / 2
            ? `Solo ${activeIncludedCount}`
            : `${activeExcludedValidCount} ${activeExcludedValidCount === 1 ? 'oculto' : 'ocultos'}`
        );
      }
      if (activeEffectiveVisibility.hideZeroPrice) parts.push('sin Q0');
      if (activeEffectiveVisibility.hideCentPrice) parts.push('sin Q0.01');
      if (activeEffectiveVisibility.hideDisponibleCodes) parts.push('sin DISP.');
      if (customVendorsCount > 0 && !activeProfileName) parts.push(`${customVendorsCount} pers.`);
      return parts.join(' · ');
    }
    if (customVendorsCount > 0) return `${customVendorsCount} ${customVendorsCount === 1 ? 'vendedor' : 'vendedores'}`;
    if (globalExCount > 0 || globalNz || globalN01 || globalNd) return `${globalExCount} ocultos`;
    return 'Todos';
  }, [visibilityConfig, activeExcludedValidCount, activeIncludedCount, activeEffectiveVisibility, catalogLabs.length, customVendorsCount, activeProfileName]);

  const shareUrl = activeTelemarketingMember
    ? buildPublicCatalogUrl({
        tmId: activeTelemarketingMember.id,
        vendorName: activeTelemarketingMember.name,
        vendorPhone: savedPhone || activeTelemarketingMember.phone
      })
    : buildPublicCatalogUrl({
        vendorName: activeProfileDisplayName,
        vendorPhone: savedPhone,
        allLabIds,
        excludedLabIds: activeEffectiveVisibility.excludedIds || [],
        hideZeroPrice: Boolean(activeEffectiveVisibility.hideZeroPrice),
        hideCentPrice: Boolean(activeEffectiveVisibility.hideCentPrice),
        hideDisponibleCodes: Boolean(activeEffectiveVisibility.hideDisponibleCodes),
        hidePrices: Boolean(activeEffectiveVisibility.hidePrices)
      });

  const handleSavePhone = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!canAdmin) {
      setErrorMsg('Solo el Administrador o Supervisor puede modificar los teléfonos.');
      return;
    }
    if (!activeProfileName) {
      setErrorMsg('Selecciona un vendedor o Ejecutiva de Telemarketing primero para guardar su número.');
      return;
    }
    try {
      if (isTelemarketingProfile && activeTelemarketingMember) {
        const cleanTmPhone = sanitizeWhatsAppPhone(phoneInput);
        if (cleanTmPhone && cleanTmPhone.length < 8) {
          setErrorMsg('Ingresa un número de WhatsApp válido (mínimo 8 dígitos, ej. 502XXXXXXXX).');
          return;
        }
        const updatedList = telemarketingTeam.map((m) =>
          String(m.id) === String(activeTelemarketingMember.id)
            ? { ...m, phone: cleanTmPhone, updatedAt: new Date().toISOString() }
            : m
        );
        const savedList = await saveTelemarketingTeamToCloud(updatedList);
        setTelemarketingTeam(savedList);
        setPhoneInput(cleanTmPhone);
        setSavedPhone(cleanTmPhone);
        setPhonesVersion((v) => v + 1);
        setStatusMsg(cleanTmPhone
          ? `WhatsApp guardado (+${cleanTmPhone}) para ${activeTelemarketingMember.name} (Ejecutiva de Telemarketing).`
          : `WhatsApp eliminado para ${activeTelemarketingMember.name}.`);
        setTimeout(() => setStatusMsg(''), 4000);
        return;
      }
      const clean = await saveVendorWhatsAppPhone(activeProfileName, phoneInput, availableVendors);
      setPhoneInput(clean);
      setSavedPhone(clean);
      setPhonesVersion((v) => v + 1);
      setStatusMsg(clean ? `WhatsApp guardado (+${clean}) para ${activeProfileName}.` : `WhatsApp eliminado para ${activeProfileName}.`);
      setTimeout(() => setStatusMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo guardar el número.');
    }
  };

  const getTelemarketingFixedUrl = (member) => {
    if (!member?.id) return '';
    return buildPublicCatalogUrl({
      tmId: member.id,
      vendorName: member.name,
      vendorPhone: member.phone
    });
  };

  const handleSaveTelemarketingMember = async (e) => {
    e.preventDefault();
    if (!canAdmin) return;
    setTmModalFeedback('');
    const cleanName = String(tmFormName || '').trim().replace(/\s+/g, ' ');
    const cleanPhone = sanitizeWhatsAppPhone(tmFormPhone);
    if (!cleanName || cleanName.length < 3) {
      setTmModalFeedback('Error: Ingresa el nombre completo de la Ejecutiva de Telemarketing.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 8) {
      setTmModalFeedback('Error: Ingresa un número de WhatsApp válido (mínimo 8 dígitos, ej. 502XXXXXXXX).');
      return;
    }

    setSavingTelemarketing(true);
    try {
      const nowIso = new Date().toISOString();
      let updatedList = [];
      let actionLabel = '';
      if (tmEditingId) {
        const existingMember = telemarketingTeam.find((m) => String(m.id) === String(tmEditingId));
        updatedList = telemarketingTeam.map((m) =>
          String(m.id) === String(tmEditingId)
            ? {
                ...m,
                name: cleanName,
                phone: cleanPhone,
                roleLabel: 'Ejecutiva de Telemarketing',
                type: 'telemarketing',
                updatedAt: nowIso
              }
            : m
        );
        actionLabel = existingMember && existingMember.name !== cleanName
          ? `¡Cartera reasignada a ${cleanName}! El link anterior sigue funcionando automáticamente.`
          : `¡Datos de ${cleanName} actualizados en la nube!`;
      } else {
        const dupByName = telemarketingTeam.some(
          (m) => getCanonicalPhoneKey(m.name) === getCanonicalPhoneKey(cleanName)
        );
        if (dupByName) {
          setTmModalFeedback('Error: Ya existe una Ejecutiva con ese nombre. Si deseas cambiarle el número, usa "Editar / Reasignar".');
          setSavingTelemarketing(false);
          return;
        }
        const newId = `tm_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        updatedList = [
          ...telemarketingTeam,
          {
            id: newId,
            name: cleanName,
            phone: cleanPhone,
            roleLabel: 'Ejecutiva de Telemarketing',
            type: 'telemarketing',
            active: true,
            createdAt: nowIso,
            updatedAt: nowIso
          }
        ];
        actionLabel = `¡${cleanName} agregada! Ya puedes copiar su enlace fijo o enviárselo por WhatsApp.`;
      }

      const savedList = await saveTelemarketingTeamToCloud(updatedList);
      setTelemarketingTeam(savedList);
      setTmFormName('');
      setTmFormPhone('');
      setTmEditingId(null);
      setTmModalFeedback(actionLabel);
      setPhonesVersion((v) => v + 1);
      setTimeout(() => {
        try { sendAuthContextToIframe(); } catch (_) {}
      }, 60);
    } catch (err) {
      setTmModalFeedback(`Error: ${err.message || 'No se pudo guardar en Supabase.'}`);
    } finally {
      setSavingTelemarketing(false);
    }
  };

  const handleEditTelemarketingMember = (member) => {
    if (!member) return;
    setTmEditingId(member.id);
    setTmFormName(member.name || '');
    setTmFormPhone(member.phone || '');
    setTmModalFeedback(`Editando / Reasignando cartera fija (${member.id}): cambia el nombre o WhatsApp sin perder el enlace ya enviado.`);
  };

  const handleDeleteTelemarketingMember = async (member) => {
    if (!canAdmin || !member) return;
    if (!window.confirm(`¿Eliminar a ${member.name} del equipo de Telemarketing?\n\nSi una Ejecutiva se retiró y deseas mantener sus enlaces para alguien más, mejor usa "Editar / Reasignar".`)) {
      return;
    }
    setSavingTelemarketing(true);
    setTmModalFeedback('');
    try {
      const updatedList = telemarketingTeam.filter((m) => String(m.id) !== String(member.id));
      const savedList = await saveTelemarketingTeamToCloud(updatedList);
      setTelemarketingTeam(savedList);
      if (selectedVendorName === `tm:${member.id}`) {
        setSelectedVendorName('');
      }
      if (tmEditingId === member.id) {
        setTmEditingId(null);
        setTmFormName('');
        setTmFormPhone('');
      }
      setTmModalFeedback(`${member.name} fue removida del equipo de Telemarketing.`);
    } catch (err) {
      setTmModalFeedback(`Error: ${err.message || 'No se pudo eliminar en Supabase.'}`);
    } finally {
      setSavingTelemarketing(false);
    }
  };

  const handleCopyTelemarketingLink = async (member) => {
    const url = getTelemarketingFixedUrl(member);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (__) {}
      document.body.removeChild(ta);
    }
    setTmModalFeedback(`¡Enlace fijo copiado para ${member.name}! Toda actualización futura de precios, nombre o teléfono se reflejará sola en este link.`);
  };

  const handleWhatsAppTelemarketingLink = (member) => {
    const url = getTelemarketingFixedUrl(member);
    if (!url) return;
    const msg = `Hola ${member.name}, te comparto tu enlace oficial y fijo de la Tienda Virtual de Droguería El Olam (Ejecutiva de Telemarketing). Todos los pedidos llegarán a tu WhatsApp y las actualizaciones de catálogo o precios se aplican automáticamente en este mismo link: ${url}`;
    const targetPhone = sanitizeWhatsAppPhone(member.phone);
    const waUrl = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleToggleTelemarketingPriceVisibility = (member, isCurrentlyHidden) => {
    if (!canAdmin || !member?.id) return;
    const nextShow = Boolean(isCurrentlyHidden);
    const label = `Precios ${nextShow ? 'VISIBLES' : 'OCULTOS'} para ${member.name} (Ejecutiva de Telemarketing) guardados en la nube.`;
    return persistPriceConfigChange((prev) => {
      const existing = prev.perVendor?.[member.id] || {};
      return {
        ...prev,
        perVendor: {
          ...(prev.perVendor || {}),
          [member.id]: {
            ...existing,
            useCustom: Boolean(existing.useCustom),
            excludedIds: Array.isArray(existing.excludedIds)
              ? existing.excludedIds
              : (prev.global?.excludedIds || []),
            hideZeroPrice: existing.hideZeroPrice != null
              ? Boolean(existing.hideZeroPrice)
              : Boolean(prev.global?.hideZeroPrice),
            hideCentPrice: existing.hideCentPrice != null
              ? Boolean(existing.hideCentPrice)
              : Boolean(prev.global?.hideCentPrice),
            hideDisponibleCodes: existing.hideDisponibleCodes != null
              ? Boolean(existing.hideDisponibleCodes)
              : Boolean(prev.global?.hideDisponibleCodes),
            priceMode: nextShow ? 'show' : 'hide'
          }
        }
      };
    }, label);
  };

  const prepareFinalShareUrlForCurrentProfile = async () => {
    const hrs = Number(activeEffectiveVisibility?.timerHours) || 0;
    if (hrs <= 0) {
      setLastTimedShareUrl('');
      return { url: shareUrl, timedHours: 0, token: '' };
    }
    setMintingShareLink(true);
    try {
      const created = await createShareLinkRecord({
        sellerName: activeProfileDisplayName || 'Catálogo General',
        sellerPhone: activeTelemarketingMember ? (savedPhone || activeTelemarketingMember.phone) : savedPhone,
        tmId: activeTelemarketingMember?.id || '',
        createdBy: myCanonicalName || activeProfileDisplayName || 'Usuario',
        durationHours: hrs,
        unlimited: false
      });
      if (created) {
        setShareLinks((prev) => [created, ...prev]);
      }
      const timedUrl = activeTelemarketingMember
        ? buildPublicCatalogUrl({
            tmId: activeTelemarketingMember.id,
            vendorName: activeTelemarketingMember.name,
            vendorPhone: savedPhone || activeTelemarketingMember.phone,
            linkToken: created?.token || ''
          })
        : buildPublicCatalogUrl({
            vendorName: activeProfileDisplayName,
            vendorPhone: savedPhone,
            allLabIds,
            excludedLabIds: activeEffectiveVisibility.excludedIds || [],
            hideZeroPrice: Boolean(activeEffectiveVisibility.hideZeroPrice),
            hideCentPrice: Boolean(activeEffectiveVisibility.hideCentPrice),
            hideDisponibleCodes: Boolean(activeEffectiveVisibility.hideDisponibleCodes),
            hidePrices: Boolean(activeEffectiveVisibility.hidePrices),
            linkToken: created?.token || ''
          });
      setLastTimedShareUrl(timedUrl);
      return { url: timedUrl, timedHours: hrs, token: created?.token || '' };
    } finally {
      setMintingShareLink(false);
    }
  };

  const handleCopyShareLink = async ({ fromIframe = false } = {}) => {
    const notifyIframe = (payload) => {
      if (!fromIframe) return;
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'OLAM_CATALOG_COPY_LINK_RESULT', ...payload },
          window.location.origin
        );
      } catch (_) {}
    };

    if (catalogLabs.length > 0 && activeIncludedCount === 0) {
      const errTxt = 'Todos los laboratorios están ocultos para este perfil. Habilita al menos 1 en "Controlar qué ven".';
      setErrorMsg(errTxt);
      notifyIframe({ ok: false, error: errTxt });
      return;
    }
    if (activeProfileName && !savedPhone) {
      const errTxt = canAdmin
        ? 'Primero asigna y guarda el número de WhatsApp de este vendedor en Configuración.'
        : 'Tu número de WhatsApp aún no ha sido asignado por Administración/Supervisión.';
      setErrorMsg(errTxt);
      notifyIframe({ ok: false, error: errTxt });
      return;
    }
    setErrorMsg('');
    try {
      const { url, timedHours } = await prepareFinalShareUrlForCurrentProfile();
      let clipboardCopiedInParent = false;
      if (!fromIframe || document.hasFocus()) {
        try {
          await navigator.clipboard.writeText(url);
          clipboardCopiedInParent = true;
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = url;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            clipboardCopiedInParent = Boolean(document.execCommand('copy'));
          } catch (__) {
            clipboardCopiedInParent = false;
          }
          document.body.removeChild(ta);
        }
      }
      const successMsg = timedHours > 0
        ? `⏱️ ¡Enlace temporal de ${timedHours} hora(s) copiado! Inicia al abrir el cliente y después se quema.`
        : '¡Enlace público de cliente copiado! (Sin botón de Administrador)';
      setCopied(true);
      setStatusMsg(successMsg);
      notifyIframe({
        ok: true,
        url,
        clipboardCopiedInParent,
        message: successMsg
      });
      setTimeout(() => {
        setCopied(false);
      }, 3000);
    } catch (err) {
      const errTxt = err?.message || 'No se pudo generar el enlace temporal en Supabase.';
      setErrorMsg(errTxt);
      notifyIframe({ ok: false, error: errTxt });
    }
  };

  iframeActionHandlersRef.current = {
    selectedVendorName,
    sendAuthContext: sendAuthContextToIframe,
    onToggleWatermark: handleToggleWatermark,
    onPreviewWatermarkOpacity: handlePreviewWatermarkOpacity,
    onPersistWatermarkOpacity: handlePersistWatermarkOpacity,
    onCopyShareLinkFromIframe: () => handleCopyShareLink({ fromIframe: true })
  };

  useEffect(() => {
    if (isOpen && iframeReady) {
      sendAuthContextToIframe();
    }
  }, [
    isOpen,
    iframeReady,
    canAdmin,
    activeProfileName,
    savedPhone,
    availableVendors,
    phonesVersion,
    activeEffectiveVisibility,
    telemarketingTeam,
    visibilityConfig,
    catalogLabs,
    shareLinks,
    mintingShareLink,
    copied
  ]);

  if (!isOpen) return null;

  const handleShareWhatsApp = async () => {
    if (catalogLabs.length > 0 && activeIncludedCount === 0) {
      setErrorMsg('Todos los laboratorios están ocultos para este perfil. Habilita al menos 1 en "Controlar qué ven".');
      return;
    }
    if (activeProfileName && !savedPhone) {
      setErrorMsg(canAdmin
        ? 'Primero asigna el número de WhatsApp de este vendedor antes de compartir su enlace.'
        : 'Tu número de WhatsApp aún no ha sido asignado por Administración/Supervisión.');
      return;
    }
    setErrorMsg('');
    const hrs = Number(activeEffectiveVisibility?.timerHours) || 0;
    const preWin = hrs > 0 ? window.open('', '_blank') : null;
    try {
      const { url, timedHours } = await prepareFinalShareUrlForCurrentProfile();
      const timerNote = timedHours > 0
        ? ` (Enlace válido por ${timedHours} hora${timedHours === 1 ? '' : 's'} desde que lo abras)`
        : '';
      const msg = activeProfileName
        ? `Hola, te comparto nuestro catálogo virtual de Droguería El Olam (${activeProfileRoleLabel}: ${activeProfileDisplayName})${timerNote}: ${url}`
        : `Consulta el catálogo virtual de Droguería El Olam${timerNote}: ${url}`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
      if (preWin) {
        try {
          preWin.opener = null;
          preWin.location.href = waUrl;
        } catch (_) {
          window.open(waUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
      if (timedHours > 0) {
        setStatusMsg(`⏱️ Enlace enviado por WhatsApp con límite de ${timedHours} hora(s).`);
      }
    } catch (err) {
      if (preWin) try { preWin.close(); } catch (_) {}
      setErrorMsg(err?.message || 'No se pudo generar el enlace temporal en Supabase.');
    }
  };

  const handleOpenClientPreview = async () => {
    if (catalogLabs.length > 0 && activeIncludedCount === 0) {
      setErrorMsg('Todos los laboratorios están ocultos para este perfil. Habilita al menos 1 en "Controlar qué ven".');
      return;
    }
    const hrs = Number(activeEffectiveVisibility?.timerHours) || 0;
    const preWin = hrs > 0 ? window.open('', '_blank') : null;
    try {
      const { url } = await prepareFinalShareUrlForCurrentProfile();
      if (preWin) {
        try {
          preWin.opener = null;
          preWin.location.href = url;
        } catch (_) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      if (preWin) try { preWin.close(); } catch (_) {}
      setErrorMsg(err?.message || 'No se pudo abrir la vista cliente.');
    }
  };

  const iframeSrc = activeTelemarketingMember
    ? `/tienda/index.html?tm=${encodeURIComponent(activeTelemarketingMember.id)}&cliente=1`
    : (activeProfileName && savedPhone
      ? `/tienda/index.html?vn=${encodeURIComponent(activeProfileName)}&vp=${encodeURIComponent(sanitizeWhatsAppPhone(savedPhone))}&cliente=1`
      : '/tienda/index.html?cliente=1');

  return (
    <div className="fixed inset-0 z-[9995] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-1 sm:p-3 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-[98vw] h-[96vh] flex flex-col overflow-hidden">

        {/* HEADER EMPRESARIAL */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white px-4 py-2.5 shrink-0 flex items-center justify-between gap-3 border-b border-blue-800/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-emerald-500/20 border border-emerald-400/40 rounded-xl text-emerald-300 shrink-0">
              <ShoppingBag size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
                  Tienda Virtual y Catálogo — Droguería El Olam
                </h2>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  canAdmin
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                }`}>
                  {canAdmin ? <ShieldCheck size={12} /> : <UserCheck size={12} />}
                  {canAdmin ? 'Admin / Supervisor (Edición Habilitada)' : `Vendedor: ${myCanonicalName}`}
                </span>
              </div>
              <p className="text-[11px] text-blue-200 hidden sm:block">
                {canAdmin
                  ? 'Acceso directo a "Administrar" sin contraseña adicional. Configura los teléfonos de todos los vendedores desde Configuración; los enlaces compartidos nunca muestran el botón Administrar.'
                  : 'Comparte tu enlace personalizado del catálogo con tus clientes para recibir pedidos directo en tu WhatsApp asignado.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
            {canAdmin && activePanel !== 'catalog' && (
              <button
                type="button"
                onClick={() => setActivePanel('catalog')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border bg-white text-blue-950 border-white shadow-sm hover:bg-blue-50"
                title="Regresar a la vista del Catálogo"
              >
                <ArrowLeft size={14} />
                <span>Catálogo</span>
              </button>
            )}

            {canAdmin && (
              <button
                type="button"
                onClick={() => {
                  const next = activePanel === 'orders' ? 'catalog' : 'orders';
                  setActivePanel(next);
                  if (next === 'orders') loadOrdersHistory();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border shadow-sm ${
                  activePanel === 'orders'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                }`}
                title="Historial de todos los pedidos generados desde cualquier dispositivo (guardados en Supabase)"
              >
                <ClipboardList size={15} className={activePanel === 'orders' ? 'text-slate-950' : 'text-amber-300'} />
                <span className="hidden sm:inline">Historial Pedidos</span>
                <span className="sm:hidden">Pedidos</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  activePanel === 'orders' ? 'bg-slate-950 text-emerald-300' : 'bg-amber-400 text-slate-950'
                }`}>
                  {ordersStats.totalOrders}
                </span>
              </button>
            )}

            {canAdmin && (
              <button
                type="button"
                onClick={() => {
                  const next = activePanel === 'logs' ? 'catalog' : 'logs';
                  setActivePanel(next);
                  if (next === 'logs') loadViewLogs();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border shadow-sm ${
                  activePanel === 'logs'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                }`}
                title="Ver log y contador de personas que visualizan la tienda virtual"
              >
                <Eye size={15} className={activePanel === 'logs' ? 'text-slate-950' : 'text-emerald-300'} />
                <span className="hidden sm:inline">Log Visitas</span>
                <span className="sm:hidden">Visitas</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  activePanel === 'logs' ? 'bg-slate-950 text-amber-300' : 'bg-emerald-500 text-slate-950'
                }`}>
                  {analytics.clientViews}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-white transition-all cursor-pointer shrink-0"
              title="Cerrar Tienda Virtual"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* BARRA DE CONFIGURACIÓN DE WHATSAPP DEL VENDEDOR Y ENLACE COMPARTIBLE */}
        <div className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 px-3 sm:px-4 py-2.5 shrink-0">
          <form onSubmit={handleSavePhone} className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              {canAdmin && (
                <div className="flex items-center gap-1.5">
                  <Users size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <select
                    value={selectedVendorName}
                    onChange={(e) => setSelectedVendorName(e.target.value)}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 max-w-[260px]"
                    title="Seleccionar vendedor o Ejecutiva de Telemarketing para configurar su WhatsApp o copiar su enlace"
                  >
                    <option value="">Catálogo General (WhatsApp principal)</option>
                    {telemarketingTeam.length > 0 && (
                      <optgroup label="🎧 Equipo de Telemarketing">
                        {telemarketingTeam.map((tm) => (
                          <option key={`tm:${tm.id}`} value={`tm:${tm.id}`}>
                            {tm.name} — Telemarketing {tm.phone ? `(+${tm.phone})` : '(Sin WhatsApp)'}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="🚚 Vendedores de Ruta">
                      {availableVendors.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} {getVendorWhatsAppPhone(v.name, availableVendors) ? `(+${getVendorWhatsAppPhone(v.name, availableVendors)})` : '(Sin WhatsApp)'}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              )}

              {activeProfileName && canAdmin && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                    <Phone size={13} className="text-emerald-600" />
                    <span>WhatsApp de {activeProfileDisplayName}:</span>
                  </label>
                  <input
                    type="text"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="502XXXXXXXX"
                    className="w-36 sm:w-44 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  >
                    <Save size={13} />
                    <span>Guardar</span>
                  </button>
                </div>
              )}

              {activeProfileName && !canAdmin && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200">
                    <Phone size={13} className={savedPhone ? 'text-emerald-600' : 'text-amber-500'} />
                    {savedPhone ? (
                      <span>Mi WhatsApp asignado: <strong className="text-emerald-700 dark:text-emerald-400">+{savedPhone}</strong></span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400">WhatsApp pendiente de asignar por Administración</span>
                    )}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border ${
                    activeEffectiveVisibility.timerHours > 0
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                  }`}>
                    <Clock size={13} />
                    <span>
                      {activeEffectiveVisibility.timerHours > 0
                        ? `Tus enlaces duran ${activeEffectiveVisibility.timerHours}h`
                        : 'Enlaces Ilimitados'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      loadShareLinks();
                      setShowVendorLinksModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 text-xs font-bold cursor-pointer transition-all shadow-xs"
                    title="Ver tus enlaces compartidos, tiempo restante y pedir autorización de más tiempo"
                  >
                    <Hourglass size={13} />
                    <span>Mis Enlaces ({myVendorShareLinks.length})</span>
                  </button>
                </div>
              )}
            </div>

            {/* ACCIONES DE COMPARTIR LINK PÚBLICO (CONTROLES ADMIN MOVIDOS A APARTADO ADMINISTRAR) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {!canAdmin && (
                <button
                  type="button"
                  disabled={mintingShareLink}
                  onClick={() => handleCopyShareLink()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  title="Copiar enlace público del catálogo para enviar a clientes (sin botón de administrador)"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>
                    {mintingShareLink
                      ? 'Generando...'
                      : copied
                        ? 'Copiado'
                        : (activeProfileName ? 'Copiar mi link' : 'Copiar link general')}
                    {!mintingShareLink && !copied && activeEffectiveVisibility.timerHours > 0
                      ? ` (${activeEffectiveVisibility.timerHours}h)`
                      : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={mintingShareLink}
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                title="Compartir enlace del catálogo por WhatsApp"
              >
                <Share2 size={13} />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                disabled={mintingShareLink}
                onClick={handleOpenClientPreview}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 disabled:opacity-60 text-slate-700 dark:text-slate-100 border border-slate-300 dark:border-slate-600 text-xs font-semibold transition-all cursor-pointer"
                title="Abrir vista exacta del cliente en nueva pestaña (sin botón de administrador)"
              >
                <ExternalLink size={13} />
                <span className="hidden sm:inline">Vista Cliente</span>
              </button>
            </div>
          </form>

          {lastTimedShareUrl && (
            <div className="mt-1.5 flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700 rounded-lg px-2.5 py-1.5">
              <Clock size={13} className="text-indigo-700 dark:text-indigo-300 shrink-0" />
              <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-200 shrink-0">Último link temporal:</span>
              <input
                type="text"
                readOnly
                value={lastTimedShareUrl}
                onClick={(e) => e.target.select()}
                className="flex-1 min-w-0 text-[11px] font-mono bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 rounded px-2 py-0.5 text-slate-700 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  try { navigator.clipboard.writeText(lastTimedShareUrl); } catch (_) {}
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
              >
                Copiar
              </button>
            </div>
          )}

          {(statusMsg || errorMsg) && (
            <div className={`mt-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${
              errorMsg
                ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}>
              {errorMsg || statusMsg}
            </div>
          )}
        </div>

        {/* PANEL DE HISTORIAL DE PEDIDOS DE TODOS LOS DISPOSITIVOS (SOLO ADMIN / SUPERVISOR) */}
        {canAdmin && activePanel === 'orders' ? (
          <div className="flex-1 bg-slate-50 dark:bg-slate-950 overflow-y-auto p-3 sm:p-5 space-y-4">
            {/* Encabezado */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <ClipboardList size={20} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Historial de Pedidos de la Tienda Virtual (Base de Datos)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Todos los pedidos generados desde cualquier celular, tablet o computadora se almacenan automáticamente en Supabase para consulta y control.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs"
                  title="Sincronizado en Supabase: al superar este límite, el mensaje de WhatsApp incluye separadores internos por lote sin alterar la estructura y aquí se copian los bloques exactos para MiNegocio"
                >
                  <Layers size={13} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="font-bold text-indigo-950 dark:text-indigo-200 whitespace-nowrap">Máx. líneas/lote (WA y MiNegocio):</span>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={batchMaxLines}
                    onChange={(e) => updateBatchMaxLines(e.target.value)}
                    className="w-14 px-1.5 py-0.5 text-center font-black rounded-md border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  {[25, 50, 80, 85, 90].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateBatchMaxLines(preset)}
                      title={preset === 25 ? '25 líneas: ideal para URLs cortas en móviles antiguos (<2,000 caracteres)' : `Máximo ${preset} líneas totales por lote`}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-black cursor-pointer transition-colors ${
                        batchMaxLines === preset
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowRawBatchModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  title="Pegar cualquier pedido largo recibido por WhatsApp y dividirlo en lotes para MiNegocio"
                >
                  <Scissors size={13} />
                  <span>Dividir texto WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={loadOrdersHistory}
                  disabled={loadingOrders}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <RefreshCw size={13} className={loadingOrders ? 'animate-spin' : ''} />
                  <span>Actualizar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fname = exportTiendaOrdersToExcel(filteredOrders);
                    setStatusMsg(`Excel de pedidos descargado: ${fname}`);
                    setTimeout(() => setStatusMsg(''), 4000);
                  }}
                  disabled={filteredOrders.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Download size={13} />
                  <span>Exportar Excel (2 hojas)</span>
                </button>
              </div>
            </div>

            {/* Tarjetas KPI de Pedidos */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Total Pedidos</div>
                <div className="text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">{ordersStats.totalOrders.toLocaleString('es-GT')}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {ordersStats.clientLinkOrders} por link cliente • {ordersStats.internalOrders} internos
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Monto Acumulado</div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  Q{ordersStats.totalAmount.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Este mes: <strong>Q{ordersStats.monthAmount.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Pedidos Hoy</div>
                <div className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{ordersStats.todayOrders}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Monto hoy: <strong>Q{ordersStats.todayAmount.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Estado de Atención</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{ordersStats.pendingCount}</span>
                  <span className="text-xs font-bold text-slate-400">pend.</span>
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 ml-1">{ordersStats.attendedCount}</span>
                  <span className="text-xs font-bold text-slate-400">atend.</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Anulados: <strong>{ordersStats.cancelledCount}</strong>
                </div>
              </div>
            </div>

            {/* Desglose por Vendedor */}
            {ordersStats.bySeller.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs font-black uppercase text-slate-600 dark:text-slate-300 mb-2.5 flex items-center justify-between">
                  <span>Pedidos por Vendedor / Enlace (clic para filtrar)</span>
                  {orderSellerFilter && (
                    <button
                      type="button"
                      onClick={() => setOrderSellerFilter('')}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Quitar filtro ({orderSellerFilter})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {ordersStats.bySeller.map((s) => {
                    const active = orderSellerFilter === s.sellerName;
                    return (
                      <button
                        key={s.sellerName}
                        type="button"
                        onClick={() => setOrderSellerFilter(active ? '' : s.sellerName)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        <span>{s.sellerName}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                          active ? 'bg-white text-emerald-700' : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        }`}>
                          {s.count} ped.
                        </span>
                        <span className="text-[10px] opacity-85">
                          Q{s.amount.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Barra de Filtros de Pedidos */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {[
                  { id: 'all', label: `Todos (${ordersList.length})` },
                  { id: 'Pendiente', label: `Pendientes (${ordersStats.pendingCount})` },
                  { id: 'Atendido', label: `Atendidos (${ordersStats.attendedCount})` },
                  { id: 'Anulado', label: `Anulados (${ordersStats.cancelledCount})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      orderStatusFilter === tab.id
                        ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={orderSourceFilter}
                onChange={(e) => setOrderSourceFilter(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              >
                <option value="all">Todos los orígenes</option>
                <option value="cliente_link">Solo Clientes (Link)</option>
                <option value="app_interna">Solo App Interna</option>
              </select>

              <input
                type="date"
                value={orderDateFilter}
                onChange={(e) => setOrderDateFilter(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />

              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Buscar cliente, No. pedido, vendedor o producto..."
                className="flex-1 min-w-[200px] text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />

              {(orderStatusFilter !== 'all' || orderSourceFilter !== 'all' || orderDateFilter || orderSellerFilter || orderSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderStatusFilter('all');
                    setOrderSourceFilter('all');
                    setOrderSellerFilter('');
                    setOrderDateFilter('');
                    setOrderSearch('');
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {/* Lista de Pedidos con Detalle Expandible */}
            <div className="space-y-2.5">
              {loadingOrders ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 py-12 text-center text-xs font-semibold text-slate-400">
                  Cargando historial de pedidos desde Supabase...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 py-12 text-center text-xs text-slate-400 px-4">
                  <Package size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="font-bold text-slate-500">No hay pedidos registrados con estos filtros.</p>
                  <p className="mt-1">Cada vez que un cliente o vendedor envíe un pedido desde cualquier dispositivo, quedará guardado aquí automáticamente.</p>
                </div>
              ) : (
                filteredOrders.slice(0, 200).map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const batchPlan = splitOrderIntoMiNegocioBatches(order, batchMaxLines, { includeBatchTagInName });
                  const orderBatches = batchPlan.batches || [];
                  const needsBatching = orderBatches.length > 1;
                  const copiedBatchesCount = orderBatches.filter((b) => Boolean(copiedBatchesMap[makeBatchStorageKey(order.id, batchMaxLines, b.batchIndex)])).length;
                  const nextPendingBatch = orderBatches.find((b) => !copiedBatchesMap[makeBatchStorageKey(order.id, batchMaxLines, b.batchIndex)]) || orderBatches[0];
                  const statusBadgeStyle =
                    order.status === 'Atendido'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
                      : order.status === 'Anulado'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300';

                  return (
                    <div
                      key={order.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
                    >
                      <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-[220px] flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
                              {order.orderNumber}
                            </span>
                            <span className="text-sm font-black text-slate-900 dark:text-white">
                              {order.clientName}
                            </span>
                            {order.source === 'cliente_link' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                <Globe size={10} /> Cliente (Link)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                App Interna
                              </span>
                            )}
                            {needsBatching && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                copiedBatchesCount >= orderBatches.length
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                              }`}>
                                <Layers size={10} />
                                {copiedBatchesCount > 0
                                  ? `${copiedBatchesCount}/${orderBatches.length} lotes copiados`
                                  : `${orderBatches.length} lotes MiNegocio (${batchPlan.totalLines} lín.)`}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>📅 <strong>{order.date}</strong> • {order.time}</span>
                            <span>👤 Vendedor: <strong className="text-slate-700 dark:text-slate-200">{order.sellerName}</strong></span>
                            {order.sellerPhone && <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{order.sellerPhone}</span>}
                            <span>📱 {order.device}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap">
                          <div className="text-right mr-1">
                            <div className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-400">
                              Q{Number(order.totalAmount || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500">
                              {order.itemsCount} prod. ({order.totalUnits} unds.)
                            </div>
                          </div>

                          {/* Selector de Estado persistido en Supabase */}
                          <select
                            value={order.status || 'Pendiente'}
                            onChange={async (e) => {
                              const newSt = e.target.value;
                              try {
                                await updateTiendaOrderStatus(order, newSt);
                                setOrdersList((prev) => prev.map((it) => (it.id === order.id ? { ...it, status: newSt } : it)));
                                setStatusMsg(`Pedido ${order.orderNumber} marcado como "${newSt}".`);
                                setTimeout(() => setStatusMsg(''), 3000);
                              } catch (err) {
                                setErrorMsg(err.message || 'No se pudo actualizar el estado.');
                              }
                            }}
                            className={`text-xs font-black px-2.5 py-1.5 rounded-lg border cursor-pointer ${statusBadgeStyle}`}
                            title="Cambiar estado del pedido en la base de datos"
                          >
                            <option value="Pendiente">⏳ Pendiente</option>
                            <option value="Atendido">✅ Atendido</option>
                            <option value="Anulado">❌ Anulado</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition-all cursor-pointer"
                          >
                            <span>Detalle</span>
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </div>
                      </div>

                      {/* Detalle expandible de productos del pedido */}
                      {isExpanded && (
                        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 sm:p-4 space-y-3">
                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-black uppercase">
                                  <th className="py-2 px-2.5 text-center">#</th>
                                  {needsBatching && <th className="py-2 px-2 text-center">Lote</th>}
                                  <th className="py-2 px-3">Clave</th>
                                  <th className="py-2 px-3">Producto</th>
                                  <th className="py-2 px-3 text-right">Cant.</th>
                                  <th className="py-2 px-3 text-right">Precio Unit.</th>
                                  <th className="py-2 px-3 text-right">Subtotal</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {(order.items || []).map((it, iIdx) => {
                                  const itemBatchNum = Math.floor(iIdx / Math.max(1, batchPlan.maxItemsPerBatch)) + 1;
                                  return (
                                  <tr key={`${order.id}_it_${iIdx}`}>
                                    <td className="py-1.5 px-2.5 text-center text-[11px] font-bold text-slate-400">{iIdx + 1}</td>
                                    {needsBatching && (
                                      <td className="py-1.5 px-2 text-center">
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                          itemBatchNum % 2 === 1
                                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                                            : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                                        }`}>
                                          L{itemBatchNum}
                                        </span>
                                      </td>
                                    )}
                                    <td className="py-1.5 px-3 font-mono font-bold text-slate-600 dark:text-slate-400">{it.code}</td>
                                    <td className="py-1.5 px-3 font-semibold text-slate-800 dark:text-slate-200">{it.name || it.rawDesc}</td>
                                    <td className="py-1.5 px-3 text-right font-black text-blue-700 dark:text-blue-400">{it.qty}</td>
                                    <td className="py-1.5 px-3 text-right text-slate-600 dark:text-slate-400">Q{Number(it.unitPrice || 0).toFixed(2)}</td>
                                    <td className="py-1.5 px-3 text-right font-bold text-slate-900 dark:text-white">Q{Number(it.subtotal || 0).toFixed(2)}</td>
                                  </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Panel de Copiado por Lotes para MiNegocio cuando supera el límite configurado */}
                          {needsBatching && (
                            <div className="bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-3.5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                                    <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                                    <span>
                                      Pedido largo ({batchPlan.totalItems} productos / {batchPlan.totalLines} líneas) — Dividido en {orderBatches.length} lotes seguros para MiNegocio (máx. {batchMaxLines} líneas)
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-semibold text-indigo-800/80 dark:text-indigo-300 mt-0.5 flex flex-wrap items-center gap-3">
                                    <span>Progreso: <strong>{copiedBatchesCount} de {orderBatches.length}</strong> lotes copiados</span>
                                    <span>• Verificado: <strong>{orderBatches.reduce((s, b) => s + b.itemsCount, 0)}/{batchPlan.totalItems}</strong> productos cubiertos sin pérdidas</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                  {nextPendingBatch && copiedBatchesCount < orderBatches.length && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await copyTextReliable(nextPendingBatch.text);
                                        if (ok) {
                                          markBatchAsCopied(order.id, batchMaxLines, nextPendingBatch.batchIndex);
                                          setStatusMsg(`Lote ${nextPendingBatch.batchIndex} de ${orderBatches.length} copiado (${nextPendingBatch.itemsCount} prod., ${nextPendingBatch.lineCount} líneas). Pega en MiNegocio.`);
                                          setTimeout(() => setStatusMsg(''), 4000);
                                        }
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-sm cursor-pointer"
                                    >
                                      <Copy size={12} />
                                      <span>Copiar siguiente (Lote {nextPendingBatch.batchIndex})</span>
                                    </button>
                                  )}
                                  {copiedBatchesCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => clearCopiedBatchesForScope(order.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold hover:bg-slate-100 cursor-pointer"
                                    >
                                      <RotateCcw size={11} />
                                      <span>Reiniciar marcas</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={includeBatchTagInName}
                                  onChange={(e) => setIncludeBatchTagInName(e.target.checked)}
                                  className="rounded border-indigo-400"
                                />
                                <span>Agregar etiqueta &quot;(Lote X/Y)&quot; al nombre del cliente en cada lote</span>
                              </label>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {orderBatches.map((batch) => {
                                  const copiedMeta = copiedBatchesMap[makeBatchStorageKey(order.id, batchMaxLines, batch.batchIndex)];
                                  const isCopied = Boolean(copiedMeta);
                                  return (
                                    <div
                                      key={`${order.id}_b_${batch.batchIndex}`}
                                      className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
                                        isCopied
                                          ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                          : 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-800'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div>
                                          <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                                            <span>Lote {batch.batchIndex} de {batch.totalBatches}</span>
                                            {isCopied && (
                                              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                                                ✅ {copiedMeta.timeLabel || 'Copiado'}
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold mt-0.5">
                                            Prod. {batch.startItemNumber}–{batch.endItemNumber} ({batch.itemsCount} ítems • {batch.lineCount} lín.)
                                          </div>
                                        </div>
                                        <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                          Q{Number(batch.subtotal || 0).toFixed(2)}
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const ok = await copyTextReliable(batch.text);
                                          if (ok) {
                                            markBatchAsCopied(order.id, batchMaxLines, batch.batchIndex);
                                            setStatusMsg(`Lote ${batch.batchIndex}/${batch.totalBatches} (${order.orderNumber}) copiado: productos ${batch.startItemNumber} al ${batch.endItemNumber} (${batch.lineCount} líneas).`);
                                            setTimeout(() => setStatusMsg(''), 4000);
                                          }
                                        }}
                                        className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-colors ${
                                          isCopied
                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                        }`}
                                      >
                                        {isCopied ? <Check size={13} /> : <Copy size={13} />}
                                        <span>{isCopied ? `Volver a copiar Lote ${batch.batchIndex}` : `Copiar Lote ${batch.batchIndex}`}</span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={async () => {
                                  const exactFormat = `Nombre: ${cleanForMiNegocioText(order.clientName)}\n\n${(order.items || []).map((it) => `*${it.qty} -> ${cleanForMiNegocioText(it.rawDesc || it.name)} :${String(it.code || '').replace(/\*+/g, '').trim()}`).join('\n')}\n\nTotal estimado: Q${Number(order.totalAmount || 0).toFixed(2)}`;
                                  await copyTextReliable(exactFormat);
                                  setStatusMsg(`Pedido ${order.orderNumber} completo copiado para MiNegocio (${batchPlan.totalLines} líneas).`);
                                  setTimeout(() => setStatusMsg(''), 3000);
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                  needsBatching
                                    ? 'bg-slate-600 hover:bg-slate-700 text-white'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                }`}
                              >
                                <Copy size={12} />
                                <span>{needsBatching ? `Copiar completo (${batchPlan.totalLines} lín.)` : `Copiar Pedido (${batchPlan.totalLines} lín.)`}</span>
                              </button>

                              {order.sellerPhone && (
                                <a
                                  href={`https://api.whatsapp.com/send?phone=${encodeURIComponent(order.sellerPhone)}&text=${encodeURIComponent(
                                    `Nombre: ${cleanForMiNegocioText(order.clientName)}\n\n${(order.items || []).map((it) => `*${it.qty} -> ${cleanForMiNegocioText(it.rawDesc || it.name)} :${String(it.code || '').replace(/\*+/g, '').trim()}`).join('\n')}\n\nTotal estimado: Q${Number(order.totalAmount || 0).toFixed(2)}`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                >
                                  <MessageCircle size={12} />
                                  <span>Abrir en WhatsApp</span>
                                </a>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`¿Eliminar permanentemente el pedido ${order.orderNumber} de "${order.clientName}"?`)) return;
                                try {
                                  await deleteTiendaOrder(order);
                                  setOrdersList((prev) => prev.filter((it) => it.id !== order.id));
                                  setStatusMsg(`Pedido ${order.orderNumber} eliminado del historial.`);
                                  setTimeout(() => setStatusMsg(''), 3000);
                                } catch (err) {
                                  setErrorMsg(err.message || 'No se pudo eliminar el pedido.');
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white text-xs font-bold transition-all cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>Eliminar</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : canAdmin && activePanel === 'logs' ? (
          /* PANEL DE LOG Y CONTADOR DE VISUALIZACIONES (SOLO ADMIN / SUPERVISOR) */
          <div className="flex-1 bg-slate-50 dark:bg-slate-950 overflow-y-auto p-3 sm:p-5 space-y-4">
            {/* Encabezado del Log */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 size={20} className="text-blue-600 dark:text-blue-400" />
                  <span>Contador y Log de Visualizaciones de la Tienda Virtual</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Registra automáticamente cada persona que abre el enlace de la tienda (clientes externos y accesos internos), sincronizado en Supabase.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={loadViewLogs}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <RefreshCw size={13} className={loadingLogs ? 'animate-spin' : ''} />
                  <span>Actualizar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fname = exportTiendaLogsToExcel(filteredLogs);
                    setStatusMsg(`Excel descargado: ${fname}`);
                    setTimeout(() => setStatusMsg(''), 4000);
                  }}
                  disabled={filteredLogs.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  <Download size={13} />
                  <span>Exportar Excel</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('¿Deseas limpiar y reiniciar a CERO el contador y log de visualizaciones de la tienda?')) return;
                    try {
                      await clearTiendaViewLogs();
                      setViewLogs([]);
                      setStatusMsg('Log y contador de visualizaciones reiniciados a 0.');
                      setTimeout(() => setStatusMsg(''), 4000);
                    } catch (err) {
                      setErrorMsg(err.message || 'No se pudo limpiar el log.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                  title="Reiniciar el contador y vaciar registros de prueba"
                >
                  <Trash2 size={13} />
                  <span>Reiniciar Log</span>
                </button>
              </div>
            </div>

            {/* Tarjetas KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Visitas de Clientes (Link)</div>
                <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{analytics.clientViews.toLocaleString('es-GT')}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Total con internas: <strong>{analytics.totalViews.toLocaleString('es-GT')}</strong> ({analytics.internalViews} internas)
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Personas Únicas</div>
                <div className="text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">{analytics.uniqueClientVisitors.toLocaleString('es-GT')}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Total dispositivos únicos: <strong>{analytics.uniqueVisitors.toLocaleString('es-GT')}</strong>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Visualizaciones Hoy</div>
                <div className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{analytics.todayClientViews.toLocaleString('es-GT')}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Total hoy: <strong>{analytics.todayViews}</strong> ({analytics.todayUnique} personas)
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Este Mes & Dispositivos</div>
                <div className="text-3xl font-black text-amber-600 dark:text-amber-400 mt-1">{analytics.monthClientViews.toLocaleString('es-GT')}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5"><Smartphone size={11} /> {analytics.mobileViews}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5"><Monitor size={11} /> {analytics.desktopViews}</span>
                </div>
              </div>
            </div>

            {/* Desglose por Vendedor / Enlace */}
            {analytics.bySeller.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs font-black uppercase text-slate-600 dark:text-slate-300 mb-2.5 flex items-center justify-between">
                  <span>Visualizaciones por Vendedor / Enlace (clic para filtrar)</span>
                  {logSellerFilter && (
                    <button
                      type="button"
                      onClick={() => setLogSellerFilter('')}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Quitar filtro ({logSellerFilter})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {analytics.bySeller.map((item) => {
                    const active = logSellerFilter === item.sellerName;
                    return (
                      <button
                        key={item.sellerName}
                        type="button"
                        onClick={() => setLogSellerFilter(active ? '' : item.sellerName)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                          active
                            ? 'bg-blue-600 text-white border-blue-500 shadow'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        <span>{item.sellerName}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                          active ? 'bg-white text-blue-700' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {item.clients} clientes
                        </span>
                        <span className="text-[10px] opacity-75">({item.total} total)</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Filtros del Log */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {[
                  { id: 'all', label: `Todos (${viewLogs.length})` },
                  { id: 'cliente_link', label: `Clientes Link (${analytics.clientViews})` },
                  { id: 'app_interna', label: `App Interna (${analytics.internalViews})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLogSourceFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      logSourceFilter === tab.id
                        ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <input
                type="date"
                value={logDateFilter}
                onChange={(e) => setLogDateFilter(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />

              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Buscar vendedor, dispositivo, visitante..."
                className="flex-1 min-w-[180px] text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />

              {(logDateFilter || logSearch || logSellerFilter || logSourceFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setLogSourceFilter('all');
                    setLogSellerFilter('');
                    setLogDateFilter('');
                    setLogSearch('');
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {/* Tabla Cronológica de Visualizaciones */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 uppercase text-[10px] font-black tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Fecha y Hora</th>
                      <th className="py-2.5 px-3">Origen</th>
                      <th className="py-2.5 px-3">Vendedor / Enlace</th>
                      <th className="py-2.5 px-3">Dispositivo</th>
                      <th className="py-2.5 px-3">Referencia</th>
                      <th className="py-2.5 px-3">Visitante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {loadingLogs ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400 font-semibold">
                          Cargando log de visualizaciones desde Supabase...
                        </td>
                      </tr>
                    ) : filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Aún no hay visualizaciones registradas con estos filtros. Cada vez que alguien abra la tienda aparecerá aquí.
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.slice(0, 300).map((log, idx) => (
                        <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2 px-3 font-bold text-slate-400">{idx + 1}</td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <div className="font-bold text-slate-800 dark:text-slate-100">{log.date}</div>
                            <div className="text-[11px] text-slate-500">{log.time}</div>
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {log.source === 'cliente_link' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/60">
                                <Globe size={11} /> Cliente (Link)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                App Interna
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">
                            <div>{log.sellerName}</div>
                            {log.sellerPhone && (
                              <div className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">+{log.sellerPhone}</div>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <div className="font-semibold text-slate-700 dark:text-slate-300">{log.device}</div>
                            <div className="text-[10px] text-slate-400">{log.deviceType}</div>
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{log.referrer}</td>
                          <td className="py-2 px-3 font-mono text-[10px] text-slate-400">{String(log.visitorId || '').slice(0, 14)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {filteredLogs.length > 300 && (
                <div className="p-2.5 text-center text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800">
                  Mostrando las 300 visualizaciones más recientes de {filteredLogs.length.toLocaleString('es-GT')}. Usa "Exportar Excel" para descargar el historial completo.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* IFRAME DEL CATÁLOGO VIRTUAL */
          <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative min-h-0">
            <iframe
              ref={iframeRef}
              src={iframeSrc}
              title="Tienda Virtual y Catálogo Droguería El Olam"
              className="w-full h-full border-0"
              onLoad={() => {
                setIframeReady(true);
                sendAuthContextToIframe();
              }}
            />
          </div>
        )}

        {/* SUB-MODAL EXCLUSIVO ADMIN / SUPERVISOR: CONTROL DE VISIBILIDAD POR VENDEDOR */}
        {canAdmin && showShareFilterModal && (
          <div
            className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3"
            onClick={(e) => { if (e.target === e.currentTarget) setShowShareFilterModal(false); }}
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-900 to-blue-900 text-white px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck size={18} className="text-amber-300 shrink-0" />
                  <h3 className="text-sm sm:text-base font-black truncate">
                    Control de Visibilidad de Tiendas (Solo Admin / Supervisor)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShareFilterModal(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* PESTAÑAS DEL CONTROL DE VISIBILIDAD: PRECIOS VS LABORATORIOS VS TEMPORIZADOR */}
              <div className="px-4 pt-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setVisibilityModalTab('prices')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-t-lg border-b-2 transition-all cursor-pointer shrink-0 ${
                    visibilityModalTab === 'prices'
                      ? 'border-indigo-700 text-indigo-800 dark:text-indigo-300 bg-white dark:bg-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  <DollarSign size={14} />
                  <span>Precios por Vendedor</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    pricesSummaryStats.hiddenCount > 0 || pricesSummaryStats.globalHidden
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {pricesButtonBadgeText}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityModalTab('labs')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-t-lg border-b-2 transition-all cursor-pointer shrink-0 ${
                    visibilityModalTab === 'labs'
                      ? 'border-indigo-700 text-indigo-800 dark:text-indigo-300 bg-white dark:bg-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  <Filter size={14} />
                  <span>Laboratorios y Códigos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loadShareLinks();
                    setVisibilityModalTab('timer');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-t-lg border-b-2 transition-all cursor-pointer shrink-0 ${
                    visibilityModalTab === 'timer'
                      ? 'border-amber-600 text-amber-900 dark:text-amber-300 bg-white dark:bg-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  <Clock size={14} />
                  <span>Temporizador y Quemado</span>
                  {(timerSummaryStats.pendingRequestsCount > 0 || timerSummaryStats.timedVendorsCount > 0 || timerSummaryStats.globalHours > 0) && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      timerSummaryStats.pendingRequestsCount > 0
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-indigo-100 text-indigo-900'
                    }`}>
                      {timerSummaryStats.pendingRequestsCount > 0
                        ? `${timerSummaryStats.pendingRequestsCount} sol.`
                        : `${timerSummaryStats.timedVendorsCount} act.`}
                    </span>
                  )}
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1 space-y-3">
                {visibilityModalTab === 'prices' ? (
                  <>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Elige qué vendedores, ejecutivas de Telemarketing o el Catálogo General pueden <strong>mostrar precios</strong> en sus tiendas y enlaces. <strong>Cada cambio se guarda automáticamente en Supabase al hacer clic</strong> y aplica aunque el enlace sea previo.
                    </p>

                    {(savingVisibility || priceAutoSaveFeedback) && (
                      <div className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                        priceAutoSaveFeedback.startsWith('Error:')
                          ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                          : savingVisibility
                            ? 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      }`}>
                        {savingVisibility ? '⏳ Guardando regla de precios en Supabase...' : `✓ ${priceAutoSaveFeedback}`}
                      </div>
                    )}

                    {/* BOTONES RÁPIDOS DE 1 CLIC PARA TODOS */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Acciones rápidas para todos:
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={savingVisibility}
                          onClick={() => handleSetAllPricesVisibility(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white shadow-sm cursor-pointer"
                        >
                          <EyeOff size={13} />
                          <span>Ocultar precios a TODOS (nadie ve)</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingVisibility}
                          onClick={() => handleSetAllPricesVisibility(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white shadow-sm cursor-pointer"
                        >
                          <Eye size={13} />
                          <span>Mostrar precios a TODOS</span>
                        </button>
                      </div>
                    </div>

                    {/* CATÁLOGO GENERAL */}
                    <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <div className="text-xs font-black text-indigo-950 dark:text-indigo-200">
                          🌐 Catálogo General (enlace sin vendedor asignado)
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          {visibilityConfig.global?.hidePrices
                            ? 'Precios ocultos por defecto — los clientes envían pedido para cotización.'
                            : 'Precios visibles por defecto en el catálogo general.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={savingVisibility}
                        onClick={() => handleToggleGlobalCatalogPriceVisibility(!visibilityConfig.global?.hidePrices)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all border disabled:opacity-60 ${
                          visibilityConfig.global?.hidePrices
                            ? 'bg-rose-100 hover:bg-rose-200 text-rose-900 border-rose-300'
                            : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                        }`}
                      >
                        {visibilityConfig.global?.hidePrices ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{visibilityConfig.global?.hidePrices ? 'Precios Ocultos' : 'Precios Visibles'}</span>
                      </button>
                    </div>

                    {/* LISTA INDIVIDUAL DE VENDEDORES */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                          Control individual ({pricesSummaryStats.visibleCount} visibles · {pricesSummaryStats.hiddenCount} ocultos)
                        </span>
                        <span className="text-[11px] text-slate-500">Auto-guarda en Supabase al hacer clic</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-1">
                        {availableVendors.map((v) => {
                          const resolved = resolveVisibilityForVendor(visibilityConfig, v.name);
                          const isHidden = Boolean(resolved.hidePrices);
                          return (
                            <div
                              key={v.name}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${
                                isHidden
                                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
                                  : 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate" title={v.name}>
                                  {v.name}
                                </div>
                                <div className={`text-[10px] font-bold ${isHidden ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                                  {isHidden ? 'Solo pedidos / cotización' : 'Ve y muestra precios'}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={savingVisibility}
                                onClick={() => handleToggleSingleVendorPriceVisibility(v.name, isHidden)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer shrink-0 transition-all shadow-sm disabled:opacity-60 ${
                                  isHidden
                                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                                title={isHidden ? `Clic para MOSTRAR precios a ${v.name}` : `Clic para OCULTAR precios a ${v.name}`}
                              >
                                {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                                <span>{isHidden ? 'Ocultos' : 'Visibles'}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* EQUIPO DE TELEMARKETING (PRECIOS INDIVIDUALES) */}
                    {telemarketingTeam.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                            <Headset size={13} />
                            <span>Equipo de Telemarketing ({telemarketingTeam.length})</span>
                          </span>
                          <span className="text-[11px] text-slate-500">Se aplica en tiempo real en sus enlaces</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                          {telemarketingTeam.map((tm) => {
                            const resolved = resolveVisibilityForVendor(visibilityConfig, { id: tm.id, name: tm.name });
                            const isHidden = Boolean(resolved.hidePrices);
                            return (
                              <div
                                key={tm.id}
                                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${
                                  isHidden
                                    ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
                                    : 'bg-cyan-50/60 dark:bg-cyan-950/25 border-cyan-200 dark:border-cyan-800/70'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate" title={tm.name}>
                                    {tm.name}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    Ejecutiva de Telemarketing · {isHidden ? 'Solo cotización' : 'Precios visibles'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={savingVisibility}
                                  onClick={() => handleToggleTelemarketingPriceVisibility(tm, isHidden)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer shrink-0 transition-all shadow-sm disabled:opacity-50 ${
                                    isHidden
                                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  }`}
                                >
                                  {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                                  <span>{isHidden ? 'Ocultos' : 'Visibles'}</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : visibilityModalTab === 'timer' ? (
                  <>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Marca los vendedores a quienes deseas aplicarles <strong>temporizador</strong> (usa <strong>Seleccionar todo</strong> / <strong>Deseleccionar</strong> o selecciona individualmente) e incrementa o reduce las horas con <strong>- / +</strong>, o déjalos como <strong>Ilimitado</strong>. El conteo inicia cuando el cliente abre el enlace y al vencer se quema automáticamente.
                    </p>

                    {(savingVisibility || priceAutoSaveFeedback) && (
                      <div className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                        priceAutoSaveFeedback.startsWith('Error:')
                          ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                          : savingVisibility
                            ? 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      }`}>
                        {savingVisibility ? '⏳ Guardando configuración en Supabase...' : `✓ ${priceAutoSaveFeedback}`}
                      </div>
                    )}

                    {/* SELECCIÓN MÚLTIPLE Y APLICACIÓN MASIVA (- / + HORAS) SOLO ADMIN / SUPERVISOR */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleSelectAllTimerTargets}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300 cursor-pointer dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700"
                          >
                            <CheckSquare size={12} />
                            <span>Seleccionar todo</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleDeselectAllTimerTargets}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer dark:bg-slate-900 dark:text-slate-200 dark:border-slate-600"
                          >
                            <Square size={12} />
                            <span>Deseleccionar</span>
                          </button>
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            ({selectedTimerVendorKeys.length} de {timerSelectableItems.length} marcados)
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setBulkTimerHours((p) => stepHoursValue(p, -1))}
                              className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-black cursor-pointer"
                              title="Disminuir horas"
                            >
                              <Minus size={12} />
                            </button>
                            <input
                              type="number"
                              min="0.5"
                              max="720"
                              step="0.5"
                              value={bulkTimerHours}
                              onChange={(e) => setBulkTimerHours(e.target.value)}
                              className="w-12 py-1 text-center text-xs font-black bg-transparent text-slate-900 dark:text-white focus:outline-none"
                            />
                            <span className="pr-1.5 text-[11px] font-bold text-slate-500">h</span>
                            <button
                              type="button"
                              onClick={() => setBulkTimerHours((p) => stepHoursValue(p, 1))}
                              className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-black cursor-pointer border-l border-slate-200 dark:border-slate-700"
                              title="Incrementar horas"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={savingVisibility || selectedTimerVendorKeys.length === 0 || !(Number(bulkTimerHours) > 0)}
                            onClick={() => handleApplyTimerToSelected('hours', Number(bulkTimerHours))}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-slate-950 cursor-pointer"
                          >
                            ⏱️ Aplicar a seleccionados
                          </button>

                          <button
                            type="button"
                            disabled={savingVisibility || selectedTimerVendorKeys.length === 0}
                            onClick={() => handleApplyTimerToSelected('unlimited', 0)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white cursor-pointer"
                          >
                            ∞ Hacer Ilimitados
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* REGLA GENERAL (CATÁLOGO GENERAL) */}
                    <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-indigo-950 dark:text-indigo-200">
                          🌐 Catálogo General (y Regla General por defecto)
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          {visibilityConfig.global?.timerMode === 'hours' && visibilityConfig.global?.timerHours > 0
                            ? `Expira a las ${visibilityConfig.global.timerHours} hora(s) desde que el cliente lo abre.`
                            : 'Ilimitado por defecto (no se quema salvo regla individual).'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingVisibility}
                          onClick={() => handleSetGlobalTimer('unlimited', 0)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer ${
                            visibilityConfig.global?.timerMode !== 'hours'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300'
                          }`}
                        >
                          ∞ Ilimitado
                        </button>
                        <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setGlobalTimerDraftHours((p) => stepHoursValue(p, -1))}
                            className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Menos horas"
                          >
                            <Minus size={11} />
                          </button>
                          <input
                            type="number"
                            min="0.5"
                            max="720"
                            step="0.5"
                            value={globalTimerDraftHours}
                            onChange={(e) => setGlobalTimerDraftHours(e.target.value)}
                            className="w-11 py-0.5 text-center text-[11px] font-black bg-transparent text-slate-900 dark:text-white focus:outline-none"
                          />
                          <span className="pr-1 text-[10px] font-bold text-slate-500">h</span>
                          <button
                            type="button"
                            onClick={() => setGlobalTimerDraftHours((p) => stepHoursValue(p, 1))}
                            className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-l border-slate-200 dark:border-slate-700"
                            title="Más horas"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={savingVisibility || !(Number(globalTimerDraftHours) > 0)}
                          onClick={() => handleSetGlobalTimer('hours', Number(globalTimerDraftHours))}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white cursor-pointer"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>

                    {/* CONFIGURACIÓN INDIVIDUAL POR VENDEDOR */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                          Temporizador por Vendedor y Telemarketing ({availableVendors.length + telemarketingTeam.length})
                        </span>
                        <span className="text-[11px] text-slate-500">Usa - / + y presiona Aplicar para subir a Supabase</span>
                      </div>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto p-1">
                        {availableVendors.map((v) => {
                          const vKey = getCanonicalPhoneKey(v.name);
                          const selectKey = `v:${vKey}`;
                          const isChecked = selectedTimerVendorKeys.includes(selectKey);
                          const resolved = resolveVisibilityForVendor(visibilityConfig, v.name);
                          const isTimed = resolved.timerHours > 0;
                          const customVal = customHoursByVendor[vKey] ?? (isTimed ? String(resolved.timerHours) : '2');
                          return (
                            <div
                              key={v.name}
                              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                                isTimed
                                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                                  : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              <label className="flex items-center gap-2.5 min-w-0 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectTimerTarget(selectKey)}
                                  className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 dark:text-white">{v.name}</div>
                                  <div className={`text-[10px] font-bold ${isTimed ? 'text-amber-800 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-400'}`}>
                                    {isTimed
                                      ? `⏱️ Link dura ${resolved.timerHours} hora(s) al abrir y se quema`
                                      : '∞ Link ilimitado (no caduca)'}
                                  </div>
                                </div>
                              </label>
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  disabled={savingVisibility}
                                  onClick={() => handleSetSingleVendorTimer(v.name, v.name, 'unlimited', 0)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-black border cursor-pointer ${
                                    !isTimed
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300'
                                  }`}
                                >
                                  ∞ Ilimitado
                                </button>
                                <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setCustomHoursByVendor((p) => ({ ...p, [vKey]: stepHoursValue(customVal, -1) }))}
                                    className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="Menos horas"
                                  >
                                    <Minus size={11} />
                                  </button>
                                  <input
                                    type="number"
                                    min="0.5"
                                    max="720"
                                    step="0.5"
                                    value={customVal}
                                    onChange={(e) => setCustomHoursByVendor((p) => ({ ...p, [vKey]: e.target.value }))}
                                    className="w-11 py-0.5 text-center text-[11px] font-black bg-transparent text-slate-800 dark:text-white focus:outline-none"
                                  />
                                  <span className="pr-1 text-[10px] font-bold text-slate-500">h</span>
                                  <button
                                    type="button"
                                    onClick={() => setCustomHoursByVendor((p) => ({ ...p, [vKey]: stepHoursValue(customVal, 1) }))}
                                    className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-l border-slate-200 dark:border-slate-700"
                                    title="Más horas"
                                  >
                                    <Plus size={11} />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  disabled={savingVisibility || !(Number(customVal) > 0)}
                                  onClick={() => handleSetSingleVendorTimer(v.name, v.name, 'hours', Number(customVal))}
                                  className="px-2 py-1 rounded-lg text-[10px] font-black bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white cursor-pointer"
                                >
                                  Aplicar
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {telemarketingTeam.map((tm) => {
                          const selectKey = `tm:${tm.id}`;
                          const isChecked = selectedTimerVendorKeys.includes(selectKey);
                          const resolved = resolveVisibilityForVendor(visibilityConfig, { id: tm.id, name: tm.name, type: 'telemarketing' });
                          const isTimed = resolved.timerHours > 0;
                          const tmKey = tm.id;
                          const customVal = customHoursByVendor[tmKey] ?? (isTimed ? String(resolved.timerHours) : '2');
                          return (
                            <div
                              key={tm.id}
                              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                                isTimed
                                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                                  : 'bg-cyan-50/50 dark:bg-cyan-950/20 border-cyan-200 dark:border-cyan-800'
                              }`}
                            >
                              <label className="flex items-center gap-2.5 min-w-0 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectTimerTarget(selectKey)}
                                  className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-900 dark:text-white">🎧 {tm.name} (Telemarketing)</div>
                                  <div className={`text-[10px] font-bold ${isTimed ? 'text-amber-800 dark:text-amber-300' : 'text-cyan-800 dark:text-cyan-300'}`}>
                                    {isTimed ? `⏱️ Link dura ${resolved.timerHours} hora(s)` : '∞ Enlace fijo Ilimitado'}
                                  </div>
                                </div>
                              </label>
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  disabled={savingVisibility}
                                  onClick={() => handleSetSingleVendorTimer(`tm:${tm.id}`, tm.name, 'unlimited', 0)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-black border cursor-pointer ${
                                    !isTimed
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300'
                                  }`}
                                >
                                  ∞ Ilimitado
                                </button>
                                <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setCustomHoursByVendor((p) => ({ ...p, [tmKey]: stepHoursValue(customVal, -1) }))}
                                    className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="Menos horas"
                                  >
                                    <Minus size={11} />
                                  </button>
                                  <input
                                    type="number"
                                    min="0.5"
                                    max="720"
                                    step="0.5"
                                    value={customVal}
                                    onChange={(e) => setCustomHoursByVendor((p) => ({ ...p, [tmKey]: e.target.value }))}
                                    className="w-11 py-0.5 text-center text-[11px] font-black bg-transparent text-slate-800 dark:text-white focus:outline-none"
                                  />
                                  <span className="pr-1 text-[10px] font-bold text-slate-500">h</span>
                                  <button
                                    type="button"
                                    onClick={() => setCustomHoursByVendor((p) => ({ ...p, [tmKey]: stepHoursValue(customVal, 1) }))}
                                    className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-l border-slate-200 dark:border-slate-700"
                                    title="Más horas"
                                  >
                                    <Plus size={11} />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  disabled={savingVisibility || !(Number(customVal) > 0)}
                                  onClick={() => handleSetSingleVendorTimer(`tm:${tm.id}`, tm.name, 'hours', Number(customVal))}
                                  className="px-2 py-1 rounded-lg text-[10px] font-black bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white cursor-pointer"
                                >
                                  Aplicar
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* MONITOR EN VIVO DE ENLACES GENERADOS, SOLICITUDES Y QUEMADO */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Hourglass size={14} className="text-amber-600" />
                          <span>Enlaces Compartidos, Solicitudes y Quemado ({shareLinks.length})</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={loadShareLinks}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[11px] font-bold cursor-pointer"
                          >
                            <RefreshCw size={11} className={loadingShareLinks ? 'animate-spin' : ''} />
                            <span>Actualizar</span>
                          </button>
                          {timerSummaryStats.burnedCount > 0 && (
                            <button
                              type="button"
                              onClick={handleClearBurnedLinks}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                            >
                              <Trash2 size={11} />
                              <span>Limpiar quemados</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'all', label: `Todos (${shareLinks.length})` },
                          { id: 'requests', label: `📩 Solicitudes (${timerSummaryStats.pendingRequestsCount})` },
                          { id: 'active', label: `🟢 Activos / Sin abrir (${timerSummaryStats.activeCount})` },
                          { id: 'burned', label: `🔥 Quemados (${timerSummaryStats.burnedCount})` }
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setLinkFilterMode(f.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer border ${
                              linkFilterMode === f.id
                                ? 'bg-indigo-700 text-white border-indigo-700'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2 max-h-64 overflow-y-auto p-1">
                        {shareLinks
                          .filter((link) => {
                            const st = computeShareLinkStatus(link, nowTickMs).status;
                            if (linkFilterMode === 'requests') return link.extensionRequest?.status === 'pending';
                            if (linkFilterMode === 'active') return st === 'active' || st === 'pending' || st === 'unlimited';
                            if (linkFilterMode === 'burned') return st === 'burned' || st === 'expired';
                            return true;
                          })
                          .map((link) => {
                            const info = computeShareLinkStatus(link, nowTickMs);
                            const isBusy = linkActionBusyId === String(link.cloudRowId);
                            const hasReq = link.extensionRequest?.status === 'pending';
                            const customExtVal = customExtendHoursByLink[link.token] ?? (hasReq ? String(link.extensionRequest.requestedHours || 2) : '2');
                            return (
                              <div
                                key={link.token}
                                className={`p-2.5 rounded-xl border space-y-2 ${
                                  hasReq
                                    ? 'bg-amber-50 border-amber-400 dark:bg-amber-950/40 dark:border-amber-600'
                                    : info.status === 'burned' || info.status === 'expired'
                                      ? 'bg-rose-50/60 border-rose-200 dark:bg-rose-950/25 dark:border-rose-800'
                                      : 'bg-white border-slate-200 dark:bg-slate-800/70 dark:border-slate-700'
                                }`}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-black text-slate-900 dark:text-white">{link.sellerName}</span>
                                      <span className="text-[10px] font-mono text-slate-500">{link.token}</span>
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                        info.status === 'burned' || info.status === 'expired'
                                          ? 'bg-rose-600 text-white'
                                          : info.status === 'unlimited'
                                            ? 'bg-emerald-600 text-white'
                                            : info.status === 'pending'
                                              ? 'bg-sky-100 text-sky-900'
                                              : 'bg-amber-500 text-slate-950'
                                      }`}>
                                        {info.status === 'active' ? `⏱️ ${info.remainingLabel}` : info.remainingLabel}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Creado: {new Date(link.createdAt).toLocaleString('es-GT')} · Aperturas: {link.openCount}
                                    </div>
                                    {hasReq && (
                                      <div className="mt-1 text-[11px] font-black text-amber-900 dark:text-amber-200 bg-amber-200/70 dark:bg-amber-900/50 px-2 py-1 rounded">
                                        📩 Solicita autorización: +{link.extensionRequest.requestedHours}h {link.extensionRequest.note ? `— "${link.extensionRequest.note}"` : ''}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() => setCustomExtendHoursByLink((p) => ({ ...p, [link.token]: stepHoursValue(customExtVal, -1) }))}
                                      className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                      title="Menos horas"
                                    >
                                      <Minus size={10} />
                                    </button>
                                    <input
                                      type="number"
                                      min="0.5"
                                      max="720"
                                      step="0.5"
                                      value={customExtVal}
                                      onChange={(e) => setCustomExtendHoursByLink((p) => ({ ...p, [link.token]: e.target.value }))}
                                      className="w-11 py-0.5 text-center text-[10px] font-black bg-transparent text-slate-900 dark:text-white focus:outline-none"
                                    />
                                    <span className="pr-1 text-[10px] font-bold text-slate-500">h</span>
                                    <button
                                      type="button"
                                      onClick={() => setCustomExtendHoursByLink((p) => ({ ...p, [link.token]: stepHoursValue(customExtVal, 1) }))}
                                      className="px-1.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-l border-slate-200 dark:border-slate-700"
                                      title="Más horas"
                                    >
                                      <Plus size={10} />
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={isBusy || !(Number(customExtVal) > 0)}
                                    onClick={() => handleExtendLink(link, { addHours: Number(customExtVal) })}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10px] font-black cursor-pointer"
                                  >
                                    Autorizar +{customExtVal}h
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleExtendLink(link, { makeUnlimited: true })}
                                    className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-[10px] font-black cursor-pointer"
                                  >
                                    ∞ Ilimitado
                                  </button>
                                  {info.status !== 'burned' && info.status !== 'expired' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleBurnLink(link)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[10px] font-black cursor-pointer ml-auto"
                                    >
                                      <Flame size={10} />
                                      <span>Quemar</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        {shareLinks.length === 0 && (
                          <div className="text-center py-5 text-xs text-slate-500">
                            Aún no se han generado enlaces temporales. Al configurar horas a un vendedor y copiar/enviar su link por WhatsApp aparecerán aquí en tiempo real.
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Define qué laboratorios pueden y cuáles <strong>no</strong> pueden ver tus vendedores y equipo de Telemarketing en sus tiendas y enlaces compartidos. <strong>Solo tú tienes acceso para cambiar estas reglas.</strong>
                </p>

                {/* SELECTOR DE ALCANCE: REGLA GENERAL VS VENDEDOR / TELEMARKETING */}
                <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
                  <label className="block text-xs font-black text-indigo-950 dark:text-indigo-200">
                    ¿Para quién deseas configurar la visibilidad?
                  </label>
                  <select
                    value={visibilityEditTarget}
                    onChange={(e) => setVisibilityEditTarget(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="__global__">
                      🌐 Regla General — Todos por defecto ({(visibilityConfig.global?.excludedIds || []).length} ocultos)
                    </option>
                    {telemarketingTeam.length > 0 && (
                      <optgroup label="🎧 Equipo de Telemarketing">
                        {telemarketingTeam.map((tm) => {
                          const custom = visibilityConfig.perVendor?.[tm.id] || visibilityConfig.perVendor?.[`tm:${tm.id}`];
                          const tag = custom?.useCustom
                            ? `Personalizado (${(custom.excludedIds || []).length} ocultos)`
                            : 'Usa Regla General';
                          return (
                            <option key={`tm:${tm.id}`} value={`tm:${tm.id}`}>
                              🎧 {tm.name} (Telemarketing) — {tag}
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                    <optgroup label="🚚 Vendedores de Ruta">
                      {availableVendors.map((v) => {
                        const vk = getCanonicalPhoneKey(v.name);
                        const custom = visibilityConfig.perVendor?.[vk];
                        const tag = custom?.useCustom
                          ? `Personalizado (${(custom.excludedIds || []).length} ocultos)`
                          : 'Usa Regla General';
                        return (
                          <option key={v.name} value={v.name}>
                            👤 {v.name} — {tag}
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>

                  {!isEditingGlobalTarget && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleVendorCustomMode(false)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                          !editUsesCustomRule
                            ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        Usar Regla General
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVendorCustomMode(true)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                          editUsesCustomRule
                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        Personalizar solo para {visibilityEditTargetLabel}
                      </button>
                    </div>
                  )}
                </div>

                {!isEditingGlobalTarget && !editUsesCustomRule ? (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {visibilityEditTargetLabel} hereda automáticamente la Regla General.
                    </div>
                    <div>
                      Actualmente tiene <strong>{editIncludedCount}</strong> de <strong>{catalogLabs.length}</strong> laboratorios visibles
                      {editExcludedValidCount > 0 ? ` (${editExcludedValidCount} ocultos)` : ' (todos visibles)'}
                      {editHideZeroPrice ? ' · sin productos Q0' : ''}
                      {editHideCentPrice ? ' · sin productos Q0.01' : ''}
                      {editHideDisponibleCodes ? ' · sin códigos DISPONIBLE' : ''}.
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Si quieres darle un catálogo diferente solo a este perfil, presiona <strong>&ldquo;Personalizar solo para {visibilityEditTargetLabel}&rdquo;</strong> arriba.
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyDraftVisibilityRule([], editHideZeroPrice, editHideDisponibleCodes, true, editHideCentPrice)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300 cursor-pointer"
                      >
                        <CheckSquare size={12} />
                        <span>Seleccionar todo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDraftVisibilityRule(allLabIds, editHideZeroPrice, editHideDisponibleCodes, true, editHideCentPrice)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 cursor-pointer"
                      >
                        <Square size={12} />
                        <span>Deseleccionar</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleHideInternalLabsQuick}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 cursor-pointer"
                      >
                        <EyeOff size={13} />
                        <span>Ocultar Disponible y Especiales</span>
                      </button>
                    </div>

                    <input
                      type="text"
                      value={labFilterSearch}
                      onChange={(e) => setLabFilterSearch(e.target.value)}
                      placeholder="Buscar laboratorio para permitir u ocultar..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    {catalogLabs.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-500">
                        Cargando lista de laboratorios del catálogo...
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60">
                        {filteredLabsForPicker.map((lab) => {
                          const checked = !editExcludedSet.has(lab.id);
                          return (
                            <label
                              key={lab.id}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-all select-none ${
                                checked
                                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                                  : 'bg-slate-100/80 dark:bg-slate-900/50 border-transparent text-slate-400 line-through'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleLabExcluded(lab.id)}
                                className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                              />
                              <span className="truncate" title={lab.name}>{lab.name}</span>
                            </label>
                          );
                        })}
                        {filteredLabsForPicker.length === 0 && (
                          <div className="col-span-full text-center py-4 text-xs text-slate-500">
                            No se encontró ningún laboratorio con ese nombre.
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editHideZeroPrice}
                          onChange={(e) => applyDraftVisibilityRule(editExcludedIds, e.target.checked, editHideDisponibleCodes, true, editHideCentPrice)}
                          className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                        />
                        <span>Ocultar también productos con precio Q0</span>
                      </label>

                      <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editHideCentPrice}
                          onChange={(e) => applyDraftVisibilityRule(editExcludedIds, editHideZeroPrice, editHideDisponibleCodes, true, e.target.checked)}
                          className="w-4 h-4 accent-indigo-700 rounded cursor-pointer shrink-0"
                        />
                        <span>Ocultar también productos con precio Q0.01</span>
                      </label>

                      <label className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-950 dark:text-amber-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editHideDisponibleCodes}
                          onChange={(e) => applyDraftVisibilityRule(editExcludedIds, editHideZeroPrice, e.target.checked, true, editHideCentPrice)}
                          className="w-4 h-4 accent-amber-600 rounded cursor-pointer shrink-0"
                        />
                        <span>Ocultar todos los códigos/productos que digan &ldquo;DISPONIBLE&rdquo; (en todos los laboratorios)</span>
                      </label>
                    </div>

                    {catalogLabs.length > 0 && editIncludedCount === 0 && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                        Deja al menos 1 laboratorio visible antes de guardar.
                      </div>
                    )}

                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Vista para <strong>{visibilityEditTargetLabel}</strong>:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">{editIncludedCount}</strong> de <strong>{catalogLabs.length}</strong> laboratorios visibles
                      {editExcludedValidCount > 0 && ` (${editExcludedValidCount} ${editExcludedValidCount === 1 ? 'oculto' : 'ocultos'})`}
                      {editHideZeroPrice && ' · sin productos Q0'}
                      {editHideCentPrice && ' · sin productos Q0.01'}
                      {editHideDisponibleCodes && ' · sin códigos DISPONIBLE'}.
                    </div>
                  </>
                )}
                  </>
                )}
              </div>

              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/90 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowShareFilterModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-bold cursor-pointer"
                >
                  {visibilityModalTab === 'labs' ? 'Cancelar' : 'Cerrar'}
                </button>
                {visibilityModalTab === 'labs' ? (
                  <button
                    type="button"
                    onClick={handleSaveVisibilityToCloud}
                    disabled={savingVisibility || (catalogLabs.length > 0 && editIncludedCount === 0 && (isEditingGlobalTarget || editUsesCustomRule))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-sm cursor-pointer"
                  >
                    <Save size={14} />
                    <span>{savingVisibility ? 'Guardando en la nube...' : 'Guardar Cambios en la Nube'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    ✓ Cada cambio se sube automáticamente a la base en Supabase
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE EQUIPO DE TELEMARKETING (SOLO ADMIN / SUPERVISOR) */}
        {canAdmin && showTelemarketingModal && (
          <div
            className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setShowTelemarketingModal(false); }}
          >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-cyan-200 dark:border-cyan-800 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-cyan-800 to-blue-900 px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-white">
                  <Headset size={18} />
                  <div>
                    <h3 className="text-sm font-black">Equipo de Telemarketing — Enlaces Fijos</h3>
                    <p className="text-[11px] text-cyan-100">
                      Solo acceso a la Tienda Virtual · Cargo en catálogo: <strong>Ejecutiva de Telemarketing</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTelemarketingModal(false)}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-4">
                <div className="p-3 rounded-xl bg-cyan-50/80 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-950 dark:text-cyan-100 leading-relaxed">
                  <strong>Enlace inmutable por cartera:</strong> cada Ejecutiva recibe un link único (<code className="px-1 py-0.5 rounded bg-white/70 dark:bg-slate-800 font-mono text-[11px]">?tm=...</code>). Si una Ejecutiva se retira, usa <strong>Editar / Reasignar</strong> para cambiarle el nombre o número de WhatsApp: el link ya compartido se actualizará al instante para tus clientes sin tener que reenviar uno nuevo.
                </div>

                <form onSubmit={handleSaveTelemarketingMember} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                      {tmEditingId ? '✏️ Editando / Reasignando Ejecutiva de Telemarketing' : '➕ Registrar Nueva Ejecutiva de Telemarketing'}
                    </span>
                    {tmEditingId && (
                      <button
                        type="button"
                        onClick={() => {
                          setTmEditingId(null);
                          setTmFormName('');
                          setTmFormPhone('');
                          setTmModalFeedback('');
                        }}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
                      >
                        Cancelar edición
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Nombre completo de la Ejecutiva
                      </label>
                      <input
                        type="text"
                        value={tmFormName}
                        onChange={(e) => setTmFormName(e.target.value)}
                        placeholder="Ej. María José López"
                        className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Número de WhatsApp (cartera)
                      </label>
                      <input
                        type="text"
                        value={tmFormPhone}
                        onChange={(e) => setTmFormPhone(e.target.value)}
                        placeholder="502XXXXXXXX"
                        className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      disabled={savingTelemarketing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-800 disabled:opacity-50 text-white text-xs font-black shadow-sm cursor-pointer"
                    >
                      <Save size={13} />
                      <span>
                        {savingTelemarketing
                          ? 'Guardando en Supabase...'
                          : (tmEditingId ? 'Guardar Cambios / Reasignar' : 'Agregar Ejecutiva')}
                      </span>
                    </button>
                  </div>
                </form>

                {tmModalFeedback && (
                  <div className={`p-2.5 rounded-xl text-xs font-bold border ${
                    tmModalFeedback.startsWith('Error:')
                      ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                  }`}>
                    {tmModalFeedback}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center justify-between">
                    <span>Ejecutivas registradas ({telemarketingTeam.length})</span>
                    <span className="text-[11px] font-medium text-slate-500">Todos los cambios se sincronizan en vivo</span>
                  </div>

                  {telemarketingTeam.length === 0 ? (
                    <div className="text-center py-6 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                      Aún no has agregado ejecutivas de Telemarketing. Registra la primera arriba para generar su enlace fijo de tienda.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {telemarketingTeam.map((tm) => {
                        const fixedLink = getTelemarketingFixedUrl(tm);
                        const vis = resolveVisibilityForVendor(visibilityConfig, { id: tm.id, name: tm.name });
                        return (
                          <div
                            key={tm.id}
                            className={`p-3 rounded-xl border transition-all ${
                              tmEditingId === tm.id
                                ? 'bg-cyan-50/90 dark:bg-cyan-950/40 border-cyan-400 dark:border-cyan-600'
                                : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-black text-slate-900 dark:text-white">{tm.name}</span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200">
                                    Ejecutiva de Telemarketing
                                  </span>
                                  {vis.hidePrices && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">
                                      Precios ocultos
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-3 flex-wrap">
                                  <span>📱 WhatsApp: <strong className="text-emerald-700 dark:text-emerald-400">+{tm.phone || 'Sin asignar'}</strong></span>
                                  <span className="text-[11px] font-mono text-slate-400">ID: {tm.id}</span>
                                </div>
                                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 truncate max-w-md" title={fixedLink}>
                                  {fixedLink}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopyTelemarketingLink(tm)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-[11px] font-bold cursor-pointer"
                                  title="Copiar enlace fijo para compartir"
                                >
                                  <Copy size={12} />
                                  <span>Copiar Link</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleWhatsAppTelemarketingLink(tm)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                  title="Enviar enlace por WhatsApp a la Ejecutiva"
                                >
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditTelemarketingMember(tm)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-100 hover:bg-cyan-200 text-cyan-900 text-[11px] font-bold cursor-pointer"
                                  title="Cambiar nombre o número de WhatsApp manteniendo el mismo link"
                                >
                                  <Pencil size={12} />
                                  <span>Reasignar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowTelemarketingModal(false);
                                    setVisibilityEditTarget(`tm:${tm.id}`);
                                    setVisibilityModalTab('labs');
                                    setShowShareFilterModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-bold cursor-pointer"
                                  title="Configurar laboratorios o precios de esta Ejecutiva"
                                >
                                  <Filter size={12} />
                                  <span>Reglas</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTelemarketingMember(tm)}
                                  className="inline-flex items-center px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                                  title="Eliminar del equipo de Telemarketing"
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/90 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Las ejecutivas de Telemarketing no tienen acceso al panel de Visitas, GPS ni Viáticos.
                </span>
                <button
                  type="button"
                  onClick={() => setShowTelemarketingModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        )}
        {/* MODAL PARA VENDEDORES: VER SUS ENLACES TEMPORALES Y SOLICITAR AUTORIZACIÓN DE MÁS TIEMPO */}
        {showVendorLinksModal && (
          <div
            className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setShowVendorLinksModal(false); }}
          >
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-indigo-200 dark:border-indigo-800 w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-900 to-blue-900 px-4 py-3 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2">
                  <Hourglass size={18} className="text-amber-300" />
                  <div>
                    <h3 className="text-sm font-black">Mis Enlaces Compartidos y Solicitud de Tiempo</h3>
                    <p className="text-[11px] text-blue-200">
                      Si un cliente necesita más tiempo después de quemarse el enlace, pide autorización al Supervisor/Administrador.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVendorLinksModal(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
                {myVendorShareLinks.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500">
                    Aún no tienes enlaces temporales registrados. Cuando copies o envíes un enlace con temporizador, aparecerá aquí.
                  </div>
                ) : (
                  myVendorShareLinks.map((link) => {
                    const info = computeShareLinkStatus(link, nowTickMs);
                    const reqHrs = vendorRequestHours[link.token] ?? '2';
                    const reqNote = vendorRequestNote[link.token] ?? '';
                    const isBusy = linkActionBusyId === String(link.cloudRowId);
                    const isPendingReq = link.extensionRequest?.status === 'pending';
                    return (
                      <div key={link.token} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{link.token}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            info.status === 'burned' || info.status === 'expired'
                              ? 'bg-rose-600 text-white'
                              : info.status === 'unlimited'
                                ? 'bg-emerald-600 text-white'
                                : info.status === 'pending'
                                  ? 'bg-sky-100 text-sky-900'
                                  : 'bg-amber-500 text-slate-950'
                          }`}>
                            {info.status === 'active' ? `⏱️ ${info.remainingLabel}` : info.remainingLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Creado: {new Date(link.createdAt).toLocaleString('es-GT')} · Aperturas: {link.openCount}
                        </div>

                        {info.status !== 'unlimited' && (
                          isPendingReq ? (
                            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/40 px-2.5 py-1.5 rounded-lg">
                              ⏳ Solicitud enviada (+{link.extensionRequest.requestedHours}h) — Esperando autorización del Administrador/Supervisor.
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setVendorRequestHours((p) => ({ ...p, [link.token]: stepHoursValue(reqHrs, -1) }))}
                                  className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                  title="Menos horas"
                                >
                                  <Minus size={11} />
                                </button>
                                <input
                                  type="number"
                                  min="0.5"
                                  max="720"
                                  step="0.5"
                                  value={reqHrs}
                                  onChange={(e) => setVendorRequestHours((p) => ({ ...p, [link.token]: e.target.value }))}
                                  className="w-12 py-1 text-center text-xs font-black bg-transparent text-slate-900 dark:text-white focus:outline-none"
                                />
                                <span className="pr-1.5 text-[11px] font-bold text-slate-500">h</span>
                                <button
                                  type="button"
                                  onClick={() => setVendorRequestHours((p) => ({ ...p, [link.token]: stepHoursValue(reqHrs, 1) }))}
                                  className="px-2 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-l border-slate-200 dark:border-slate-700"
                                  title="Más horas"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                              <input
                                type="text"
                                placeholder="Motivo / Cliente (opcional)"
                                value={reqNote}
                                onChange={(e) => setVendorRequestNote((p) => ({ ...p, [link.token]: e.target.value }))}
                                className="flex-1 min-w-[140px] px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                              />
                              <button
                                type="button"
                                disabled={isBusy || !(Number(reqHrs) > 0)}
                                onClick={() => handleVendorRequestMoreTime(link, Number(reqHrs), reqNote)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                              >
                                <Send size={12} />
                                <span>Pedir Autorización</span>
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <button
                  type="button"
                  onClick={loadShareLinks}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw size={12} className={loadingShareLinks ? 'animate-spin' : ''} />
                  <span>Actualizar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVendorLinksModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
        {/* MODAL: DIVIDIR TEXTO DE PEDIDO LARGO (WHATSAPP) POR LOTES PARA MINEGOCIO */}
        {canAdmin && showRawBatchModal && (
          <div className="fixed inset-0 z-[10060] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-indigo-900 to-blue-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scissors size={18} className="text-amber-300" />
                  <div>
                    <h4 className="font-black text-sm">Dividir Pedido Largo de WhatsApp en Lotes (MiNegocio)</h4>
                    <p className="text-[11px] text-indigo-100">
                      Pega cualquier pedido recibido por chat; se divide en lotes seguros de máx. {batchMaxLines} líneas sin perder productos.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRawBatchModal(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200">Límite líneas/lote:</span>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={batchMaxLines}
                      onChange={(e) => updateBatchMaxLines(e.target.value)}
                      className="w-16 px-2 py-1 text-center font-black rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                    {[50, 80, 85, 90].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateBatchMaxLines(preset)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                          batchMaxLines === preset
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  {rawPasteOrderText && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawPasteOrderText('');
                        clearCopiedBatchesForScope('manual_paste');
                      }}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Limpiar texto y marcas
                    </button>
                  )}
                </div>

                <textarea
                  rows={6}
                  value={rawPasteOrderText}
                  onChange={(e) => {
                    setRawPasteOrderText(e.target.value);
                    clearCopiedBatchesForScope('manual_paste');
                  }}
                  placeholder={`Pega aquí el pedido recibido por WhatsApp, por ejemplo:\nNombre: Farmacia Central\n\n*2 -> PRODUCTO UNO :101\n*5 -> PRODUCTO DOS :102\n...\nTotal estimado: Q1,250.00`}
                  className="w-full p-3 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />

                {rawParsedBatches.totalItems > 0 && (
                  <div className="space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-indigo-950 dark:text-indigo-100">
                        Cliente: <strong>{rawParsedBatches.clientName}</strong> • {rawParsedBatches.totalItems} productos ({rawParsedBatches.totalLines} líneas) → <strong>{rawParsedBatches.batches.length} {rawParsedBatches.batches.length === 1 ? 'lote' : 'lotes'}</strong>
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeBatchTagInName}
                          onChange={(e) => setIncludeBatchTagInName(e.target.checked)}
                        />
                        <span>Incluir (Lote X/Y) en Nombre</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {rawParsedBatches.batches.map((b) => {
                        const copiedMeta = copiedBatchesMap[makeBatchStorageKey('manual_paste', batchMaxLines, b.batchIndex)];
                        const isCopied = Boolean(copiedMeta);
                        return (
                          <div
                            key={`raw_b_${b.batchIndex}`}
                            className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                              isCopied
                                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-black text-slate-900 dark:text-white">
                                  Lote {b.batchIndex} de {b.totalBatches}
                                </div>
                                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  Líneas producto {b.startItemNumber}–{b.endItemNumber} ({b.itemsCount} ítems • {b.lineCount} lín. totales)
                                </div>
                              </div>
                              {isCopied && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-600 text-white">
                                  ✅ {copiedMeta.timeLabel || 'Copiado'}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await copyTextReliable(b.text);
                                if (ok) {
                                  markBatchAsCopied('manual_paste', batchMaxLines, b.batchIndex);
                                  setStatusMsg(`Lote ${b.batchIndex}/${b.totalBatches} copiado (${b.itemsCount} productos, ${b.lineCount} líneas).`);
                                  setTimeout(() => setStatusMsg(''), 3500);
                                }
                              }}
                              className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-black cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              }`}
                            >
                              {isCopied ? <Check size={13} /> : <Copy size={13} />}
                              <span>{isCopied ? `Volver a copiar Lote ${b.batchIndex}` : `Copiar Lote ${b.batchIndex}`}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRawBatchModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
