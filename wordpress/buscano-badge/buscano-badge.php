<?php
/**
 * Plugin Name:       Buscano Badge
 * Plugin URI:        https://buscano.com/integrations/wordpress
 * Description:       Proves to Buscano that the site is yours, for a followed link on your launch page, and shows your launch badge in a block or a shortcode.
 * Version:           1.0.0
 * Requires at least: 6.4
 * Requires PHP:      7.4
 * Author:            Buscano
 * Author URI:        https://buscano.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       buscano-badge
 *
 * @package BuscanoBadge
 */

namespace BuscanoBadge;

defined( 'ABSPATH' ) || exit;

const VERSION       = '1.0.0';
const PLUGIN_FILE   = __FILE__;
const OPTION_LAUNCH = 'buscano_badge_launch';
const OPTION_TOKEN  = 'buscano_badge_token';
const SITE          = 'https://buscano.com';

require_once __DIR__ . '/includes/class-domain-proof.php';
require_once __DIR__ . '/includes/class-badge.php';

Domain_Proof::hook();
Badge::hook();

if ( is_admin() ) {
	require_once __DIR__ . '/includes/class-settings-page.php';
	Settings_Page::hook();
}
