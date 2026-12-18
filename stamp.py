#!/usr/bin/env python3
"""Ставит версию (хеш содержимого) в ссылки на style.css, app.js, config.js в index.html,
чтобы браузер после обновления сайта не показывал смесь старых и новых файлов. Запускать перед публикацией."""
import hashlib, re, sys
h = open('index.html', encoding='utf-8').read()
for f in ('style.css', 'app.js', 'config.js'):
    v = hashlib.md5(open(f, 'rb').read()).hexdigest()[:8]
    h = re.sub(r'(%s)(\?v=[0-9a-f]+)?(")' % re.escape(f), r'\1?v=%s\3' % v, h)
open('index.html', 'w', encoding='utf-8').write(h)
print('версии проставлены')
