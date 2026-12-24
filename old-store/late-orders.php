<?php
/** Three customers buy something while the move is under way. wp eval-file old-store/late-orders.php */
add_filter( 'pre_wp_mail', '__return_true' );
foreach ( array( array( 'ripple-vase', 1, 'Noor', 'noor.late@mail.example' ), array( 'fringed-throw', 2, 'Ike', 'ike.late@mail.example' ), array( 'whistle-kettle-1-8l', 1, 'Tess', 'tess.late@mail.example' ) ) as $b ) {
	$p = wc_get_product( get_page_by_path( $b[0], OBJECT, 'product' )->ID ); foreach ( $p->get_children() as $id ) { $v = wc_get_product( $id ); if ( $v->get_stock_quantity() > 2 ) break; }
	$a = array( 'first_name' => $b[2], 'last_name' => 'Late', 'address_1' => '9 Quay Street', 'city' => 'Ashcombe', 'postcode' => 'AB1 4QS', 'country' => 'GB' ); $o = wc_create_order(); $o->set_address( $a + array( 'email' => $b[3], 'phone' => '' ), 'billing' ); $o->set_address( $a, 'shipping' ); $o->add_product( $v, $b[1] ); $s = new WC_Order_Item_Shipping(); $s->set_method_title( 'Standard delivery' ); $s->set_total( '4.13' ); $o->add_item( $s ); $o->calculate_totals(); $o->set_payment_method_title( 'Card' ); $o->set_status( 'processing' ); $o->set_date_paid( time() ); $o->save(); wc_reduce_stock_levels( $o ); WP_CLI::log( '#' . $o->get_id() . ' ' . $v->get_name() . ' ' . $o->get_total() );
}
