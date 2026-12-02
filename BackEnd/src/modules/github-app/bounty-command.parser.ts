/**
 * Parser for the two GitHub-native ways a maintainer can fund a bounty:
 *
 *   - a label added to an issue:  `bounty:50-USDC`
 *   - a comment on an issue:      `/bounty 50 USDC`
 *
 * The parser is intentionally dependency-free and side-effect free so it can be
 * unit tested exhaustively and reused by both the webhook handler and tooling.
 */

export interface ParsedBountyTrigger {
  /** Normalised decimal amount, e.g. `50` or `12.5`. */
  amount: string;
  /** Upper-cased Stellar asset code, e.g. `USDC`. */
  asset: string;
}

/** Stellar asset codes are 1–12 alphanumeric characters. */
const ASSET_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,11}$/;

/** Positive decimal with up to 7 fractional digits (Stellar precision). */
const AMOUNT_PATTERN = /^\d+(?:\.\d{1,7})?$/;

const LABEL_PATTERN =
  /^bounty:\s*(\d+(?:\.\d{1,7})?)\s*[-_ ]\s*([A-Za-z0-9]+)$/i;

const COMMAND_PATTERN = /^\/bounty\s+(\d+(?:\.\d{1,7})?)\s+([A-Za-z0-9]+)$/i;

function normaliseAmount(rawAmount: string): string {
  // Drop redundant leading zeros and trailing fractional zeros while keeping
  // the exact decimal value (no floating point rounding).
  const [integerPart, fractionalPart = ''] = rawAmount.split('.');
  const normalisedInteger = integerPart.replace(/^0+(?=\d)/, '');
  const normalisedFraction = fractionalPart.replace(/0+$/, '');
  return normalisedFraction
    ? `${normalisedInteger}.${normalisedFraction}`
    : normalisedInteger;
}

function toTrigger(amount: string, asset: string): ParsedBountyTrigger | null {
  if (!AMOUNT_PATTERN.test(amount) || !ASSET_PATTERN.test(asset)) {
    return null;
  }

  const normalised = normaliseAmount(amount);
  if (Number(normalised) <= 0) {
    return null;
  }

  return { amount: normalised, asset: asset.toUpperCase() };
}

/** Parses an issue label such as `bounty:50-USDC`. */
export function parseBountyLabel(
  label: string | null | undefined,
): ParsedBountyTrigger | null {
  if (!label) {
    return null;
  }

  const match = LABEL_PATTERN.exec(label.trim());
  if (!match) {
    return null;
  }

  return toTrigger(match[1], match[2]);
}

/**
 * Parses a `/bounty <amount> <asset>` command from a comment body.
 *
 * The command must be on its own line; surrounding whitespace is ignored so
 * markdown code fences and trailing punctuation do not produce false positives.
 */
export function parseBountyCommand(
  commentBody: string | null | undefined,
): ParsedBountyTrigger | null {
  if (!commentBody) {
    return null;
  }

  for (const line of commentBody.split(/\r?\n/)) {
    const match = COMMAND_PATTERN.exec(line.trim());
    if (match) {
      return toTrigger(match[1], match[2]);
    }
  }

  return null;
}

/**
 * Resolves a bounty trigger from the two supported sources. Labels take
 * precedence over comments because a label is the more explicit maintainer
 * action.
 */
export function parseBountyTrigger(input: {
  label?: string | null;
  commentBody?: string | null;
}): ParsedBountyTrigger | null {
  return parseBountyLabel(input.label) ?? parseBountyCommand(input.commentBody);
}
