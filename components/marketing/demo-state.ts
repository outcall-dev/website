export const agents = { Codex: 'codex', 'Claude Code': 'claude' };

export function toggleGrant(
  grants: Record<keyof typeof agents, string[]>,
  agent: keyof typeof agents,
  host: string,
) {
  const list = grants[agent];
  return {
    ...grants,
    [agent]: list.includes(host) ? list.filter(item => item !== host) : [...list, host],
  };
}

export function swipeStep(step: number, delta: number) {
  if (Math.abs(delta) <= 48) return null;
  return Math.max(0, Math.min(2, step - Math.sign(delta)));
}
