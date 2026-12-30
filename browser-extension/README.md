# Buscano Directory Form Filler

A browser extension that fills the submission form of a startup directory from one saved product profile. It also shows the free directories you have not done yet, from the [Buscano catalog](https://buscano.com/directories).

1. Save your product once, or copy it from your launch on Buscano.
2. Open the submission form of a directory and click the icon.
3. Press "Fill the form", read the result, and submit it yourself.

The extension picks the text that fits the limit of each field. It leaves passwords, files, check boxes and fields that already have a text alone, and it never submits.

## Install

Until it is in the stores, get the zip from the [releases](https://github.com/zhom/buscano-integrations/releases), unpack it, open `chrome://extensions`, turn on "Developer mode" and press "Load unpacked".

## Work on it

`npm ci`, then `npm test`. The code ships as it is written: `npm run build` copies `src` for each browser and zips it to `dist/`.

[Privacy](PRIVACY.md). MIT license.
