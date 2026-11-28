# BountyChain Frontend

> **Proof-of-work rewards and trustless escrow for distributed work, on Stellar.**

The Next.js app where project owners fund and manage bounties, contributors find work, submit proof and get paid, and everyone can see reputation and payout history. See the [main README](../../README.md) for the full picture.

## The problem

Millions of freelancers, open-source contributors and distributed teams struggle with **late payments**, **payment disputes** and **proving their contribution history** across platforms. Cross-border payouts are slow and expensive, and work done for one community rarely counts anywhere else.

## The solution

BountyChain uses **Stellar** and **Soroban smart contracts** to hold rewards in escrow, verify the work, and **release payment automatically** when the work is done. Every completed task builds a **portable, on-chain reputation** that contributors carry from project to project.

It starts with the clearest case, **open-source contributions verified from GitHub**:

| Contribution            | How it is verified                    | What happens                                   |
| ----------------------- | ------------------------------------- | ---------------------------------------------- |
| Pull request merged     | GitHub webhook                        | Reward released from escrow to the contributor |
| Issue resolved          | Linked PR closes the issue            | Reward released                                |
| Documentation updated   | Merged change under `docs/`           | Reward released                                |
| Test coverage increased | CI coverage report crosses the target | Reward released                                |

The same escrow and payout engine runs any kind of distributed work:

- **Open-source rewards** for contributors and maintainers
- **Team bounties** for internal tasks
- **Freelance contracts** with **milestone payments**
- **Community quests** for growth and engagement
- **Grants** and **DAO incentives**

## Features

|     | Feature                                                                             | Status                                                |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------- |
| ✅  | Task management (quests, criteria, deadlines, proof requirements)                   | Available                                             |
| ✅  | Smart escrow in a Soroban contract                                                  | Available                                             |
| ✅  | Automated verification (GitHub webhooks, oracle, reviewer approval)                 | Available                                             |
| ✅  | Automatic payouts in Stellar assets                                                 | Available                                             |
| ✅  | Reputation scoring (XP, levels, badges)                                             | Available                                             |
| ✅  | Dispute handling                                                                    | Available                                             |
| ✅  | Analytics and leaderboards                                                          | Available                                             |
| ✅  | USDC settlement                                                                     | Available (any Stellar asset can be the reward token) |
| 🔜  | Milestone payouts for freelance contracts                                           | Planned                                               |
| 🔜  | Cross-border payouts in the contributor's currency (path payments, anchor cash-out) | Planned                                               |
| 🔜  | DAO governance support (multisig and DAO-funded bounties)                           | Planned                                               |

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

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS (recommended)
- **Wallet Integration**: Freighter, Albedo, or other Stellar wallets
- **State Management**: React Context / Zustand (as needed)
- **HTTP Client**: Fetch API / Axios
- **Stellar SDK**: @stellar/stellar-sdk

## Features

- 🔐 **Wallet Connection** - Connect and manage Stellar wallets (Freighter, Albedo)
- 🎯 **Quest Browser** - Browse available quests with filters and search
- 📊 **User Dashboard** - View personal stats, XP, badges, and earnings
- 📝 **Quest Submissions** - Submit proof and track submission status
- 🏆 **Reputation Display** - On-chain reputation visualization
- 💰 **Reward Claims** - Claim earned rewards directly to wallet
- 🌓 **Dark Mode** - Theme switching support

## Project Structure

```
apps/web/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Protected routes
│   ├── (dashboard)/       # Dashboard pages
│   ├── quests/            # Quest-related pages
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Homepage
│   └── globals.css        # Global styles
├── components/
│   ├── ui/                # Reusable UI components
│   ├── quest/             # Quest-specific components
│   ├── wallet/            # Wallet connection components
│   └── layout/            # Layout components
├── lib/
│   ├── api/               # API client functions
│   ├── stellar/           # Stellar/Soroban utilities
│   ├── hooks/             # Custom React hooks
│   └── utils/             # Helper functions
├── public/
│   ├── images/
│   └── icons/
├── tests/
│   ├── unit/
│   └── integration/
├── .env.local             # Local environment variables
├── next.config.js         # Next.js configuration
├── tailwind.config.js     # Tailwind configuration
└── tsconfig.json          # TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js ≥ 18.x
- npm, yarn, or pnpm
- A Stellar wallet (Freighter recommended)

### Installation

```bash
# Navigate to frontend directory
cd apps/web

# Install dependencies
pnpm install
# or
npm install
```

### Environment Variables

Create a `.env.local` file in the `apps/web` directory:

```bash
# Stellar Network Configuration
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_CONTRACT_ID=<your-contract-id>

# Backend API
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001

# Optional: Analytics, monitoring
NEXT_PUBLIC_ANALYTICS_ID=
```

**Environment Validation**: The application includes automatic environment variable validation that runs at startup. If required variables are missing, you'll see a clear error page with setup instructions. See [ENV_VALIDATION.md](./ENV_VALIDATION.md) for details.

**Quick Setup**:

```bash
# Copy example file
cp .env.example .env.local

# Edit with your values
# Restart the dev server
```

For more information, see:

- [ENV_VALIDATION.md](./ENV_VALIDATION.md) - Comprehensive validation guide
- [ENV_VALIDATION_QUICK_REFERENCE.md](./ENV_VALIDATION_QUICK_REFERENCE.md) - Quick reference
- [.env.example](./.env.example) - Example environment file

FIGMA[link](https://www.figma.com/design/wKinSiQpRv6TDfD3u5lCL7/BountyChain?node-id=0-1&p=f&t=7ralfeRlDUA6Mrtz-0)

### Development

```bash
# Start development server
pnpm dev

# Access at http://localhost:3000
```

### Build for Production

```bash
# Create optimized production build
pnpm build

# Start production server
pnpm start
```

### Bundle Analysis

To analyze the route-level code splitting and identify the largest chunks in the production build:

```bash
# Run the bundle analyzer
pnpm analyze
# or
npm run analyze
```

This will open the bundle analyzer reports in your browser to help you inspect chunk sizes.

## Key Components

### Wallet Integration

```typescript
// lib/stellar/wallet.ts
import { FreighterModule } from '@stellar/freighter-api';

export async function connectWallet() {
  const { isConnected, getPublicKey } = FreighterModule;

  if (await isConnected()) {
    const publicKey = await getPublicKey();
    return publicKey;
  }
  throw new Error('Wallet not available');
}
```

### API Client

```typescript
// lib/api/client.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function fetchQuests(filters?: QuestFilters) {
  const response = await fetch(`${API_BASE_URL}/quests`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  return response.json();
}

export async function submitQuestProof(questId: string, proof: ProofData) {
  const response = await fetch(`${API_BASE_URL}/quests/${questId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proof),
  });
  return response.json();
}
```

### Contract Interaction

```typescript
// lib/stellar/contract.ts
import { Contract, SorobanRpc } from '@stellar/stellar-sdk';

const server = new SorobanRpc.Server(process.env.NEXT_PUBLIC_SOROBAN_RPC_URL);
const contractId = process.env.NEXT_PUBLIC_CONTRACT_ID;

export async function getUserStats(address: string) {
  const contract = new Contract(contractId);
  const result = await server.getContractData(contract, address);
  return result;
}
```

## Pages & Routes

- `/` - Homepage with featured quests
- `/quests` - Browse all available quests
- `/quests/[id]` - Quest detail page
- `/dashboard` - User dashboard with stats
- `/profile` - User profile and settings
- `/submissions` - Track quest submissions

## Component Guidelines

### Component Structure

```typescript
// components/quest/QuestCard.tsx
interface QuestCardProps {
  quest: Quest;
  onSelect?: (questId: string) => void;
}

export function QuestCard({ quest, onSelect }: QuestCardProps) {
  return (
    <div className="quest-card">
      <h3>{quest.title}</h3>
      <p>{quest.description}</p>
      <div className="quest-reward">
        {quest.rewardAmount} {quest.rewardAsset}
      </div>
    </div>
  );
}
```

### Custom Hooks

```typescript
// lib/hooks/useWallet.ts
export function useWallet() {
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);

  const connect = async () => {
    const pubKey = await connectWallet();
    setAddress(pubKey);
    setConnected(true);
  };

  const disconnect = () => {
    setAddress(null);
    setConnected(false);
  };

  return { connected, address, connect, disconnect };
}
```

## Testing

```bash
# Run unit tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run integration tests
pnpm test:integration

# Check test coverage
pnpm test:coverage
```

Coverage reports are written to `coverage/` with four outputs enabled by default:

- terminal summary during the run
- `coverage/index.html` for a browsable report
- `coverage/lcov.info` for editor or CI tooling
- `coverage/coverage-summary.json` for machine-readable summaries

Unit tests are matched with the `*.test.ts` and `*.test.tsx` naming convention. Playwright end-to-end specs stay under `tests/e2e` so coverage runs do not accidentally execute browser tests.

The current minimum coverage gate is intentionally modest while the suite grows:

- statements: 20%
- functions: 20%
- lines: 20%
- branches: 15%

## Linting & Type Checking

```bash
# Run ESLint
pnpm lint

# Fix linting issues
pnpm lint:fix

# Type check
pnpm typecheck
```

## Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Manual Deployment

```bash
# Build the application
pnpm build

# The output will be in .next/
# Serve with a Node.js server or static hosting
```

## Best Practices

- **Wallet Security**: Never store private keys; use wallet extensions
- **Error Handling**: Implement proper error boundaries and user feedback
- **Loading States**: Show loading indicators for async operations
- **Responsive Design**: Ensure mobile-friendly layouts
- **Accessibility**: Use semantic HTML and ARIA labels
- **Performance**: Optimize images and lazy load components

## Troubleshooting

### Wallet Connection Issues

- Ensure Freighter or compatible wallet is installed
- Check that you're on the correct network (testnet/mainnet)
- Verify RPC URL is accessible

### API Connection Errors

- Confirm backend server is running
- Check `NEXT_PUBLIC_API_BASE_URL` environment variable
- Verify CORS settings on backend

### Contract Interaction Failures

- Verify `NEXT_PUBLIC_CONTRACT_ID` is correct
- Ensure contract is deployed to the specified network
- Check Soroban RPC URL connectivity
  FIGMA[link](https://www.figma.com/design/wKinSiQpRv6TDfD3u5lCL7/BountyChain?node-id=0-1&p=f&t=7ralfeRlDUA6Mrtz-0)

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Stellar SDK Documentation](https://stellar.github.io/js-stellar-sdk/)
- [Freighter Wallet](https://www.freighter.app/)
- [Soroban Documentation](https://developers.stellar.org/docs/smart-contracts)

## Contributing

Please see the main repository [CONTRIBUTING.md](../../CONTRIBUTING.md) for guidelines.

## License

MIT - See [LICENSE](../../LICENSE) for details

# Linting Architecture & Code Quality Guardrails

We use ESLint Flat Config standards to analyze our files under high performance thresholds.

## Config Interoperability Layers

Because `eslint-config-next` depends on the deprecated configuration format, we resolve imports through the `@eslint/eslintrc` interoperability wrapper (`FlatCompat`). This converts legacy `.eslintrc` structures into compliant `.js` module paths during runtime compilation, ensuring that local executions and CI pipelines check code quality rules accurately.
