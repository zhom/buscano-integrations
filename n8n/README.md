# n8n-nodes-buscano

[n8n](https://n8n.io) community nodes for [Buscano](https://buscano.com), a free weekly launch board with a checklist of startup directories. No account, no key, no credential.

- **Buscano** finds directories that take a free listing, and reads launches. An AI agent can use it as a tool.
- **Buscano Trigger** starts a workflow when a weekly issue opens or closes, or when a directory listing of your launch changes.

## Install

In n8n, open **Settings > Community nodes > Install** and enter `n8n-nodes-buscano`. The [n8n guide](https://docs.n8n.io/integrations/community-nodes/installation/) has more ways.

On a self-hosted n8n you can also install the file of the [release](https://github.com/zhom/buscano-integrations/releases/latest), then restart n8n:

```sh
mkdir -p ~/.n8n/nodes && cd ~/.n8n/nodes
npm install https://github.com/zhom/buscano-integrations/releases/latest/download/n8n-nodes-buscano.tgz
```

n8n 3 installs a node that n8n has not verified yet only when the environment variable `N8N_UNVERIFIED_PACKAGES_ENABLED=true` is set.

## Buscano node

| Resource | Operation | Result |
| --- | --- | --- |
| Directory | Get Many | Directories that take a listing, highest rank first: name, submission address, category, price, rank, form fields. `submit_url_is_home` is true when no submission page is known and the address is the home page |
| Launch | Get | One launch with its proof wall: each directory listing and whether it links back |
| Launch | Get Many | The launches of this week or of another issue |

Filter directories by category, rank, name, or whether Buscano recorded the form. `Exclude Domains` leaves out the ones that already list your product.

## Buscano Trigger node

| Event | Starts the workflow |
| --- | --- |
| Issue Opened | A new week started. One item for each launch |
| Issue Closed | A week ended. One item for each launch that got plate 1, 2 or 3 |
| Listing Changed | A listing on the proof wall of your launch is new, or its check has another result |

The trigger polls. Once an hour is enough.

### Example: a to-do for the next directory each Monday

1. **Schedule Trigger**, each Monday
2. **Buscano**, Directory, Get Many, Limit *1*, Exclude Domains with the ones you did
3. **Todoist** or **Notion**, create a task: `Submit to {{ $json.name }}: {{ $json.submit_url }}`

## Data

The nodes ask buscano.com for public data. They send the launch name or the issue you enter, and nothing else. [Privacy](https://buscano.com/privacy)

## License

[MIT](LICENSE)
