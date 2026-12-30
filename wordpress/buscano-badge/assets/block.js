( function ( blocks, blockEditor, components, element, i18n, ServerSideRender ) {
	const el = element.createElement;
	const { __ } = i18n;

	blocks.registerBlockType( 'buscano/badge', {
		edit( { attributes, setAttributes } ) {
			const empty = () =>
				el(
					components.Placeholder,
					{ icon: 'awards', label: __( 'Buscano badge', 'buscano-badge' ) },
					__( 'Set your launch in Settings > Buscano, or in the sidebar of this block.', 'buscano-badge' )
				);
			return el(
				element.Fragment,
				null,
				el(
					blockEditor.InspectorControls,
					null,
					el(
						components.PanelBody,
						{ title: __( 'Launch', 'buscano-badge' ) },
						el( components.TextControl, {
							label: __( 'Another launch', 'buscano-badge' ),
							help: __( 'The last part of its address. Empty shows the launch from the settings.', 'buscano-badge' ),
							value: attributes.launch,
							onChange: ( launch ) => setAttributes( { launch } ),
						} )
					)
				),
				el(
					'div',
					blockEditor.useBlockProps(),
					el(
						components.Disabled,
						null,
						el( ServerSideRender, { block: 'buscano/badge', attributes, EmptyResponsePlaceholder: empty } )
					)
				)
			);
		},
		save: () => null,
	} );
} )( wp.blocks, wp.blockEditor, wp.components, wp.element, wp.i18n, wp.serverSideRender );
