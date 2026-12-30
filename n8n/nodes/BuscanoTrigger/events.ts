import type { Listing } from '../Buscano/api';

export type States = Record<string, Listing['state']>;

export const statesOf = (listings: Listing[]): States =>
	Object.fromEntries(listings.map((listing) => [listing.listing_url, listing.state]));

/** The listings whose state is not the one of the last look. A new listing counts too. */
export function changed(before: States, listings: Listing[]): Array<Listing & { before: string | null }> {
	return listings
		.filter((listing) => before[listing.listing_url] !== listing.state)
		.map((listing) => ({ ...listing, before: before[listing.listing_url] ?? null }));
}
