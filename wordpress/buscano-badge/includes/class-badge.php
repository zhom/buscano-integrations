<?php
/**
 * The launch badge as a block and a shortcode.
 *
 * @package BuscanoBadge
 */

namespace BuscanoBadge;

defined( 'ABSPATH' ) || exit;

/**
 * Draws the badge. It appears only where the user puts it.
 */
final class Badge {

	const WIDTH  = 264;
	const HEIGHT = 64;

	/**
	 * Registers the block and the shortcode.
	 */
	public static function hook(): void {
		add_action( 'init', array( self::class, 'register' ) );
	}

	/**
	 * The block has no build step: its script uses the packages that WordPress loads.
	 */
	public static function register(): void {
		wp_register_script(
			'buscano-badge-editor',
			plugins_url( 'assets/block.js', PLUGIN_FILE ),
			array( 'wp-blocks', 'wp-block-editor', 'wp-components', 'wp-element', 'wp-i18n', 'wp-server-side-render' ),
			VERSION,
			true
		);
		register_block_type(
			'buscano/badge',
			array(
				'api_version'           => 3,
				'title'                 => __( 'Buscano badge', 'buscano-badge' ),
				'description'           => __( 'The badge of your launch on Buscano, with a link to it.', 'buscano-badge' ),
				'category'              => 'widgets',
				'icon'                  => 'awards',
				'keywords'              => array( 'launch', 'badge', 'buscano' ),
				'attributes'            => array(
					'launch' => array(
						'type'    => 'string',
						'default' => '',
					),
				),
				'supports'              => array(
					'align' => array( 'left', 'center', 'right' ),
					'html'  => false,
				),
				'editor_script_handles' => array( 'buscano-badge-editor' ),
				'render_callback'       => array( self::class, 'render_block' ),
			)
		);
		add_shortcode( 'buscano_badge', array( self::class, 'render_shortcode' ) );
	}

	/**
	 * The block's HTML.
	 *
	 * @param array<string, mixed> $attributes The attributes of the block.
	 */
	public static function render_block( array $attributes ): string {
		$html = self::html( (string) ( $attributes['launch'] ?? '' ) );
		return '' === $html ? '' : sprintf( '<div %s>%s</div>', get_block_wrapper_attributes(), $html );
	}

	/**
	 * The HTML of [buscano_badge] and [buscano_badge launch="acme"].
	 *
	 * @param array<string, string>|string $attributes The attributes of the shortcode.
	 */
	public static function render_shortcode( $attributes ): string {
		$attributes = shortcode_atts( array( 'launch' => '' ), $attributes, 'buscano_badge' );
		return self::html( $attributes['launch'] );
	}

	/**
	 * The badge with its link, or an empty string when no launch is set.
	 *
	 * @param string $launch A launch name or address. Empty for the one in the settings.
	 */
	public static function html( string $launch = '' ): string {
		$slug = self::sanitize( '' === trim( $launch ) ? get_option( OPTION_LAUNCH, '' ) : $launch );
		if ( '' === $slug ) {
			return '';
		}
		return sprintf(
			'<a href="%1$s"><img src="%2$s" alt="%3$s" width="%4$d" height="%5$d" loading="lazy" decoding="async"></a>',
			esc_url( SITE . '/l/' . $slug ),
			esc_url( SITE . '/badge/' . $slug . '.svg' ),
			esc_attr__( 'Launched on Buscano', 'buscano-badge' ),
			self::WIDTH,
			self::HEIGHT
		);
	}

	/**
	 * The name in a launch address, from the name or the whole address.
	 *
	 * @param mixed $value What the user typed.
	 */
	public static function sanitize( $value ): string {
		$value = is_string( $value ) ? strtolower( trim( $value ) ) : '';
		$value = (string) preg_replace( '#^https?://(www\.)?buscano\.com/l/#', '', $value );
		$value = rtrim( $value, '/' );
		return preg_match( '/^[a-z0-9]+(-[a-z0-9]+)*$/D', $value ) ? $value : '';
	}
}
