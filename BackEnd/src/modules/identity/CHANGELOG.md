# identity module changelog

All notable changes to the `identity` backend module are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this module adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- GitHub OAuth + SEP-10 account linking. `GET /identity/github` starts the
  OAuth flow, the callback issues a short-lived GitHub proof, and
  `POST /identity/github/challenge` / `POST /identity/github/link` require a
  SEP-10 challenge signed by the wallet before storing the link.
- `github_wallet_links` table with unique GitHub ids; relinking replaces the
  address after a fresh proof, and an address cannot be linked to two GitHub
  accounts. Closes #7.
