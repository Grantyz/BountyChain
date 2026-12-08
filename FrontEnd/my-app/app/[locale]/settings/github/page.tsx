import { Suspense } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { GithubLinkCard } from '@/components/identity/GithubLinkCard';

export default function GithubSettingsPage() {
  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl p-6 sm:p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
            Linked accounts
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Prove your GitHub account and Stellar wallet so rewards can find
            you.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
          }
        >
          <GithubLinkCard />
        </Suspense>
      </div>
    </AppLayout>
  );
}
