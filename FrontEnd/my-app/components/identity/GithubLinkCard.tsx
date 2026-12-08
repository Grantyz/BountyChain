'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWallet } from '@/context/WalletContext';
import { ConnectButton } from '@/components/wallet/ConnectButton';
import {
  getMyGithubLink,
  githubLoginUrl,
  linkGithubAccount,
  requestGithubChallenge,
  type GithubWalletLink,
} from '@/lib/api/identity';

type Status = 'idle' | 'verifying' | 'linked' | 'error';

export function GithubLinkCard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { address, isConnected, signTransaction } = useWallet();
  const [link, setLink] = useState<GithubWalletLink | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);

  const githubProof = searchParams?.get('githubProof') ?? null;
  const oauthError = searchParams?.get('error') ?? null;

  useEffect(() => {
    let cancelled = false;
    getMyGithubLink()
      .then((existing) => {
        if (!cancelled) setLink(existing);
      })
      .catch(() => {
        // Not signed in, or the request failed: the card still lets the user link.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const verifyAndLink = useCallback(async () => {
    if (!githubProof || !address) return;
    setStatus('verifying');
    setError(null);
    try {
      const { challenge, networkPassphrase } = await requestGithubChallenge(
        githubProof,
        address
      );
      const signed = await signTransaction(challenge, {
        networkPassphrase,
        address,
      });
      const linked = await linkGithubAccount(githubProof, address, signed);
      setLink(linked);
      setStatus('linked');
      router.replace('/settings/github');
    } catch (err) {
      setStatus('error');
      setError(
        err instanceof Error ? err.message : 'Could not verify the wallet'
      );
    }
  }, [githubProof, address, signTransaction, router]);

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
        GitHub account
      </h2>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        A verified GitHub link lets BountyChain pay the right contributor even
        before a wallet is connected. Linking requires both a GitHub sign-in and
        a signature from your Stellar wallet.
      </p>

      {link ? (
        <dl className="mt-4 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
          <div className="flex gap-2">
            <dt className="font-medium">GitHub:</dt>
            <dd>{link.githubUsername ?? link.githubId}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium">Wallet:</dt>
            <dd className="font-mono text-xs">{link.stellarAddress}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          No GitHub account linked yet.
        </p>
      )}

      {oauthError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          GitHub sign-in did not complete ({oauthError}).
        </p>
      )}

      {githubProof ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            GitHub verified.{' '}
            {isConnected
              ? 'Sign the SEP-10 challenge with your wallet to finish linking.'
              : 'Connect your Stellar wallet to finish linking.'}
          </p>
          {isConnected ? (
            <button
              type="button"
              onClick={verifyAndLink}
              disabled={status === 'verifying'}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {status === 'verifying'
                ? 'Waiting for signature…'
                : 'Sign and link'}
            </button>
          ) : (
            <ConnectButton />
          )}
        </div>
      ) : (
        <a
          href={githubLoginUrl()}
          className="mt-4 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900"
        >
          {link ? 'Relink GitHub' : 'Sign in with GitHub'}
        </a>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
