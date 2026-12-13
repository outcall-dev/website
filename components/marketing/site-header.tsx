import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Brand } from '@/components/brand';

export function SiteHeader() {
  return (
    <header className="masthead shell" id="top">
      <Link href="/" aria-label="Outcall home"><Brand /></Link>
      <nav aria-label="Main">
        <Link href="/docs">Docs</Link>
        <Link href="/docs/specs">Specs</Link>
        <Link href="/architecture">Architecture</Link>
        <Link href="https://github.com/outcall-dev" target="_blank" rel="noopener noreferrer">
          GitHub <ArrowUpRight size={16} aria-hidden />
        </Link>
      </nav>
    </header>
  );
}
