import { BountyParser, BountySpec } from './bounty-parser';

describe('BountyParser', () => {
  let parser: BountyParser;

  beforeEach(() => {
    parser = new BountyParser();
  });

  describe('parseLabel', () => {
    it.each([
      ['bounty:50-USDC', { amount: '50', asset: 'USDC' }],
      ['bounty:0.5-XLM', { amount: '0.5', asset: 'XLM' }],
      ['bounty:123456.789-ABCD', { amount: '123456.789', asset: 'ABCD' }],
      ['  bounty:50-USDC  ', { amount: '50', asset: 'USDC' }],
    ])('parses valid label %s', (label: string, expected: BountySpec) => {
      expect(parser.parseLabel(label)).toEqual(expected);
    });

    it.each([
      'bounty:USDC',
      'bounty:-5-USDC',
      'bounty:5',
      'bounty:5 USDC',
      'other:5-USDC',
      'bounty:5-USDC-extra',
    ])('returns null for invalid label %s', (label: string) => {
      expect(parser.parseLabel(label)).toBeNull();
    });
  });

  describe('parseComment', () => {
    it.each([
      ['/bounty 50 USDC', { amount: '50', asset: 'USDC' }],
      ['/bounty 0.5 XLM', { amount: '0.5', asset: 'XLM' }],
      ['/bounty   123.45   ABCD', { amount: '123.45', asset: 'ABCD' }],
      ['/bounty 50 USDC\nsome other text', { amount: '50', asset: 'USDC' }],
    ])('parses valid command %s', (comment: string, expected: BountySpec) => {
      expect(parser.parseComment(comment)).toEqual(expected);
    });

    it.each([
      '/bounty USDC',
      '/bounty -5 USDC',
      '/bounty 5',
      '/bounty 5 USDC extra',
      'bounty 5 USDC',
      '/bounty 5 USDC\n/bounty 6 XLM',
    ])('returns null for invalid command %s', (comment: string) => {
      expect(parser.parseComment(comment)).toBeNull();
    });
  });
});
