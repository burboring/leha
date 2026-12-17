#!/usr/bin/env python3
"""Генерирует QR-код визитки: python3 make_qr.py https://адрес-сайта
Результат: qr.svg (для печати) и qr.png. Тёмные модули на светлом фоне, чтобы сканировалось везде."""
import sys, qrcode, qrcode.image.svg
if len(sys.argv) < 2: sys.exit("Укажите адрес: python3 make_qr.py https://...")
url = sys.argv[1]
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=4, box_size=20)
q.add_data(url); q.make(fit=True)
q.make_image(image_factory=qrcode.image.svg.SvgPathImage).save("qr.svg")
q.make_image(fill_color="#1B1613", back_color="#FFFFFF").save("qr.png")
print("Готово: qr.svg, qr.png ->", url)
