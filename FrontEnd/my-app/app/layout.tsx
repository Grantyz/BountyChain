import type { Metadata } from 'next';

import { getSiteUrl } from '@/lib/seo';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'BountyChain - Quest-Based Earning Platform',
  description:
    'Complete quests, earn rewards, and build your on-chain reputation with Stellar',
};

/**
 * The `[locale]` layout renders `<html>` and `<body>` with the right `lang`
 * attribute and all providers. This root layout only passes children
 * through, so the document is not nested inside a second `<html>`/`<body>`
 * (which caused a hydration error and a full client re-render).
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
