/**
 * Tests for OfflineModeProvider – FE-027
 *
 * Verifies that the page content always renders and that a connectivity
 * banner is shown when the device is offline or the API is unreachable.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { OfflineModeProvider } from './OfflineModeProvider';

// ---------------------------------------------------------------------------
// Mock useNetworkStatus so we control the network state in each test.
// ---------------------------------------------------------------------------

const mockRecheckApi = vi.fn().mockResolvedValue(undefined);

const networkStatusMock = {
  isOnline: true,
  isApiReachable: true,
  recheckApi: mockRecheckApi,
};

vi.mock('@/lib/hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => networkStatusMock,
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('OfflineModeProvider', () => {
  beforeEach(() => {
    mockRecheckApi.mockClear();
    networkStatusMock.isOnline = true;
    networkStatusMock.isApiReachable = true;
  });

  it('renders children without a banner when online and API is reachable', () => {
    render(
      <OfflineModeProvider>
        <span data-testid="child">content</span>
      </OfflineModeProvider>
    );
    expect(screen.getByTestId('child')).toBeDefined();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('keeps rendering children and shows the offline banner when the device is offline', () => {
    networkStatusMock.isOnline = false;
    networkStatusMock.isApiReachable = false;

    render(
      <OfflineModeProvider>
        <span data-testid="child">content</span>
      </OfflineModeProvider>
    );

    expect(screen.getByTestId('child')).toBeDefined();
    expect(screen.getByTestId('offline-banner')).toBeDefined();
    expect(screen.getByText(/you are offline/i)).toBeDefined();
  });

  it('keeps rendering children and shows the API banner when the API is unreachable', () => {
    networkStatusMock.isOnline = true;
    networkStatusMock.isApiReachable = false;

    render(
      <OfflineModeProvider>
        <span data-testid="child">content</span>
      </OfflineModeProvider>
    );

    expect(screen.getByTestId('child')).toBeDefined();
    expect(screen.getByTestId('api-unreachable-banner')).toBeDefined();
    expect(
      screen.getByText(/could not reach the bountychain api/i)
    ).toBeDefined();
  });

  it('calls recheckApi when "Try again" is clicked', async () => {
    networkStatusMock.isOnline = true;
    networkStatusMock.isApiReachable = false;

    render(
      <OfflineModeProvider>
        <span>content</span>
      </OfflineModeProvider>
    );

    await act(async () => {
      screen.getByRole('button', { name: /try again/i }).click();
    });

    expect(mockRecheckApi).toHaveBeenCalledTimes(1);
  });

  it('hides the banner when it is dismissed', async () => {
    networkStatusMock.isOnline = true;
    networkStatusMock.isApiReachable = false;

    render(
      <OfflineModeProvider>
        <span data-testid="child">content</span>
      </OfflineModeProvider>
    );

    await act(async () => {
      screen
        .getByRole('button', { name: /dismiss connection notice/i })
        .click();
    });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('child')).toBeDefined();
  });

  it('shows no banner when enabled is false, regardless of network state', () => {
    networkStatusMock.isOnline = false;
    networkStatusMock.isApiReachable = false;

    render(
      <OfflineModeProvider enabled={false}>
        <span data-testid="child">content</span>
      </OfflineModeProvider>
    );

    expect(screen.getByTestId('child')).toBeDefined();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
