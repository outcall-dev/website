// Fumadocs renders the frontmatter title as the page heading, so a synced
// Markdown file's own leading `# Heading` would show twice.

/**
 * Split a leading level-one heading from a Markdown body.
 * @param {string} body
 * @returns {{ heading: string | null, body: string }}
 */
export function splitLeadingHeading(body) {
  const match = body.match(/^# (.+?)[ \t]*(?:\r?\n)+/);
  if (!match) return { heading: null, body };
  return { heading: match[1], body: body.slice(match[0].length) };
}
