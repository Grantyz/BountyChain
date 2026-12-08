'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { ConnectButton } from '@/components/wallet/ConnectButton';
import {
  claimRewards,
  getMyClaimableRewards,
  type ClaimableReward,
  type ClaimRewardsResult,
} from '@/lib/api/claims';

function statusCodeOf(error: unknown): number | undefined {
  return error && typeof error === 'object'
    ? (error as { statusCode?: number }).statusCode
    : undefined;
}

export function ClaimRewardsPanel() {
  const { isAuthenticated, isLoading } = useAuth();
  const [rewards, setRewards] = useState<ClaimableReward[]>([]);
  const [result, setResult] = useState<ClaimRewardsResult | null>(null);
  const [needsGithubLink, setNeedsGithubLink] = useState(false);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      setRewards(await getMyClaimableRewards());
      setNeedsGithubLink(false);
    } catch (err) {
      if (statusCodeOf(err) === 403) {
        setNeedsGithubLink(true);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load rewards');
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleClaim = async () => {
    setClaiming(true);
    setError(null);
    try {
      const claimed = await claimRewards();
      setResult(claimed);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not claim your rewards'
      );
    } finally {
      setClaiming(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-40 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
          Sign in to see your rewards
        </h2>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Connect the Stellar wallet linked to your GitHub account. Rewards paid
          to contributors without a wallet wait here until you claim them.
        </p>
        <div className="mt-4">
          <ConnectButton />
        </div>
      </div>
    );
  }

  if (needsGithubLink) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/40">
        <h2 className="text-lg font-semibold text-amber-900 dark:text-amber-200">
          Link your GitHub account first
        </h2>
        <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
          Claimable rewards are held for your GitHub account. Verify the link,
          then come back to claim.
        </p>
        <Link
          href="/settings"
          className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          Link GitHub
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
            Claimable rewards
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Unclaimed rewards return to the funder after their deadline.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClaim}
          disabled={claiming || rewards.length === 0}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {claiming ? 'Claiming…' : 'Claim all'}
        </button>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-zinc-500">Loading rewards…</p>
      ) : rewards.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing to claim right now.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-zinc-100 dark:divide-zinc-800">
          {rewards.map((reward) => (
            <li
              key={reward.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span className="font-semibold text-zinc-900 dark:text-white">
                {reward.amount} {reward.asset}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                Claim before{' '}
                {new Date(reward.deadlineAt).toLocaleDateString(undefined, {
                  dateStyle: 'medium',
                })}
              </span>
            </li>
          ))}
        </ul>
      )}

      {result && (
        <p className="mt-4 text-sm text-green-700 dark:text-green-400">
          Claimed {result.claimed.length} reward
          {result.claimed.length === 1 ? '' : 's'}.
          {result.skipped.length > 0 &&
            ` ${result.skipped.length} could no longer be claimed.`}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
