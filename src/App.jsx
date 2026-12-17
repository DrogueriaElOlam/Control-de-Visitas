import React, { useState, useEffect, useRef } from 'react';
import { Wifi, X } from 'lucide-react';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import AdminDashboard from './components/AdminDashboard';
import AdminVendorManagement from './components/AdminVendorManagement';
import VendorAnalytics from './components/VendorAnalytics';
import VisitRegistration from './components/VisitRegistration';
import VisitsListAndFilters from './components/VisitsListAndFilters';
import InteractiveMapModal from './components/InteractiveMapModal';
import LiveVendorTrackingMap from './components/LiveVendorTrackingMap';
import ExportModal from './components/ExportModal';
import DailyGoalWidget from './components/DailyGoalWidget';
import VendorReportModal from './components/VendorReportModal';
import CashCollectionsModal from './components/CashCollectionsModal';
import FormulariosOlamModal from './components/FormulariosOlamModal';
import AdminClientDirectoryModal from './components/AdminClientDirectoryModal';
import SupervisorLogoutModal from './components/SupervisorLogoutModal';
import CentralSupervisionModal from './components/CentralSupervisionModal';
import AjustesSistemaModal from './components/AjustesSistemaModal';
import AdminSupportTicketsModal from './components/AdminSupportTicketsModal';
import VendorSupportChatModal from './components/VendorSupportChatModal';
import AdminVendorConnectionsModal from './components/AdminVendorConnectionsModal';
import AdminOtpVaultModal from './components/AdminOtpVaultModal';
import AdminLogoutOtpModal from './components/AdminLogoutOtpModal';
import SupervisorRemindersModal from './components/SupervisorRemindersModal';
import ActiveReminderAlertModal from './components/ActiveReminderAlertModal';
import AdminSupabaseStatusModal from './components/AdminSupabaseStatusModal';
import VisualFeedbackSelector from './components/VisualFeedbackSelector';
import SupervisionForm from './components/SupervisionForm';
import TiendaVirtualModal from './components/TiendaVirtualModal';

import { 
  getStoredReminders, 
  fetchRemoteReminders, 
  subscribeToReminders, 
  triggerSystemNotification, 
  playReminderAlarmSound 
} from './lib/remindersDb';

import { supabase } from './lib/supabase';
import { 
  recordVendorLoginSession, 
  playVendorOnlineSound 
} from './lib/vendorConnections';

import { 
  getSavedSession, 
  clearSession, 
  getVendorsList, 
  getVisitsList,
  syncPendingVisits,
  triggerReactiveSync,
  getPendingSyncVisits,
  deduplicateVisitsList
} from './lib/db';
import { syncCashFromVisits, fetchCashReportsFromCloud } from './lib/cashCollections';
import { subscribeToOnlinePresence } from './lib/presence';
import { startSilentTracking, stopSilentTracking } from './lib/silentGpsTracker';
import { 
  getAdminSupportStats, 
  subscribeToInternalChat, 
  fetchRemoteChatMessages 
} from './lib/internalChat';
import { isSuperUser, normalizeText } from './lib/formsPermissions';
import {
  loadWorkspaceSnapshot,
  saveWorkspaceSnapshot,
  clearUserRecoverySnapshotsOnExplicitLogout,
  clearOpenModalsFromAllWorkspaces
} from './lib/crashRecovery';

export default function App() {

  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('supervision');
  const [darkMode, setDarkMode] = useState(false);
  const [targetMapVisit, setTargetMapVisit] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showCashModal, setShowCashModal] = useState(false);
  const [cashModalTarget, setCashModalTarget] = useState({ vendorName: null, reportId: null });
  const [showDirectoryModal, setShowDirectoryModal] = useState(false);
  const [showFormulariosModal, setShowFormulariosModal] = useState(false);
  const [showSupervisionModal, setShowSupervisionModal] = useState(false);
  const [showAjustesModal, setShowAjustesModal] = useState(false);
  const [showAdminTicketsModal, setShowAdminTicketsModal] = useState(false);
  const [showVendorChatModal, setShowVendorChatModal] = useState(false);
  const [pendingTicketsCount, setPendingTicketsCount] = useState(0);

  const [vendors, setVendors] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [onlineVendors, setOnlineVendors] = useState({});
  const [showConnectionsModal, setShowConnectionsModal] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showLogoutOtpModal, setShowLogoutOtpModal] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [showTiendaModal, setShowTiendaModal] = useState(false);
  const [vendorOnlineToast, setVendorOnlineToast] = useState(null);
  const [connectionNotifications, setConnectionNotifications] = useState([]);
  const prevOnlineVendorsRef = useRef({});

  const [showLogoutSupervisorModal, setShowLogoutSupervisorModal] = useState(false);
  const [showSupervisorRemindersModal, setShowSupervisorRemindersModal] = useState(false);
  const [activeAlertReminder, setActiveAlertReminder] = useState(null);
  const triggeredRemindersRef = useRef(new Set());
  const workspaceRestoredRef = useRef(false);

  const resetAllModalStates = () => {
    setShowReportModal(false);
    setShowCashModal(false);
    setCashModalTarget({ vendorName: null, reportId: null });
    setShowDirectoryModal(false);
    setShowFormulariosModal(false);
    setShowSupervisionModal(false);
    setShowAjustesModal(false);
    setShowAdminTicketsModal(false);
    setShowVendorChatModal(false);
    setShowConnectionsModal(false);
    setShowOtpModal(false);
    setShowLogoutOtpModal(false);
    setShowSupabaseModal(false);
    setShowTiendaModal(false);
    setShowSupervisorRemindersModal(false);
  };

  const applyRestoredWorkspace = (session, { restoreModals = true } = {}) => {
    const snap = loadWorkspaceSnapshot(session);
    const isAdminLike = session?.role === 'admin'
      || isSuperUser(session)
      || session?.role === 'supervisor'
      || normalizeText(session?.name || '').includes('antonio celada');
    const fallbackTab = session?.role === 'admin' ? 'supervision' : 'register';
    const vendorAllowedTabs = ['register', 'my_visits', 'map', 'report'];
    const adminAllowedTabs = ['supervision', 'register', 'my_visits', 'dashboard', 'vendors', 'map', 'report'];

    if (snap && typeof snap === 'object') {
      const targetTab = snap.activeTab;
      const validTab = isAdminLike
        ? (adminAllowedTabs.includes(targetTab) ? targetTab : fallbackTab)
        : (vendorAllowedTabs.includes(targetTab) ? targetTab : fallbackTab);
      setActiveTab(validTab);

      if (restoreModals) {
        const m = (snap.modals && typeof snap.modals === 'object') ? snap.modals : {};
        setShowReportModal(Boolean(m.showReportModal));
        setShowCashModal(Boolean(m.showCashModal));
        setCashModalTarget(m.cashModalTarget && typeof m.cashModalTarget === 'object' ? m.cashModalTarget : { vendorName: null, reportId: null });
        setShowFormulariosModal(Boolean(m.showFormulariosModal));
        setShowVendorChatModal(Boolean(m.showVendorChatModal));
        setShowTiendaModal(Boolean(m.showTiendaModal));

        if (isAdminLike) {
          setShowDirectoryModal(Boolean(m.showDirectoryModal));
          setShowSupervisionModal(Boolean(m.showSupervisionModal));
          setShowAjustesModal(Boolean(m.showAjustesModal));
          setShowAdminTicketsModal(Boolean(m.showAdminTicketsModal));
          setShowConnectionsModal(Boolean(m.showConnectionsModal));
          setShowOtpModal(Boolean(m.showOtpModal));
          setShowLogoutOtpModal(Boolean(m.showLogoutOtpModal));
          setShowSupabaseModal(Boolean(m.showSupabaseModal));
          setShowSupervisorRemindersModal(Boolean(m.showSupervisorRemindersModal));
        }
      } else {
        resetAllModalStates();
      }

      if (Number(snap.scrollY) > 0 && typeof window !== 'undefined') {
        const yPos = Number(snap.scrollY);
        setTimeout(() => {
          try { window.scrollTo({ top: yPos, behavior: 'auto' }); } catch (_) {}
        }, 250);
      }
    } else {
      setActiveTab(fallbackTab);
      resetAllModalStates();
    }
    workspaceRestoredRef.current = true;
  };

  // Función unificada para registrar y notificar conexiones en tiempo real
  const recordConnectionNotification = (notif) => {
    const timeStr = notif.time || new Date().toLocaleTimeString('es-GT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    const newEntry = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: notif.name || notif.vendor_name || 'Vendedor',
      route: notif.route || 'Ruta asignada',
      time: timeStr,
      device: notif.device || 'Dispositivo en campo',
      timestamp: Date.now(),
      unread: true
    };

    setConnectionNotifications(prev => {
      const isRecentDup = prev.some(
        n => n.name === newEntry.name && Math.abs(n.timestamp - newEntry.timestamp) < 12000
      );
      if (isRecentDup) return prev;
      return [newEntry, ...prev].slice(0, 30);
    });

    setVendorOnlineToast({
      name: newEntry.name,
      route: newEntry.route,
      time: newEntry.time,
      device: newEntry.device
    });

    playVendorOnlineSound();
  };

  // Initialize session and theme
  useEffect(() => {
    // Garantizar purga automática de bundles JS viejos y destrabar modales atascados al actualizar versión
    const APP_BUILD_REV = 'olam_rev_20261217_tienda_hooks_fix_v8';
    try {
      const storedRev = localStorage.getItem('olam_app_build_rev');
      if (storedRev !== APP_BUILD_REV) {
        localStorage.setItem('olam_app_build_rev', APP_BUILD_REV);
        clearOpenModalsFromAllWorkspaces();
        if ('caches' in window) {
          caches.keys().then((names) => {
            names.forEach((name) => caches.delete(name));
          });
        }
      }
    } catch (_) {}

    const saved = getSavedSession();
    if (saved) {
      setCurrentUser(saved);
      applyRestoredWorkspace(saved, { restoreModals: true });
    } else {
      setCurrentUser(null);
    }

    const savedTheme = localStorage.getItem('olam_theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setDarkMode(true);
    }
    localStorage.removeItem('olam_active_app_mode');

    // Auto-abrir modal de formularios si se solicita por parámetro en la URL
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('modal_forms')) {
        setShowFormulariosModal(true);
      }
    }

    // Sincronizar reportes de cobros en efectivo desde la nube al iniciar
    fetchCashReportsFromCloud().catch(() => {});

    loadInitialData();

    // Auto retry sync whenever internet connection is restored
    const handleOnline = () => {
      triggerReactiveSync();
      loadInitialData();
    };
    window.addEventListener('online', handleOnline);

    // Escuchar evento de sincronización exitosa en segundo plano para actualizar UI al instante
    const handleVisitsSynced = () => {
      getVisitsList().then(refreshed => {
        setVisits(deduplicateVisitsList(refreshed));
      }).catch(() => {});
    };
    window.addEventListener('olam_visits_synced', handleVisitsSynced);
    window.addEventListener('olam_visits_updated', handleVisitsSynced);

    // Verificador periódico ligero de cola pendiente (cada 12 segundos)
    const queueInterval = setInterval(() => {
      const pending = getPendingSyncVisits();
      if (pending && pending.length > 0) {
        triggerReactiveSync();
      }
    }, 12000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('olam_visits_synced', handleVisitsSynced);
      window.removeEventListener('olam_visits_updated', handleVisitsSynced);
      clearInterval(queueInterval);
    };
  }, []);

  // Suscribirse a la presencia de vendedores en tiempo real y notificaciones
  useEffect(() => {
    if (!currentUser) return;

    // Si el usuario que ingresa es un vendedor, registrar de inmediato su sesión de conexión
    if (currentUser.role === 'vendor' || (currentUser.name && currentUser.name !== 'Administrador')) {
      recordVendorLoginSession(currentUser);
    }

    const cleanup = subscribeToOnlinePresence(currentUser, (presenceMap) => {
      setOnlineVendors(presenceMap || {});

      // Sembrar notificaciones si está vacío y hay vendedores conectados
      if (presenceMap && Object.keys(presenceMap).length > 0) {
        setConnectionNotifications(prev => {
          if (prev.length > 0) return prev;
          const initialList = Object.entries(presenceMap)
            .filter(([_, info]) => info?.role === 'vendor' || (info?.name && info?.name !== 'Administrador'))
            .map(([key, info]) => ({
              id: `init_${key}_${Date.now()}`,
              name: info.name || key,
              route: info.route || 'Ruta asignada',
              time: info.time || new Date().toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit', hour12: true }),
              device: info.device || 'En línea',
              timestamp: Date.now(),
              unread: false
            }));
          return initialList;
        });
      }

      // Si el usuario actual es Administrador o Supervisor, detectar nuevos vendedores que se conectan
      if (currentUser.role === 'admin' || currentUser.role === 'supervisor') {
        const prev = prevOnlineVendorsRef.current || {};
        Object.entries(presenceMap || {}).forEach(([key, info]) => {
          const isVendor = info?.role === 'vendor' || (info?.name && info?.name !== 'Administrador');
          if (isVendor && !prev[key]) {
            // Se acaba de conectar un nuevo vendedor
            recordConnectionNotification({
              name: info.name || key,
              route: info.route || 'Ruta asignada',
              device: info.device || 'Dispositivo en campo'
            });
          }
        });
      }
      prevOnlineVendorsRef.current = { ...(presenceMap || {}) };
    });

    // Escuchar canal de Realtime para eventos directos de inicio de sesión de vendedores
    const channel = supabase.channel('olam_vendor_events_listener');
    channel
      .on('broadcast', { event: 'vendor_online_event' }, (payload) => {
        if ((currentUser.role === 'admin' || currentUser.role === 'supervisor') && payload?.payload) {
          recordConnectionNotification(payload.payload);
        }
      })
      .subscribe();

    // Escuchar evento local si se conecta en la misma ventana
    const handleLocalVendorConn = (e) => {
      if ((currentUser.role === 'admin' || currentUser.role === 'supervisor') && e.detail) {
        recordConnectionNotification(e.detail);
      }
    };
    window.addEventListener('olam_vendor_connected', handleLocalVendorConn);

    // Escuchar cuando el vendedor reactiva o reabre la app (visibilitychange y focus)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && currentUser) {
        if (currentUser.role === 'vendor' || (currentUser.name && currentUser.name !== 'Administrador')) {
          recordVendorLoginSession(currentUser, { trigger: 'resume' });
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      cleanup();
      window.removeEventListener('olam_vendor_connected', handleLocalVendorConn);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      try {
        supabase.removeChannel(channel);
      } catch (e) {}
    };
  }, [currentUser]);

  // Temporizador para auto-ocultar la notificación Toast del vendedor conectado
  useEffect(() => {
    if (!vendorOnlineToast) return;
    const timer = setTimeout(() => {
      setVendorOnlineToast(null);
    }, 8000); // 8 segundos
    return () => clearTimeout(timer);
  }, [vendorOnlineToast]);

  // Iniciar rastreador silencioso e invisible de GPS si el usuario es vendedor
  useEffect(() => {
    if (currentUser?.role === 'vendor') {
      startSilentTracking(currentUser);
    } else {
      stopSilentTracking();
    }
    return () => {
      stopSilentTracking();
    };
  }, [currentUser]);

  // Sincronización en tiempo real de chat interno y peticiones de soporte
  useEffect(() => {
    const updateStats = () => {
      const stats = getAdminSupportStats();
      setPendingTicketsCount(stats.totalPending);
    };
    updateStats();

    fetchRemoteChatMessages().then(() => updateStats()).catch(() => {});

    const cleanupRealtime = subscribeToInternalChat(() => {
      updateStats();
    });

    const handleLocalUpdate = () => {
      updateStats();
    };
    window.addEventListener('olam_chat_updated', handleLocalUpdate);

    return () => {
      if (typeof cleanupRealtime === 'function') cleanupRealtime();
      window.removeEventListener('olam_chat_updated', handleLocalUpdate);
    };
  }, [currentUser]);

  // Sincronización y monitoreo periódico de Recordatorios de Seguimiento
  useEffect(() => {
    fetchRemoteReminders().catch(() => {});
    const unsubscribe = subscribeToReminders();

    const checkReminders = () => {
      if (!currentUser) return;
      const nowMs = Date.now();
      const list = getStoredReminders();

      list.forEach((rem) => {
        if (rem.status === 'completed') return;
        // Si ya llegó la fecha y hora programada (con anticipación)
        if (rem.scheduledTimestamp && rem.scheduledTimestamp <= nowMs) {
          // Verificar si corresponde a este usuario (o si es admin/supervisor)
          const isAssigned = !rem.vendorName || rem.vendorName === currentUser.name || currentUser.role === 'admin' || currentUser.role === 'supervisor';
          if (isAssigned && !triggeredRemindersRef.current.has(rem.id)) {
            triggeredRemindersRef.current.add(rem.id);
            playReminderAlarmSound();
            triggerSystemNotification({
              title: '⏰ RECORDATORIO OLAM: ' + rem.clientName,
              body: rem.observations || rem.additionalNotes || 'Es momento de atender el compromiso pactado con esta farmacia.',
              tag: rem.id
            });
            setActiveAlertReminder(rem);
          }
        }
      });
    };

    const intervalId = setInterval(checkReminders, 15000); // Revisar cada 15s
    checkReminders();

    return () => {
      clearInterval(intervalId);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [currentUser]);

  // Theme switch effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('olam_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('olam_theme', 'light');
    }
  }, [darkMode]);

  // Guardar continuamente el estado completo del espacio de trabajo ante cierres forzados / reinicios
  useEffect(() => {
    if (!currentUser || !workspaceRestoredRef.current) return;
    saveWorkspaceSnapshot(currentUser, {
      activeTab,
      modals: {
        showReportModal,
        showCashModal,
        cashModalTarget,
        showDirectoryModal,
        showFormulariosModal,
        showSupervisionModal,
        showAjustesModal,
        showAdminTicketsModal,
        showVendorChatModal,
        showConnectionsModal,
        showOtpModal,
        showLogoutOtpModal,
        showSupabaseModal,
        showTiendaModal,
        showSupervisorRemindersModal
      },
      scrollY: typeof window !== 'undefined' ? (window.scrollY || 0) : 0
    });
  }, [
    currentUser,
    activeTab,
    showReportModal,
    showCashModal,
    cashModalTarget,
    showDirectoryModal,
    showFormulariosModal,
    showSupervisionModal,
    showAjustesModal,
    showAdminTicketsModal,
    showVendorChatModal,
    showConnectionsModal,
    showOtpModal,
    showLogoutOtpModal,
    showSupabaseModal,
    showTiendaModal,
    showSupervisorRemindersModal
  ]);

  useEffect(() => {
    if (!currentUser || !workspaceRestoredRef.current || typeof window === 'undefined') return;
    let scrollTimer = null;
    const persistScrollNow = () => {
      if (!currentUser || !workspaceRestoredRef.current) return;
      saveWorkspaceSnapshot(currentUser, { scrollY: window.scrollY || 0 });
    };
    const handleScroll = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(persistScrollNow, 220);
    };
    const handleHiddenOrUnload = (ev) => {
      if (document.visibilityState === 'hidden' || ev?.type === 'pagehide' || ev?.type === 'beforeunload') {
        persistScrollNow();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pagehide', handleHiddenOrUnload);
    window.addEventListener('beforeunload', handleHiddenOrUnload);
    document.addEventListener('visibilitychange', handleHiddenOrUnload);
    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pagehide', handleHiddenOrUnload);
      window.removeEventListener('beforeunload', handleHiddenOrUnload);
      document.removeEventListener('visibilitychange', handleHiddenOrUnload);
    };
  }, [currentUser]);

  async function loadInitialData() {
    try {
      // Depuración automática de visitas y puntos de prueba huérfanos de Josué y Elio en almacenamiento local
      try {
        const storedVisitsKey = 'drogueriaElOlamVisits_v129';
        const rawVisits = localStorage.getItem(storedVisitsKey);
        if (rawVisits) {
          const parsed = JSON.parse(rawVisits);
          const cleaned = parsed.filter(v => {
            const n = v.vendorName || '';
            return !n.includes('Josue') && !n.includes('Josué') && !n.includes('Elio');
          });
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(storedVisitsKey, JSON.stringify(cleaned));
          }
        }
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith('olam_gps_tracking_')) {
            const rawPts = localStorage.getItem(k);
            if (rawPts) {
              const pts = JSON.parse(rawPts);
              const cleanedPts = pts.filter(p => {
                const n = p.vendorName || p.vendor_name || '';
                return !n.includes('Josue') && !n.includes('Josué') && !n.includes('Elio');
              });
              localStorage.setItem(k, JSON.stringify(cleanedPts));
            }
          }
        });
      } catch (_) {}

      // Sync any offline/retry visits first
      await syncPendingVisits();
      
      const [vList, viList] = await Promise.all([
        getVendorsList(),
        getVisitsList()
      ]);
      setVendors(vList);
      setVisits(deduplicateVisitsList(viList));
    } catch (e) {
      console.error('Error loading data:', e);
    } finally {
      setLoadingInitial(false);
    }
  }

  // Login handler
  const handleLoginSuccess = (session) => {
    setCurrentUser(session);
    applyRestoredWorkspace(session, { restoreModals: false });
    if (session.role === 'vendor' || (session.name && session.name !== 'Administrador')) {
      recordVendorLoginSession(session);
    }
    loadInitialData();
  };

  // Logout handler
  const handleLogout = () => {
    // Si es un vendedor en campo, bloquear la salida con contraseña de supervisor
    if (currentUser?.role === 'vendor') {
      setShowLogoutSupervisorModal(true);
      return;
    }
    // Si es administrador, cerrar directamente
    executeLogout();
  };

  const executeLogout = () => {
    setShowLogoutSupervisorModal(false);
    resetAllModalStates();
    stopSilentTracking();
    workspaceRestoredRef.current = false;
    clearUserRecoverySnapshotsOnExplicitLogout(currentUser);
    const userToRevoke = currentUser?.name || currentUser?.username;
    clearSession(userToRevoke);
    setCurrentUser(null);
  };

  // When a visit is added
  const handleVisitAdded = (newVisit) => {
    if (!newVisit) return;
    setVisits(prev => deduplicateVisitsList([newVisit, ...prev]));
    syncCashFromVisits([newVisit], newVisit.vendorName || currentUser?.name);
  };

  // When vendors are updated
  const handleVendorUpdated = async () => {
    const updated = await getVendorsList();
    setVendors(updated);
  };

  // When clicking "Ver GPS" on a visit
  const handleOpenMapLocation = (visit) => {
    setTargetMapVisit(visit);
    setActiveTab('map');
  };

  // If not logged in, show Login
  if (!currentUser) {
    return <LoginModal onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        onLogout={handleLogout}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenReportModal={() => setShowReportModal(true)}
        onOpenCashModal={() => {
          setCashModalTarget({ vendorName: null, reportId: null });
          setShowCashModal(true);
        }}
        onOpenDirectoryModal={() => setShowDirectoryModal(true)}
        onOpenFormulariosModal={() => setShowFormulariosModal(true)}
        onOpenSupervisionModal={() => setShowSupervisionModal(true)}
        onOpenAjustesModal={() => setShowAjustesModal(true)}
        onOpenSupportTicketsModal={() => setShowAdminTicketsModal(true)}
        onOpenVendorSupportChat={() => setShowVendorChatModal(true)}
        onOpenConnectionsModal={() => setShowConnectionsModal(true)}
        onOpenOtpModal={() => setShowOtpModal(true)}
        onOpenLogoutOtpModal={() => setShowLogoutOtpModal(true)}
        onOpenRemindersModal={() => setShowSupervisorRemindersModal(true)}
        onOpenSupabaseModal={() => setShowSupabaseModal(true)}
        onOpenTiendaModal={() => setShowTiendaModal(true)}
        pendingTicketsCount={pendingTicketsCount}
        onlineVendors={onlineVendors}
        connectionNotifications={connectionNotifications}
        onClearConnectionNotifications={() => setConnectionNotifications([])}
        onMarkNotificationsRead={() => {
          setConnectionNotifications(prev => prev.map(n => ({ ...n, unread: false })));
        }}
      />

      {/* Notificación Toast Flotante: Vendedor en Línea (Visible para Administrador) */}
      {vendorOnlineToast && currentUser?.role === 'admin' && (
        <div className="fixed top-20 right-3 sm:right-6 z-[9999] max-w-sm w-[92vw] sm:w-96 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-4 rounded-2xl shadow-2xl border-2 border-emerald-400 backdrop-blur-xl animate-fadeIn transition-all">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 rounded-xl relative shrink-0 shadow-inner">
                <Wifi size={22} className="animate-pulse" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400"></span>
                </span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-950/90 px-2 py-0.5 rounded-full border border-emerald-500/50 shadow-sm">
                    🟢 En Línea Ahora
                  </span>
                  <span className="text-[10px] text-slate-300 font-medium">{vendorOnlineToast.time}</span>
                </div>
                <p className="font-extrabold text-sm text-white mt-1 leading-snug">
                  {vendorOnlineToast.name}
                </p>
                <p className="text-xs text-blue-200 mt-0.5">
                  {vendorOnlineToast.route || 'Ruta en campo'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setVendorOnlineToast(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title="Cerrar notificación"
            >
              <X size={16} />
            </button>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-700/60 flex items-center justify-between text-xs">
            <span className="text-[11px] text-slate-300 truncate max-w-[190px]">
              {vendorOnlineToast.device || 'Dispositivo en campo'}
            </span>
            <button
              onClick={() => {
                setVendorOnlineToast(null);
                setShowConnectionsModal(true);
              }}
              className="px-2.5 py-1 bg-emerald-500/25 hover:bg-emerald-500 text-emerald-200 hover:text-white rounded-lg font-bold transition-all border border-emerald-400/40 cursor-pointer"
            >
              Ver Conexiones
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 md:pb-8">
        
        {/* ADMIN VIEWS */}
        {currentUser.role === 'admin' && (
          <>
            {activeTab === 'supervision' && (
              <SupervisionForm
                currentUser={currentUser}
                autoAuth={true}
                onOpenTiendaModal={() => setShowTiendaModal(true)}
              />
            )}

            {activeTab === 'dashboard' && (
              <AdminDashboard
                vendors={vendors}
                visits={visits}
                onNavigate={(tab) => setActiveTab(tab)}
                onLogout={handleLogout}
                onOpenDirectoryModal={() => setShowDirectoryModal(true)}
                onOpenFormulariosModal={() => setShowFormulariosModal(true)}
                onOpenSupervisionModal={() => setShowSupervisionModal(true)}
                onOpenAjustesModal={() => setShowAjustesModal(true)}
                onOpenConnectionsModal={() => setShowConnectionsModal(true)}
                onOpenOtpModal={() => setShowOtpModal(true)}
                onOpenLogoutOtpModal={() => setShowLogoutOtpModal(true)}
                onOpenSupabaseModal={() => setShowSupabaseModal(true)}
                onOpenTiendaModal={() => setShowTiendaModal(true)}
                onlineVendors={onlineVendors}
              />
            )}

            {activeTab === 'vendors' && (
              <AdminVendorManagement
                onVendorUpdated={handleVendorUpdated}
                onlineVendors={onlineVendors}
              />
            )}

            {activeTab === 'frequency' && (
              <VendorAnalytics
                vendors={vendors}
                visits={visits}
              />
            )}

            {activeTab === 'visits' && (
              <VisitsListAndFilters
                visits={visits}
                currentUser={currentUser}
                onVisitsChange={loadInitialData}
                onOpenMapLocation={handleOpenMapLocation}
                onOpenReportModal={() => setShowReportModal(true)}
              />
            )}

            {activeTab === 'map' && (
              <LiveVendorTrackingMap
                visits={visits}
                vendors={vendors}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'export' && (
              <ExportModal
                visits={visits}
                vendors={vendors}
              />
            )}
          </>
        )}

        {/* VENDOR & SUPERVISOR VIEWS */}
        {(currentUser.role === 'vendor' || currentUser.role === 'supervisor') && (
          <>
            {activeTab === 'register' && (
              <VisitRegistration
                currentUser={currentUser}
                onVisitAdded={handleVisitAdded}
                allVisits={visits}
                onLogout={handleLogout}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {/* Apartado Visitas a la par de Registro: Información de primera mano de hoy */}
            {activeTab === 'my_visits' && (
              <VisitsListAndFilters
                visits={visits}
                currentUser={currentUser}
                onVisitsChange={loadInitialData}
                onOpenMapLocation={handleOpenMapLocation}
                onOpenReportModal={() => setShowReportModal(true)}
                onNavigate={(tab) => setActiveTab(tab)}
                pageTitle="Visitas del Día (Información de Primera Mano)"
                isFirstHandView={true}
              />
            )}

            {/* Apartado Información General: Base de Datos e Historial Completo */}
            {activeTab === 'info_general' && (
              <VisitsListAndFilters
                visits={visits}
                currentUser={currentUser}
                onVisitsChange={loadInitialData}
                onOpenMapLocation={handleOpenMapLocation}
                onOpenReportModal={() => setShowReportModal(true)}
                onNavigate={(tab) => setActiveTab(tab)}
                pageTitle="Información General de Visitas"
                isFirstHandView={false}
              />
            )}

            {activeTab === 'my_goal' && currentUser?.role === 'admin' && (
              <DailyGoalWidget
                currentUser={currentUser}
                visits={visits}
                vendors={vendors}
                onOpenReportModal={() => setShowReportModal(true)}
              />
            )}
          </>
        )}

      </main>

      {/* Official Vendor & Admin Report Modal */}
      {(showReportModal || activeTab === 'report') && (
        <VendorReportModal
          isOpen={true}
          onClose={() => {
            setShowReportModal(false);
            if (activeTab === 'report') {
              setActiveTab(currentUser?.role === 'admin' ? 'dashboard' : 'my_visits');
            }
          }}
          currentUser={currentUser}
          visits={visits}
          vendors={vendors}
          onVisitAdded={handleVisitAdded}
          onOpenCashModal={(vendorName, reportId) => {
            setCashModalTarget({ vendorName, reportId });
            setShowCashModal(true);
          }}
        />
      )}

      {/* Modal Reporte Cobros en Efectivo (conforme formato PDF solicitado) */}
      {showCashModal && (
        <CashCollectionsModal
          isOpen={true}
          onClose={() => {
            setShowCashModal(false);
            setCashModalTarget({ vendorName: null, reportId: null });
          }}
          currentUser={currentUser}
          vendors={vendors}
          visits={visits}
          initialVendorName={cashModalTarget?.vendorName}
          initialReportId={cashModalTarget?.reportId}
        />
      )}

      {/* Modal Carga Masiva de Clientes desde Excel (Panel Administrador) */}
      {showDirectoryModal && (
        <AdminClientDirectoryModal
          isOpen={true}
          onClose={() => setShowDirectoryModal(false)}
          visits={visits}
        />
      )}

      {/* Módulo Oficial de Formularios Droguería El Olam */}
      <FormulariosOlamModal
        isOpen={showFormulariosModal}
        onClose={() => setShowFormulariosModal(false)}
        currentUser={currentUser}
      />

      {/* Modal de Bloqueo de Salida con Contraseña de Supervisor */}
      <SupervisorLogoutModal
        isOpen={showLogoutSupervisorModal}
        onClose={() => setShowLogoutSupervisorModal(false)}
        onConfirmLogout={executeLogout}
        vendorName={currentUser?.name}
      />

      {/* Modal Oficial: Panel Central de Supervisión (Compromisos, Ventas y Cobros) */}
      <CentralSupervisionModal
        isOpen={showSupervisionModal}
        onClose={() => setShowSupervisionModal(false)}
      />

      {/* Modal: Ajustes del Sistema (Configuración de Vendedores, Equipos y Metas) */}
      <AjustesSistemaModal
        isOpen={showAjustesModal}
        onClose={() => setShowAjustesModal(false)}
      />

      {/* Modal del Administrador: Gestión de Solicitudes y Chat de Soporte */}
      {showAdminTicketsModal && (
        <AdminSupportTicketsModal
          isOpen={true}
          onClose={() => {
            setShowAdminTicketsModal(false);
            const stats = getAdminSupportStats();
            setPendingTicketsCount(stats.totalPending);
          }}
          currentUser={currentUser}
        />
      )}

      {/* Modal del Vendedor: Chat Privado con el Administrador */}
      {showVendorChatModal && (
        <VendorSupportChatModal
          isOpen={true}
          onClose={() => setShowVendorChatModal(false)}
          currentUser={currentUser}
        />
      )}

      {/* Modal del Administrador: Historial y Registro de Conexiones de Vendedores en Línea */}
      <AdminVendorConnectionsModal
        isOpen={showConnectionsModal}
        onClose={() => setShowConnectionsModal(false)}
        onlineVendors={onlineVendors}
      />

      {/* Modal Bóveda de Claves 2.0 (OTP - Un Solo Toque) */}
      <AdminOtpVaultModal
        isOpen={showOtpModal}
        onClose={() => setShowOtpModal(false)}
      />

      {/* Modal Bóveda de Claves de Cierre de Sesión (Logout OTP) */}
      <AdminLogoutOtpModal
        isOpen={showLogoutOtpModal}
        onClose={() => setShowLogoutOtpModal(false)}
      />

      {/* Modal del Administrador: Monitoreo y Reanudación de Servidor Supabase */}
      <AdminSupabaseStatusModal
        isOpen={showSupabaseModal}
        onClose={() => setShowSupabaseModal(false)}
      />

      {/* Modal de Monitoreo de Recordatorios & Seguimiento para Supervisor / Admin */}
      {showSupervisorRemindersModal && (
        <SupervisorRemindersModal
          isOpen={true}
          onClose={() => setShowSupervisorRemindersModal(false)}
          currentUser={currentUser}
        />
      )}

      {/* Modal de Alerta Activa en Vivo de Recordatorio (Desactivación obligatoria) */}
      {activeAlertReminder && (
        <ActiveReminderAlertModal
          reminder={activeAlertReminder}
          onClose={() => setActiveAlertReminder(null)}
          currentUser={currentUser}
          onCompleted={(completedRem) => {
            console.log('Recordatorio completado y desactivado:', completedRem);
          }}
        />
      )}

      {/* Modal Oficial: Tienda Virtual y Catálogo Droguería El Olam */}
      {showTiendaModal && (
        <TiendaVirtualModal
          isOpen={true}
          onClose={() => setShowTiendaModal(false)}
          currentUser={currentUser}
          vendors={vendors}
        />
      )}

      {/* Herramienta Visual para Seleccionar y Marcar Cambios (100% oculta por defecto; solo se activa si se presiona Ctrl+Shift+S) */}
      <VisualFeedbackSelector />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 mb-16 md:mb-0 text-center text-xs text-slate-400">
        <p>© 2026 Droguería El Olam • Sistema de Control y Rendimiento de Visitas Diarias</p>
      </footer>
    </div>
  );
}

