'use client';

import { useState } from 'react';
import { usePWA, useServiceWorker, getInstallInstructions } from '@/app/lib/pwaUtils';

export default function PWABanner() {
  const { isInstallable, isInstalled, isOffline, installPWA } = usePWA();
  const { hasUpdate, updateSW } = useServiceWorker();
  const [isDismissed, setIsDismissed] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  // Don't show banner if already installed, dismissed, or not installable
  if (isInstalled || isDismissed || (!isInstallable && !hasUpdate && !isOffline)) {
    return null;
  }

  return (
    <>
      {/* Offline Indicator */}
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 bg-orange-500 text-white px-4 py-2 text-center text-sm font-medium z-50">
          <div className="flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            You&apos;re offline. Changes will sync when connection is restored.
          </div>
        </div>
      )}

      {/* PWA Install Banner */}
      {isInstallable && !isDismissed && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-4 z-40">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                📖
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Install Journal KB
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Install the app for quick access and offline writing
              </p>
              
              {showInstructions && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 p-2 bg-slate-50 dark:bg-slate-700/50 rounded">
                  {getInstallInstructions()}
                </p>
              )}
            </div>
            
            <button
              onClick={() => setIsDismissed(true)}
              className="flex-shrink-0 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              title="Dismiss"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="flex gap-2 mt-3">
            <button
              onClick={installPWA}
              className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md transition-colors"
            >
              Install App
            </button>
            <button
              onClick={() => setShowInstructions(!showInstructions)}
              className="px-3 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-xs font-medium rounded-md transition-colors"
            >
              {showInstructions ? 'Hide' : 'How?'}
            </button>
          </div>
        </div>
      )}

      {/* App Update Banner */}
      {hasUpdate && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg shadow-lg p-4 z-40">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </div>
            </div>
            
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-green-900 dark:text-green-100">
                Update Available
              </h3>
              <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                A new version of Journal KB is ready
              </p>
            </div>
          </div>
          
          <div className="flex gap-2 mt-3">
            <button
              onClick={updateSW}
              className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-md transition-colors"
            >
              Update Now
            </button>
            <button
              onClick={() => setIsDismissed(true)}
              className="px-3 py-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 text-xs font-medium rounded-md transition-colors"
            >
              Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}