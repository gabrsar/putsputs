import { useCallback, useEffect, useRef, useState } from 'react';

const autosaveInterval = 5_000;

export function useLocalAutosave(key: string, value: object) {
  const [status, setStatus] = useState<'pending' | 'saved' | 'error'>('pending');
  const latest = useRef(value);
  const saved = useRef<{ key: string; value: object } | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  latest.current = value;

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const draft = latest.current;
    if (saved.current?.key === key && saved.current.value === draft) return;
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      saved.current = { key, value: draft };
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }, [key]);

  useEffect(() => {
    function saveOnHide() {
      if (document.visibilityState === 'hidden') flush();
    }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', saveOnHide);
    return () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', saveOnHide);
    };
  }, [flush]);

  useEffect(() => {
    if (saved.current?.key === key && saved.current.value === value) return;
    setStatus('pending');
    // Edits replace the pending snapshot without postponing its deadline.
    if (timer.current === undefined) timer.current = window.setTimeout(flush, autosaveInterval);
  }, [key, value, flush]);

  return status;
}
