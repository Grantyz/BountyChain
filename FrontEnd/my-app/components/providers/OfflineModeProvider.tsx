'use client';

/**
 * OfflineModeProvider – FE-027
 *
 * Mounts `useNetworkStatus` once at the top of the tree so every descendant
 * reading `isOnline` / `isApiReachable` from the store stays in sync.
 *
 * Connectivity problems never block the page. The app always renders its
 * children, and a slim banner is shown above them when:
 *
 *  • the device is offline, or
 *  • the device is online but the API is not responding.
 *
 * Pages that need the API handle their own loading and error states, so the
 * homepage and other static content stay usable without the backend.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { RefreshCw, ServerCrash, WifiOff, X } from 'lucide-react';
import { useNetworkStatus } from '@/lib/hooks/useNetworkStatus';

interface OfflineModeProviderProps {
  children: React.ReactNode;
  /**
   * When `true` (default) the provider shows a connectivity banner when the
   * device is offline or the API is unreachable.
   *
   * Set to `false` to disable the banner (useful in tests or storybook).
   */
  enabled?: boolean;
}

export function OfflineModeProvider({
  children,
  enabled = true,
}: OfflineModeProviderProps) {
  const { isOnline, isApiReachable, recheckApi } = useNetworkStatus();
  const [isChecking, setIsChecking] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Network status is only known in the browser. Wait until after mount so
  // the server HTML never shows a misleading banner.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleRetry = useCallback(async () => {
    setIsChecking(true);
    try {
      await recheckApi();
    } finally {
      setIsChecking(false);
    }
  }, [recheckApi]);

  const problem = !isOnline ? 'offline' : !isApiReachable ? 'api' : null;
  const showBanner = mounted && enabled && problem !== null && !dismissed;

  return (
    <>
      {showBanner && (
        <div
          role="status"
          data-testid={
            problem === 'offline' ? 'offline-banner' : 'api-unreachable-banner'
          }
          className="flex items-center justify-center gap-3 px-4 py-2 text-sm bg-yellow-50 text-yellow-900 border-b border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-100 dark:border-yellow-800"
        >
          {problem === 'offline' ? (
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ServerCrash className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {problem === 'offline'
              ? 'You are offline. Some features are unavailable until your connection is back.'
              : 'We could not reach the BountyChain API. Browsing still works, but submitting quests and claiming rewards are unavailable.'}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isChecking}
            className="inline-flex items-center gap-1 font-medium underline underline-offset-2 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isChecking ? 'Checking…' : 'Try again'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss connection notice"
            className="p-1 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/50"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      {children}
    </>
  );
}
