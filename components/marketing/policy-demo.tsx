'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, CircleX, Globe, Plus, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { agents, swipeStep, toggleGrant } from './demo-state';

const steps = [
  ['Run', 'Start Claude Code or Codex with Outcall.'],
  ['Allow', 'Choose the specific hosts to permit.'],
  ['Inspect', 'See and verify network requests.'],
];
const defaults = ['github.com', 'api.anthropic.com', 'api.openai.com'];

export function PolicyDemo() {
  const [step, setStep] = useState(1);
  const [agent, setAgent] = useState<keyof typeof agents>('Codex');
  const [hosts, setHosts] = useState(defaults);
  const [grants, setGrants] = useState({
    Codex: [defaults[0]],
    'Claude Code': [defaults[1]],
  });
  const allowed = grants[agent];
  const [selected, setSelected] = useState(defaults[0]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(false);
  const drag = useRef<number | null>(null);
  const swiped = useRef(false);
  const firstSwitch = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const focusAfterUpdate = useRef<'switch' | 'add' | null>(null);
  const granted = allowed.includes(selected);

  useEffect(() => {
    if (focusAfterUpdate.current === 'switch') firstSwitch.current?.focus();
    if (focusAfterUpdate.current === 'add') addButton.current?.focus();
    focusAfterUpdate.current = null;
  }, [adding, step]);

  function editPolicy() {
    focusAfterUpdate.current = adding ? 'add' : 'switch';
    show(1);
  }

  function toggleHost(host: string) {
    setSelected(host);
    setGrants(current => toggleGrant(current, agent, host));
  }

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === 2) setPlaying(false);
      else setStep(step + 1);
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  function show(next: number) {
    setPlaying(false);
    setAdding(false);
    setError('');
    setStep(next);
  }

  return (
    <section className="demo shell" aria-label="Interactive policy simulation"
      onPointerDown={(event) => {
        swiped.current = false;
        if (!event.isPrimary || event.button !== 0 || event.target instanceof HTMLInputElement) return;
        drag.current = event.clientX;
        if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { drag.current = null; }}
      onPointerUp={(event) => {
        if (drag.current === null) return;
        const next = swipeStep(step, event.clientX - drag.current);
        drag.current = null;
        if (next !== null) {
          swiped.current = true;
          show(next);
        }
      }}
      onClickCapture={event => {
        if (swiped.current && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <div className="steps" role="group" aria-label="Choose a step">
        <svg viewBox="0 0 900 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 50C150 -13 226 74 450 27S710 56 900 23" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        {steps.map(([title, detail], index) => (
          <button key={title} aria-pressed={step === index} onClick={() => show(index)}>
            <span>{index + 1}</span><strong>{title}</strong>{detail}
          </button>
        ))}
      </div>
      <div className="policy" onFocus={() => setPlaying(false)} onClick={() => setPlaying(false)}>
        <div>
          {step === 0 && <>
            <h2>Run an agent</h2>
            <p>Pick a tool for this simulation.</p>
            {(Object.keys(agents) as Array<keyof typeof agents>).map(name => (
              <button key={name} className="choice" aria-pressed={name === agent} onClick={() => setAgent(name)}>
                {name}{name === agent && <CheckCircle2 size={20} />}
              </button>
            ))}
            <button className="btn primary" onClick={editPolicy}>Choose hosts →</button>
          </>}
          {step === 1 && <>
            <h2>Policy for {agent}</h2>
            <p>Deny by default. Allow specific hosts.</p>
            {hosts.map(host => (
              <button className="choice" role="switch" aria-checked={allowed.includes(host)} key={host}
                ref={host === defaults[0] ? firstSwitch : null}
                aria-label={`Allow ${host}`}
                onClick={() => toggleHost(host)}>
                <Globe size={19} aria-hidden />{host}<span className="switch" />
              </button>
            ))}
            {adding ? (
              <form onSubmit={event => {
                event.preventDefault();
                const host = String(new FormData(event.currentTarget).get('host')).trim().toLowerCase();
                if (host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
                  setError('Enter a hostname such as example.com.');
                } else if (hosts.includes(host)) {
                  setError('That host is already listed.');
                } else {
                  setHosts([...hosts, host]);
                  toggleHost(host);
                  editPolicy();
                }
              }}>
                <input name="host" aria-label="Hostname" placeholder="example.com" autoFocus maxLength={253} />
                <button className="btn primary">Allow</button>
                <button type="button" className="btn" onClick={editPolicy}>Cancel</button>
                {error && <p role="alert">{error}</p>}
              </form>
            ) : <button ref={addButton} className="btn add" onClick={() => setAdding(true)}><Plus size={18} />Allow a host</button>}
          </>}
          {step === 2 && <>
            <h2>Inspect requests</h2>
            <p>Select a destination to test the rule.</p>
            {hosts.map(host => (
              <button key={host} className="choice" aria-pressed={selected === host} onClick={() => setSelected(host)}>
                <Send size={18} />{host}
              </button>
            ))}
            <button className="btn add" onClick={editPolicy}>Edit policy</button>
          </>}
        </div>
        <div className="verdict" aria-live="polite">
          {step === 0 ? <>
            <h3><ShieldCheck />{agent}</h3>
            <code>$ outcall run {agents[agent]}</code>
            <p>Try the next step to see how destination rules work. This demo runs entirely in your browser.</p>
          </> : <>
            <h3 className={granted ? 'allowed' : 'blocked'}>
              {granted ? <CheckCircle2 /> : <CircleX />}
              {selected === 'github.com' ? 'GitHub' : selected} {granted ? 'allowed' : 'blocked'}
            </h3>
            <dl>
              <dt>Tool</dt><dd>{agent}</dd>
              <dt>Host</dt><dd>{selected}</dd>
              <dt>Policy</dt><dd className={granted ? 'allowed' : 'blocked'}>{granted ? 'Allowed' : 'Blocked'}</dd>
            </dl>
            {step === 2 && <div key={selected} className={granted ? 'route pass' : 'route'} aria-hidden="true">
              <Send size={19} /><ShieldCheck /><Globe />
            </div>}
            <p>Requests to {selected} {granted ? 'can pass through' : 'stop at'} Outcall in this simulation.</p>
          </>}
        </div>
      </div>
      <div className="controls">
        <span><ArrowLeftRight size={22} /> Drag to explore</span>
        <button onClick={() => {
          if (playing) setPlaying(false);
          else {
            show(0);
            setPlaying(true);
          }
        }}><RotateCcw size={20} />{playing ? 'Pause' : 'Replay'}</button>
      </div>
    </section>
  );
}
