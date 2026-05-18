#!/usr/bin/env python3
"""
Gera os ícones PNG para o PWA.
Execute: python3 generate_icons.py
Requer: pip install Pillow
"""
from PIL import Image, ImageDraw, ImageFont
import os

os.makedirs("public/icons", exist_ok=True)

def make_icon(size, path):
    img = Image.new("RGB", (size, size), "#0a0a0a")
    draw = ImageDraw.Draw(img)
    
    # Background circle
    margin = size * 0.08
    draw.ellipse([margin, margin, size - margin, size - margin], fill="#1a1a00", outline="#e8ff47", width=max(2, size // 48))
    
    # "F" letter
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size * 0.45))
    except:
        font = ImageFont.load_default()
    
    text = "F"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (size - tw) / 2 - bbox[0]
    y = (size - th) / 2 - bbox[1]
    draw.text((x, y), text, fill="#e8ff47", font=font)
    
    img.save(path)
    print(f"  ✓ {path} ({size}x{size})")

print("Gerando ícones...")
make_icon(192, "public/icons/icon-192.png")
make_icon(512, "public/icons/icon-512.png")
print("Pronto!")
