import { BadRequestException } from '@nestjs/common';
import { CoAuthorRewardsService } from './co-author-rewards.service';

describe('CoAuthorRewardsService', () => {
  const service = new CoAuthorRewardsService();

  describe('parseCoAuthors', () => {
    it('reads Co-authored-by trailers from a merge commit', () => {
      const message = [
        'feat: add split rewards (#8)',
        '',
        'Co-authored-by: Ada Lovelace <ada@example.com>',
        'Co-authored-by: Grace Hopper <grace@example.com>',
      ].join('\n');

      expect(service.parseCoAuthors(message)).toEqual([
        { name: 'Ada Lovelace', email: 'ada@example.com' },
        { name: 'Grace Hopper', email: 'grace@example.com' },
      ]);
    });

    it('is case-insensitive and de-duplicates emails', () => {
      const message = [
        'co-authored-by: Ada <ada@example.com>',
        'Co-Authored-By: Ada Again <ADA@example.com>',
        'Signed-off-by: Someone <someone@example.com>',
      ].join('\n');

      expect(service.parseCoAuthors(message)).toEqual([
        { name: 'Ada', email: 'ada@example.com' },
      ]);
    });

    it('returns an empty list when there are no trailers', () => {
      expect(service.parseCoAuthors('fix: typo\n\nNo trailers here')).toEqual(
        [],
      );
      expect(service.parseCoAuthors(null)).toEqual([]);
    });
  });

  describe('splitEqually', () => {
    it('conserves the full reward when it does not divide evenly', () => {
      const shares = service.splitEqually(100, ['a', 'b', 'c']);

      const total = shares.reduce((sum, share) => sum + share.amount, 0);
      expect(total).toBeCloseTo(100, 7);
      expect(service.sharesAddUp(100, shares)).toBe(true);
      expect(shares[0].amount).toBeCloseTo(33.3333334, 7);
    });

    it('splits a reward between two recipients exactly', () => {
      const shares = service.splitEqually(50, ['a', 'b']);

      expect(shares).toEqual([
        { address: 'a', amount: 25 },
        { address: 'b', amount: 25 },
      ]);
      expect(service.sharesAddUp(50, shares)).toBe(true);
    });

    it('rejects an empty recipient list', () => {
      expect(() => service.splitEqually(10, [])).toThrow(BadRequestException);
    });
  });

  describe('splitByShares', () => {
    it('applies custom basis-point shares that add up to 100%', () => {
      const shares = service.splitByShares(100, [
        { address: 'a', shareBps: 6000 },
        { address: 'b', shareBps: 4000 },
      ]);

      expect(shares).toEqual([
        { address: 'a', amount: 60 },
        { address: 'b', amount: 40 },
      ]);
      expect(service.sharesAddUp(100, shares)).toBe(true);
    });

    it('assigns the rounding remainder to the last recipient', () => {
      const shares = service.splitByShares(100, [
        { address: 'a', shareBps: 3333 },
        { address: 'b', shareBps: 3333 },
        { address: 'c', shareBps: 3334 },
      ]);

      expect(service.sharesAddUp(100, shares)).toBe(true);
    });

    it('rejects shares that do not add up to the full reward', () => {
      expect(() =>
        service.splitByShares(100, [
          { address: 'a', shareBps: 5000 },
          { address: 'b', shareBps: 4000 },
        ]),
      ).toThrow(BadRequestException);
    });

    it('rejects non-positive shares', () => {
      expect(() =>
        service.splitByShares(100, [
          { address: 'a', shareBps: 10000 },
          { address: 'b', shareBps: 0 },
        ]),
      ).toThrow(BadRequestException);
    });
  });
});
