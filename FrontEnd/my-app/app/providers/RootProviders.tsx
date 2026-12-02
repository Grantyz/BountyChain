'use client';

import React, { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './ThemeProvider';
import { AuthProvider } from './AuthProvider';
import { AnalyticsProvider } from './AnalyticsProvider';
import { WalletProvider } from '@/context/WalletContext';
import { ToastProvider } from '@/components/notifications/Toast';
import { AppErrorBoundary } from '@/components/error/ErrorBoundary';
import { A11yAnnouncerProvider } from '@/components/a11y/A11yAnnouncer';
import { OfflineModeProvider } from '@/components/providers/OfflineModeProvider';
import { queryClient } from '@/lib/query/client';

/**
 * RootProviders Component
 *
 * Combines all client-side providers with safe hydration checks.
 * This ensures:
 * - No hydration mismatches from localStorage/window access
 * - Proper ordering of context providers
 * - Safe initialization of async providers
 * - Better error handling with boundaries
 *
 * Providers render on the server too, so the page content is in the first
 * HTML response and the homepage shows immediately.
 *
 * Provider Hierarchy:
 * 1. ThemeProvider - Theme management
 * 2. QueryClientProvider - React Query shared cache
 * 3. AppErrorBoundary - Error boundary for the app
 * 4. ToastProvider - Toast notifications
 * 5. WalletProvider - Stellar wallet integration
 * 6. AuthProvider - Authentication state
 * 7. AnalyticsProvider - Analytics tracking
 * 8. OfflineModeProvider - Connection banner (never blocks the page)
 * 9. A11yAnnouncerProvider - Accessibility announcements
 */
interface RootProvidersProps {
  children: ReactNode;
}

export function RootProviders({ children }: RootProvidersProps) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AppErrorBoundary>
          <ToastProvider>
            <WalletProvider>
              <AuthProvider>
                <AnalyticsProvider>
                  <OfflineModeProvider>
                    <A11yAnnouncerProvider>{children}</A11yAnnouncerProvider>
                  </OfflineModeProvider>
                </AnalyticsProvider>
              </AuthProvider>
            </WalletProvider>
          </ToastProvider>
        </AppErrorBoundary>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
