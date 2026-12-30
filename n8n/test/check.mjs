/** Checks the result of `test/workflow.json`. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const output = readFileSync(process.argv[2], 'utf8');
const { data } = JSON.parse(output.slice(output.indexOf('{')));
const items = (name) => {
	const [run] = data.resultData.runData[name];
	assert.equal(run.error, undefined, `${name}: ${run.error?.message}`);
	return run.data.main[0].map((item) => item.json);
};

const directories = items('Directories');
assert.equal(directories.length, 5);
assert.ok(directories.every((row) => row.listing === 'free' && row.rank >= 60));
assert.ok(items('All').length > 400);
const board = items('Board');
assert.ok(board.length > 0 && board.every((launch) => launch.issue === '2026-w52' && launch.page.startsWith('https://buscano.com/l/')));
const [launch] = items('Launch');
assert.equal(launch.slug, 'gallerydock');
assert.ok(launch.listings.length > 0);
assert.match(items('Missing')[0].error, /no launch "no-such-launch-99"/);
console.log(`ok: ${items('All').length} directories, first ${directories[0].name}`);
