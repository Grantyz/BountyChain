# github-app module changelog

All notable changes to the `github-app` backend module are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- GitHub App webhook endpoint (`POST /github-app/webhook`) for `issues` and
  `issue_comment` events, with `X-Hub-Signature-256` verification against
  `GITHUB_APP_WEBHOOK_SECRET`.
- Bounty creation from a `bounty:<amount>-<asset>` issue label or a
  `/bounty <amount> <asset>` issue comment. The bot comment marks the bounty as
  **unfunded** and includes a funding link for the escrow deposit.
- Replay protection via a unique `X-GitHub-Delivery` record, so a repeated
  delivery is acknowledged without creating the bounty twice.
- `parseBountyLabel`, `parseBountyCommand` and `parseBountyTrigger` utilities
  with unit tests.
- `github_bounties` and `github_webhook_deliveries` tables and their reversible
  migration.
- `markBountyFunded` lifecycle hook for the escrow-deposit flow.

### Configuration

- `GITHUB_APP_WEBHOOK_SECRET`, `GITHUB_APP_TOKEN` and
  `BOUNTY_FUNDING_BASE_URL` (documented in `BackEnd/.env.example`).
