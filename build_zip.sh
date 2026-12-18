#!/bin/sh
# Собирает dist/vizitka.zip для загрузки на хостинг и печатает код первого входа в админку.
set -e
cd "$(dirname "$0")"
CODE=$(php -r 'echo substr(strtr(base64_encode(random_bytes(12)),"+/=","xyz"),0,12);')
rm -rf dist && mkdir -p dist/site/data
python3 stamp.py
cp -r index.html style.css app.js config.js .htaccess assets dist/site/
cp -r admin-php dist/site/admin
cp data/.htaccess dist/site/data/.htaccess
php -r 'echo json_encode(["setup_hash"=>password_hash($argv[1],PASSWORD_DEFAULT)]);' "$CODE" > dist/site/data/auth.json
mkdir -p dist/site/assets/works && touch dist/site/assets/works/.keep
(cd dist/site && zip -qr ../vizitka.zip .)
echo "Готово: dist/vizitka.zip"
echo "КОД ПЕРВОГО ВХОДА В АДМИНКУ: $CODE"
