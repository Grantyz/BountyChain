/**
 * Claims API – rewards escrowed for a GitHub account without a linked wallet.
 *
 * Endpoints (under /api/v1/claims):
 *  GET  /mine   – pending claimable rewards for the linked GitHub account
 *  POST /claim  – claim every pending reward for the linked account
 */

import { get, post } from './client';

export interface ClaimableReward {
  id: string;
  githubId: string;
  amount: string;
  asset: string;
  status: 'pending' | 'claimed' | 'reclaimed' | 'failed';
  deadlineAt: string;
  claimedAt: string | null;
  transactionHash: string | null;
}

export interface ClaimRewardsResult {
  claimed: ClaimableReward[];
  skipped: Array<{ id: string; reason: string }>;
}

export async function getMyClaimableRewards(): Promise<ClaimableReward[]> {
  return get<ClaimableReward[]>('/claims/mine');
}

export async function claimRewards(): Promise<ClaimRewardsResult> {
  return post<ClaimRewardsResult>('/claims/claim');
}
