# BountyChain

> **"BountyChain is a Stellar-powered contributor reputation and reward network that turns open-source, freelance, DAO, and community contributions into portable verifiable work credentials with instant escrow-backed payments.".**

## The problem

Millions of freelancers, open-source contributors and distributed teams struggle with **late payments**, **payment disputes** and **proving their contribution history** across platforms. Cross-border payouts are slow and expensive, and work done for one community rarely counts anywhere else.

## The solution

BountyChain uses **Stellar** and **Soroban smart contracts** to hold rewards in escrow, verify the work, and **release payment automatically** when the work is done. Every completed task builds a **portable, on-chain reputation** that contributors carry from project to project.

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

The same escrow and payout engine runs any kind of distributed work:

- **Open-source rewards** for contributors and maintainers
- **Team bounties** for internal tasks
- **Freelance contracts** with **milestone payments**
- **Community quests** for growth and engagement
- **Grants** and **DAO incentives**

## Features

| | Feature | Status |
|---|---|---|
| ✅ | Bounty management (criteria, deadlines, proof requirements) | Available |
| ✅ | Smart escrow in a Soroban contract | Available |
| ✅ | Automated verification (GitHub webhooks, oracle, reviewer approval) | Available |
| ✅ | Automatic payouts in Stellar assets | Available |
| ✅ | Reputation scoring (XP, levels, badges) | Available |
| ✅ | Dispute handling | Available |
| ✅ | Analytics and leaderboards | Available |
| ✅ | USDC settlement | Available (any Stellar asset can be the reward token) |
| 🔜 | Milestone payouts for freelance contracts | Planned |
| 🔜 | Cross-border payouts in the contributor's currency (path payments, anchor cash-out) | Planned |
| 🔜 | DAO governance support (multisig and DAO-funded bounties) | Planned |

## Benefits

- **Low transaction costs:** a payout costs a fraction of a cent, so even small bounties make sense
- **Global payouts:** contributors anywhere get paid in USDC or XLM within seconds, and can cash out through Stellar anchors
- **Transparent work history:** every task, approval and payment is recorded on-chain
- **Fewer disputes:** funds are locked up front and released by clear rules, with an on-chain dispute process when needed
- **Fast settlement:** Stellar finalises payments in about five seconds

## Why Stellar?

- **Payments first:** Stellar was built for fast, low-cost transfers and remittances, which is exactly what frequent micro-payouts need.
- **USDC and asset issuance:** rewards can be paid in USDC, XLM or a project's own token, with trustlines built in.
- **On/off-ramps:** anchors (SEP-24/SEP-31) let contributors turn rewards into local currency.
- **Soroban smart contracts:** Rust-based contracts handle escrow, verification and conditional payouts safely and predictably.

Learn more: [Stellar Developers](https://developers.stellar.org/) | [Soroban Documentation](https://developers.stellar.org/docs/smart-contracts)

## What makes BountyChain different

Most bounty platforms are a payments page bolted onto a task list. BountyChain is built around what only Stellar can do cheaply and globally:

| | What it means | Built on | Issue |
|---|---|---|---|
| 🏷️ **Bounties from a GitHub label** | Add `bounty:50-USDC` to an issue and the reward is locked in escrow | GitHub App + Soroban escrow | [#4](https://github.com/Grantyz/BountyChain/issues/4) |
| ⚡ **Paid the moment the PR is merged** | A merged PR that closes the issue releases the reward automatically | GitHub webhooks + contract payout | [#5](https://github.com/Grantyz/BountyChain/issues/5) |
| 🎁 **Pay contributors who have no wallet yet** | The reward waits as a claimable balance until they sign in with GitHub | Stellar claimable balances | [#6](https://github.com/Grantyz/BountyChain/issues/6) |
| 🔗 **One verified GitHub ↔ Stellar identity** | Payouts always reach the right person | SEP-10 + GitHub OAuth | [#7](https://github.com/Grantyz/BountyChain/issues/7) |
| 👥 **Co-authors share the reward** | `Co-authored-by:` trailers split the payout in one transaction | Soroban multi-recipient payout | [#8](https://github.com/Grantyz/BountyChain/issues/8) |
| 💱 **Fund in one asset, get paid in another** | Sponsor funds in XLM or EURC; contributor receives USDC or a local stablecoin | Path payments | [#9](https://github.com/Grantyz/BountyChain/issues/9) |
| 🏦 **Cash out to local currency** | Bank transfer, mobile money or MoneyGram | Anchors (SEP-24) | [#10](https://github.com/Grantyz/BountyChain/issues/10) |
| 🔐 **No seed phrases** | Fingerprint or face ID wallet | Passkey smart wallets | [#11](https://github.com/Grantyz/BountyChain/issues/11) |
| ⛽ **No XLM needed** | BountyChain covers reserves and fees for new contributors | Sponsored reserves + fee bumps | [#12](https://github.com/Grantyz/BountyChain/issues/12) |
| 🪪 **Portable contributor passport** | A verifiable history of paid work that any platform or employer can read | On-chain payout records | [#13](https://github.com/Grantyz/BountyChain/issues/13) |
| 📑 **Milestone escrow** | Freelance contracts and grants paid milestone by milestone | Soroban escrow | [#14](https://github.com/Grantyz/BountyChain/issues/14) |
| 🌱 **Matching-fund rounds** | Community donations to open source matched from a pool (quadratic funding) | Soroban round contract | [#15](https://github.com/Grantyz/BountyChain/issues/15) |
| 🗝️ **Multisig treasuries** | Organisation and DAO funds released only with M-of-N approval | Stellar multisig / Soroban | [#16](https://github.com/Grantyz/BountyChain/issues/16) |
| 🔍 **Reviewers get paid too** | Part of a bounty goes to the maintainers who reviewed the PR | GitHub reviews + split payout | [#17](https://github.com/Grantyz/BountyChain/issues/17) |
| 📊 **Public bounty explorer** | Open bounties, total paid and top contributors, all verifiable on-chain | Indexer / subgraph | [#18](https://github.com/Grantyz/BountyChain/issues/18) |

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
