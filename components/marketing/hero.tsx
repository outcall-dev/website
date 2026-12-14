import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Flight } from './flight';

export function Hero() {
  return (
    <section className="hero shell">
      <div className="intro">
        <h1>Control every<br />outbound call.</h1>
        <p>An open-source developer tool that controls which network destinations Claude Code or Codex can reach.</p>
        <strong>Deny by default. Allow selected hosts.</strong>
        <div className="actions">
          <Link className="btn primary" href="/docs/guides/quickstart">Get started <ArrowRight size={20} /></Link>
          <Link className="btn" href="/docs">Read the docs</Link>
        </div>
      </div>
      <Flight />
    </section>
  );
}
