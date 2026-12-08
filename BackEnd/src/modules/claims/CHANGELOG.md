# claims module changelog

All notable changes to the `claims` backend module are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this module adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Claimable rewards for contributors without a linked wallet. Rewards are
  escrowed in a Stellar claimable balance whose unconditional claimant is a
  server-held escrow account and whose funder becomes a claimant after
  `CLAIM_RECLAIM_DAYS` (90 by default). `POST /claims/claim` claims the
  balances and forwards them to the linked wallet in one transaction, and a
  daily job reclaims expired rewards for the funder. Closes #6.
