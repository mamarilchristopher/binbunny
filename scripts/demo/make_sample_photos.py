"""Draws the made-up sample photos for the browser demo (docs/DEMO.md).

Every image is drawn from shapes and invented text. None comes from a real photo library.
Output: assets/demo/<pack>-NN.jpg and src/features/demo/samples.ts (the list the demo loads).
Each sample also carries the classifier labels and word-search flags the phone's scan would
plausibly give it, so the demo's word search behaves like the app's (src/features/search/words.ts).
Photos in no pack ("other-NN") only show up in word search.

Run from the repo root:  python3 scripts/demo/make_sample_photos.py
Needs Pillow and numpy. Uses the Inter and DejaVu fonts found on most Linux machines.
"""

import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "demo"
MANIFEST = ROOT / "src" / "features" / "demo" / "samples.ts"

INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono{}.ttf"

rng = random.Random(20261211)

# Labels and flags for the image being drawn. `main` resets them before each image.
TAGS = {"labels": [], "flags": []}


def tag(labels=(), flags=()):
    """Records what the phone's scan would find in the current image. Uses no random numbers,
    so adding tags never changes an image."""
    TAGS["labels"] += [l for l in labels if l not in TAGS["labels"]]
    TAGS["flags"] += [f for f in flags if f not in TAGS["flags"]]


def font(size, weight="Regular"):
    return ImageFont.truetype(INTER.format(weight), size)


def mono(size, bold=False):
    return ImageFont.truetype(MONO.format("-Bold" if bold else ""), size)


# ---------- shared helpers ----------

SHOT = (300, 650)  # phone screenshot, scaled down
PHOTO = (360, 480)  # camera photo, portrait


def noise(img, amount=6):
    arr = np.asarray(img).astype(np.int16)
    arr += np.random.default_rng(rng.randrange(1 << 30)).integers(-amount, amount + 1, arr.shape, dtype=np.int16)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def vignette(img, strength=0.35):
    w, h = img.size
    y, x = np.ogrid[:h, :w]
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    mask = 1 - strength * np.clip(d - 0.4, 0, 1)
    arr = np.asarray(img).astype(np.float32) * mask[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def table_background(size):
    """A wooden or stone surface for photos of paper."""
    w, h = size
    kind = rng.choice(["wood", "wood", "stone", "cloth"])
    if kind == "wood":
        base = np.array(rng.choice([(150, 105, 70), (120, 85, 55), (176, 132, 92)]), dtype=np.float32)
        ys = np.arange(h)[:, None]
        grain = np.sin(ys / rng.uniform(3, 7) + np.sin(np.arange(w)[None, :] / 40) * 2) * 10
        arr = base[None, None, :] + grain[..., None]
    elif kind == "stone":
        base = np.array(rng.choice([(186, 186, 182), (120, 124, 128)]), dtype=np.float32)
        arr = np.ones((h, w, 3), np.float32) * base
    else:
        base = np.array(rng.choice([(70, 92, 130), (150, 60, 60), (60, 110, 90)]), dtype=np.float32)
        arr = np.ones((h, w, 3), np.float32) * base
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    return noise(img, 12)


def place_paper(bg, paper, angle=None, scale=0.82, center=None):
    """Puts a drawn sheet on a surface, turned a little, with a soft shadow."""
    angle = rng.uniform(-9, 9) if angle is None else angle
    w, h = bg.size
    pw = int(w * scale)
    ph = int(paper.height * pw / paper.width)
    paper = paper.resize((pw, ph), Image.LANCZOS).convert("RGBA")
    rotated = paper.rotate(angle, expand=True, resample=Image.BICUBIC)
    shadow = Image.new("RGBA", rotated.size, (0, 0, 0, 0))
    alpha = rotated.split()[3].point(lambda a: 90 if a > 0 else 0)
    shadow.putalpha(alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(8))
    cx, cy = center or (w // 2 + rng.randint(-14, 14), h // 2 + rng.randint(-20, 20))
    x, y = cx - rotated.width // 2, cy - rotated.height // 2
    out = bg.convert("RGBA")
    out.alpha_composite(Image.new("RGBA", out.size, (0, 0, 0, 0)), (0, 0))
    out.paste(Image.new("RGBA", shadow.size, (0, 0, 0, 255)), (x + 6, y + 9), shadow)
    out.paste(rotated, (x, y), rotated)
    return out.convert("RGB")


def as_camera_photo(img, blur=0.6):
    img = img.filter(ImageFilter.GaussianBlur(blur))
    img = vignette(img, rng.uniform(0.2, 0.45))
    return noise(img, 5)


def status_bar(d, w, dark=False):
    color = (255, 255, 255) if dark else (0, 0, 0)
    d.text((22, 12), "9:41", font=font(13, "SemiBold"), fill=color)
    d.rounded_rectangle((w - 46, 15, w - 24, 25), 3, outline=color, width=1)
    d.rectangle((w - 44, 17, w - 30, 23), fill=color)
    for i in range(4):
        d.rectangle((w - 80 + i * 5, 24 - (i + 1) * 3, w - 77 + i * 5, 24), fill=color)


def home_bar(d, w, h, dark=False):
    color = (255, 255, 255) if dark else (0, 0, 0)
    d.rounded_rectangle((w // 2 - 50, h - 12, w // 2 + 50, h - 8), 2, fill=color)


def text_lines(d, x, y, width, lines, color=(120, 120, 120), gap=14, height=6):
    for i in range(lines):
        lw = width if i < lines - 1 else int(width * rng.uniform(0.4, 0.8))
        lw = int(lw * rng.uniform(0.85, 1.0))
        d.rounded_rectangle((x, y + i * gap, x + lw, y + i * gap + height), height // 2, fill=color)
    return y + lines * gap


def peso(amount):
    return f"₱{amount:,.2f}"


# ---------- screenshots ----------

def shot_settings():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (242, 242, 247))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.text((18, 52), "Settings", font=font(28, "Bold"), fill=(0, 0, 0))
    labels = ["Airplane Mode", "Wi-Fi", "Bluetooth", "Mobile Data", "Notifications", "Sounds", "Focus",
              "Screen Time", "General", "Display", "Wallpaper", "Battery"]
    colors = [(255, 149, 0), (0, 122, 255), (0, 122, 255), (52, 199, 89), (255, 59, 48), (255, 45, 85),
              (88, 86, 214), (88, 86, 214), (142, 142, 147), (0, 122, 255), (50, 173, 230), (52, 199, 89)]
    y = 100
    for i, (label, c) in enumerate(zip(labels, colors)):
        if i in (4, 8):
            y += 22
        d.rectangle((12, y, w - 12, y + 40), fill=(255, 255, 255))
        d.rounded_rectangle((24, y + 8, 48, y + 32), 6, fill=c)
        d.text((60, y + 11), label, font=font(14), fill=(0, 0, 0))
        d.text((w - 30, y + 10), "›", font=font(18), fill=(196, 196, 199))
        y += 41
    home_bar(d, w, h)
    return img


def shot_weather():
    w, h = SHOT
    top, bottom = np.array([40, 110, 200]), np.array([120, 180, 235])
    grad = np.linspace(0, 1, h)[:, None, None]
    arr = top * (1 - grad) + bottom * grad
    img = Image.fromarray(np.repeat(arr, w, axis=1).astype(np.uint8))
    d = ImageDraw.Draw(img)
    status_bar(d, w, dark=True)
    d.text((w // 2, 90), "My Location", font=font(22, "Medium"), fill="white", anchor="mm")
    d.text((w // 2, 160), f"{rng.randint(26, 33)}°", font=font(72, "Regular"), fill="white", anchor="mm")
    d.text((w // 2, 215), "Partly Cloudy", font=font(16, "Medium"), fill="white", anchor="mm")
    d.rounded_rectangle((16, 260, w - 16, 380), 14, fill=(255, 255, 255, 60), outline=(200, 225, 255))
    for i in range(6):
        x = 34 + i * 44
        d.text((x, 280), f"{(i + 1) % 12 or 12}PM", font=font(11, "Medium"), fill="white")
        d.ellipse((x + 4, 308, x + 22, 326), fill=(255, 214, 10))
        d.text((x + 2, 345), f"{rng.randint(26, 33)}°", font=font(13, "SemiBold"), fill="white")
    d.rounded_rectangle((16, 400, w - 16, 600), 14, outline=(200, 225, 255), width=1)
    for i in range(6):
        y = 418 + i * 30
        d.text((30, y), ["Today", "Mon", "Tue", "Wed", "Thu", "Fri"][i], font=font(14, "Medium"), fill="white")
        d.rounded_rectangle((120, y + 6, 250, y + 11), 3, fill=(255, 200, 80))
    home_bar(d, w, h, dark=True)
    return img


def shot_map():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (238, 234, 222))
    d = ImageDraw.Draw(img)
    for _ in range(9):
        x1, y1 = rng.randint(-50, w + 50), rng.randint(0, h)
        d.line((x1, y1, x1 + rng.randint(-300, 300), y1 + rng.randint(-300, 300)), fill="white", width=rng.choice([6, 10]))
    d.rectangle((rng.randint(0, 150), rng.randint(100, 400), rng.randint(160, 300), rng.randint(420, 520)), fill=(196, 226, 180))
    d.polygon([(0, 520), (w, 470), (w, 560), (0, 600)], fill=(170, 210, 240))
    px, py = w // 2, 300
    d.ellipse((px - 14, py - 34, px + 14, py - 6), fill=(255, 59, 48))
    d.polygon([(px - 9, py - 14), (px + 9, py - 14), (px, py)], fill=(255, 59, 48))
    d.ellipse((px - 5, py - 25, px + 5, py - 15), fill="white")
    d.rounded_rectangle((10, 46, w - 10, 84), 12, fill="white")
    d.text((26, 56), "Search Maps", font=font(15), fill=(142, 142, 147))
    d.rounded_rectangle((0, h - 150, w, h), 18, fill="white")
    d.text((20, h - 130), "Dropped Pin", font=font(20, "Bold"), fill="black")
    text_lines(d, 20, h - 98, 200, 2, (190, 190, 195))
    d.rounded_rectangle((20, h - 60, 140, h - 28), 10, fill=(0, 122, 255))
    d.text((80, h - 44), "Directions", font=font(13, "SemiBold"), fill="white", anchor="mm")
    status_bar(d, w)
    return img


def shot_notes():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.text((14, 50), "‹ Notes", font=font(16), fill=(230, 170, 0))
    d.text((18, 86), rng.choice(["To do", "Packing list", "Groceries", "Ideas"]), font=font(24, "Bold"), fill="black")
    words = ["eggs", "rice", "call back", "laundry", "charger", "pay bill", "socks", "milk", "bread", "soap",
             "water", "tickets", "umbrella", "notes", "coffee"]
    y = 130
    for _ in range(rng.randint(8, 13)):
        d.ellipse((20, y + 3, 34, y + 17), outline=(200, 200, 200), width=2)
        d.text((44, y), rng.choice(words), font=font(15), fill=(30, 30, 30))
        y += 30
    home_bar(d, w, h)
    return img


def shot_game():
    w, h = SHOT
    c1, c2 = rng.choice([((90, 40, 160), (220, 80, 160)), ((20, 120, 120), (40, 200, 140)), ((200, 90, 20), (250, 190, 40))])
    grad = np.linspace(0, 1, h)[:, None, None]
    arr = np.array(c1) * (1 - grad) + np.array(c2) * grad
    img = Image.fromarray(np.repeat(arr, w, axis=1).astype(np.uint8))
    d = ImageDraw.Draw(img)
    status_bar(d, w, dark=True)
    tag(flags=["game"])
    d.text((w // 2, 170), f"LEVEL {rng.randint(3, 48)}", font=font(34, "Bold"), fill="white", anchor="mm")
    d.text((w // 2, 215), "COMPLETE!", font=font(26, "Bold"), fill=(255, 230, 80), anchor="mm")
    for i in range(3):
        cx, cy = w // 2 + (i - 1) * 60, 300
        pts = [(cx + 24 * math.cos(math.radians(-90 + k * 36)) * (1 if k % 2 == 0 else 0.45),
                cy + 24 * math.sin(math.radians(-90 + k * 36)) * (1 if k % 2 == 0 else 0.45)) for k in range(10)]
        d.polygon(pts, fill=(255, 214, 10) if i < rng.randint(1, 3) + 1 else (255, 255, 255, 90))
    d.text((w // 2, 380), f"Score {rng.randint(1000, 99999):,}", font=font(20, "SemiBold"), fill="white", anchor="mm")
    d.rounded_rectangle((60, 440, w - 60, 490), 25, fill=(255, 255, 255))
    d.text((w // 2, 465), "NEXT", font=font(18, "Bold"), fill=c1, anchor="mm")
    home_bar(d, w, h, dark=True)
    return img


def shot_article():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.rectangle((0, 40, w, 76), fill=(248, 248, 248))
    d.text((w // 2, 58), "news.example", font=font(12), fill=(100, 100, 100), anchor="mm")
    d.text((16, 92), rng.choice(["What to know", "Weekend guide", "Top stories", "How it works"]), font=font(22, "Bold"), fill="black")
    text_lines(d, 16, 128, 250, 2, (60, 60, 60), gap=20, height=9)
    color = tuple(rng.randint(80, 200) for _ in range(3))
    d.rectangle((16, 180, w - 16, 330), fill=color)
    d.ellipse((60, 210, 140, 290), fill=tuple(min(255, c + 50) for c in color))
    text_lines(d, 16, 350, 260, 12, (150, 150, 150), gap=16, height=6)
    home_bar(d, w, h)
    return img


def shot_calendar():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    tag(labels=["calendar"])
    d.text((16, 50), rng.choice(["March", "July", "October", "January"]), font=font(28, "Bold"), fill=(255, 59, 48))
    for i, day in enumerate("SMTWTFS"):
        d.text((26 + i * 38, 100), day, font=font(12, "SemiBold"), fill=(140, 140, 140), anchor="mm")
    n = 1
    for row in range(5):
        for col in range(7):
            if row == 0 and col < 3:
                continue
            if n > 31:
                break
            x, y = 26 + col * 38, 135 + row * 50
            if n == 14:
                d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(255, 59, 48))
            d.text((x, y), str(n), font=font(15, "Medium"), fill="white" if n == 14 else "black", anchor="mm")
            if rng.random() < 0.25:
                d.ellipse((x - 2, y + 15, x + 2, y + 19), fill=(140, 140, 140))
            n += 1
    d.line((0, 400, w, 400), fill=(230, 230, 230))
    for i in range(3):
        y = 420 + i * 56
        d.rectangle((16, y, 20, y + 40), fill=[(0, 122, 255), (52, 199, 89), (255, 149, 0)][i])
        text_lines(d, 30, y + 6, 180, 2, (120, 120, 120))
    home_bar(d, w, h)
    return img


def shot_music():
    w, h = SHOT
    img = Image.new("RGB", SHOT, (30, 30, 34))
    d = ImageDraw.Draw(img)
    status_bar(d, w, dark=True)
    c = tuple(rng.randint(60, 230) for _ in range(3))
    d.rounded_rectangle((40, 90, w - 40, 310), 16, fill=c)
    d.ellipse((90, 140, w - 90, 260), fill=tuple(255 - v for v in c))
    d.text((40, 340), rng.choice(["Track 07", "Morning Mix", "Road Trip", "Chill Beats"]), font=font(20, "Bold"), fill="white")
    d.text((40, 368), "Various Artists", font=font(15), fill=(170, 170, 170))
    d.rounded_rectangle((40, 410, w - 40, 414), 2, fill=(90, 90, 90))
    d.rounded_rectangle((40, 410, 40 + rng.randint(30, 200), 414), 2, fill="white")
    d.polygon([(w // 2 - 10, 460), (w // 2 - 10, 492), (w // 2 + 16, 476)], fill="white")
    home_bar(d, w, h, dark=True)
    return img


def shot_shopping():
    w, h = SHOT
    kind = rng.choice(["product", "cart", "placed", "tracking"])
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    accent = rng.choice([(238, 77, 45), (245, 120, 0), (0, 150, 136), (30, 100, 220)])
    item = rng.choice(["Wireless earbuds", "Phone case", "Running shoes", "Desk lamp", "Water bottle", "Backpack",
                       "USB-C cable", "Rice cooker"])
    price = rng.choice([199, 349, 499, 899, 1299, 2499, 3990])
    d.rectangle((0, 40, w, 84), fill=accent)
    d.text((16, 52), {"product": "Shop", "cart": "My Cart (2)", "placed": "Order", "tracking": "Track order"}[kind],
           font=font(18, "Bold"), fill="white")
    tag(flags={"product": ["shopping", "cart", "amounts"], "cart": ["cart", "check", "amounts"],
               "placed": ["shopping", "amounts"], "tracking": ["shopping", "shipping", "delivery"]}[kind])
    if kind == "product":
        c = tuple(rng.randint(120, 230) for _ in range(3))
        d.rectangle((0, 84, w, 330), fill=(245, 245, 245))
        d.rounded_rectangle((70, 120, w - 70, 300), 30, fill=c)
        d.ellipse((110, 160, w - 110, 260), fill=tuple(max(0, v - 60) for v in c))
        d.text((16, 345), item, font=font(18, "SemiBold"), fill="black")
        d.text((16, 375), peso(price), font=font(24, "Bold"), fill=accent)
        d.text((16, 410), f"★★★★☆  {rng.randint(120, 9800):,} sold", font=font(13), fill=(120, 120, 120))
        text_lines(d, 16, 440, 260, 5, (200, 200, 200))
        d.rectangle((0, h - 70, w, h), fill=(250, 250, 250))
        d.rounded_rectangle((150, h - 58, w - 14, h - 20), 8, fill=accent)
        d.text(((150 + w - 14) // 2, h - 39), "Buy Now", font=font(15, "Bold"), fill="white", anchor="mm")
        d.rounded_rectangle((14, h - 58, 140, h - 20), 8, outline=accent, width=2)
        d.text((77, h - 39), "Add to Cart", font=font(14, "SemiBold"), fill=accent, anchor="mm")
    elif kind == "cart":
        y = 100
        for i in range(2):
            c = tuple(rng.randint(120, 230) for _ in range(3))
            d.rounded_rectangle((16, y, 96, y + 80), 8, fill=c)
            d.text((108, y + 6), item if i == 0 else "Gift wrap", font=font(14, "SemiBold"), fill="black")
            d.text((108, y + 30), peso(price if i == 0 else 49), font=font(16, "Bold"), fill=accent)
            d.text((108, y + 56), "Qty 1", font=font(12), fill=(120, 120, 120))
            y += 100
        d.line((16, y, w - 16, y), fill=(230, 230, 230))
        d.text((16, y + 20), "Total", font=font(16, "SemiBold"), fill="black")
        d.text((w - 16, y + 20), peso(price + 49), font=font(18, "Bold"), fill=accent, anchor="ra")
        d.rounded_rectangle((16, h - 70, w - 16, h - 26), 10, fill=accent)
        d.text((w // 2, h - 48), "Check Out", font=font(16, "Bold"), fill="white", anchor="mm")
    elif kind == "placed":
        d.ellipse((w // 2 - 50, 170, w // 2 + 50, 270), fill=(52, 199, 89))
        d.line((w // 2 - 22, 220, w // 2 - 6, 238, w // 2 + 26, 202), fill="white", width=8)
        d.text((w // 2, 310), "Order placed!", font=font(24, "Bold"), fill="black", anchor="mm")
        d.text((w // 2, 345), f"Order #{rng.randint(100000, 999999)}", font=font(14), fill=(120, 120, 120), anchor="mm")
        d.text((w // 2, 372), f"{item}  ·  {peso(price)}", font=font(14, "SemiBold"), fill="black", anchor="mm")
        d.text((w // 2, 400), "Arriving in 3 to 5 days", font=font(14), fill=(120, 120, 120), anchor="mm")
        d.rounded_rectangle((40, 460, w - 40, 504), 10, outline=accent, width=2)
        d.text((w // 2, 482), "View order", font=font(15, "SemiBold"), fill=accent, anchor="mm")
    else:
        d.text((16, 104), item, font=font(16, "SemiBold"), fill="black")
        d.text((16, 128), f"Tracking no. PH{rng.randint(10**9, 10**10 - 1)}", font=font(12), fill=(120, 120, 120))
        steps = ["Order placed", "Packed", "Shipped", "Out for delivery", "Delivered"]
        done = rng.randint(2, 4)
        for i, step in enumerate(steps):
            y = 180 + i * 70
            color = accent if i < done else (210, 210, 210)
            d.ellipse((24, y, 44, y + 20), fill=color)
            if i < len(steps) - 1:
                d.line((34, y + 20, 34, y + 70), fill=color, width=3)
            d.text((60, y), step, font=font(15, "SemiBold" if i == done - 1 else "Regular"), fill="black" if i < done else (160, 160, 160))
            if i < done:
                d.text((60, y + 22), f"{rng.randint(1, 28)} Mar, {rng.randint(8, 20)}:{rng.randint(10, 59)}", font=font(12), fill=(140, 140, 140))
    home_bar(d, w, h)
    return img


def shot_chat():
    w, h = SHOT
    style = rng.choice(["blue", "green", "purple"])
    me = {"blue": (10, 132, 255), "green": (37, 211, 102), "purple": (130, 80, 230)}[style]
    bg = (255, 255, 255) if style != "green" else (236, 229, 221)
    img = Image.new("RGB", SHOT, bg)
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.rectangle((0, 38, w, 96), fill=(247, 247, 247))
    d.ellipse((w // 2 - 18, 44, w // 2 + 18, 80), fill=tuple(rng.randint(100, 220) for _ in range(3)))
    d.text((w // 2, 88), rng.choice(["Jo", "Sam", "Kit", "Bea", "Group chat", "Lunch crew"]), font=font(11), fill="black", anchor="mm")
    lines_me = ["omw!", "see you at 7?", "ok sure", "haha yes", "just sent it", "can't wait", "thanks!!",
                "where are you?", "running late, sorry", "got it 👍"]
    lines_them = ["are you coming?", "lol", "here already", "send me the pic", "what time?", "ok see you",
                  "did you get it?", "nice!", "same", "let's go"]
    y = 116
    while y < h - 110:
        mine = rng.random() < 0.5
        text = rng.choice(lines_me if mine else lines_them).replace("👍", "")
        f = font(14)
        tw = d.textlength(text, font=f)
        bw = tw + 26
        if mine:
            box = (w - 12 - bw, y, w - 12, y + 34)
            d.rounded_rectangle(box, 17, fill=me)
            d.text((box[0] + 13, y + 8), text, font=f, fill="white")
        else:
            box = (12, y, 12 + bw, y + 34)
            d.rounded_rectangle(box, 17, fill=(233, 233, 235) if style != "green" else (255, 255, 255))
            d.text((25, y + 8), text, font=f, fill="black")
        y += 42 + rng.choice([0, 0, 12])
    d.rounded_rectangle((12, h - 62, w - 12, h - 28), 17, outline=(200, 200, 200), fill="white")
    d.text((28, h - 53), "Message", font=font(14), fill=(170, 170, 170))
    home_bar(d, w, h)
    return img


# ---------- photos of things ----------

def receipt():
    store = rng.choice(["SARI MART", "CORNER GROCER", "KAPE HAUS", "BLUE PHARMACY", "QUICKSTOP", "LUTONG BAHAY"])
    items = rng.sample([("RICE 5KG", 285), ("EGGS 12S", 98), ("BREAD", 65), ("COFFEE 3IN1", 142), ("SOAP", 39.5),
                        ("WATER 1L", 25), ("NOODLES", 18.75), ("MILK", 89), ("SUGAR 1KG", 72), ("CANDLES", 30),
                        ("SHAMPOO", 120), ("BATTERY AA", 75)], rng.randint(5, 9))
    lines = len(items)
    tag(labels=["receipt"], flags=["receipt_totals", "amounts"])
    paper = Image.new("RGB", (300, 300 + lines * 26), (250, 248, 242))
    d = ImageDraw.Draw(paper)
    d.text((150, 26), store, font=mono(20, True), fill=(40, 40, 40), anchor="mm")
    d.text((150, 52), "123 SAMPLE ST.  TIN 000-000-000", font=mono(10), fill=(70, 70, 70), anchor="mm")
    d.text((150, 68), f"{rng.randint(1, 12):02d}/{rng.randint(1, 28):02d}/2025  {rng.randint(8, 21):02d}:{rng.randint(0, 59):02d}",
           font=mono(11), fill=(70, 70, 70), anchor="mm")
    d.line((16, 84, 284, 84), fill=(120, 120, 120), width=1)
    y = 96
    total = 0
    for name, price in items:
        d.text((18, y), name, font=mono(13), fill=(40, 40, 40))
        d.text((282, y), f"{price:,.2f}", font=mono(13), fill=(40, 40, 40), anchor="ra")
        total += price
        y += 26
    d.line((16, y + 4, 284, y + 4), fill=(120, 120, 120), width=1)
    d.text((18, y + 14), "TOTAL", font=mono(16, True), fill=(30, 30, 30))
    d.text((282, y + 14), f"{total:,.2f}", font=mono(16, True), fill=(30, 30, 30), anchor="ra")
    d.text((18, y + 40), "CASH", font=mono(13), fill=(40, 40, 40))
    d.text((282, y + 40), f"{math.ceil(total / 100) * 100:,.2f}", font=mono(13), fill=(40, 40, 40), anchor="ra")
    d.text((150, y + 86), "THANK YOU, COME AGAIN", font=mono(12), fill=(60, 60, 60), anchor="mm")
    for x in range(0, 300, 10):  # torn edge
        d.polygon([(x, paper.height), (x + 5, paper.height - 6), (x + 10, paper.height)], fill=(0, 0, 0, 0))
    bg = table_background(PHOTO)
    return as_camera_photo(place_paper(bg, paper, scale=rng.uniform(0.62, 0.78)), blur=rng.uniform(0.4, 0.9))


def ticket():
    kind = rng.choice(["boarding", "cinema", "concert"])
    tag(labels=["ticket"], flags={"boarding": ["tickets", "ticket_words"], "cinema": ["tickets", "ticket_words"],
                                  "concert": ["amounts"]}[kind])
    if kind == "boarding":
        paper = Image.new("RGB", (420, 200), (255, 255, 255))
        d = ImageDraw.Draw(paper)
        d.rectangle((0, 0, 420, 44), fill=(20, 80, 170))
        d.text((16, 12), "BOARDING PASS", font=font(18, "Bold"), fill="white")
        a, b = rng.sample(["MNL", "CEB", "DVO", "ILO", "BCD", "KLO", "TAG"], 2)
        d.text((16, 58), a, font=font(40, "Bold"), fill=(20, 40, 80))
        d.text((150, 74), "→", font=font(28, "Bold"), fill=(20, 80, 170))
        d.text((200, 58), b, font=font(40, "Bold"), fill=(20, 40, 80))
        for i, (k, v) in enumerate([("GATE", str(rng.randint(1, 18))), ("SEAT", f"{rng.randint(2, 40)}{rng.choice('ABCDEF')}"),
                                    ("BOARDS", f"{rng.randint(5, 21):02d}:{rng.choice(['05', '20', '35', '50'])}")]):
            d.text((16 + i * 90, 120), k, font=font(11, "SemiBold"), fill=(120, 120, 120))
            d.text((16 + i * 90, 136), v, font=font(20, "Bold"), fill=(20, 40, 80))
        for x in range(300, 404, 3):
            if rng.random() < 0.6:
                d.rectangle((x, 60, x + rng.choice([1, 2]), 170), fill="black")
    elif kind == "cinema":
        paper = Image.new("RGB", (380, 180), (200, 30, 50))
        d = ImageDraw.Draw(paper)
        d.rectangle((10, 10, 370, 170), outline=(255, 220, 220), width=2)
        d.text((190, 50), "ADMIT ONE", font=font(36, "Bold"), fill="white", anchor="mm")
        d.text((190, 96), f"CINEMA {rng.randint(1, 8)}  ·  ROW {rng.choice('ABCDEFGH')}  ·  SEAT {rng.randint(1, 20)}",
               font=font(14, "SemiBold"), fill=(255, 230, 230), anchor="mm")
        d.text((190, 130), f"{rng.randint(1, 12)}/{rng.randint(1, 28)}  {rng.randint(1, 10)}:{rng.choice(['00', '30', '45'])} PM",
               font=font(14), fill=(255, 230, 230), anchor="mm")
        d.line((300, 10, 300, 170), fill=(255, 220, 220), width=1)
    else:
        paper = Image.new("RGB", (380, 190), (60, 20, 90))
        d = ImageDraw.Draw(paper)
        for i in range(8):
            x, y, r = rng.randint(-40, 380), rng.randint(-40, 190), rng.randint(20, 120)
            d.ellipse((x, y, x + r, y + r), outline=(200, 80, 220), width=2)
        d.text((20, 30), "LIVE", font=font(44, "Bold"), fill=(255, 210, 60))
        d.text((20, 90), "SATURDAY NIGHT SHOW", font=font(16, "Bold"), fill="white")
        d.text((20, 118), f"GEN. ADMISSION  ·  {peso(rng.choice([800, 1500, 2500]))}", font=font(13), fill=(230, 210, 255))
        d.text((20, 150), f"No. {rng.randint(10000, 99999)}", font=font(12), fill=(200, 180, 230))
    bg = table_background(PHOTO)
    return as_camera_photo(place_paper(bg, paper, scale=rng.uniform(0.8, 0.92)), blur=0.5)


def qr_matrix(n=25):
    m = np.array([[rng.random() < 0.48 for _ in range(n)] for _ in range(n)])
    for (r, c) in [(0, 0), (0, n - 7), (n - 7, 0)]:
        m[r:r + 7, c:c + 7] = False
        m[r, c:c + 7] = m[r + 6, c:c + 7] = True
        m[r:r + 7, c] = m[r:r + 7, c + 6] = True
        m[r + 2:r + 5, c + 2:c + 5] = True
    return m


def draw_qr(d, x, y, size, color=(0, 0, 0)):
    m = qr_matrix()
    cell = size / len(m)
    for r in range(len(m)):
        for c in range(len(m)):
            if m[r, c]:
                d.rectangle((x + c * cell, y + r * cell, x + (c + 1) * cell - 0.5, y + (r + 1) * cell - 0.5), fill=color)


def code():
    kind = rng.choice(["qr_screen", "qr_paper", "barcode"])
    tag(flags=["barcode"])
    if kind == "qr_screen":
        w, h = SHOT
        img = Image.new("RGB", SHOT, (255, 255, 255))
        d = ImageDraw.Draw(img)
        status_bar(d, w)
        title = rng.choice(["Scan to pay", "Your QR code", "Wi-Fi guest access", "Event check-in"])
        tag(flags={"Your QR code": ["code"], "Event check-in": ["check"]}.get(title, []))
        d.text((w // 2, 90), title, font=font(20, "Bold"), fill="black", anchor="mm")
        draw_qr(d, 50, 190, 200)
        d.text((w // 2, 430), "Show this code at the counter", font=font(13), fill=(120, 120, 120), anchor="mm")
        home_bar(d, w, h)
        return img
    if kind == "qr_paper":
        paper = Image.new("RGB", (260, 320), (255, 255, 255))
        d = ImageDraw.Draw(paper)
        d.text((130, 30), rng.choice(["SCAN ME", "MENU", "PAY HERE", "FREE WI-FI"]), font=font(24, "Bold"), fill=(20, 20, 20), anchor="mm")
        draw_qr(d, 30, 60, 200)
        d.text((130, 292), "Point your camera here", font=font(12), fill=(80, 80, 80), anchor="mm")
        bg = table_background(PHOTO)
        return as_camera_photo(place_paper(bg, paper, scale=rng.uniform(0.6, 0.75)), blur=0.6)
    paper = Image.new("RGB", (320, 160), (255, 255, 255))
    d = ImageDraw.Draw(paper)
    x = 20
    while x < 300:
        wbar = rng.choice([1, 2, 3, 4])
        d.rectangle((x, 20, x + wbar, 120), fill="black")
        x += wbar + rng.choice([1, 2, 3])
    d.text((160, 140), " ".join(str(rng.randint(1000, 9999)) for _ in range(3)), font=mono(14), fill="black", anchor="mm")
    bg = table_background(PHOTO)
    return as_camera_photo(place_paper(bg, paper, scale=rng.uniform(0.7, 0.85)), blur=0.6)


def menu():
    kind = rng.choice(["board", "board", "tag"])
    if kind == "board":
        w, h = PHOTO
        img = Image.new("RGB", PHOTO, rng.choice([(34, 44, 38), (28, 28, 30), (40, 36, 30)]))
        img = noise(img, 10)
        d = ImageDraw.Draw(img)
        d.rectangle((0, 0, w - 1, h - 1), outline=(120, 90, 60), width=14)
        title = rng.choice(["MENU", "TODAY", "MERIENDA", "DRINKS"])
        tag(flags=["price_list"] + (["menu"] if title == "MENU" else []))
        d.text((w // 2, 56), title, font=font(34, "Bold"), fill=(245, 240, 220), anchor="mm")
        items = rng.sample(["Adobo rice", "Pancit", "Iced coffee", "Halo-halo", "Turon", "Siopao", "Lumpia", "Mango shake",
                            "Garlic rice", "Tapsilog", "Lugaw", "Calamansi juice"], 8)
        for i, item in enumerate(items):
            y = 110 + i * 40
            d.text((40, y), item, font=font(17, "Medium"), fill=(240, 235, 215))
            d.text((w - 40, y), str(rng.choice([35, 45, 60, 85, 99, 120, 150])), font=font(17, "Bold"), fill=(255, 210, 120), anchor="ra")
        return as_camera_photo(img.rotate(rng.uniform(-4, 4), resample=Image.BICUBIC, fillcolor=(60, 50, 40)), blur=0.8)
    tag(flags=["amounts"])
    price_tag = Image.new("RGB", (300, 170), rng.choice([(255, 225, 60), (255, 255, 255), (255, 120, 120)]))
    d = ImageDraw.Draw(price_tag)
    d.text((16, 14), rng.choice(["DISH SOAP 500ML", "INSTANT NOODLES", "SNACK PACK", "SOY SAUCE 1L"]), font=font(14, "Bold"), fill="black")
    price = rng.choice([19.75, 49.75, 89.5, 129.0, 54.25])
    d.text((150, 92), peso(price), font=font(46, "Bold"), fill=(200, 20, 20), anchor="mm")
    d.text((16, 146), f"SKU {rng.randint(100000, 999999)}", font=mono(11), fill=(60, 60, 60))
    bg = Image.new("RGB", PHOTO, rng.choice([(200, 200, 205), (160, 170, 180)]))
    d2 = ImageDraw.Draw(bg)
    for i in range(4):
        y = 60 + i * 110
        d2.rectangle((0, y, PHOTO[0], y + 70), fill=tuple(rng.randint(80, 230) for _ in range(3)))
    return as_camera_photo(place_paper(noise(bg, 8), price_tag, scale=0.72), blur=0.7)


def document():
    paper = Image.new("RGB", (300, 400), (252, 252, 250))
    d = ImageDraw.Draw(paper)
    title = rng.choice(["NOTICE", "Meeting notes", "Application form", "Schedule", "Reminder", "Certificate"])
    tag(labels=["document", "printed_page"], flags=["calendar"] if title == "Schedule" else [])
    d.text((24, 26), title, font=font(20, "Bold"), fill=(30, 30, 30))
    d.line((24, 56, 276, 56), fill=(60, 60, 60), width=2)
    y = 72
    for _ in range(rng.randint(3, 5)):
        y = text_lines(d, 24, y, 250, rng.randint(2, 5), (110, 110, 110), gap=13, height=5) + 12
        if y > 340:
            break
    if rng.random() < 0.5:
        d.line((170, 370, 270, 360), fill=(20, 40, 140), width=2)
    bg = table_background(PHOTO)
    return as_camera_photo(place_paper(bg, paper, scale=rng.uniform(0.72, 0.86)), blur=rng.uniform(0.4, 0.9))


def sign():
    w, h = PHOTO
    wall = rng.choice([(190, 180, 170), (120, 130, 140), (90, 70, 60), (210, 205, 195)])
    img = noise(Image.new("RGB", PHOTO, wall), 14)
    d = ImageDraw.Draw(img)
    kind = rng.choice(["sale", "exit", "open", "poster", "parking"])
    tag(labels=["sign"] + (["street_sign"] if kind == "parking" else []),
        flags={"sale": ["promo"], "poster": ["music"]}.get(kind, []))
    if kind == "sale":
        d.rectangle((30, 130, w - 30, 330), fill=(220, 30, 40))
        d.text((w // 2, 200), "SALE", font=font(70, "Bold"), fill="white", anchor="mm")
        d.text((w // 2, 280), "UP TO 50% OFF", font=font(26, "Bold"), fill=(255, 230, 100), anchor="mm")
    elif kind == "exit":
        d.rounded_rectangle((70, 180, w - 70, 290), 10, fill=(0, 140, 70))
        d.text((w // 2, 235), "EXIT", font=font(56, "Bold"), fill="white", anchor="mm")
    elif kind == "open":
        img = Image.new("RGB", PHOTO, (20, 20, 30))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle((60, 170, w - 60, 300), 30, outline=(255, 60, 120), width=6)
        d.text((w // 2, 235), "OPEN", font=font(60, "Bold"), fill=(255, 120, 170), anchor="mm")
        img = Image.blend(img, img.filter(ImageFilter.GaussianBlur(10)), 0.4)
        d = ImageDraw.Draw(img)
    elif kind == "poster":
        c = tuple(rng.randint(40, 220) for _ in range(3))
        d.rectangle((50, 50, w - 50, h - 50), fill=c)
        for _ in range(5):
            r = rng.randint(20, 70)
            x, y = rng.randint(70, w - 70), rng.randint(80, 260)
            d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(255 - v for v in c))
        d.text((w // 2, 330), "LIVE MUSIC", font=font(34, "Bold"), fill="white", anchor="mm")
        d.text((w // 2, 372), "EVERY FRIDAY 8PM", font=font(16, "Bold"), fill="white", anchor="mm")
    else:
        d.rounded_rectangle((110, 120, w - 110, 300), 16, fill=(20, 80, 200))
        d.text((w // 2, 210), "P", font=font(110, "Bold"), fill="white", anchor="mm")
        d.rectangle((w // 2 - 6, 300, w // 2 + 6, h), fill=(110, 110, 110))
    return as_camera_photo(img.rotate(rng.uniform(-5, 5), resample=Image.BICUBIC, fillcolor=wall), blur=0.8)


def blurry():
    w, h = PHOTO
    dark = rng.random() < 0.35
    if dark:
        img = Image.new("RGB", PHOTO, (8, 8, 12))
        d = ImageDraw.Draw(img)
        for _ in range(rng.randint(2, 6)):
            x, y, r = rng.randint(0, w), rng.randint(0, h), rng.randint(6, 30)
            d.ellipse((x - r, y - r, x + r, y + r), fill=rng.choice([(255, 200, 120), (200, 220, 255), (255, 120, 80)]))
        return noise(img.filter(ImageFilter.GaussianBlur(rng.uniform(8, 16))), 10)
    top = np.array([rng.randint(90, 200), rng.randint(140, 210), rng.randint(180, 250)])
    ground = np.array([rng.randint(60, 160), rng.randint(80, 150), rng.randint(40, 110)])
    horizon = rng.randint(180, 300)
    ys = np.arange(h)[:, None, None]
    arr = np.where(ys < horizon, top, ground) * np.ones((h, w, 3))
    img = Image.fromarray(arr.astype(np.uint8))
    d = ImageDraw.Draw(img)
    for _ in range(rng.randint(3, 7)):
        x, y = rng.randint(0, w), rng.randint(horizon - 120, h)
        r = rng.randint(20, 90)
        d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(rng.randint(30, 240) for _ in range(3)))
    return noise(img.filter(ImageFilter.GaussianBlur(rng.uniform(9, 16))), 6)


# ---------- other photos: in no pack, found only by word search ----------

def sky_and_ground(sky=None, ground=None, horizon=None):
    w, h = PHOTO
    sky = np.array(sky or (rng.randint(110, 170), rng.randint(170, 210), rng.randint(220, 250)))
    ground = np.array(ground or (rng.randint(90, 130), rng.randint(90, 120), rng.randint(80, 110)))
    horizon = horizon or rng.randint(200, 260)
    ys = np.arange(h)[:, None, None]
    shade = np.clip((ys - horizon) / (h - horizon), 0, 1)
    arr = np.where(ys < horizon, sky * (0.85 + 0.15 * ys / horizon), ground * (1 - 0.25 * shade))
    return Image.fromarray((arr * np.ones((h, w, 3))).astype(np.uint8))


def car_photo():
    tag(labels=["car", "automobile", "vehicle", "license_plate"])
    img = sky_and_ground(ground=(70, 72, 76))
    d = ImageDraw.Draw(img)
    w, h = PHOTO
    body = rng.choice([(200, 30, 40), (30, 70, 160), (235, 235, 235), (40, 40, 44), (240, 180, 20)])
    y = 250
    d.rounded_rectangle((30, y + 40, w - 30, y + 130), 26, fill=body)
    d.polygon([(85, y + 45), (125, y - 10), (w - 125, y - 10), (w - 80, y + 45)], fill=body)
    d.polygon([(100, y + 40), (132, y), (w // 2 - 4, y), (w // 2 - 4, y + 40)], fill=(170, 200, 225))
    d.polygon([(w // 2 + 4, y + 40), (w // 2 + 4, y), (w - 132, y), (w - 98, y + 40)], fill=(170, 200, 225))
    for cx in (95, w - 95):
        d.ellipse((cx - 34, y + 100, cx + 34, y + 168), fill=(25, 25, 25))
        d.ellipse((cx - 15, y + 119, cx + 15, y + 149), fill=(160, 160, 165))
    d.rectangle((w // 2 - 40, y + 92, w // 2 + 40, y + 114), fill=(250, 250, 250), outline=(40, 40, 40))
    d.text((w // 2, y + 103), f"{''.join(rng.choice('ABCDEFGHJKLMNPRSTUVWXYZ') for _ in range(3))} {rng.randint(1000, 9999)}",
           font=font(13, "Bold"), fill=(20, 20, 20), anchor="mm")
    return as_camera_photo(img, blur=0.7)


def pet_photo(kind):
    w, h = PHOTO
    floor = rng.choice([(196, 160, 120), (150, 170, 120), (210, 200, 190)])
    img = noise(Image.new("RGB", PHOTO, floor), 10)
    d = ImageDraw.Draw(img)
    fur = rng.choice([(150, 100, 60), (230, 200, 150), (60, 50, 45), (200, 120, 50)])
    dark = tuple(max(0, c - 70) for c in fur)
    cx, cy = w // 2, 270
    d.ellipse((cx - 120, cy + 10, cx + 120, cy + 170), fill=fur)  # body
    d.ellipse((cx - 85, cy - 120, cx + 85, cy + 40), fill=fur)  # head
    if kind == "dog":
        tag(labels=["dog", "animal"])
        d.ellipse((cx - 115, cy - 110, cx - 55, cy - 10), fill=dark)  # floppy ears
        d.ellipse((cx + 55, cy - 110, cx + 115, cy - 10), fill=dark)
        d.ellipse((cx - 40, cy - 20, cx + 40, cy + 30), fill=tuple(min(255, c + 40) for c in fur))
        d.ellipse((cx - 14, cy - 18, cx + 14, cy + 2), fill=(30, 25, 25))
        d.arc((cx - 26, cy - 4, cx + 26, cy + 22), 20, 160, fill=(30, 25, 25), width=3)
    else:
        tag(labels=["cat", "adult_cat", "animal"])
        d.polygon([(cx - 80, cy - 60), (cx - 70, cy - 150), (cx - 20, cy - 105)], fill=fur)  # pointy ears
        d.polygon([(cx + 80, cy - 60), (cx + 70, cy - 150), (cx + 20, cy - 105)], fill=fur)
        d.polygon([(cx - 8, cy - 8), (cx + 8, cy - 8), (cx, cy + 2)], fill=(230, 130, 140))
        for side in (-1, 1):
            for k in (-1, 0, 1):
                d.line((cx + side * 20, cy + k * 6, cx + side * 80, cy - 6 + k * 12), fill=(250, 250, 250), width=1)
    for ex in (cx - 34, cx + 34):
        d.ellipse((ex - 12, cy - 62, ex + 12, cy - 38), fill=(25, 25, 25))
        d.ellipse((ex - 4, cy - 58, ex + 2, cy - 52), fill="white")
    return as_camera_photo(img, blur=1.0)


def pool_photo():
    tag(labels=["pool", "swimming"])
    w, h = PHOTO
    img = noise(Image.new("RGB", PHOTO, (225, 215, 195)), 8)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((30, 120, w - 30, h - 60), 18, fill=(40, 160, 210), outline=(250, 250, 250), width=8)
    for i in range(14):
        y = 140 + i * 20
        d.arc((40 + (i % 3) * 30, y, 160 + (i % 3) * 30, y + 16), 200, 340, fill=(150, 220, 245), width=2)
        d.arc((170 + (i % 2) * 20, y + 6, 300, y + 22), 200, 340, fill=(150, 220, 245), width=2)
    d.rectangle((w // 2 - 60, 60, w // 2 + 60, 100), fill=(250, 250, 250))
    d.ellipse((w - 110, 50, w - 40, 120), fill=(240, 90, 80))
    return as_camera_photo(img, blur=0.8)


def drink_photo(kind):
    w, h = PHOTO
    img = table_background(PHOTO)
    d = ImageDraw.Draw(img)
    cx = w // 2
    if kind == "coffee":
        tag(labels=["coffee", "drink", "mug", "cup"])
        d.ellipse((cx - 120, 300, cx + 120, 360), fill=(245, 245, 240))  # saucer
        d.rectangle((cx - 80, 170, cx + 80, 330), fill=rng.choice([(250, 250, 250), (60, 120, 160), (200, 80, 60)]))
        d.ellipse((cx - 80, 150, cx + 80, 190), fill=(110, 70, 40))
        d.ellipse((cx - 50, 160, cx + 50, 180), fill=(200, 160, 120))
        d.arc((cx + 60, 200, cx + 130, 280), 270, 90, fill=(240, 240, 240), width=14)
    else:
        tag(labels=["juice", "drink", "drinking_glass"])
        liquid = rng.choice([(255, 170, 40), (230, 60, 90), (120, 200, 90)])
        d.polygon([(cx - 70, 130), (cx + 70, 130), (cx + 55, 380), (cx - 55, 380)], fill=(225, 235, 240))
        d.polygon([(cx - 64, 170), (cx + 64, 170), (cx + 52, 372), (cx - 52, 372)], fill=liquid)
        d.line((cx + 20, 80, cx - 10, 330), fill=(240, 240, 240), width=8)
        d.ellipse((cx + 30, 110, cx + 90, 170), fill=(250, 220, 60))
    return as_camera_photo(img, blur=0.9)


def plate_photo():
    tag(labels=["food", "plate", "tableware", "fork", "utensil"])
    w, h = PHOTO
    img = table_background(PHOTO)
    d = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2 + 10
    d.ellipse((cx - 150, cy - 150, cx + 150, cy + 150), fill=(248, 248, 245))
    d.ellipse((cx - 110, cy - 110, cx + 110, cy + 110), fill=(238, 238, 232))
    d.ellipse((cx - 80, cy - 60, cx + 20, cy + 40), fill=(250, 250, 245))  # rice
    for _ in range(5):
        x, y = rng.randint(cx - 10, cx + 60), rng.randint(cy - 50, cy + 50)
        d.ellipse((x - 26, y - 18, x + 26, y + 18), fill=rng.choice([(140, 70, 30), (170, 90, 40), (90, 140, 60)]))
    d.rectangle((cx + 170, cy - 140, cx + 178, cy + 140), fill=(200, 200, 205))  # fork
    for k in range(4):
        d.rectangle((cx + 164 + k * 6, cy - 170, cx + 167 + k * 6, cy - 136), fill=(200, 200, 205))
    return as_camera_photo(img, blur=0.8)


def sweets_photo(kind):
    w, h = PHOTO
    img = table_background(PHOTO)
    d = ImageDraw.Draw(img)
    cx = w // 2
    if kind == "cake":
        tag(labels=["cake", "dessert", "baked_goods"])
        d.ellipse((cx - 150, 330, cx + 150, 390), fill=(245, 245, 245))
        d.rectangle((cx - 110, 190, cx + 110, 350), fill=(250, 220, 230))
        d.ellipse((cx - 110, 320, cx + 110, 380), fill=(250, 220, 230))
        d.ellipse((cx - 110, 160, cx + 110, 220), fill=(255, 240, 245))
        d.rectangle((cx - 110, 260, cx + 110, 274), fill=(170, 90, 60))
        for k in range(5):
            x = cx - 60 + k * 30
            d.ellipse((x - 9, 170, x + 9, 188), fill=(220, 30, 60))
    else:
        tag(labels=["donut", "dessert", "pastry"])
        for k in range(4):
            x, y = 100 + (k % 2) * 160, 150 + (k // 2) * 170
            icing = rng.choice([(240, 120, 170), (110, 70, 40), (250, 250, 250), (250, 200, 60)])
            d.ellipse((x - 70, y - 70, x + 70, y + 70), fill=(215, 160, 90))
            d.ellipse((x - 60, y - 62, x + 60, y + 58), fill=icing)
            d.ellipse((x - 20, y - 20, x + 20, y + 20), fill=img.getpixel((x, y)))
            for _ in range(10):
                sx, sy = x + rng.randint(-45, 45), y + rng.randint(-45, 45)
                if (sx - x) ** 2 + (sy - y) ** 2 > 500:
                    d.line((sx, sy, sx + 6, sy + 3), fill=rng.choice([(60, 160, 230), (255, 255, 255), (250, 80, 80)]), width=3)
    return as_camera_photo(img, blur=0.8)


def books_photo():
    tag(labels=["book", "bookshelf"])
    w, h = PHOTO
    img = noise(Image.new("RGB", PHOTO, (110, 80, 55)), 8)
    d = ImageDraw.Draw(img)
    for shelf in range(3):
        y = 40 + shelf * 150
        x = 20
        while x < w - 30:
            bw = rng.randint(18, 34)
            bh = rng.randint(95, 130)
            d.rectangle((x, y + 130 - bh, x + bw, y + 130), fill=tuple(rng.randint(40, 220) for _ in range(3)))
            d.line((x + 4, y + 140 - bh, x + bw - 4, y + 140 - bh), fill=(240, 230, 200), width=2)
            x += bw + 2
        d.rectangle((0, y + 130, w, y + 142), fill=(80, 55, 35))
    return as_camera_photo(img, blur=0.9)


def tarmac_photo():
    tag(labels=["airplane", "airport"])
    img = sky_and_ground(ground=(95, 95, 100), horizon=250)
    d = ImageDraw.Draw(img)
    w, h = PHOTO
    for x in range(0, w, 60):
        d.rectangle((x, 400, x + 30, 410), fill=(240, 220, 80))
    d.rounded_rectangle((40, 220, w - 30, 268), 24, fill=(245, 245, 248))  # fuselage
    d.polygon([(w - 70, 222), (w - 30, 150), (w - 15, 150), (w - 40, 230)], fill=(30, 90, 170))  # tail
    d.polygon([(150, 250), (260, 250), (190, 330), (160, 330)], fill=(225, 225, 230))  # wing
    for k in range(10):
        d.ellipse((90 + k * 22, 232, 100 + k * 22, 242), fill=(60, 80, 110))
    d.ellipse((180, 300, 230, 330), fill=(200, 200, 205))
    return as_camera_photo(img, blur=0.8)


def town_photo(kind):
    img = sky_and_ground(ground=(120, 118, 115), horizon=330)
    d = ImageDraw.Draw(img)
    w, h = PHOTO
    if kind == "street":
        tag(labels=["cityscape", "building", "street"])
        x = 0
        while x < w:
            bw, bh = rng.randint(50, 90), rng.randint(140, 290)
            c = tuple(rng.randint(150, 230) for _ in range(3))
            d.rectangle((x, 330 - bh, x + bw, 330), fill=c)
            for wy in range(330 - bh + 14, 320, 26):
                for wx in range(x + 8, x + bw - 12, 18):
                    d.rectangle((wx, wy, wx + 9, wy + 13), fill=(90, 120, 150))
            x += bw + 4
        d.polygon([(w // 2 - 20, 330), (w // 2 + 20, 330), (w, h), (0, h)], fill=(80, 80, 85))
    else:
        tag(labels=["storefront", "building", "street"])
        d.rectangle((20, 80, w - 20, 330), fill=rng.choice([(230, 220, 200), (200, 90, 70), (70, 110, 90)]))
        d.rectangle((40, 100, w - 40, 150), fill=(30, 30, 35))
        d.text((w // 2, 125), rng.choice(["BAKERY", "HARDWARE", "BOUTIQUE", "PHARMACY"]), font=font(26, "Bold"),
               fill=(250, 230, 160), anchor="mm")
        d.rectangle((50, 175, 160, 330), fill=(160, 200, 220))
        d.rectangle((200, 175, w - 50, 300), fill=(160, 200, 220))
        for k in range(8):
            d.polygon([(20 + k * 40, 150), (60 + k * 40, 150), (55 + k * 40, 170), (25 + k * 40, 170)],
                      fill=(220, 50, 50) if k % 2 else (250, 250, 250))
    return as_camera_photo(img, blur=0.8)


def stage_photo():
    tag(labels=["concert", "stadium"])
    w, h = PHOTO
    img = Image.new("RGB", PHOTO, (12, 10, 25))
    d = ImageDraw.Draw(img)
    for k in range(6):
        x = 30 + k * 60
        c = rng.choice([(255, 60, 160), (60, 160, 255), (255, 210, 60), (120, 255, 160)])
        d.polygon([(x, 0), (x + 14, 0), (x + 90, 330), (x - 70, 330)], fill=tuple(v // 3 for v in c))
    d.rectangle((0, 300, w, 340), fill=(40, 35, 50))
    img = img.filter(ImageFilter.GaussianBlur(6))
    d = ImageDraw.Draw(img)
    for k in range(40):  # crowd silhouettes, seen from behind
        x, y = rng.randint(-10, w + 10), rng.randint(360, 470)
        d.ellipse((x - 16, y - 18, x + 16, y + 14), fill=(5, 5, 8))
        d.rectangle((x - 24, y + 10, x + 24, h), fill=(5, 5, 8))
    return noise(img, 8)


def boardgame_photo():
    tag(labels=["board_game", "games"])
    w, h = PHOTO
    img = table_background(PHOTO)
    d = ImageDraw.Draw(img)
    size, x0, y0 = 280, 40, 100
    cell = size // 8
    for r in range(8):
        for c in range(8):
            d.rectangle((x0 + c * cell, y0 + r * cell, x0 + (c + 1) * cell, y0 + (r + 1) * cell),
                        fill=(240, 220, 180) if (r + c) % 2 == 0 else (120, 80, 50))
    for r in list(range(3)) + list(range(5, 8)):
        for c in range(8):
            if (r + c) % 2 == 1:
                col = (200, 30, 30) if r < 3 else (30, 30, 30)
                d.ellipse((x0 + c * cell + 4, y0 + r * cell + 4, x0 + (c + 1) * cell - 4, y0 + (r + 1) * cell - 4), fill=col)
    return as_camera_photo(img, blur=0.7)


def shot_video_app(with_comments):
    """A made-up short-video app screenshot. No real app's name or look."""
    w, h = SHOT
    tag(flags=["comments"] if with_comments else [])
    c1 = np.array([rng.randint(40, 200) for _ in range(3)])
    c2 = np.array([rng.randint(40, 200) for _ in range(3)])
    grad = np.linspace(0, 1, h)[:, None, None]
    img = Image.fromarray(np.repeat(c1 * (1 - grad) + c2 * grad, w, axis=1).astype(np.uint8))
    d = ImageDraw.Draw(img)
    status_bar(d, w, dark=True)
    for _ in range(4):
        x, y, r = rng.randint(30, w - 30), rng.randint(120, 420), rng.randint(30, 80)
        d.ellipse((x - r, y - r, x + r, y + r), fill=tuple(rng.randint(80, 255) for _ in range(3)))
    d.text((16, 60), "Clips", font=font(16, "Bold"), fill="white")
    d.text((16, 80), f"@user{rng.randint(1000, 9999)}", font=font(12), fill=(230, 230, 230))
    for k, label in enumerate(["♥", "…", "↗"]):
        d.ellipse((w - 52, 300 + k * 62, w - 16, 336 + k * 62), fill=(255, 255, 255, 80), outline="white")
    d.text((w - 34, 360), f"{rng.randint(1, 99)}K", font=font(11, "Bold"), fill="white", anchor="mm")
    if with_comments:
        d.rounded_rectangle((0, h - 270, w, h), 16, fill=(255, 255, 255))
        d.text((w // 2, h - 252), f"{rng.randint(120, 4800):,} comments", font=font(13, "Bold"), fill="black", anchor="mm")
        for k in range(4):
            y = h - 222 + k * 46
            d.ellipse((14, y, 42, y + 28), fill=tuple(rng.randint(100, 230) for _ in range(3)))
            text_lines(d, 52, y + 2, 200, 2, (130, 130, 130), gap=12, height=5)
            d.text((52, y + 28), "Reply", font=font(10, "SemiBold"), fill=(150, 150, 150))
        d.rounded_rectangle((12, h - 40, w - 12, h - 14), 13, fill=(240, 240, 240))
        d.text((24, h - 34), "Add comment…", font=font(11), fill=(150, 150, 150))
    else:
        text_lines(d, 16, h - 120, 200, 2, (240, 240, 240), gap=14, height=6)
        home_bar(d, w, h, dark=True)
    return img


def shot_promo():
    w, h = SHOT
    tag(flags=["promo", "code", "amounts"])
    accent = rng.choice([(230, 40, 90), (255, 120, 0), (120, 60, 220)])
    img = Image.new("RGB", SHOT, (255, 245, 235))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.rectangle((0, 40, w, 250), fill=accent)
    d.text((w // 2, 110), rng.choice(["MEGA SALE", "PAYDAY SALE", "12.12 DEALS"]), font=font(30, "Bold"), fill="white", anchor="mm")
    d.text((w // 2, 160), f"UP TO {rng.choice([50, 60, 70])}% OFF", font=font(22, "Bold"), fill=(255, 235, 120), anchor="mm")
    d.text((w // 2, 205), "Today only", font=font(14), fill="white", anchor="mm")
    d.rounded_rectangle((24, 280, w - 24, 380), 12, outline=accent, width=3, fill="white")
    d.text((w // 2, 306), "Use promo code", font=font(13), fill=(100, 100, 100), anchor="mm")
    d.text((w // 2, 344), f"SAVE{rng.randint(10, 99)}", font=mono(28, True), fill=accent, anchor="mm")
    d.text((w // 2, 420), f"Min. spend {peso(rng.choice([500, 999, 1500]))}", font=font(13), fill=(100, 100, 100), anchor="mm")
    home_bar(d, w, h)
    return img


def shot_eats():
    w, h = SHOT
    tag(flags=["eats", "delivery", "amounts"])
    accent = rng.choice([(0, 170, 80), (230, 30, 110), (20, 20, 20)])
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.text((16, 50), "Eats", font=font(22, "Bold"), fill=accent)
    d.text((16, 82), "Your order is on the way", font=font(16, "SemiBold"), fill="black")
    d.rounded_rectangle((16, 116, w - 16, 260), 12, fill=(225, 235, 225))
    d.line((40, 230, 120, 170, 200, 190, 260, 140), fill=accent, width=5)
    d.ellipse((252, 132, 268, 148), fill=accent)
    d.text((16, 280), f"Rider arriving in {rng.randint(5, 25)} min", font=font(14, "SemiBold"), fill="black")
    y = 320
    for item, price in rng.sample([("Chicken meal", 189), ("Milk tea", 120), ("Burger", 155), ("Fries", 79), ("Pancit", 145)], 2):
        d.text((16, y), f"1× {item}", font=font(14), fill="black")
        d.text((w - 16, y), peso(price), font=font(14), fill="black", anchor="ra")
        y += 28
    d.text((16, y + 6), "Delivery fee", font=font(14), fill=(110, 110, 110))
    d.text((w - 16, y + 6), peso(49), font=font(14), fill=(110, 110, 110), anchor="ra")
    home_bar(d, w, h)
    return img


def shot_size_chart():
    w, h = SHOT
    tag(flags=["size", "shopping"])
    img = Image.new("RGB", SHOT, (255, 255, 255))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.text((16, 54), "Size chart", font=font(22, "Bold"), fill="black")
    cols = ["Size", "Chest", "Length"]
    rows = [("S", 88, 66), ("M", 94, 69), ("L", 100, 72), ("XL", 106, 75), ("XXL", 112, 78)]
    for i, c in enumerate(cols):
        d.text((30 + i * 90, 110), c, font=font(14, "Bold"), fill="black")
    for r, row in enumerate(rows):
        y = 145 + r * 40
        d.rectangle((16, y - 8, w - 16, y + 26), fill=(246, 246, 246) if r % 2 == 0 else (255, 255, 255))
        for i, v in enumerate(row):
            d.text((30 + i * 90, y), str(v), font=font(14), fill=(40, 40, 40))
    d.text((16, 370), "Measurements in cm", font=font(12), fill=(120, 120, 120))
    home_bar(d, w, h)
    return img


def shot_payment():
    w, h = SHOT
    tag(flags=["reference", "amounts"])
    accent = rng.choice([(0, 110, 230), (20, 150, 110), (90, 70, 200)])
    img = Image.new("RGB", SHOT, (245, 247, 250))
    d = ImageDraw.Draw(img)
    status_bar(d, w)
    d.rectangle((0, 40, w, 90), fill=accent)
    d.text((w // 2, 65), "Wallet", font=font(18, "Bold"), fill="white", anchor="mm")
    d.ellipse((w // 2 - 36, 120, w // 2 + 36, 192), fill=(52, 199, 89))
    d.line((w // 2 - 16, 156, w // 2 - 4, 170, w // 2 + 18, 142), fill="white", width=6)
    d.text((w // 2, 222), "Sent successfully", font=font(18, "Bold"), fill="black", anchor="mm")
    d.text((w // 2, 262), peso(rng.choice([250, 500, 1200, 3500])), font=font(30, "Bold"), fill="black", anchor="mm")
    for i, (k, v) in enumerate([("To", rng.choice(["J. Cruz", "M. Santos", "Kit R."])),
                                ("Date", f"{rng.randint(1, 28)} Aug 2025"),
                                ("Ref No.", f"{rng.randint(1000, 9999)} {rng.randint(100, 999)} {rng.randint(100000, 999999)}")]):
        y = 320 + i * 40
        d.text((24, y), k, font=font(13), fill=(110, 110, 110))
        d.text((w - 24, y), v, font=font(13, "SemiBold"), fill="black", anchor="ra")
    home_bar(d, w, h)
    return img


def invoice_photo():
    tag(labels=["document", "printed_page"], flags=["invoice", "amounts", "business"])
    paper = Image.new("RGB", (300, 400), (252, 252, 250))
    d = ImageDraw.Draw(paper)
    d.text((24, 24), "INVOICE", font=font(24, "Bold"), fill=(30, 30, 30))
    d.text((24, 58), f"No. {rng.randint(1000, 9999)}", font=font(12), fill=(90, 90, 90))
    d.text((276, 30), "Sample Trading Inc.", font=font(11, "SemiBold"), fill=(60, 60, 60), anchor="ra")
    d.text((24, 92), "Bill to", font=font(11, "SemiBold"), fill=(90, 90, 90))
    text_lines(d, 24, 110, 140, 2, (140, 140, 140), gap=12, height=5)
    y = 160
    for _ in range(4):
        text_lines(d, 24, y, 150, 1, (120, 120, 120), height=6)
        d.text((276, y - 4), f"{rng.randint(200, 9000):,}.00", font=mono(12), fill=(40, 40, 40), anchor="ra")
        y += 28
    d.line((24, y + 6, 276, y + 6), fill=(80, 80, 80), width=2)
    d.text((24, y + 16), "Amount due", font=font(13, "Bold"), fill=(30, 30, 30))
    d.text((276, y + 16), f"{rng.randint(5000, 40000):,}.00", font=mono(14, True), fill=(30, 30, 30), anchor="ra")
    return as_camera_photo(place_paper(table_background(PHOTO), paper, scale=0.82), blur=0.6)


def label_photo():
    tag(flags=["label", "amounts"])
    w, h = PHOTO
    img = noise(Image.new("RGB", PHOTO, rng.choice([(200, 60, 50), (40, 110, 70), (240, 190, 40)])), 10)
    d = ImageDraw.Draw(img)
    d.rectangle((50, 60, w - 50, h - 60), fill=(255, 255, 255), outline=(20, 20, 20), width=3)
    d.text((66, 76), "Nutrition Facts", font=font(26, "Bold"), fill="black")
    d.line((66, 112, w - 66, 112), fill="black", width=6)
    for i, (k, v) in enumerate([("Serving size", "30g"), ("Calories", "140"), ("Total Fat", "7g"), ("Sodium", "190mg"),
                                ("Total Carbohydrate", "18g"), ("Protein", "2g")]):
        y = 126 + i * 34
        d.text((66, y), k, font=font(15, "SemiBold"), fill="black")
        d.text((w - 66, y), v, font=font(15), fill="black", anchor="ra")
        d.line((66, y + 28, w - 66, y + 28), fill=(60, 60, 60), width=1)
    d.text((66, h - 110), "INGREDIENTS: CORN, OIL, SALT.", font=font(12), fill="black")
    return as_camera_photo(img.rotate(rng.uniform(-6, 6), resample=Image.BICUBIC, fillcolor=(90, 90, 90)), blur=0.7)


def business_card_photo():
    tag(flags=["business"])
    card = Image.new("RGB", (340, 200), rng.choice([(250, 250, 248), (30, 40, 60)]))
    dark = card.getpixel((0, 0))[0] < 100
    ink = (240, 240, 240) if dark else (30, 30, 30)
    d = ImageDraw.Draw(card)
    d.rectangle((0, 0, 12, 200), fill=rng.choice([(230, 120, 40), (40, 150, 200), (200, 40, 80)]))
    d.text((30, 30), rng.choice(["Alex Rivera", "Sam Dela Cruz", "Jo Mendoza"]), font=font(22, "Bold"), fill=ink)
    d.text((30, 62), "Business Development", font=font(13), fill=ink)
    d.text((30, 120), "+63 900 000 0000", font=font(12), fill=ink)
    d.text((30, 140), "hello@example.com", font=font(12), fill=ink)
    d.text((30, 160), "Example Company Ltd", font=font(12, "SemiBold"), fill=ink)
    return as_camera_photo(place_paper(table_background(PHOTO), card, scale=0.8), blur=0.6)


def check_photo():
    tag(labels=["checkbook"], flags=["check", "amounts"])
    cheque = Image.new("RGB", (420, 190), (225, 240, 232))
    d = ImageDraw.Draw(cheque)
    d.text((16, 14), "SAMPLE BANK", font=font(14, "Bold"), fill=(20, 80, 60))
    d.text((404, 14), f"No. {rng.randint(100000, 999999)}", font=mono(12), fill=(40, 40, 40), anchor="ra")
    d.text((16, 60), "PAY TO THE ORDER OF", font=font(10, "SemiBold"), fill=(60, 60, 60))
    d.line((150, 72, 300, 72), fill=(80, 80, 80))
    d.rectangle((316, 52, 404, 76), outline=(80, 80, 80))
    d.text((360, 64), f"{rng.randint(1000, 20000):,}.00", font=mono(12), fill=(20, 20, 20), anchor="mm")
    d.line((16, 110, 404, 110), fill=(80, 80, 80))
    d.line((250, 150, 404, 150), fill=(80, 80, 80))
    d.text((16, 160), ":0000000: 000000000", font=mono(12), fill=(40, 40, 40))
    return as_camera_photo(place_paper(table_background(PHOTO), cheque, scale=0.9), blur=0.6)


def parcel_photo():
    tag(labels=["cardboard_box"], flags=["shipping", "delivery"])
    w, h = PHOTO
    img = noise(Image.new("RGB", PHOTO, (190, 185, 178)), 10)
    d = ImageDraw.Draw(img)
    d.polygon([(40, 170), (w - 40, 170), (w - 20, 440), (20, 440)], fill=(196, 150, 100))
    d.polygon([(40, 170), (w - 40, 170), (w - 70, 120), (70, 120)], fill=(215, 170, 120))
    d.rectangle((w // 2 - 20, 120, w // 2 + 20, 440), fill=(170, 130, 85))
    d.rectangle((80, 230, w - 80, 380), fill=(255, 255, 255))
    d.text((92, 240), "SHIPPING LABEL", font=font(13, "Bold"), fill="black")
    d.text((92, 262), "Out for delivery", font=font(11), fill=(60, 60, 60))
    x = 92
    while x < w - 100:
        bw = rng.choice([1, 2, 3])
        d.rectangle((x, 290, x + bw, 340), fill="black")
        x += bw + rng.choice([1, 2])
    d.text((92, 350), f"PH{rng.randint(10**9, 10**10 - 1)}", font=mono(11), fill="black")
    return as_camera_photo(img, blur=0.7)


def draw_carrot(d, x, y, length, angle, width=26, tops=True):
    """A whole carrot from its top at (x, y), pointing along `angle` degrees, with leafy tops."""
    a = math.radians(angle)
    ux, uy = math.cos(a), math.sin(a)
    px, py = -uy, ux
    tip = (x + ux * length, y + uy * length)
    half = width / 2
    body = [(x + px * half, y + py * half), tip, (x - px * half, y - py * half)]
    d.polygon(body, fill=(236, 112, 24))
    d.polygon([(x + px * half * 0.4, y + py * half * 0.4), tip, (x + px * half, y + py * half)], fill=(214, 92, 14))
    for k in range(1, 6):
        t = k / 6
        cx, cy = x + ux * length * t, y + uy * length * t
        r = half * (1 - t) * 0.7
        d.line((cx - px * r, cy - py * r, cx - px * r * 0.2, cy - py * r * 0.2), fill=(190, 80, 10), width=2)
    d.ellipse((x - half, y - half, x + half, y + half), fill=(236, 112, 24))
    if tops:
        for k in range(5):
            b = a + math.pi + math.radians(rng.uniform(-35, 35))
            L = rng.uniform(40, 70)
            d.line((x, y, x + math.cos(b) * L, y + math.sin(b) * L), fill=rng.choice([(60, 140, 50), (80, 160, 60), (50, 120, 45)]), width=5)


def carrot_photo(kind):
    """Carrots, for the carrot easter egg (Carrot snack). Found by word search for "carrot"."""
    tag(labels=["carrot", "vegetable", "produce", "food"])
    w, h = PHOTO
    if kind == "bunch":
        img = table_background(PHOTO)
        d = ImageDraw.Draw(img)
        for k in range(5):
            draw_carrot(d, 130 + k * 22 + rng.randint(-6, 6), 120 + rng.randint(-10, 10), rng.randint(250, 300), 80 + k * 4 - 8)
    elif kind == "board":
        img = table_background(PHOTO)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle((40, 90, w - 40, h - 70), 22, fill=(214, 176, 124))
        draw_carrot(d, 90, 150, 220, 28, width=30)
        for _ in range(14):
            cx, cy, r = rng.randint(90, w - 90), rng.randint(300, h - 110), rng.randint(14, 20)
            d.ellipse((cx - r, cy - r * 0.8, cx + r, cy + r * 0.8), fill=(240, 120, 30))
            d.ellipse((cx - r * 0.45, cy - r * 0.35, cx + r * 0.45, cy + r * 0.35), fill=(250, 160, 70))
    else:
        img = sky_and_ground(ground=(110, 78, 52), horizon=150)
        d = ImageDraw.Draw(img)
        d.polygon([(30, 280), (w - 30, 280), (w - 60, h - 30), (60, h - 30)], fill=(150, 110, 60))
        for k in range(7):
            draw_carrot(d, 70 + k * 36, 250 + rng.randint(-10, 10), rng.randint(120, 170), 90 + rng.randint(-25, 25), width=22)
        d.polygon([(30, 300), (w - 30, 300), (w - 60, h - 30), (60, h - 30)], fill=(165, 122, 70))
        for k in range(6):
            d.line((50 + k * 6, 320 + k * 26, w - 50 - k * 6, 320 + k * 26), fill=(130, 95, 50), width=3)
    return as_camera_photo(img, blur=0.8)


OTHER = [
    lambda: car_photo(), lambda: car_photo(), lambda: pet_photo("dog"), lambda: pet_photo("cat"),
    lambda: pool_photo(), lambda: drink_photo("coffee"), lambda: drink_photo("juice"), lambda: plate_photo(),
    lambda: plate_photo(), lambda: sweets_photo("cake"), lambda: sweets_photo("donuts"), lambda: books_photo(),
    lambda: tarmac_photo(), lambda: town_photo("street"), lambda: town_photo("store"), lambda: stage_photo(),
    lambda: boardgame_photo(), lambda: shot_video_app(True), lambda: shot_video_app(True), lambda: shot_promo(),
    lambda: shot_promo(), lambda: shot_eats(), lambda: shot_eats(), lambda: shot_size_chart(),
    lambda: shot_payment(), lambda: shot_payment(), lambda: invoice_photo(), lambda: label_photo(),
    lambda: business_card_photo(), lambda: check_photo(), lambda: parcel_photo(),
    # Last, so the photos above keep their random numbers.
    lambda: carrot_photo("bunch"), lambda: carrot_photo("board"), lambda: carrot_photo("basket"),
]


OLD_SHOTS = [shot_settings, shot_weather, shot_map, shot_notes, shot_game, shot_article, shot_calendar, shot_music]

PLAN = [
    ("old_screenshots", 14, lambda i: OLD_SHOTS[i % len(OLD_SHOTS)]()),
    ("shopping_screenshots", 10, lambda i: shot_shopping()),
    ("chat_screenshots", 10, lambda i: shot_chat()),
    ("receipts", 12, lambda i: receipt()),
    ("tickets", 6, lambda i: ticket()),
    ("codes", 8, lambda i: code()),
    ("menus", 6, lambda i: menu()),
    ("documents", 8, lambda i: document()),
    ("signs", 6, lambda i: sign()),
    ("blurry", 10, lambda i: blurry()),
    # Last, so the random numbers for the photos above stay the same.
    (None, len(OTHER), lambda i: OTHER[i]()),
]

SCREENSHOT_PACKS = {"old_screenshots", "shopping_screenshots", "chat_screenshots"}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.jpg"):
        old.unlink()
    rows = []
    for pack, count, make in PLAN:
        for i in range(count):
            TAGS["labels"], TAGS["flags"] = [], []
            img = make(i).convert("RGB")
            name = f"{(pack or 'other').replace('_', '-')}-{i + 1:02d}.jpg"
            img.save(OUT / name, "JPEG", quality=72, optimize=True, progressive=True)
            screenshot = pack in SCREENSHOT_PACKS or img.size == SHOT
            labels = (["screenshot"] if screenshot else []) + TAGS["labels"]
            rows.append((pack, name, img.width, img.height, screenshot, labels, list(TAGS["flags"])))
    lines = [
        "// Made by scripts/demo/make_sample_photos.py. Do not edit by hand.",
        "// Drawn sample images for the browser demo. None comes from a real photo library.",
        "import type { ImageRequireSource } from 'react-native';",
        "",
        "export type Sample = {",
        "  /** The junk pack the photo belongs to, or null for a photo only word search finds. */",
        "  pack: string | null;",
        "  image: ImageRequireSource;",
        "  width: number;",
        "  height: number;",
        "  screenshot: boolean;",
        "  /** Classifier labels the phone's scan would plausibly give it. */",
        "  labels: string[];",
        "  /** Word-search flags the phone's scan would plausibly give it (Search.swift). */",
        "  flags: string[];",
        "};",
        "",
        "export const SAMPLES: Sample[] = [",
    ]
    for pack, name, w, h, shot, labels, flags in rows:
        pack_ts = "null" if pack is None else f"'{pack}'"
        lines.append(
            f"  {{ pack: {pack_ts}, image: require('../../../assets/demo/{name}'), width: {w}, height: {h}, "
            f"screenshot: {str(shot).lower()}, labels: {json.dumps(labels)}, flags: {json.dumps(flags)} }},"
        )
    lines += ["];", ""]
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text("\n".join(lines))
    total = sum((OUT / r[1]).stat().st_size for r in rows)
    print(f"{len(rows)} images, {total / 1e6:.2f} MB, manifest {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
