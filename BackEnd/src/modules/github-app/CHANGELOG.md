# github-app module changelog

All notable changes to the `github-app` backend module are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Co-author reward splitting (#8): when a merged PR's merge commit has `Co-authored-by:` trailers, every co-author with a linked Stellar wallet is paid an equal share of the bounty through the atomic split-payout path. Co-authors without a wallet are skipped and never block the primary contributor.
- `GithubApiService.getMergeCommitMessage` reads a merge commit message for trailer parsing, returning `null` (rather than failing the release) when the API is unavailable.
- GitHub App webhook endpoint (`POST /github-app/webhook`) for `issues`,
  `issue_comment` and `pull_request` events, with `X-Hub-Signature-256`
  verification against `GITHUB_APP_WEBHOOK_SECRET`.
- Bounty creation from a `bounty:<amount>-<asset>` issue label or a
  `/bounty <amount> <asset>` issue comment. The bot comment marks the bounty as
  **unfunded** and includes a funding link for the escrow deposit.
- `markBountyFunded` lifecycle hook for the escrow-deposit flow.
- Automatic escrow release when a merged pull request closes a funded bounty
  issue: the PR author's GitHub account is resolved to a linked Stellar
  address, `approve_submission` is invoked on-chain, and the payout is queued.
  The PR receives a comment with the approval transaction hash and payout ID.
- Replay protection at two levels: a unique `X-GitHub-Delivery` record and an
  atomic `funded -> releasing` bounty transition, so a replayed webhook never
  pays twice. Pull requests closed without merging release nothing.
- `parseBountyLabel`, `parseBountyCommand`, `parseBountyTrigger` and
  `parseClosingIssueNumbers` utilities with unit tests.
- `github_bounties` and `github_webhook_deliveries` tables and their reversible
  migration.

### Configuration

- `GITHUB_APP_WEBHOOK_SECRET`, `GITHUB_APP_TOKEN`,
  `GITHUB_BOUNTY_VERIFIER_ADDRESS` and `BOUNTY_FUNDING_BASE_URL` (documented in
  `BackEnd/.env.example`).
