import Link from 'next/link';
import { Send } from 'lucide-react';
import { Brand } from '@/components/brand';

export function SiteFooter() {
  return (
    <footer className="site-end waves">
      <div className="shell">
        <Link href="/" aria-label="Outcall home"><Brand /></Link>
        <nav aria-label="Footer">
          <Link href="/docs">Docs</Link>
          <Link href="/docs/guides/cli">CLI reference</Link>
          <Link href="https://github.com/outcall-dev/outcall">GitHub ↗</Link>
        </nav>
        <a href="#top"><Send size={18} fill="currentColor" aria-hidden /> Back to top</a>
      </div>
    </footer>
  );
}
