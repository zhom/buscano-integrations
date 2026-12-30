<?php
/**
 * Settings > Buscano.
 *
 * @package BuscanoBadge
 */

namespace BuscanoBadge;

defined( 'ABSPATH' ) || exit;

/**
 * Two fields: the launch and the code that proves the domain.
 */
final class Settings_Page {

	const PAGE = 'buscano-badge';

	/**
	 * Adds the page, its settings and the link in the plugin list.
	 */
	public static function hook(): void {
		add_action( 'admin_menu', array( self::class, 'add_page' ) );
		add_action( 'admin_init', array( self::class, 'register' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( PLUGIN_FILE ), array( self::class, 'add_link' ) );
	}

	/**
	 * Adds the page to the Settings menu.
	 */
	public static function add_page(): void {
		add_options_page( 'Buscano', 'Buscano', 'manage_options', self::PAGE, array( self::class, 'render' ) );
	}

	/**
	 * Registers both options.
	 */
	public static function register(): void {
		register_setting(
			self::PAGE,
			OPTION_LAUNCH,
			array(
				'type'              => 'string',
				'default'           => '',
				'sanitize_callback' => array( self::class, 'save_launch' ),
			)
		);
		register_setting(
			self::PAGE,
			OPTION_TOKEN,
			array(
				'type'              => 'string',
				'default'           => '',
				'sanitize_callback' => array( self::class, 'save_token' ),
			)
		);
	}

	/**
	 * Keeps the old value when the new one is not a launch.
	 *
	 * @param mixed $value What the user typed.
	 */
	public static function save_launch( $value ): string {
		$slug = Badge::sanitize( $value );
		if ( '' === $slug && '' !== trim( (string) $value ) ) {
			add_settings_error( OPTION_LAUNCH, 'launch', __( 'That is not a launch. Write the last part of its address, for example acme for buscano.com/l/acme.', 'buscano-badge' ) );
			return Badge::sanitize( get_option( OPTION_LAUNCH, '' ) );
		}
		return $slug;
	}

	/**
	 * Keeps the old value when the new one is not a code.
	 *
	 * @param mixed $value What the user typed.
	 */
	public static function save_token( $value ): string {
		$token = Domain_Proof::sanitize( $value );
		if ( '' === $token && '' !== trim( (string) $value ) ) {
			add_settings_error( OPTION_TOKEN, 'token', __( 'That is not a verification code. Copy it from the kit page of your launch.', 'buscano-badge' ) );
			return Domain_Proof::token();
		}
		return $token;
	}

	/**
	 * Adds "Settings" to the plugin's row.
	 *
	 * @param array<int|string, string> $links The links of the row.
	 * @return array<int|string, string>
	 */
	public static function add_link( array $links ): array {
		$url = admin_url( 'options-general.php?page=' . self::PAGE );
		array_unshift( $links, sprintf( '<a href="%s">%s</a>', esc_url( $url ), esc_html__( 'Settings', 'buscano-badge' ) ) );
		return $links;
	}

	/**
	 * The page.
	 */
	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$launch = Badge::sanitize( get_option( OPTION_LAUNCH, '' ) );
		$token  = Domain_Proof::token();
		$file   = home_url( Domain_Proof::PATH );
		$folder = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' );
		?>
		<div class="wrap">
			<h1>Buscano</h1>
			<form action="options.php" method="post">
				<?php settings_fields( self::PAGE ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="<?php echo esc_attr( OPTION_LAUNCH ); ?>"><?php esc_html_e( 'Launch', 'buscano-badge' ); ?></label></th>
						<td>
							<input class="regular-text" type="text" id="<?php echo esc_attr( OPTION_LAUNCH ); ?>" name="<?php echo esc_attr( OPTION_LAUNCH ); ?>" value="<?php echo esc_attr( $launch ); ?>" placeholder="acme" autocomplete="off">
							<p class="description"><?php esc_html_e( 'The last part of your launch address, for example acme for buscano.com/l/acme.', 'buscano-badge' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="<?php echo esc_attr( OPTION_TOKEN ); ?>"><?php esc_html_e( 'Verification code', 'buscano-badge' ); ?></label></th>
						<td>
							<input class="regular-text code" type="text" id="<?php echo esc_attr( OPTION_TOKEN ); ?>" name="<?php echo esc_attr( OPTION_TOKEN ); ?>" value="<?php echo esc_attr( $token ); ?>" autocomplete="off">
							<p class="description"><?php esc_html_e( 'From the kit page of your launch. Save it, then press the Check button there.', 'buscano-badge' ); ?></p>
							<?php if ( '' !== $folder ) : ?>
								<p class="description"><?php esc_html_e( 'This site is in a folder, and Buscano reads the file at the root of the domain. Use the DNS record from the kit page.', 'buscano-badge' ); ?></p>
							<?php elseif ( '' !== $token ) : ?>
								<p class="description"><a href="<?php echo esc_url( $file ); ?>"><?php esc_html_e( 'Open the file that Buscano reads', 'buscano-badge' ); ?></a></p>
							<?php endif; ?>
						</td>
					</tr>
				</table>
				<?php submit_button(); ?>
			</form>
			<?php if ( '' !== $launch ) : ?>
				<h2><?php esc_html_e( 'Your badge', 'buscano-badge' ); ?></h2>
				<p><?php echo wp_kses_post( Badge::html( $launch ) ); ?></p>
				<p><?php esc_html_e( 'To show it on your site, add the block "Buscano badge" or this shortcode:', 'buscano-badge' ); ?> <code>[buscano_badge]</code></p>
			<?php else : ?>
				<p><?php esc_html_e( 'No launch yet? Launching is free.', 'buscano-badge' ); ?> <a href="<?php echo esc_url( SITE . '/launch' ); ?>"><?php esc_html_e( 'Launch on Buscano', 'buscano-badge' ); ?></a></p>
			<?php endif; ?>
		</div>
		<?php
	}
}
