import { AppLayout } from '@/components/layout/AppLayout';
import { ClaimRewardsPanel } from '@/components/claims/ClaimRewardsPanel';

export default function ClaimPage() {
  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl p-6 sm:p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
            Claim rewards
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Rewards for contributors who had not linked a wallet yet are held in
            a Stellar claimable balance until you claim them.
          </p>
        </div>
        <ClaimRewardsPanel />
      </div>
    </AppLayout>
  );
}
