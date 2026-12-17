import type { Metadata } from 'next';
import Link from 'next/link';
import { Architecture } from '@/components/marketing/architecture';
import { Features } from '@/components/marketing/features';

export const metadata: Metadata = {
  title: 'Architecture',
  openGraph: { title: 'Outcall architecture', url: '/architecture' },
  twitter: { card: 'summary', title: 'Outcall architecture' },
  description: 'How outcalld assembles the bridge, rule engine, DNS filter, HTTP proxy, and agent API.',
};

export default function ArchitecturePage() {
  return (
    <div className="architecture">
      <div className="shell">
        <p className="eyebrow">Architecture</p>
        <h1>Anatomy of the daemon</h1>
        <p className="mt-5 text-lg max-w-2xl">Outcall puts a network boundary around agent containers. One daemon manages the bridge and decides which requests can pass.</p>
        <div className="actions">
          <Link className="btn primary" href="/docs/specs">Explore the specs →</Link>
          <Link className="btn" href="/docs/guides/rules">Writing rules</Link>
        </div>
      </div>
      <Architecture />
      <Features />
    </div>
  );
}
