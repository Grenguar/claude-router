// The maintainer's release steps, scripted so every agent runs them the same way (CONTRIBUTING.md, Releases).
// It edits only local files and prints the outward commands (merge, tag push) for the maintainer to approve.
//   npm run release -- prepare 1.37.0   on branch release/1.37.0: sets both versions, dates `## Unreleased`
//   npm run release -- tag 1.37.0       after the release PR merged: prints the signed-tag and push commands
//   npm run release -- wait 1.37.0      waits up to 10 minutes for npm to serve the version
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const REPO = 'alexei-led/claude-router';
const VERSIONED = ['package.json', '.claude-plugin/plugin.json'];
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;
const WAIT_MS = 10 * 60_000;
const POLL_MS = 20_000;

/** The changelog with `## Unreleased` renamed to the dated release heading; throws when there is nothing to release. */
export function datedChangelog(changelog, version, date) {
  const lines = changelog.split('\n');
  if (lines.some((line) => line.startsWith(`## ${version} (`)))
    throw new Error(`CHANGELOG.md already has a section for ${version}.`);
  const start = lines.findIndex((line) => line.trim() === '## Unreleased');
  if (start < 0) throw new Error('CHANGELOG.md has no "## Unreleased" section to release.');
  const next = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  const body = lines.slice(start + 1, next < 0 ? undefined : next).filter((line) => line.trim() !== '');
  if (body.length === 0) throw new Error('The "## Unreleased" section of CHANGELOG.md is empty.');
  lines[start] = `## ${version} (${date})`;
  return lines.join('\n');
}

/** The manifest text with its top-level version replaced, keeping the file's formatting. */
export function withVersion(text, version) {
  const old = JSON.parse(text).version;
  const next = text.replace(`"version": "${old}"`, `"version": "${version}"`);
  if (JSON.parse(next).version !== version) throw new Error(`could not set the version from ${old} to ${version}.`);
  return next;
}

/** The outward commands after the release PR merged, for the maintainer to run or approve. */
export function tagCommands(version, mergeCommit) {
  return [
    `git tag -s v${version} ${mergeCommit} -m "router ${version}"`,
    `git push origin v${version}   # from this release worktree: pre-push needs current tools/; release.yml publishes`,
  ];
}

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function localDate(now) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function prepare(version) {
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== `release/${version}`) throw new Error(`run prepare on branch release/${version}, not ${branch}.`);
  // Two sessions once released 1.25.1 and 1.26.0 at the same time; an open release PR means stop and ask.
  const open = JSON.parse(run('gh', ['pr', 'list', '-R', REPO, '--state', 'open', '--json', 'number,headRefName']));
  const others = open.filter((pr) => pr.headRefName.startsWith('release/') && pr.headRefName !== branch);
  if (others.length > 0)
    throw new Error(`another release PR is open: ${others.map((pr) => `#${pr.number} ${pr.headRefName}`).join(', ')}.`);
  writeFileSync('CHANGELOG.md', datedChangelog(readFileSync('CHANGELOG.md', 'utf8'), version, localDate(new Date())));
  for (const file of VERSIONED) writeFileSync(file, withVersion(readFileSync(file, 'utf8'), version));
  console.log(`release: ${version} set in CHANGELOG.md and ${VERSIONED.join(', ')}. Latest published release:`);
  console.log(run('gh', ['release', 'list', '-R', REPO, '--limit', '1']));
  console.log(
    `Next: commit "Release ${version}", push, open the PR, and after it merges run: npm run release -- tag ${version}`,
  );
}

function tag(version) {
  run('git', ['fetch', '--quiet', 'origin', 'main']);
  const merge = run('git', [
    'log',
    'origin/main',
    '--merges',
    '--grep',
    `from ${REPO.split('/')[0]}/release/${version}$`,
    '-1',
    '--format=%H',
  ]);
  if (merge === '') throw new Error(`no merge of release/${version} on origin/main yet.`);
  for (const line of tagCommands(version, merge)) console.log(line);
}

async function wait(version) {
  const name = JSON.parse(readFileSync('package.json', 'utf8')).name;
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    try {
      console.log(`release: npm serves ${name}@${run('npm', ['view', `${name}@${version}`, 'version'])}`);
      return;
    } catch (error) {
      // E404 until the registry catches up, a few minutes after release.yml publishes.
      const reason = String(error.stderr ?? error.message)
        .trim()
        .split('\n')[0];
      if (Date.now() + POLL_MS > deadline)
        throw new Error(`npm does not serve ${name}@${version} after 10 minutes: ${reason}`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

export async function main([step, version]) {
  if (!['prepare', 'tag', 'wait'].includes(step ?? '') || !SEMVER.test(version ?? '')) {
    console.error('usage: npm run release -- prepare|tag|wait X.Y.Z');
    return 2;
  }
  try {
    if (step === 'prepare') prepare(version);
    else if (step === 'tag') tag(version);
    else await wait(version);
    return 0;
  } catch (error) {
    console.error(`release: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = await main(process.argv.slice(2));
