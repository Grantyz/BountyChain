# BountyChain

> **The contributor reputation and reward network for the internet workforce, built on Stellar.**

BountyChain turns open-source, freelance, community, grant and DAO contributions into **verifiable proof of work**, paid through **escrow-backed global payments**. Organisations fund work, verification happens automatically, payment is released in seconds, and contributors build a **portable reputation** that follows them across projects, communities and ecosystems.

Every completed task becomes more than a payment: a merged pull request, an approved milestone, a documentation update or a workshop becomes a verifiable record on the contributor's profile.

## The problem

The internet has made work global, but reputation is still fragmented. A developer may contribute on GitHub, take part in DAOs, finish freelance contracts, mentor communities and write documentation, yet that track record is scattered across dozens of platforms. At the same time:

- Freelancers face late payments and payment disputes.
- Open-source contributors struggle to get paid for their work.
- Grant recipients spend a lot of effort proving that milestones are done.
- Communities lack transparent incentive systems.
- Employers and organisations can't easily verify a contributor's real track record.
- Contributors rebuild trust from zero every time they join a new ecosystem.

Most platforms track tasks. Very few create portable, verifiable proof of contribution.

## The solution

Organisations lock rewards in **Soroban escrow contracts**. Contributors do the work. Verification happens automatically through GitHub events, CI, trusted reviewers, on-chain activity or approved oracles. Once the work is verified:

1. the payment is released automatically,
2. the contribution is recorded,
3. the contributor's reputation is updated, and
4. the history becomes publicly verifiable.

Every contribution is both a **payment event** and a **reputation event**. BountyChain turns payments into reputation, and reputation into opportunity.

### Contributor Passport

Each verified contribution updates the contributor's profile: completed bounties, merged pull requests, grant milestones, freelance engagements, community and governance contributions, reputation score, XP, level, skill badges and earnings history.

Unlike platform-specific ratings, the passport is **portable**, **publicly verifiable**, **tamper-resistant** and **based on real, paid work**, so contributors can move between projects without rebuilding trust from zero.

> **Today:** reputation, XP, levels, badges and payout history are recorded, and each wallet has a public profile page. **Next:** the portable passport linked to GitHub, with an embeddable badge and verifiable payout links ([#13](https://github.com/Grantyz/BountyChain/issues/13)).

### Ways to get paid

Any event that can be checked automatically, or signed off by a trusted person, can release a reward from escrow:

| Area | Get paid when… | How it is verified |
|---|---|---|
| **Code** | Your pull request is merged | GitHub webhook |
| | An issue you fixed is closed as resolved | Closing PR or commit |
| | Test coverage reaches the target | CI coverage report |
| | A bug is fixed with a regression test | The test fails on the old code and passes on the new |
| | A performance target is met | Benchmark run in CI |
| | A release is published | Git tag, or a package on npm or crates.io |
| | A security vulnerability you reported is confirmed | Maintainer confirmation (security bounty) |
| **Content and community** | Docs, a tutorial or a translation is merged or published | Merged change or reviewed link |
| | Your answer is accepted in GitHub Discussions | Accepted-answer event |
| | You run a workshop or meetup | Attendee check-in list |
| **Freelance** | A deliverable is accepted, or the client doesn't respond by the review deadline | Client sign-off, or automatic release after, for example, 7 days |
| | Time passes on an ongoing contract | Streaming payments, for example weekly |
| **Stellar** | A Soroban contract you wrote is deployed and verified | Contract on testnet or mainnet matches the reviewed code |
| | A dApp reaches an on-chain goal (users, transactions) | Oracle reading of on-chain data |
| | A grant milestone is approved | DAO vote |
| **Ongoing rewards** | You maintain a project (fast responses, regular releases) | Monthly maintainer stipend |
| | You rank at the top of the monthly leaderboard | Prize pool split among the top contributors |
| | You contribute several weeks in a row | Streak reward |
| | Someone you referred completes their first bounty | Referral reward |

Verification through GitHub webhooks, the oracle and reviewer approval works today; the other triggers are on the roadmap.

## Use cases

The same escrow, verification and reputation engine powers:

| Open source | Freelancing | Communities | Grants | DAOs |
|---|---|---|---|---|
| Contribution rewards, maintainer incentives, documentation and security bounties | Milestone contracts, escrow-backed agreements, cross-border payouts, retainers | Ambassador programmes, community quests, moderation rewards, events | Foundation grant distribution, milestone tracking, public accountability | Governance incentives, proposal rewards, treasury-funded tasks |

## What makes BountyChain different

Most bounty systems solve payments. **BountyChain solves trust**: escrow-backed payments, automated verification, portable reputation, cross-border settlement and contributor identity in one network, built on what Stellar does cheaply and globally.

| | Capability | Built on | Issue |
|---|---|---|---|
| 🏷️ | **GitHub-native bounties:** add `bounty:50-USDC` to an issue to lock the reward | GitHub App + Soroban escrow | [#4](https://github.com/Grantyz/BountyChain/issues/4) |
| ⚡ | **Paid the moment work is verified**, for example when the PR is merged | Webhooks + contract payout | [#5](https://github.com/Grantyz/BountyChain/issues/5) |
| 🎁 | **Claim without a wallet:** the reward waits until the contributor signs in | Stellar claimable balances | [#6](https://github.com/Grantyz/BountyChain/issues/6) |
| 🔗 | **One verified GitHub ↔ Stellar identity** | SEP-10 + GitHub OAuth | [#7](https://github.com/Grantyz/BountyChain/issues/7) |
| 👥 | **Co-authors share the reward** in one transaction | Multi-recipient payout | [#8](https://github.com/Grantyz/BountyChain/issues/8) |
| 💱 | **Fund in one asset, get paid in another** (XLM, EURC, USDC, local stablecoins) | Path payments | [#9](https://github.com/Grantyz/BountyChain/issues/9) |
| 🏦 | **Cash out to local currency** (bank, mobile money, MoneyGram) | Anchors (SEP-24) | [#10](https://github.com/Grantyz/BountyChain/issues/10) |
| 🔐 | **No seed phrases:** fingerprint or face ID wallet | Passkey smart wallets | [#11](https://github.com/Grantyz/BountyChain/issues/11) |
| ⛽ | **No XLM needed** to get started | Sponsored reserves + fee bumps | [#12](https://github.com/Grantyz/BountyChain/issues/12) |
| 🪪 | **Contributor Passport:** portable, verifiable proof of work | On-chain payout records | [#13](https://github.com/Grantyz/BountyChain/issues/13) |
| 📑 | **Milestone escrow** for freelance contracts and grants | Soroban escrow | [#14](https://github.com/Grantyz/BountyChain/issues/14) |
| 🌱 | **Matching-fund rounds** (quadratic funding) for open source | Soroban round contract | [#15](https://github.com/Grantyz/BountyChain/issues/15) |
| 🗝️ | **Multisig treasuries:** M-of-N release for teams and DAOs | Stellar multisig / Soroban | [#16](https://github.com/Grantyz/BountyChain/issues/16) |
| 🔍 | **Reviewers get paid** for validating contributions | GitHub reviews + split payout | [#17](https://github.com/Grantyz/BountyChain/issues/17) |
| 📊 | **Public explorer** of bounties and payouts | Indexer / subgraph | [#18](https://github.com/Grantyz/BountyChain/issues/18) |

## Feature status

| Feature | Status |
|---|---|
| Bounty management (criteria, deadlines, proof requirements) | ✅ Available |
| Soroban escrow contract | ✅ Available |
| Automated verification (GitHub webhooks, oracle, reviewer approval) | ✅ Available |
| Automatic payouts in USDC, XLM or any Stellar asset | ✅ Available |
| Reputation scoring, XP, levels and badges | ✅ Available |
| Dispute handling | ✅ Available |
| Analytics and leaderboards | ✅ Available |
| Contributor profile per wallet | ✅ Available |
| Portable Contributor Passport (GitHub-linked, embeddable, verifiable) | 🟡 In progress ([#13](https://github.com/Grantyz/BountyChain/issues/13)) |
| Receive a different asset than the one funded (path payments) | 🔜 Planned ([#9](https://github.com/Grantyz/BountyChain/issues/9)) |
| Local-currency cash-out | 🔜 Planned ([#10](https://github.com/Grantyz/BountyChain/issues/10)) |
| Milestone payments | 🔜 Planned ([#14](https://github.com/Grantyz/BountyChain/issues/14)) |
| Matching-fund rounds | 🔜 Planned ([#15](https://github.com/Grantyz/BountyChain/issues/15)) |
| DAO and multisig treasury support | 🔜 Planned ([#16](https://github.com/Grantyz/BountyChain/issues/16)) |
| Contributor Credit Score | 🔜 Planned |

## Roadmap

**Contributor Credit Score.** A non-financial trust score built from delivery consistency, contribution quality, completion rate, review quality, community reputation and long-term participation, so organisations can find trusted contributors before allocating grants, contracts or ecosystem funding.

**Verification beyond GitHub:**

| Technical | Community | Ecosystem | Knowledge | Professional |
|---|---|---|---|---|
| GitHub, GitLab, Bitbucket, CI/CD | Discord, Telegram, forum moderation, events | DAO governance, proposals, contract deployments, grants | Documentation, research, tutorials, education | Freelance milestones, consulting, long-term and team contracts |

## Open-source funding

BountyChain complements funding programmes such as **Drips**, **Gitcoin** and the **Stellar Community Fund**. Funding answers *who should receive resources?* BountyChain answers *who delivered the work?* Organisations define measurable outcomes, lock rewards transparently, verify contributions, pay contributors automatically and track their reputation over time, closing the loop from funding to delivery.

## Why Stellar?

- **Fast settlement:** rewards arrive in about five seconds, not days.
- **Micropayments:** fees are a fraction of a cent, so small and frequent rewards make sense.
- **Native assets:** pay in USDC, XLM, project-issued or ecosystem tokens, with trustlines built in.
- **Soroban:** secure, predictable and low-cost escrow, reputation and payout logic.
- **Onboarding and global reach:** claimable balances, path payments, anchors, passkeys and sponsored fees (see the table above) let anyone earn, convert and cash out without prior crypto experience.

Learn more: [Stellar Developers](https://developers.stellar.org/) | [Soroban Documentation](https://developers.stellar.org/docs/smart-contracts)

## Benefits

| Contributors | Organisations | Ecosystems |
|---|---|---|
| Instant global payouts, portable reputation, verifiable work history, fewer payment disputes | Transparent accountability, automated verification, trustless payouts, better contributor discovery, less admin work | Stronger incentives, more participation, accountable grants, transparent funding outcomes |

## Vision

BountyChain aims to be the **trust layer for distributed work**: a proof-of-work graph for internet-native contributors, the way LinkedIn became the graph for traditional employment.

> **Work once. Get paid instantly. Build reputation forever.**

## Architecture

```
┌──────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│  FrontEnd/my-app │      │   BackEnd            │      │  contracts/          │
│  Next.js         │◄────►│   NestJS             │◄────►│  bounty-chain        │
│  (App Router)    │      │  (REST + TypeORM)    │      │  Soroban (Rust)      │
│ • Bounty board   │      │ • Auth & RBAC        │      │ • Bounty registry    │
│ • Submissions    │      │ • Bounties & payouts │      │ • Escrow & payout    │
│ • Payout history │      │ • GitHub webhooks    │      │ • Reputation         │
│ • Wallet connect │      │ • Postgres + Redis   │      │ • Disputes & oracle  │
└──────────────────┘      └──────────────────────┘      └──────────────────────┘
          ▲                          ▲                             │
          │                          │ webhooks                    ▼
          │                  ┌───────┴───────┐            ┌──────────────────┐
          └──────────────────┤    GitHub     │            │  Stellar network │
                             │ issues & PRs  │            │  USDC · XLM      │
                             └───────────────┘            └──────────────────┘
```

- **FrontEnd/my-app**: Next.js (App Router) web client with the bounty board, submissions, payout history, reputation and wallet connect. Tested with Vitest and Playwright (a11y).
- **BackEnd**: NestJS API using **TypeORM** (PostgreSQL) and **Redis/BullMQ** for background jobs: auth, bounties, submissions, payouts, GitHub webhooks, notifications, moderation and analytics. Tested with Jest.
- **contracts/bounty-chain**: the Soroban (Rust) smart contract: bounty registry, escrow, payout, reputation, disputes and oracle. Tested with `cargo test`.

> In the code, a bounty is still called a **quest** (for example the `quests` module and `register_quest` in the contract). The terms mean the same thing.

### High-Level Flow

1. **Fund:** a maintainer or client creates a bounty and locks the reward (USDC, XLM or any Stellar asset) in the Soroban escrow. The API stores the description, criteria and linked GitHub issue.
2. **Work:** a contributor completes the task, such as opening a pull request that closes the issue.
3. **Verify:** the API checks the proof (GitHub webhook for a merged PR, CI coverage, an oracle, or reviewer approval) and calls the contract.
4. **Pay:** the contract releases the reward from escrow to the contributor's Stellar address in about five seconds, for a fraction of a cent.
5. **Build reputation:** the payout is recorded on-chain and the contributor's reputation, XP and badges update.

## Repository Structure

```
BountyChain/
├── BackEnd/                     # NestJS API (TypeORM + PostgreSQL + Redis/BullMQ)
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── common/             # logger, tracing, guards, interceptors, filters
│   │   ├── database/
│   │   │   ├── data-source.ts  # TypeORM DataSource (migrations CLI target)
│   │   │   └── migrations/     # TypeORM migrations
│   │   └── modules/            # auth, quests, submissions, payouts, stellar,
│   │                           # webhooks, notifications, moderation, jobs, ...
│   ├── test/                   # e2e / integration Jest configs
│   ├── docker-compose.yml      # local Postgres 15 + Redis 7
│   └── .env.example
├── FrontEnd/my-app/            # Next.js (App Router) web client
│   ├── app/                    # routes (locale-aware)
│   ├── components/             # quest, submission, rewards, admin, wallet, ...
│   ├── context/  lib/  store/  # wallet context, API client, hooks, state
│   └── .env.example
├── contracts/bounty-chain/       # Soroban / Rust smart contract
│   ├── src/                    # lib.rs, escrow.rs, payout.rs, dispute.rs, ...
│   ├── tests/                  # integration tests
│   ├── Makefile / Justfile     # build / test / deploy helpers
│   └── Cargo.toml
├── docs/                       # architecture, security, testing, API notes
├── scripts/                    # repo-level scripts
├── subgraph/                   # indexer
└── .github/                    # CI workflows, issue/PR templates, CODEOWNERS
```

## Getting Started

### Prerequisites

- **Node.js ≥ 20** (CI uses Node 20)
- **Bun ≥ 1.1** — the backend's TypeORM/migration scripts invoke `bun run …`
- **Rust (stable)** + the `wasm32-unknown-unknown` target, and the **Stellar CLI** (`stellar`) for the contract
- **Docker** (for local PostgreSQL + Redis) and **Git**

> Package-manager note: the BackEnd currently contains multiple lockfiles (`bun.lock`, `package-lock.json`, `pnpm-lock.yaml`); its scripts standardize on **Bun**. The FrontEnd uses npm/pnpm. Consolidating to a single package manager per app is a tracked cleanup task.

### Quickstart

```bash
# 1. Clone
git clone https://github.com/Grantyz/BountyChain.git
cd BountyChain

# 2. Start local infrastructure (PostgreSQL :5432, Redis :6379)
docker compose -f BackEnd/docker-compose.yml up -d

# 3. Backend  →  http://localhost:3001
cd BackEnd
cp .env.example .env             # set DATABASE_URL to the compose Postgres
bun install                      # (npm ci also works for install)
bun run migration:run            # apply TypeORM migrations
bun run start:dev

# 4. Frontend  →  http://localhost:3000   (in a new terminal)
cd FrontEnd/my-app
cp .env.example .env.local       # set NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
npm install
npm run dev

# 5. Contract (in a new terminal)
cd contracts/bounty-chain
cargo test                       # run the contract test suite
stellar contract build           # build the wasm  (or: just build / make build)
```

> These commands are derived from the projects' own `package.json` scripts, `docker-compose.yml`, and contract `Makefile`/`Justfile`. If a command drifts, those files are the source of truth — please open a PR to fix this section.

### Environment Variables

Each app ships an `.env.example` that is the authoritative list — copy it and fill in values.

**Backend (`BackEnd/.env` from `BackEnd/.env.example`)** — key variables:

```bash
NODE_ENV=development
PORT=3001
DATABASE_URL=postgres://user:password@localhost:5432/bountychain   # matches BackEnd/docker-compose.yml
# plus optional: LOG_*, TRACING_* (OpenTelemetry), DB_POOL_*, FF_* feature flags
```

**Frontend (`FrontEnd/my-app/.env.local` from `FrontEnd/my-app/.env.example`)** — key variables:

```bash
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_CONTRACT_ID=<deployed-contract-id>
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# optional: NEXT_PUBLIC_SENTRY_DSN, NEXT_PUBLIC_ANALYTICS_ID
```

## Smart Contract

The Soroban contract lives in `contracts/bounty-chain/`. Its authoritative public interface is `contracts/bounty-chain/src/lib.rs` (bounty registration, submission, approval, claim/payout, reputation, disputes, oracle) — see `contracts/bounty-chain/docs/` for details.

```bash
cd contracts/bounty-chain
cargo test                                   # tests
cargo fmt --all -- --check                   # format check (CI-enforced)
cargo clippy --all-targets --all-features -- -D warnings   # lints (CI-enforced)
stellar contract build                       # build release wasm

# Deploy to testnet (requires funded key + RPC configured)
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/bounty_chain.wasm \
  --source <account> --network testnet
```

`Makefile` / `Justfile` provide `build`, `test`, and `deploy` shortcuts.

## API

The backend exposes a REST API documented via OpenAPI/Swagger (generated in CI by the *OpenAPI Generation Check* workflow). Run the backend and browse the Swagger UI, or consult the generated OpenAPI spec, for the authoritative, always-current endpoint list — routes are intentionally not hardcoded here to avoid drift.

## Testing

```bash
# Backend (Jest)
cd BackEnd && bun run test           # unit
bun run test:integration             # integration (needs Postgres/Redis)
bun run test:e2e                     # e2e

# Frontend (Vitest + Playwright)
cd FrontEnd/my-app && npm run test   # unit/integration
npm run typecheck                    # tsc --noEmit
npm run test:a11y                    # accessibility (Playwright + axe)

# Contract (Rust)
cd contracts/bounty-chain && cargo test
```

## Continuous Integration

GitHub Actions gate every PR (see `.github/workflows/`):

- **backend-ci / backend-lint / backend-integration** — build, lint, and integration tests for `BackEnd`
- **backend-changelog** — enforces per-module `CHANGELOG.md` updates
- **frontend-ci / frontend-vitest-cache / accessibility** — build, unit, and a11y tests for `FrontEnd/my-app`
- **contract-ci** — `cargo build/test`, `fmt --check`, `clippy -D warnings`, and wasm build on Ubuntu + Windows
- **secret-scan** — scans for committed secrets
- **testnet-canary-deployment** — contract canary deploy to testnet

## Contributing

We welcome contributions. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and use the issue and pull-request templates:

- Issue templates: [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE) (architecture review, contract bug report, gas optimization)
- PR template: [`.github/pull_request_template.md`](.github/pull_request_template.md)
- Code ownership: [`.github/CODEOWNERS`](.github/CODEOWNERS)

Guidelines:

1. Fork and create a feature branch: `git checkout -b feat/<short-name>`
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`)
3. Add/keep tests passing and update the relevant module `CHANGELOG.md`
4. Lint, typecheck, and run the affected app's test suite before opening a PR

## Security

Please report vulnerabilities privately — see [SECURITY.md](SECURITY.md). Do not open public issues for security problems and never commit secrets or key material.

## Resources

- [Stellar Developers](https://developers.stellar.org/) · [Soroban Docs](https://developers.stellar.org/docs/smart-contracts)
- [Next.js](https://nextjs.org/docs) · [NestJS](https://docs.nestjs.com/) · [TypeORM](https://typeorm.io/) · [Rust](https://www.rust-lang.org/)

## License

Released under the [MIT License](LICENSE).
