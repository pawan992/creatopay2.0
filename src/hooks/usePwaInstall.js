import { useCallback, useEffect, useState } from 'react';

let cachedPrompt = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn(cachedPrompt));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    cachedPrompt = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    cachedPrompt = null;
    notifyListeners();
  });
}

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function checkIsIos() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(() => cachedPrompt);
  const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());
  const isIos = checkIsIos();

  useEffect(() => {
    const syncPrompt = (promptEvent) => {
      setDeferredPrompt(promptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    listeners.add(syncPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    // Sync immediately in case event fired before mount
    setDeferredPrompt(cachedPrompt);
    setIsInstalled(checkIsStandalone());

    return () => {
      listeners.delete(syncPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!cachedPrompt) {
      return { status: 'manual' };
    }

    try {
      await cachedPrompt.prompt();
      const choice = await cachedPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        cachedPrompt = null;
        notifyListeners();
        setIsInstalled(true);
        return { status: 'accepted' };
      }
      return { status: 'dismissed' };
    } catch {
      return { status: 'manual' };
    }
  }, []);

  return {
    canNativeInstall: Boolean(deferredPrompt),
    isInstalled,
    isIos,
    promptInstall,
  };
}