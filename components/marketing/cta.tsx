import Link from 'next/link';
import { ArrowRight, BookOpen, Layers, Network } from 'lucide-react';

const resources = [
  { title: 'Get started', detail: 'Set up Outcall and run your first command.', url: '/docs/guides/quickstart', Icon: BookOpen },
  { title: 'Understand the policy', detail: 'Learn how the default-deny model works.', url: '/docs/guides/rules', Icon: Layers },
  { title: 'See the architecture', detail: 'A high-level look at how Outcall works.', url: '/architecture', Icon: Network },
];

export function CTA() {
  return (
    <>
      <section className="launch waves">
        <div className="shell">
          <h2>Start with one project.</h2>
          <p>Install Outcall, run Codex or Claude Code, and allow only the hosts your agent needs.</p>
          <div className="terminal">
            <div aria-hidden="true"><i /><i /><i /></div>
            <pre><code><span>$</span> outcall run codex{'\n'}<span>$</span> outcall allow codex github{'\n'}<b>✓ Allowed github for Codex CLI.</b></code></pre>
          </div>
        </div>
      </section>
      <nav className="resources shell" aria-label="Learn Outcall">
        {resources.map(({ title, detail, url, Icon }) => (
          <Link key={url} href={url}>
            <span><Icon aria-hidden /></span>
            <div><strong>{title}</strong>{detail}</div>
            <ArrowRight size={21} aria-hidden />
          </Link>
        ))}
        <Link className="btn primary" href="/docs/guides/quickstart">Quickstart: set up Outcall <ArrowRight size={20} /></Link>
      </nav>
    </>
  );
}
