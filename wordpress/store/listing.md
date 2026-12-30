# WordPress.org plugin directory

`./build.sh` writes the zip for wordpress.org/plugins/developers/add. The directory reads the texts from `buscano-badge/readme.txt`. The images of this folder go to the SVN folder `assets/`.

- `Contributors` in `readme.txt` must be the user name of the WordPress.org account.
- Images: `icon.svg`, `icon-128x128.png`, `icon-256x256.png`, `banner-772x250.png`, `banner-1544x500.png`, `screenshot-1.png`, `screenshot-2.png`.

Overview for the form:

> The plugin serves one verification file, /.well-known/buscano-verify.txt, so that the maker of a product can prove the domain to buscano.com without a DNS change. It also adds a block and a shortcode for the badge of their launch. The badge is an image from buscano.com and appears only where the user places it. The plugin itself sends no requests.

Test for the reviewer:

> No account is necessary. Settings > Buscano: write `buscano-verify=0123456789abcdef` as the code, save, and open /.well-known/buscano-verify.txt. Write any launch from https://buscano.com/issues/current as the launch, then add the block "Buscano badge" to a page.
