import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choose } from '../nodes/Buscano/choose.ts';
import { changed, statesOf } from '../nodes/BuscanoTrigger/events.ts';

const rows = [
	{ name: 'Low', domain: 'low.test', category: 'AI directory', listing: 'free', rank: 20, status: 'unchecked' },
	{ name: 'High', domain: 'high.test', category: 'Startup', listing: 'free', rank: 90, status: 'form_recorded' },
	{ name: 'Paid', domain: 'paid.test', category: 'Startup', listing: 'paid', rank: 95, status: 'unchecked' },
	{ name: 'Dead', domain: 'dead.test', category: 'Startup', listing: 'none', rank: 99, status: 'dead' },
	{ name: 'New', domain: 'new.test', category: 'Startup', listing: 'free', rank: null, status: 'unchecked' },
];
const names = (listing: string, filters = {}) => choose(rows, listing, filters).map((row) => row.name);

test('the highest rank is first and a dead directory is never there', () => {
	assert.deepEqual(names('free'), ['High', 'Low', 'New']);
	assert.deepEqual(names('any'), ['Paid', 'High', 'Low', 'New']);
});

test('each filter takes rows away', () => {
	assert.deepEqual(names('free', { category: 'ai' }), ['Low']);
	assert.deepEqual(names('free', { minimumRank: 50 }), ['High']);
	assert.deepEqual(names('free', { formKnown: true }), ['High']);
	assert.deepEqual(names('free', { search: 'LOW.' }), ['Low']);
	assert.deepEqual(names('free', { excludeDomains: 'www.high.test, new.test' }), ['Low']);
});

test('a listing starts the workflow when it is new or its state changes', () => {
	const listing = (listing_url: string, state: 'verified' | 'not_found') => ({ listing_url, state, directory_domain: 'd.test' });
	const before = statesOf([listing('https://d.test/1', 'verified'), listing('https://d.test/2', 'verified')]);
	const now = [listing('https://d.test/1', 'verified'), listing('https://d.test/2', 'not_found'), listing('https://d.test/3', 'verified')];
	assert.deepEqual(
		changed(before, now).map(({ listing_url, state, before }) => [listing_url, before, state]),
		[
			['https://d.test/2', 'verified', 'not_found'],
			['https://d.test/3', null, 'verified'],
		],
	);
});
