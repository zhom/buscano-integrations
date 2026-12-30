import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';

import { directories, issue, launch, launchItem } from './api';
import { choose, type Filters } from './choose';

type Operation = (this: IExecuteFunctions, index: number) => Promise<IDataObject[]>;

const OPERATIONS: Record<string, Record<string, Operation>> = {
	directory: {
		async getAll(index) {
			const listing = this.getNodeParameter('listing', index) as string;
			const filters = this.getNodeParameter('filters', index) as Filters;
			const found = choose(await directories.call(this, index), listing, filters);
			if (this.getNodeParameter('returnAll', index) as boolean) return found;
			return found.slice(0, this.getNodeParameter('limit', index) as number);
		},
	},
	launch: {
		async get(index) {
			const found = await launch.call(this, this.getNodeParameter('launch', index) as string, index);
			return [launchItem(found, (found.issue as { id: string }).id)];
		},
		async getAll(index) {
			const which = this.getNodeParameter('issue', index) as string;
			const id = which === 'current' ? which : (this.getNodeParameter('issueId', index) as string).trim();
			const found = await issue.call(this, id, index);
			return found.stamps.map((stamp) => launchItem(stamp, found.id));
		},
	},
};

export class Buscano implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Buscano',
		name: 'buscano',
		icon: { light: 'file:../../icons/buscano.svg', dark: 'file:../../icons/buscano.dark.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{ $parameter["operation"] + ": " + $parameter["resource"] }}',
		description: 'Find startup directories and read the weekly launch board of Buscano',
		defaults: { name: 'Buscano' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Directory', value: 'directory', description: 'A site that lists products, such as a startup or AI directory' },
					{ name: 'Launch', value: 'launch', description: 'A product on the weekly launch board' },
				],
				default: 'directory',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['directory'] } },
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many directories',
						description: 'Get the directories that take a listing, highest rank first',
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['launch'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get a launch',
						description: 'Get one launch with its proof wall: the directory listings and whether each one links back',
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many launches',
						description: 'Get the launches of one weekly issue',
					},
				],
				default: 'get',
			},
			{
				displayName: 'Listing',
				name: 'listing',
				type: 'options',
				required: true,
				options: [
					{ name: 'Free', value: 'free' },
					{ name: 'Free or Paid', value: 'any' },
					{ name: 'Paid', value: 'paid' },
				],
				default: 'free',
				description: 'What a listing costs. Dead and closed directories are never in the result.',
				displayOptions: { show: { resource: ['directory'], operation: ['getAll'] } },
			},
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				default: false,
				description: 'Whether to return all results or only up to a given limit',
				displayOptions: { show: { resource: ['directory'], operation: ['getAll'] } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
				displayOptions: { show: { resource: ['directory'], operation: ['getAll'], returnAll: [false] } },
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add filter',
				default: {},
				displayOptions: { show: { resource: ['directory'], operation: ['getAll'] } },
				options: [
					{
						displayName: 'Category',
						name: 'category',
						type: 'string',
						default: '',
						placeholder: 'e.g. AI',
						description: 'A part of the category name',
					},
					{
						displayName: 'Exclude Domains',
						name: 'excludeDomains',
						type: 'string',
						default: '',
						placeholder: 'e.g. saashub.com, g2.com',
						description: 'Directories that already list the product, with commas between them',
					},
					{
						displayName: 'Form Is Recorded',
						name: 'formKnown',
						type: 'boolean',
						default: true,
						description: 'Whether to return only directories whose form fields Buscano recorded',
					},
					{
						displayName: 'Minimum Rank',
						name: 'minimumRank',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 100 },
						default: 50,
						description: 'The lowest domain rank, from 0 to 100. The rank comes from the source list of the catalog.',
					},
					{
						displayName: 'Search',
						name: 'search',
						type: 'string',
						default: '',
						description: 'A part of the name or the domain',
					},
				],
			},
			{
				displayName: 'Launch',
				name: 'launch',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'e.g. https://buscano.com/l/acme',
				description: 'The address of the launch, or the last part of it',
				displayOptions: { show: { resource: ['launch'], operation: ['get'] } },
			},
			{
				displayName: 'Issue',
				name: 'issue',
				type: 'options',
				required: true,
				options: [
					{ name: 'By ID', value: 'id' },
					{ name: 'This Week', value: 'current' },
				],
				default: 'current',
				displayOptions: { show: { resource: ['launch'], operation: ['getAll'] } },
			},
			{
				displayName: 'Issue ID',
				name: 'issueId',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'e.g. 2027-w02',
				description: 'The year and the week',
				displayOptions: { show: { resource: ['launch'], operation: ['getAll'], issue: ['id'] } },
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items: INodeExecutionData[] = [];
		for (let index = 0; index < this.getInputData().length; index++) {
			try {
				const resource = this.getNodeParameter('resource', index) as string;
				const operation = this.getNodeParameter('operation', index) as string;
				for (const json of await OPERATIONS[resource][operation].call(this, index)) {
					items.push({ json, pairedItem: { item: index } });
				}
			} catch (error) {
				if (!this.continueOnFail()) {
					throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: index });
				}
				items.push({ json: { error: (error as Error).message }, pairedItem: { item: index } });
			}
		}
		return [items];
	}
}
