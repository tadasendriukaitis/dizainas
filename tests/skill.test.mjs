// Every file the skill sends Claude to must exist, and nothing private may be tracked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const skill = readFileSync(root + 'SKILL.md', 'utf8');

test('every path named in SKILL.md exists', () => {
  const paths = [...skill.replace('`motion/react`', '').matchAll(/(?:<skill>\/)?((?:crew|motion|scripts)\/[\w./-]+)/g)].map((m) => m[1].replace(/\.$/, ''));
  assert.ok(paths.length > 30);
  assert.deepEqual([...new Set(paths)].filter((p) => !existsSync(root + p)), []);
  for (const f of ['craft-floor', 'mode-operate', 'audit', 'critique', 'polish']) assert.ok(existsSync(`${root}crew/impeccable/reference/${f}.md`), f);
  for (const f of ['timeline', 'plugins', 'react', 'scrolltrigger']) assert.ok(existsSync(`${root}motion/gsap/gsap-${f}/SKILL.md`), f);
});

test('description fits the limit', () => {
  const d = JSON.parse(skill.match(/^description: (".*")$/m)[1]);
  assert.ok(d.length <= 1024, 'length ' + d.length);
});

test('every bundled folder is credited and licensed', () => {
  const credits = readFileSync(root + 'THIRD_PARTY.md', 'utf8');
  const dirs = execFileSync('ls', [root + 'crew'], { encoding: 'utf8' }).trim().split('\n').map((d) => 'crew/' + d)
    .concat(execFileSync('ls', [root + 'motion'], { encoding: 'utf8' }).trim().split('\n').filter((d) => d !== 'kit').map((d) => 'motion/' + d));
  assert.deepEqual(dirs.filter((d) => !credits.includes('`' + d + '`')), []);
});

test('nothing that may not be redistributed is tracked', () => {
  const files = execFileSync('git', ['-C', root, 'ls-files'], { encoding: 'utf8' }).split('\n');
  assert.deepEqual(files.filter((f) => /^(my-rules\.md|extras\/|crew\/motionsites\/(examples|media)\/)/.test(f)), []);
});

test('kit README attributes exist in the kit', () => {
  const js = readFileSync(root + 'motion/kit/motion.js', 'utf8') + readFileSync(root + 'motion/kit/motion.css', 'utf8');
  const readme = readFileSync(root + 'motion/kit/README.md', 'utf8');
  const camel = (a) => a.replace(/^data-/, '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const names = [...new Set(readme.match(/data-mk-[a-z]+/g))].filter((n) => !js.includes(n) && !js.includes(camel(n)));
  assert.deepEqual(names, []);
  const calls = [...new Set([...readme.matchAll(/MotionKit\.(\w+)/g)].map((m) => m[1]))].filter((c) => !new RegExp('window.MotionKit = \\{[^}]*\\b' + c + '\\b').test(js));
  assert.deepEqual(calls, []);
});
