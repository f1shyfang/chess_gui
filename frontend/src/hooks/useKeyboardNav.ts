import { useEffect } from 'react';

interface KeyboardNavOptions {
  onPrev?: () => void;
  onNext?: () => void;
  onFirst?: () => void;
  onLast?: () => void;
  onFlip?: () => void;
  onReset?: () => void;
  onTakeback?: () => void;
  enabled?: boolean;
}

export function useKeyboardNav(options: KeyboardNavOptions, deps: any[] = []) {
  const { onPrev, onNext, onFirst, onLast, onFlip, onReset, onTakeback, enabled = true } = options;

  useEffect(() => {
    if (!enabled) return;

    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowLeft':  onPrev?.();     break;
        case 'ArrowRight': onNext?.();     break;
        case 'Home':       onFirst?.();    break;
        case 'End':        onLast?.();     break;
        case 'f': case 'F': onFlip?.();   break;
        case 'r': case 'R': onReset?.();  break;
        case 't': case 'T': onTakeback?.(); break;
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
