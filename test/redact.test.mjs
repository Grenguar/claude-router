import assert from 'node:assert/strict';
import test from 'node:test';
import { CLIP_MARKER, clip } from '../lib/facts.mjs';
import { redactSecrets } from '../lib/redact.mjs';

for (const [name, token] of [
  ['an Anthropic token', `sk-ant-api03-${'x'.repeat(90)}`],
  ['an OpenAI token', `sk-proj-${'x'.repeat(48)}`],
  ['an OpenAI legacy token', `sk-${'x'.repeat(48)}`],
  ['a GitHub personal token', `ghp_${'x'.repeat(36)}`],
  ['a GitHub OAuth token', `gho_${'x'.repeat(36)}`],
  ['a GitHub fine-grained token', `github_pat_${'x'.repeat(82)}`],
  ['a GitLab token', `glpat-${'x'.repeat(20)}`],
  ['a Slack token', `xoxb-${'0'.repeat(10)}-${'0'.repeat(10)}-${'x'.repeat(24)}`],
  ['an AWS access key ID', `AKIA${'X'.repeat(16)}`],
  ['a Google API key', `AIza${'x'.repeat(35)}`],
]) {
  test(`redacts ${name} without consuming punctuation`, () => {
    assert.equal(redactSecrets(`Check (${token}), then retry.`), 'Check ([redacted]), then retry.');
  });
}

for (const [input, expected] of [
  ['Authorization: Basic fake-fixture\r\nAccept: text/plain', 'Authorization: [redacted]\r\nAccept: text/plain'],
  ['Try "Bearer fake-fixture==".', 'Try "Bearer [redacted]".'],
  ['Try Bearer head..fake-fixture.payload.tag.', 'Try Bearer [redacted].'],
  ['export EXAMPLE_KEY="not a real key"', 'export EXAMPLE_KEY=[redacted]'],
  ['  example_Token: nope', '  example_Token: [redacted]'],
  ['EXAMPLE_SECRET=nope', 'EXAMPLE_SECRET=[redacted]'],
  ['PASSWORD=nope', 'PASSWORD=[redacted]'],
  ['EXAMPLE_CREDENTIALS: nope', 'EXAMPLE_CREDENTIALS: [redacted]'],
]) {
  test(`redacts the value in ${expected.replace('[redacted]', '…')}`, () => {
    assert.equal(redactSecrets(input), expected);
  });
}

const begin = '-----BEGIN OPENSSH PRIVATE KEY-----';
const end = '-----END OPENSSH PRIVATE KEY-----';

test('redacts a complete private key block and leaves the next line', () => {
  assert.equal(redactSecrets(`First\n${begin}\nnot a key\n${end}\nNext`), 'First\n[redacted]\nNext');
});

test('redacts a private key block cut by clip without losing the unrelated tail', () => {
  const clipped = clip(`First\n${begin}\n${'x'.repeat(200)}\n${end}\n${'z'.repeat(200)}\nNext`, 110);
  const tail = clipped.slice(clipped.indexOf(CLIP_MARKER));
  assert.equal(redactSecrets(clipped), `First\n[redacted]${tail}`);
});

test('redacts both sides of a clipped private key block when its end is visible', () => {
  const clipped = clip(`First\n${begin}\n${'x'.repeat(200)}\n${end}\nNext`, 110);
  assert.equal(redactSecrets(clipped), 'First\n[redacted]\nNext');
});

test('redacts an unterminated private key block to the end of the text', () => {
  assert.equal(redactSecrets(`First\n${begin}\nnot a key`), 'First\n[redacted]');
});

test('leaves ordinary words, hashes, UUIDs, base64 image names, and short prefix examples alone', () => {
  const text = [
    'Change the password before sharing.',
    '452f429090abcdef12345678901234567890abcd',
    '123e4567-e89b-12d3-a456-426614174000',
    'aW1hZ2UtbmFtZS5wbmc=.png',
    'sk-short ghp_short gho_short github_pat_short glpat-short xoxb-short AKIAshort AIzashort',
  ].join('\n');
  assert.equal(redactSecrets(text), text);
});
