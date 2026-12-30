<?php
/**
 * Removes the two options with the plugin.
 *
 * @package BuscanoBadge
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

delete_option( 'buscano_badge_launch' );
delete_option( 'buscano_badge_token' );
