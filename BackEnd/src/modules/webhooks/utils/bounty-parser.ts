import { Injectable } from '@nestjs/common';

export interface BountySpec {
  amount: string;
  asset: string;
}

const LABEL_PATTERN = /^bounty:(\d+(?:\.\d+)?)-([a-zA-Z0-9]+)$/;
const COMMAND_PATTERN = /^\/bounty\s+(\d+(?:\.\d+)?)\s+([a-zA-Z0-9]+)$/;

@Injectable()
export class BountyParser {
  parseLabel(label: string): BountySpec | null {
    const match = label.trim().match(LABEL_PATTERN);
    if (!match) {
      return null;
    }

    return {
      amount: match[1],
      asset: match[2].toUpperCase(),
    };
  }

  parseComment(commentBody: string): BountySpec | null {
    const firstLine = commentBody.trim().split(/\r?\n/)[0].trim();
    const match = firstLine.match(COMMAND_PATTERN);
    if (!match) {
      return null;
    }

    return {
      amount: match[1],
      asset: match[2].toUpperCase(),
    };
  }

  parseAny(input: string, isComment = false): BountySpec | null {
    return isComment ? this.parseComment(input) : this.parseLabel(input);
  }
}
