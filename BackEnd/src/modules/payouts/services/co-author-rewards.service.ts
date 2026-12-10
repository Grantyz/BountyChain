import { BadRequestException, Injectable } from '@nestjs/common';

export interface CoAuthor {
  name: string;
  email: string;
}

export interface RewardShare {
  address: string;
  /** Amount in the payout asset, with at most 7 decimal places. */
  amount: number;
}

const STROOPS_PER_UNIT = 10_000_000;
const BPS_DENOMINATOR = 10_000;

const CO_AUTHOR_PATTERN =
  /^\s*co-authored-by:\s*(.+?)\s*<([^>\s]+@[^>\s]+)>\s*$/gim;

/**
 * Parses `Co-authored-by:` trailers from a commit message and splits a bounty
 * reward between the linked co-authors.
 *
 * Splitting works in stroops (7-decimal integers) so the returned shares always
 * add up to the full reward; any rounding remainder is assigned to the first
 * recipients instead of being dropped.
 */
@Injectable()
export class CoAuthorRewardsService {
  /**
   * Extracts co-authors from a merge commit message.
   *
   * GitHub appends trailers such as:
   *   `Co-authored-by: Ada Lovelace <ada@example.com>`
   * matching is case-insensitive and emails are de-duplicated.
   */
  parseCoAuthors(commitMessage: string | null | undefined): CoAuthor[] {
    if (!commitMessage) {
      return [];
    }

    const seen = new Set<string>();
    const authors: CoAuthor[] = [];

    for (const match of commitMessage.matchAll(CO_AUTHOR_PATTERN)) {
      const name = match[1].trim();
      const email = match[2].trim();
      const key = email.toLowerCase();

      if (!email || seen.has(key)) {
        continue;
      }

      seen.add(key);
      authors.push({ name, email });
    }

    return authors;
  }

  /** Splits `totalAmount` equally between the given addresses. */
  splitEqually(totalAmount: number, addresses: string[]): RewardShare[] {
    const totalStroops = this.toStroops(totalAmount);

    if (addresses.length === 0) {
      throw new BadRequestException('At least one recipient is required');
    }

    if (addresses.length > 20) {
      throw new BadRequestException(
        'A reward can be split between at most 20 recipients',
      );
    }

    const base = Math.floor(totalStroops / addresses.length);
    let remainder = totalStroops - base * addresses.length;

    return addresses.map((address) => {
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      return { address, amount: (base + extra) / STROOPS_PER_UNIT };
    });
  }

  /**
   * Splits `totalAmount` by basis-point shares.
   *
   * Shares must be whole basis points that add up to exactly 10,000 (100%).
   * The final recipient absorbs any rounding remainder so the total is exact.
   */
  splitByShares(
    totalAmount: number,
    shares: Array<{ address: string; shareBps: number }>,
  ): RewardShare[] {
    const totalStroops = this.toStroops(totalAmount);

    if (shares.length === 0) {
      throw new BadRequestException('At least one recipient is required');
    }

    if (shares.length > 20) {
      throw new BadRequestException(
        'A reward can be split between at most 20 recipients',
      );
    }

    let bpsTotal = 0;
    for (const share of shares) {
      if (
        !Number.isInteger(share.shareBps) ||
        share.shareBps <= 0 ||
        share.shareBps > BPS_DENOMINATOR
      ) {
        throw new BadRequestException(
          'Each share must be a positive whole number of basis points',
        );
      }
      bpsTotal += share.shareBps;
    }

    if (bpsTotal !== BPS_DENOMINATOR) {
      throw new BadRequestException(
        `Shares must add up to 10000 basis points (received ${bpsTotal})`,
      );
    }

    let assigned = 0;
    return shares.map((share, index) => {
      const isLast = index === shares.length - 1;
      const stroops = isLast
        ? totalStroops - assigned
        : Math.floor((totalStroops * share.shareBps) / BPS_DENOMINATOR);

      assigned += stroops;
      return { address: share.address, amount: stroops / STROOPS_PER_UNIT };
    });
  }

  /** True when every share is positive and they add up to `totalAmount`. */
  sharesAddUp(totalAmount: number, shares: RewardShare[]): boolean {
    const totalStroops = this.toStroops(totalAmount);
    const sum = shares.reduce(
      (accumulator, share) => accumulator + this.toStroops(share.amount),
      0,
    );
    return shares.length > 0 && sum === totalStroops;
  }

  private toStroops(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Reward amount must be greater than zero');
    }
    return Math.round(amount * STROOPS_PER_UNIT);
  }
}
