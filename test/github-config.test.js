// Checks for the acceptance criteria of ONN-580: the repo is the board's own
// (OnnoH), so it carries neither the hub's Dependabot config nor its issue
// templates. Renovate (renovate.json) does the dependency updates.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');

test('AC-1: the repository does not contain .github/dependabot.yml', () => {
  for (const name of [ 'dependabot.yml', 'dependabot.yaml' ]) {
    const file = path.join(repoRoot, '.github', name);
    assert.equal(
      fs.existsSync(file),
      false,
      `.github/${name} must not exist: Renovate does the dependency updates`
    );
  }
});

test('AC-2: the repository does not contain a .github/ISSUE_TEMPLATE/ directory', () => {
  const dir = path.join(repoRoot, '.github', 'ISSUE_TEMPLATE');
  assert.equal(
    fs.existsSync(dir),
    false,
    '.github/ISSUE_TEMPLATE/ must not exist: the OnnoH repos carry no issue templates'
  );
});
