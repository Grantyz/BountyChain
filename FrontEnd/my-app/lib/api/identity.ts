/**
 * Identity API – GitHub OAuth + SEP-10 account linking.
 *
 * Endpoints (under /api/v1/identity/github):
 *  GET  /            – start the GitHub OAuth flow (browser redirect)
 *  POST /challenge   – build a SEP-10 challenge for a GitHub proof
 *  POST /link        – verify the signed challenge and store the link
 *  GET  /me          – the caller's verified link
 */

import { env } from '@/lib/config/env';
import { get, post } from './client';

export interface GithubWalletLink {
  githubId: string;
  githubUsername: string | null;
  stellarAddress: string;
  verifiedAt: string;
}

export interface GithubChallenge {
  challenge: string;
  networkPassphrase: string;
  expiresAt: string;
}

/** Where the browser should go to start the GitHub OAuth flow. */
export function githubLoginUrl(): string {
  return `${env.apiBaseUrl()}/api/v1/identity/github`;
}

/**
 * The caller's verified link, or null when the account has not linked GitHub
 * yet (the API answers 404 in that case).
 */
export async function getMyGithubLink(): Promise<GithubWalletLink | null> {
  try {
    return await get<GithubWalletLink>('/identity/github/me');
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      (error as { statusCode?: number }).statusCode === 404
    ) {
      return null;
    }
    throw error;
  }
}

/** Build the SEP-10 challenge that the wallet must sign. */
export async function requestGithubChallenge(
  githubProof: string,
  stellarAddress: string
): Promise<GithubChallenge> {
  return post<GithubChallenge>('/identity/github/challenge', {
    githubProof,
    stellarAddress,
  });
}

/** Submit the signed SEP-10 challenge and persist the verified link. */
export async function linkGithubAccount(
  githubProof: string,
  stellarAddress: string,
  challenge: string
): Promise<GithubWalletLink> {
  return post<GithubWalletLink>('/identity/github/link', {
    githubProof,
    stellarAddress,
    challenge,
  });
}
