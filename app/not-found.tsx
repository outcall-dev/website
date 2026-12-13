import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <Link href="/"><Brand /></Link>
      <h1 className="mt-16 mb-6 text-5xl font-bold tracking-tight">Page not found</h1>
      <Link href="/docs" className="text-[var(--accent)] underline">Browse the documentation →</Link>
    </main>
  );
}
