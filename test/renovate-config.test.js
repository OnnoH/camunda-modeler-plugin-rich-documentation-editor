// The Renovate configuration of this repository, as the criteria of ONN-627:
// Renovate was too noisy (one pull request, one mail and one QA issue per
// update), so the GitHub Actions updates come grouped, once a week, and the
// Dependency Dashboard issue is gone.
//
// ONN-627 AC-1  a package rule puts every GitHub Actions update in one pull
//               request, majors included.
// ONN-627 AC-2  Renovate opens pull requests in a weekly window, read in
//               Europe/Amsterdam; a security update does not wait for it.
// ONN-627 AC-3  the Dependency Dashboard is off, so Renovate files no issue.
// ONN-627 AC-4  automerge appears nowhere: the ruleset on main wants QA's
//               approval, so Renovate could never merge anything itself.
// ONN-627 AC-6  renovate-config-validator accepts the file; the same command
//               runs in all seven OnnoH repositories.

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const configPath = path.join(repoRoot, 'renovate.json');

// the configuration ONN-627 asks for, as the issue writes it: the expected
// value lives in the test, not in the file under test
const EXPECTED_CONFIG = {
  '$schema': 'https://docs.renovatebot.com/renovate-schema.json',
  extends: [ 'config:recommended' ],
  timezone: 'Europe/Amsterdam',
  schedule: [ 'before 6am on monday' ],
  dependencyDashboard: false,
  vulnerabilityAlerts: {
    description: 'A security update does not wait for the weekly window.',
    schedule: [ 'at any time' ]
  },
  packageRules: [
    {
      description: 'Every GitHub Actions update in one pull request, majors included.',
      matchManagers: [ 'github-actions' ],
      groupName: 'github-actions',
      separateMajorMinor: false
    }
  ]
};

// renovate is not a dependency of this package; the validator comes from the
// registry, which takes about a minute on a cold npm cache
const VALIDATOR_TIMEOUT = 600000;

function readConfig() {
  return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function actionsRules(config) {
  return config.packageRules.filter(function(rule) {
    return JSON.stringify(rule.matchManagers) === JSON.stringify([ 'github-actions' ]);
  });
}

test('AC-1: renovate.json at the repo root holds the configuration ONN-627 asks for', () => {
  assert.deepEqual(readConfig(), EXPECTED_CONFIG);
});

test('AC-1: one rule groups every GitHub Actions update, majors included', () => {
  const rules = actionsRules(readConfig());

  assert.equal(rules.length, 1, 'expected exactly one rule for the github-actions manager');
  assert.ok(rules[0].groupName, 'without a groupName every update gets its own pull request');
  assert.equal(
    rules[0].separateMajorMinor,
    false,
    'without separateMajorMinor false a major splits off into a pull request of its own'
  );
});

test('AC-2: pull requests come in a weekly window, security updates at any time', () => {
  const config = readConfig();

  assert.ok(config.schedule && config.schedule.length > 0, 'no schedule, so PRs come at any time');
  assert.equal(config.timezone, 'Europe/Amsterdam', 'the window is read in the board\'s timezone');
  assert.deepEqual(
    config.vulnerabilityAlerts.schedule,
    [ 'at any time' ],
    'a vulnerability fix may not wait for monday'
  );
});

test('AC-3: the Dependency Dashboard is off', () => {
  assert.equal(
    readConfig().dependencyDashboard,
    false,
    'Renovate would keep a Dependency Dashboard issue open'
  );
});

test('AC-4: nothing automerges', () => {
  // read as text: the rule is removed, not set to false, so the word may not be
  // in the file at all
  const text = fs.readFileSync(configPath, 'utf8');

  assert.equal(text.toLowerCase().includes('automerge'), false, 'renovate.json still mentions automerge');
});

test('AC-6: renovate-config-validator accepts renovate.json', { timeout: VALIDATOR_TIMEOUT }, () => {
  const result = spawnSync(
    'npx',
    [ '--yes', '--package', 'renovate', 'renovate-config-validator', 'renovate.json' ],
    { cwd: repoRoot, encoding: 'utf8', timeout: VALIDATOR_TIMEOUT }
  );

  assert.equal(
    result.status,
    0,
    `renovate-config-validator exited ${result.status}:\n${result.stderr || result.stdout}`
  );
});
