import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';

import { issue, lastClosed, launch, launchItem, slugOf } from '../Buscano/api';
import { changed, statesOf, type States } from './events';

/** What the last look saw. `key` changes with the settings, and then the memory starts again. */
interface Memory extends IDataObject {
	key?: string;
	issue?: string;
	listings?: States;
}

export class BuscanoTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Buscano Trigger',
		name: 'buscanoTrigger',
		icon: { light: 'file:../../icons/buscano.svg', dark: 'file:../../icons/buscano.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{ $parameter["event"] }}',
		description: 'Starts a workflow when a weekly issue of Buscano opens or closes, or when a directory listing changes',
		defaults: { name: 'Buscano Trigger' },
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Issue Closed',
						value: 'closed',
						description: 'A week ended. One item for each launch that got plate 1, 2 or 3.',
					},
					{
						name: 'Issue Opened',
						value: 'opened',
						description: 'A new week started. One item for each launch of it.',
					},
					{
						name: 'Listing Changed',
						value: 'listing',
						description: 'A listing on the proof wall of a launch is new, or its check has another result',
					},
				],
				default: 'opened',
			},
			{
				displayName: 'Launch',
				name: 'launch',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'e.g. https://buscano.com/l/acme',
				description: 'The address of the launch, or the last part of it',
				displayOptions: { show: { event: ['listing'] } },
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const memory = this.getWorkflowStaticData('node') as Memory;
		const manual = this.getMode() === 'manual';
		let found: IDataObject[] = [];

		if (event === 'listing') {
			const slug = slugOf(this.getNodeParameter('launch') as string);
			const { listings, name } = await launch.call(this, slug);
			const known = memory.key === slug;
			const changes = known && !manual ? changed(memory.listings ?? {}, listings) : manual ? changed({}, listings) : [];
			found = changes.map((change) => ({ launch: slug, name, ...change }));
			if (!manual) Object.assign(memory, { key: slug, listings: statesOf(listings) });
		} else {
			const week = event === 'closed' ? await lastClosed.call(this) : await issue.call(this, 'current');
			if (!week) return null;
			const known = memory.key === event;
			if (manual || (known && memory.issue !== week.id)) {
				found = week.stamps
					.filter((stamp) => event === 'opened' || stamp.result?.plate)
					.map((stamp) => launchItem(stamp, week.id));
			}
			if (!manual) Object.assign(memory, { key: event, issue: week.id });
		}
		return found.length > 0 ? [this.helpers.returnJsonArray(found)] : null;
	}
}
