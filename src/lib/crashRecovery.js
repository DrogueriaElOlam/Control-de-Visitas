// Sistema centralizado de auto-guardado y recuperación ante cierres forzados, cuelgues o reinicios.
// Mantiene por separado el snapshot por usuario (pestaña, modales abiertos, filtros, borradores y scroll)
// para restaurar exactamente el estado de trabajo al volver a entrar, limpiándose solo al cerrar sesión manualmente.

const WORKSPACE_PREFIX = 'olam_crash_workspace_v1:';
const MODULE_PREFIX = 'olam_crash_module_v1:';
const LAST_USER_KEY = 'olam_crash_last_user_v1';

export function getRecoveryUserKey(user) {
  const raw = typeof user === 'string'
    ? user
    : (user?.username || user?.name || '');
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
  if (clean) {
    try { localStorage.setItem(LAST_USER_KEY, clean); } catch (_) {}
    return clean;
  }
  try {
    return localStorage.getItem(LAST_USER_KEY) || 'anon';
  } catch (_) {
    return 'anon';
  }
}

function safeReadJson(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  try {
    const rawSess = sessionStorage.getItem(key);
    if (rawSess) return JSON.parse(rawSess);
  } catch (_) {}
  return null;
}

function pruneNonEssentialCachesForRecovery() {
  const expendable = ['olam_tienda_views_log_v1', 'olam_tienda_orders_history_v1'];
  expendable.forEach((k) => {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length > 10) {
        arr.length = 10;
        localStorage.setItem(k, JSON.stringify(arr));
      }
    } catch (_) {
      try { localStorage.removeItem(k); } catch (_) {}
    }
  });
}

function safeWriteJson(key, value) {
  try {
    const json = JSON.stringify(value);
    try { sessionStorage.setItem(key, json); } catch (_) {}
    try {
      localStorage.setItem(key, json);
    } catch (_) {
      pruneNonEssentialCachesForRecovery();
      try {
        localStorage.setItem(key, json);
      } catch (_) {}
    }
    return true;
  } catch (_) {
    return false;
  }
}

function safeRemoveKey(key) {
  try { localStorage.removeItem(key); } catch (_) {}
  try { sessionStorage.removeItem(key); } catch (_) {}
}

export function loadWorkspaceSnapshot(user) {
  const uKey = getRecoveryUserKey(user);
  const snap = safeReadJson(`${WORKSPACE_PREFIX}${uKey}`);
  return snap && typeof snap === 'object' ? snap : null;
}

export function saveWorkspaceSnapshot(user, partialOrFull) {
  const uKey = getRecoveryUserKey(user);
  const key = `${WORKSPACE_PREFIX}${uKey}`;
  const prev = safeReadJson(key);
  const next = {
    ...(prev && typeof prev === 'object' ? prev : {}),
    ...(partialOrFull && typeof partialOrFull === 'object' ? partialOrFull : {}),
    updatedAt: Date.now()
  };
  return safeWriteJson(key, next);
}

export function loadModuleRecoveryState(moduleName, user) {
  if (!moduleName) return null;
  const uKey = getRecoveryUserKey(user);
  const parsed = safeReadJson(`${MODULE_PREFIX}${uKey}:${moduleName}`);
  return parsed && typeof parsed === 'object' ? parsed : null;
}

export function saveModuleRecoveryState(moduleName, stateObj, user) {
  if (!moduleName) return false;
  const uKey = getRecoveryUserKey(user);
  return safeWriteJson(`${MODULE_PREFIX}${uKey}:${moduleName}`, {
    ...(stateObj && typeof stateObj === 'object' ? stateObj : {}),
    updatedAt: Date.now()
  });
}

export function clearModuleRecoveryState(moduleName, user) {
  if (!moduleName) return;
  const uKey = getRecoveryUserKey(user);
  safeRemoveKey(`${MODULE_PREFIX}${uKey}:${moduleName}`);
}

function getStorageKeysSafe(storage) {
  if (!storage) return [];
  try {
    if (typeof storage.key === 'function' && typeof storage.length === 'number') {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k) keys.push(k);
      }
      return keys;
    }
  } catch (_) {}
  try {
    return Object.keys(storage);
  } catch (_) {
    return [];
  }
}

export function clearUserRecoverySnapshotsOnExplicitLogout(user) {
  const uKey = getRecoveryUserKey(user);
  safeRemoveKey(`${WORKSPACE_PREFIX}${uKey}`);
  const prefix = `${MODULE_PREFIX}${uKey}:`;
  [typeof localStorage !== 'undefined' ? localStorage : null, typeof sessionStorage !== 'undefined' ? sessionStorage : null].forEach((st) => {
    if (!st) return;
    getStorageKeysSafe(st).forEach((k) => {
      if (k.startsWith(prefix)) {
        try { st.removeItem(k); } catch (_) {}
      }
    });
  });
}

export function clearOpenModalsFromAllWorkspaces() {
  [typeof localStorage !== 'undefined' ? localStorage : null, typeof sessionStorage !== 'undefined' ? sessionStorage : null].forEach((st) => {
    if (!st) return;
    getStorageKeysSafe(st).forEach((k) => {
      if (!k.startsWith(WORKSPACE_PREFIX)) return;
      try {
        const raw = st.getItem(k);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          parsed.modals = {};
          st.setItem(k, JSON.stringify(parsed));
        }
      } catch (_) {
        try { st.removeItem(k); } catch (__) {}
      }
    });
  });
}

export function clearAllRecoverySnapshots() {
  [typeof localStorage !== 'undefined' ? localStorage : null, typeof sessionStorage !== 'undefined' ? sessionStorage : null].forEach((st) => {
    if (!st) return;
    getStorageKeysSafe(st).forEach((k) => {
      if (k.startsWith(WORKSPACE_PREFIX) || k.startsWith(MODULE_PREFIX) || k === LAST_USER_KEY) {
        try { st.removeItem(k); } catch (_) {}
      }
    });
  });
}
