<?php
/**
 * The file that proves the domain: /.well-known/buscano-verify.txt.
 *
 * @package BuscanoBadge
 */

namespace BuscanoBadge;

defined( 'ABSPATH' ) || exit;

/**
 * Serves the saved code. Buscano reads the file at the root of the domain.
 */
final class Domain_Proof {

	const PATH = '/.well-known/buscano-verify.txt';

	/**
	 * Before WordPress looks for a page with this address.
	 */
	public static function hook(): void {
		add_action( 'init', array( self::class, 'serve' ), 0 );
	}

	/**
	 * Answers a request for the file and stops.
	 */
	public static function serve(): void {
		$uri = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		if ( self::PATH !== wp_parse_url( $uri, PHP_URL_PATH ) ) {
			return;
		}
		$token = self::token();
		if ( '' === $token ) {
			return;
		}
		status_header( 200 );
		header( 'Content-Type: text/plain; charset=utf-8' );
		header( 'Cache-Control: no-store' );
		header( 'X-Robots-Tag: noindex' );
		echo esc_html( $token );
		exit;
	}

	/**
	 * The saved code, or an empty string.
	 */
	public static function token(): string {
		return self::sanitize( get_option( OPTION_TOKEN, '' ) );
	}

	/**
	 * A code as Buscano writes it: letters, digits, hyphens and underscores.
	 *
	 * @param mixed $value What the user typed. The DNS form "buscano-verify=CODE" is accepted too.
	 */
	public static function sanitize( $value ): string {
		$value = is_string( $value ) ? preg_replace( '/^buscano-verify=/', '', trim( $value ) ) : '';
		return preg_match( '/^[A-Za-z0-9_-]{8,128}$/D', $value ) ? $value : '';
	}
}
