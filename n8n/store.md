# n8n Creator Portal

| Field | Text |
| --- | --- |
| Package | `n8n-nodes-buscano` |
| Description | n8n nodes for Buscano: find startup directories with a free listing, read the weekly launch board, and start a workflow when a listing changes |
| Category | Marketing & Content |
| Repository | https://github.com/zhom/buscano-integrations/tree/main/n8n |
| Official representative | Yes |
| Contact | contact@buscano.com |

Note for the reviewer:

> The nodes read public data of buscano.com and need no account and no credential. For the trigger, choose "Issue Opened" and press "Fetch Test Event".

Steps:

1. Publish the first version to npm as `zhom`, then set the trusted publisher: repository `zhom/buscano-integrations`, workflow `publish-n8n.yml`.
2. `npx @n8n/scan-community-package n8n-nodes-buscano`.
3. Submit the package at https://creators.n8n.io/nodes and send the demo video.
