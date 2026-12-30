import type { IDataObject } from 'n8n-workflow';

export interface Filters {
	category?: string;
	excludeDomains?: string;
	formKnown?: boolean;
	minimumRank?: number;
	search?: string;
}

const words = (value: unknown) => String(value ?? '').toLowerCase();

/** The directories that pass the filters, highest rank first. */
export function choose(rows: IDataObject[], listing: string, filters: Filters): IDataObject[] {
	const excluded = new Set(
		(filters.excludeDomains ?? '')
			.split(/[\s,]+/)
			.filter(Boolean)
			.map((domain) => domain.toLowerCase().replace(/^www\./, '')),
	);
	return rows
		.filter((row) => (listing === 'any' ? row.listing !== 'none' : row.listing === listing))
		.filter((row) => !filters.category || words(row.category).includes(words(filters.category)))
		.filter((row) => !filters.search || `${words(row.name)} ${words(row.domain)}`.includes(words(filters.search)))
		.filter((row) => !filters.formKnown || row.status === 'form_recorded')
		.filter((row) => !filters.minimumRank || Number(row.rank ?? 0) >= filters.minimumRank)
		.filter((row) => !excluded.has(words(row.domain)))
		.sort((a, b) => Number(b.rank ?? -1) - Number(a.rank ?? -1));
}
