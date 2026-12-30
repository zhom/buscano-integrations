=== Buscano Badge ===
Contributors: buscano
Tags: badge, launch, startup, domain verification, backlinks
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Prove your domain to Buscano with no DNS change, and show your launch badge in a block or a shortcode.

== Description ==

[Buscano](https://buscano.com) is a free weekly launch board for products. A maker who proves the domain of a launch gets a followed link on its page.

This plugin does two things for a product site on WordPress:

* It serves the verification file at `/.well-known/buscano-verify.txt`. You paste the code, and need no DNS record and no FTP.
* It shows the badge of your launch in the block "Buscano badge" or with the shortcode `[buscano_badge]`. After the week closes, the badge also shows plate 1, 2 or 3 if your launch got one.

The badge appears only where you put it.

== Installation ==

1. Launch your product at [buscano.com/launch](https://buscano.com/launch).
2. In WordPress, open Settings > Buscano. Write your launch and the verification code from its kit page.
3. Press the Check button on the kit page.
4. Add the block "Buscano badge" to a page, a footer or a sidebar.

== Frequently Asked Questions ==

= Does it cost something? =

No. Launching on Buscano is free too.

= Does it work when WordPress is in a folder, such as example.com/blog? =

The badge does. The verification file must be at the root of the domain, so use the DNS record from the kit page there.

= Can I show another launch? =

Yes. Write `[buscano_badge launch="acme"]`, or set the launch in the sidebar of the block.

== External services ==

The badge is an image from buscano.com, the site that shows your launch. When a visitor opens a page with the badge, their browser asks buscano.com for the image and sends its IP address and browser name, as with each image from another site. A page without the badge makes no request.

The plugin itself sends nothing. Buscano asks your site for the verification file when you press the Check button there.

[Terms](https://buscano.com/terms), [privacy policy](https://buscano.com/privacy).

== Screenshots ==

1. The settings: the launch and the verification code.
2. The block in the editor.

== Changelog ==

= 1.0.0 =
* First version.
