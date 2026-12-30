# Store listing: Buscano Directory Form Filler

Packages: `npm ci && npm run build`, then `dist/*-chromium-*.zip` for Chrome and Edge, and `dist/*-firefox-*.zip` for Firefox. The code is not bundled or minified.

| Field | Text |
| --- | --- |
| Name | Buscano Directory Form Filler |
| Summary | Fill the submission form of a startup directory from one saved product profile, and see which free directory is next. |
| Category | Workflow and planning (Chrome), Productivity (Edge), Other (Firefox) |
| Homepage | https://buscano.com/integrations/browser-extension |
| Support | https://github.com/zhom/buscano-integrations/issues, contact@buscano.com |
| Privacy policy | https://github.com/zhom/buscano-integrations/blob/main/browser-extension/PRIVACY.md |
| License | MIT |
| Language | English |
| Mature content | No |

Description:

> Directories ask for the same product facts in different forms. Save them once, then fill a form with one click.
>
> 1. Save your product: name, website, tagline, two descriptions, category, tags, price and contact. Or copy it from your launch on Buscano.
> 2. Open the submission form of a directory and click the icon.
> 3. Press "Fill the form", read the result, and submit it yourself.
>
> Each field gets the text that fits its limit. The popup says which fields it filled, where your text is too long, and which required fields stay empty. The extension leaves passwords, files, check boxes and fields with a text alone, and it never submits.
>
> The popup also shows what the Buscano catalog knows about the directory you are on: free or paid, its rank, and whether it still takes listings. Mark it as done to see the next free ones. On a page that lists your product, it says whether the link is followed.
>
> Your profile stays in your browser. No account is necessary.

Permissions:

- `activeTab` and `scripting`: read and fill the form of the open tab, only after a click on the icon.
- `storage`: the product profile, the list of directories marked as done, and a copy of the catalog.
- `https://buscano.com/*`: the directory catalog, and the launch that the user copies the profile from.

Data: none collected, none sold, none sent to third parties. No remote code.

Note for the reviewer:

> No account is necessary. Click the icon on any page, fill in the profile (any text works) and save. Then open a page with a form, for example https://futuretools.io/submit-a-tool, click the icon and press "Fill the form". Do not submit the form.

Images: `screenshot.png` (1280 x 800), `promo.png` (440 x 280), `icon-300.png` (Edge logo).
