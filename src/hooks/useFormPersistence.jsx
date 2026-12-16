import { useState, useEffect, useCallback } from 'react';

function readFormFallback(key) {
  try {
    const item = window.localStorage.getItem(key);
    if (item) return JSON.parse(item);
  } catch (_) {}
  try {
    const sess = window.sessionStorage.getItem(key);
    if (sess) return JSON.parse(sess);
  } catch (_) {}
  return null;
}

function writeFormFallback(key, values) {
  const serialized = JSON.stringify(values);
  try { window.sessionStorage.setItem(key, serialized); } catch (_) {}
  try {
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (_) {
    try {
      ['olam_tienda_views_log_v1', 'olam_tienda_orders_history_v1'].forEach((k) => {
        const raw = window.localStorage.getItem(k);
        if (!raw) return;
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 10) {
          arr.length = 10;
          window.localStorage.setItem(k, JSON.stringify(arr));
        }
      });
      window.localStorage.setItem(key, serialized);
      return true;
    } catch (_) {
      return false;
    }
  }
}

export function useFormPersistence(key, initialValues) {
  const [values, setValues] = useState(() => {
    try {
      const parsed = readFormFallback(key);
      return parsed !== null ? parsed : initialValues;
    } catch (error) {
      console.error('Error loading form data:', error);
      return initialValues;
    }
  });

  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    writeFormFallback(key, values);
    setLastSaved(new Date());
  }, [key, values]);

  const saveForm = useCallback(() => {
    const ok = writeFormFallback(key, values);
    if (ok) setLastSaved(new Date());
    return ok;
  }, [key, values]);

  return [values, setValues, saveForm, lastSaved];
}
