/**
 * Copies `src` to one folder for each package and zips it. The code ships as
 * it is written. Only the manifest differs: Firefox needs an ID and a data
 * statement, Chrome and Edge a minimum version.
 */
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(await readFile(`${root}src/manifest.json`, "utf8"));

const PACKAGES = {
  chromium: { minimum_chrome_version: "126" },
  firefox: {
    browser_specific_settings: {
      gecko: {
        id: "directory-filler@buscano.com",
        strict_min_version: "153.0",
        data_collection_permissions: { required: ["none"] },
      },
    },
  },
};

await rm(`${root}dist`, { recursive: true, force: true });
for (const [name, own] of Object.entries(PACKAGES)) {
  const folder = `${root}dist/${name}`;
  await mkdir(folder, { recursive: true });
  await cp(`${root}src`, folder, { recursive: true, filter: (path) => !path.endsWith(".d.ts") && !path.endsWith(".DS_Store") });
  await cp(`${root}LICENSE`, `${folder}/LICENSE`);
  await writeFile(`${folder}/manifest.json`, `${JSON.stringify({ ...manifest, ...own }, null, 2)}\n`);
  const zip = `${root}dist/buscano-directory-filler-${name}-${manifest.version}.zip`;
  execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: folder });
  console.log(zip);
}
