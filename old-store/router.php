<?php // Lets PHP's own web server send WordPress addresses such as /wp-sitemap.xml to WordPress.
$f = $_SERVER['DOCUMENT_ROOT'] . parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH ); if ( is_file( $f ) ) return false; if ( is_dir( $f ) && is_file( rtrim( $f, '/' ) . '/index.php' ) && $f !== $_SERVER['DOCUMENT_ROOT'] . '/' ) return false;
$_SERVER['SCRIPT_NAME'] = '/index.php'; require $_SERVER['DOCUMENT_ROOT'] . '/index.php';
