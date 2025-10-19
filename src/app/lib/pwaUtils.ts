import { useEffect, useState, useCallback } from 'react';

export interface PWAInstallPrompt {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isOffline: boolean;
  installPrompt: PWAInstallPrompt | null;
}

export function usePWA() {
  const [pwaState, setPWAState] = useState<PWAState>({
    isInstallable: false,
    isInstalled: false,
    isOffline: false,
    installPrompt: null
  });

  // Check if app is installed
  const checkIfInstalled = useCallback(() => {
    // Check if running in standalone mode (installed PWA)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    // Check for iOS standalone
    const isIOSStandalone = 'standalone' in window.navigator && (window.navigator as any).standalone;
    
    return isStandalone || isIOSStandalone;
  }, []);

  // Install the PWA
  const installPWA = useCallback(async () => {
    if (pwaState.installPrompt) {
      try {
        await pwaState.installPrompt.prompt();
        const { outcome } = await pwaState.installPrompt.userChoice;
        
        if (outcome === 'accepted') {
          console.log('PWA installed');
          setPWAState(prev => ({ 
            ...prev, 
            isInstalled: true, 
            isInstallable: false,
            installPrompt: null 
          }));
        }
      } catch (error) {
        console.error('Failed to install PWA:', error);
      }
    }
  }, [pwaState.installPrompt]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check initial states
    setPWAState(prev => ({
      ...prev,
      isInstalled: checkIfInstalled(),
      isOffline: !navigator.onLine
    }));

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      console.log('PWA install prompt available');
      
      setPWAState(prev => ({
        ...prev,
        isInstallable: true,
        installPrompt: e
      }));
    };

    // Listen for app installed
    const handleAppInstalled = () => {
      console.log('PWA was installed');
      setPWAState(prev => ({
        ...prev,
        isInstalled: true,
        isInstallable: false,
        installPrompt: null
      }));
    };

    // Listen for online/offline changes
    const handleOnline = () => {
      setPWAState(prev => ({ ...prev, isOffline: false }));
    };

    const handleOffline = () => {
      setPWAState(prev => ({ ...prev, isOffline: true }));
    };

    // Add event listeners
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkIfInstalled]);

  return {
    ...pwaState,
    installPWA
  };
}

export function useServiceWorker() {
  const [swState, setSwState] = useState({
    isSupported: false,
    isRegistered: false,
    isUpdating: false,
    hasUpdate: false,
    registration: null as ServiceWorkerRegistration | null
  });

  const registerSW = useCallback(async () => {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered:', registration);
        
        setSwState(prev => ({
          ...prev,
          isSupported: true,
          isRegistered: true,
          registration
        }));

        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            setSwState(prev => ({ ...prev, isUpdating: true }));
            
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setSwState(prev => ({
                  ...prev,
                  isUpdating: false,
                  hasUpdate: true
                }));
              }
            });
          }
        });

        return registration;
      } catch (error) {
        console.error('Service Worker registration failed:', error);
        setSwState(prev => ({ ...prev, isSupported: false }));
      }
    } else {
      console.log('Service Worker not supported');
      setSwState(prev => ({ ...prev, isSupported: false }));
    }
  }, []);

  const updateSW = useCallback(async () => {
    if (swState.registration && swState.hasUpdate) {
      try {
        await swState.registration.update();
        window.location.reload();
      } catch (error) {
        console.error('Service Worker update failed:', error);
      }
    }
  }, [swState.registration, swState.hasUpdate]);

  useEffect(() => {
    registerSW();
  }, [registerSW]);

  return {
    ...swState,
    registerSW,
    updateSW
  };
}

export function registerPWA(): Promise<ServiceWorkerRegistration | void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve();
  }

  return navigator.serviceWorker
    .register('/sw.js')
    .then((registration) => {
      console.log('PWA registered successfully:', registration);
      return registration;
    })
    .catch((error) => {
      console.error('PWA registration failed:', error);
    });
}

export function addToHomeScreen(): Promise<void> {
  return new Promise((resolve, reject) => {
    const beforeInstallPromptHandler = (e: any) => {
      e.preventDefault();
      e.prompt();
      e.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          resolve();
        } else {
          reject(new Error('User dismissed install prompt'));
        }
        window.removeEventListener('beforeinstallprompt', beforeInstallPromptHandler);
      });
    };

    window.addEventListener('beforeinstallprompt', beforeInstallPromptHandler);
    
    // Timeout after 5 seconds
    setTimeout(() => {
      window.removeEventListener('beforeinstallprompt', beforeInstallPromptHandler);
      reject(new Error('Install prompt not available'));
    }, 5000);
  });
}

export function checkPWADisplayMode(): 'browser' | 'standalone' | 'fullscreen' | 'minimal-ui' {
  if (typeof window === 'undefined') return 'browser';
  
  if (window.matchMedia('(display-mode: fullscreen)').matches) {
    return 'fullscreen';
  }
  if (window.matchMedia('(display-mode: standalone)').matches) {
    return 'standalone';
  }
  if (window.matchMedia('(display-mode: minimal-ui)').matches) {
    return 'minimal-ui';
  }
  return 'browser';
}

export function isPWAInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  
  const displayMode = checkPWADisplayMode();
  const isIOSStandalone = 'standalone' in window.navigator && (window.navigator as any).standalone;
  
  return displayMode === 'standalone' || displayMode === 'fullscreen' || isIOSStandalone;
}

export function canInstallPWA(): boolean {
  if (typeof window === 'undefined') return false;
  
  // Check if already installed
  if (isPWAInstalled()) return false;
  
  // Check if install prompt was shown (this would be stored in state)
  return true; // Simplified - in reality you'd check if beforeinstallprompt was fired
}

export function getInstallInstructions(): string {
  if (typeof window === 'undefined') return '';
  
  const userAgent = window.navigator.userAgent.toLowerCase();
  
  if (userAgent.includes('chrome') && !userAgent.includes('edg')) {
    return 'Click the install button in the address bar or the menu (⋮) > "Install Journal KB"';
  }
  
  if (userAgent.includes('firefox')) {
    return 'Click the home icon in the address bar or menu (≡) > "Install Journal KB"';
  }
  
  if (userAgent.includes('safari')) {
    return 'Tap the share button (□) and select "Add to Home Screen"';
  }
  
  if (userAgent.includes('edge')) {
    return 'Click the apps icon in the address bar or menu (⋯) > "Install Journal KB"';
  }
  
  return 'Look for an "Install App" or "Add to Home Screen" option in your browser menu';
}