export interface ParsedBounty {
  amount: number;
  asset: string;
  raw: string;
}

export class BountyParser {
  private static readonly LABEL_REGEX = /^bounty:(\d+(?:\.\d+)?)\s*-?\s*([A-Z]{2,10})$/i;
  private static readonly COMMAND_REGEX = /^\/bounty\s+(\d+(?:\.\d+)?)\s+([A-Z]{2,10})$/i;

  static parseLabel(label: string): ParsedBounty | null {
    const match = label.trim().match(this.LABEL_REGEX);
    if (!match) return null;
    return {
      amount: parseFloat(match[1]),
      asset: match[2].toUpperCase(),
      raw: label,
    };
  }

  static parseCommand(comment: string): ParsedBounty | null {
    const match = comment.trim().match(this.COMMAND_REGEX);
    if (!match) return null;
    return {
      amount: parseFloat(match[1]),
      asset: match[2].toUpperCase(),
      raw: comment,
    };
  }
}
