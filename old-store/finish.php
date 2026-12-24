<?php
/** Run after seed.php: puts back the stock that past orders used up, and adds the photographs. wp eval-file old-store/finish.php <catalogue> <pictures> */
[ $file, $pics ] = $args; require_once ABSPATH . 'wp-admin/includes/image.php';
foreach ( json_decode( file_get_contents( $file ), true ) as $g ) {
	$post = get_page_by_path( $g['slug'], OBJECT, 'product' ); $p = wc_get_product( $post->ID ); $rows = $p->is_type( 'variable' ) ? array_map( 'wc_get_product', $p->get_children() ) : array( $p ); $n = 0;
	usort( $rows, fn( $a, $b ) => $a->get_id() <=> $b->get_id() );
	foreach ( $rows as $r ) { $r->set_stock_quantity( $g['stock'][ $n++ ] ?? 5 ); if ( $r->get_backorders() === 'no' ) $r->set_stock_status( $r->get_stock_quantity() > 0 ? 'instock' : 'outofstock' ); $r->save(); }
	$f = "$pics/{$g['key']}.jpg"; if ( is_file( $f ) && ! $p->get_image_id() ) { $u = wp_upload_bits( 'IMG_' . ( 2000 + crc32( $g['key'] ) % 7000 ) . '.jpg', null, file_get_contents( $f ), '2024/03' ); $id = wp_insert_attachment( array( 'post_mime_type' => 'image/jpeg', 'post_title' => basename( $u['file'], '.jpg' ), 'post_status' => 'inherit' ), $u['file'] ); wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $u['file'] ) ); $p->set_image_id( $id ); $p->save(); }
	WC_Product_Variable::sync( $p->get_id() );
}
WP_CLI::success( 'Stock and photographs are in place' );
