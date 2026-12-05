import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/**
 * Wires the Android back button/gesture (and the Escape key on web) to an in-app handler.
 * The handler must return true when it consumed the event (closed a modal, left a detail view…).
 * When it returns false on the native app, the app is exited as Android would normally do.
 */
export function useBackHandler(handler: () => boolean): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && handlerRef.current()) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let removeNative: (() => void) | undefined;
    let disposed = false;
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('backButton', () => {
        if (!handlerRef.current()) {
          void CapacitorApp.exitApp();
        }
      }).then((listener) => {
        if (disposed) {
          void listener.remove();
        } else {
          removeNative = () => void listener.remove();
        }
      });
    }

    return () => {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
      removeNative?.();
    };
  }, []);
}
