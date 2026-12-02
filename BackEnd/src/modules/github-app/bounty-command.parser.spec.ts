import {
  parseBountyCommand,
  parseBountyLabel,
  parseBountyTrigger,
} from './bounty-command.parser';

describe('bounty command parser', () => {
  describe('parseBountyLabel', () => {
    it('parses amount and asset from a standard bounty label', () => {
      expect(parseBountyLabel('bounty:50-USDC')).toEqual({
        amount: '50',
        asset: 'USDC',
      });
    });

    it('normalises the asset code to upper case', () => {
      expect(parseBountyLabel('bounty:12.5-xlm')).toEqual({
        amount: '12.5',
        asset: 'XLM',
      });
    });

    it('accepts a space instead of a dash', () => {
      expect(parseBountyLabel('bounty: 100 USDC')).toEqual({
        amount: '100',
        asset: 'USDC',
      });
    });

    it('trims surrounding whitespace', () => {
      expect(parseBountyLabel('  bounty:1-USDC  ')).toEqual({
        amount: '1',
        asset: 'USDC',
      });
    });

    it('rejects labels that are not bounty labels', () => {
      expect(parseBountyLabel('bug')).toBeNull();
      expect(parseBountyLabel('bounty')).toBeNull();
      expect(parseBountyLabel(undefined)).toBeNull();
    });

    it('rejects zero and non-numeric amounts', () => {
      expect(parseBountyLabel('bounty:0-USDC')).toBeNull();
      expect(parseBountyLabel('bounty:abc-USDC')).toBeNull();
    });

    it('rejects amounts with more than seven decimal places', () => {
      expect(parseBountyLabel('bounty:1.12345678-USDC')).toBeNull();
    });

    it('rejects asset codes longer than twelve characters', () => {
      expect(parseBountyLabel('bounty:10-ABCDEFGHIJKLM')).toBeNull();
    });
  });

  describe('parseBountyCommand', () => {
    it('parses a /bounty command from a comment', () => {
      expect(parseBountyCommand('/bounty 50 USDC')).toEqual({
        amount: '50',
        asset: 'USDC',
      });
    });

    it('finds the command among surrounding markdown lines', () => {
      const body = ['Thanks for the report!', '', '  /bounty 25 xlm  '].join(
        '\n',
      );
      expect(parseBountyCommand(body)).toEqual({ amount: '25', asset: 'XLM' });
    });

    it('returns null when there is no command', () => {
      expect(parseBountyCommand('please fix this')).toBeNull();
      expect(parseBountyCommand('')).toBeNull();
      expect(parseBountyCommand(null)).toBeNull();
    });

    it('rejects incomplete or malformed commands', () => {
      expect(parseBountyCommand('/bounty 50')).toBeNull();
      expect(parseBountyCommand('/bounty USDC 50')).toBeNull();
      expect(parseBountyCommand('/bounty 0 USDC')).toBeNull();
      expect(parseBountyCommand('/bounty 50 USDC extra')).toBeNull();
    });
  });

  describe('parseBountyTrigger', () => {
    it('prefers the label over the comment body', () => {
      expect(
        parseBountyTrigger({
          label: 'bounty:10-XLM',
          commentBody: '/bounty 20 USDC',
        }),
      ).toEqual({ amount: '10', asset: 'XLM' });
    });

    it('falls back to the command when no bounty label is present', () => {
      expect(
        parseBountyTrigger({
          label: 'enhancement',
          commentBody: '/bounty 20 USDC',
        }),
      ).toEqual({ amount: '20', asset: 'USDC' });
    });

    it('returns null when neither source matches', () => {
      expect(
        parseBountyTrigger({ label: 'bug', commentBody: 'hello' }),
      ).toBeNull();
    });
  });
});
