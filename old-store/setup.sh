#!/usr/bin/env bash
# Builds the old WooCommerce store in <folder>, from a WordPress folder and the WooCommerce plugin zip, using a SQLite database.
# old-store/setup.sh <folder> <wordpress> <woocommerce.zip> <sqlite plugin folder>
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd); D=$1; PORT=${PORT:-8830}; WP=${WP:-wp}; export WP_CLI_PHP_ARGS="-d memory_limit=1G -d error_reporting=8181"; wp() { "$WP" --allow-root --path="$D" "$@"; }
rm -rf "$D"; mkdir -p "$D"; cp -r "$2/." "$D/"; unzip -q -o "$3" -d "$D/wp-content/plugins"; P=$D/wp-content/plugins/sqlite-database-integration; cp -r "$4" "$P"
sed "s#{SQLITE_IMPLEMENTATION_FOLDER_PATH}#$P#; s#{SQLITE_PLUGIN}#sqlite-database-integration/load.php#" "$P/db.copy" > "$D/wp-content/db.php"
wp config create --dbname=x --dbuser=x --dbpass=x --skip-check --quiet; wp config set WP_ENVIRONMENT_TYPE local --quiet; wp config set DISABLE_WP_CRON true --raw --quiet; wp config set WP_HTTP_BLOCK_EXTERNAL true --raw --quiet
wp core install --url="http://localhost:$PORT" --title="Mossop &amp; Vane" --admin_user=admin --admin_password=local-only --admin_email=admin@mossopandvane.example --skip-email --quiet
wp plugin activate woocommerce --quiet; wp eval 'WC_Install::install(); WC_Install::create_pages();'
wp eval-file "$HERE/old-store/seed.php" "$HERE/catalog/products.json" "$HERE/old-store/photos"
wp eval-file "$HERE/old-store/finish.php" "$HERE/catalog/products.json" "$HERE/old-store/photos"
