import assert from 'node:assert/strict';
import test from 'node:test';
import { splitLeadingHeading } from './doc-title.mjs';

test('a leading level-one heading becomes the title and leaves the body', () => {
  assert.deepEqual(splitLeadingHeading('# CLI reference\n\nThe `outcall` binary.\n'), {
    heading: 'CLI reference',
    body: 'The `outcall` binary.\n',
  });
});

test('bodies without a leading level-one heading are unchanged', () => {
  for (const body of ['Intro\n\n# Later heading\n', '## Section\n', '#hashtag\n', '']) {
    assert.deepEqual(splitLeadingHeading(body), { heading: null, body });
  }
});
