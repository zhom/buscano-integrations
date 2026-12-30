import {
	NodeApiError,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IPollFunctions,
	type JsonObject,
} from 'n8n-workflow';

const BASE_URL = 'https://buscano.com';

type Context = IExecuteFunctions | IPollFunctions;

export interface Launch extends IDataObject {
	slug: string;
	name: string;
	url: string;
	result: { rank: number; plate: number | null } | null;
}

export interface Issue extends IDataObject {
	id: string;
	state: 'upcoming' | 'open' | 'closed';
	stamps: Launch[];
}

export interface Listing extends IDataObject {
	listing_url: string;
	directory_domain: string;
	state: 'verified' | 'not_found' | 'unreachable';
}

/** A GET request. The data is public, so there is no credential. */
async function get<T>(this: Context, path: string, missing: string, itemIndex: number): Promise<T> {
	let answer: { statusCode: number; body: unknown };
	try {
		answer = (await this.helpers.httpRequest({
			method: 'GET',
			url: `${BASE_URL}${path}`,
			json: true,
			returnFullResponse: true,
			ignoreHttpStatusErrors: true,
		})) as { statusCode: number; body: unknown };
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
	if (answer.statusCode === 200) return answer.body as T;
	if (answer.statusCode === 404) throw new NodeOperationError(this.getNode(), missing, { itemIndex });
	throw new NodeOperationError(this.getNode(), `Buscano answered ${answer.statusCode}. Try again in some minutes.`, {
		itemIndex,
	});
}

/** The last part of a launch address, from the address or the name. */
export function slugOf(value: string): string {
	return value.trim().replace(/\/+$/, '').split('/').pop() ?? '';
}

export async function launch(this: Context, value: string, itemIndex = 0): Promise<Launch & { listings: Listing[] }> {
	const slug = slugOf(value);
	return await get.call<Context, [string, string, number], Promise<Launch & { listings: Listing[] }>>(
		this,
		`/api/v1/launches/${encodeURIComponent(slug)}`,
		`Buscano has no launch "${slug}". Use the last part of its address, buscano.com/l/<name>.`,
		itemIndex,
	);
}

export async function issue(this: Context, id: string, itemIndex = 0): Promise<Issue> {
	return await get.call<Context, [string, string, number], Promise<Issue>>(
		this,
		`/api/v1/issues/${encodeURIComponent(id)}`,
		`Buscano has no issue "${id}". Write the year and the week, for example 2027-w02.`,
		itemIndex,
	);
}

/** The newest closed issue, or undefined before the first one. */
export async function lastClosed(this: Context, itemIndex = 0): Promise<Issue | undefined> {
	const list = await get.call<Context, [string, string, number], Promise<{ issues: Array<{ id: string; state: string }> }>>(
		this,
		'/api/v1/issues',
		'Buscano has no issues.',
		itemIndex,
	);
	const closed = list.issues.find((entry) => entry.state === 'closed');
	return closed && (await issue.call(this, closed.id, itemIndex));
}

export async function directories(this: Context, itemIndex = 0): Promise<IDataObject[]> {
	const catalog = await get.call<Context, [string, string, number], Promise<{ directories: IDataObject[] }>>(
		this,
		'/directories.json',
		'Buscano does not have its directory catalog now. Try again in some minutes.',
		itemIndex,
	);
	return catalog.directories;
}

/** A launch as one flat item. */
export function launchItem({ maker, ...rest }: Launch, issueId: string): IDataObject {
	return {
		issue: issueId,
		...rest,
		maker: (maker as IDataObject | undefined)?.handle,
		page: `${BASE_URL}/l/${rest.slug}`,
	};
}
