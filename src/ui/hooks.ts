import { useEffect, useState } from 'react';

function query(q: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
}

/** True when the person asked for reduced motion (U29 to U31, U34). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => query('(prefers-reduced-motion: reduce)'));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/** Initial theme from prefers-color-scheme (U26). */
export function preferredTheme(): 'light' | 'dark' {
  return query('(prefers-color-scheme: dark)') ? 'dark' : 'light';
}
