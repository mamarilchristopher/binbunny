import math, random, subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor

INK="#1B1F3B"; CREAM="#FFF6E9"; PEACH="#FFB27A"; BLUE="#2457E6"; BLUEL="#4B78FF"; CARROT="#FF7A1A"; WHITE="#FFFFFF"; SKY="#E4ECFF"
FPS = 30; DUR = 3.5; N = int(round(FPS * DUR)); SIZE = 1080; SC = 3.6; OX, OY = 50, 80
TAU = 2 * math.pi

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def in_quad(p): p = clamp(p); return p * p
def out_cubic(p): p = clamp(p); return 1 - (1 - p) ** 3
def in_back(p, s=1.9): p = clamp(p); return p * p * ((s + 1) * p - s)
def out_back(p, s=1.9): p = clamp(p) - 1; return p * p * ((s + 1) * p + s) + 1

# ---------- timeline ----------
def env(t):  # shredding rumble envelope
    if t < 1.05 or t > 2.12: return 0.0
    return min(clamp((t - 1.05) / 0.15), clamp((2.12 - t) / 0.2))
def head_drop(t):
    if t < 0.15: return 0.0
    if t < 0.35: return -8 * out_cubic((t - 0.15) / 0.2)
    if t < 0.60: return -8 + 100 * in_back((t - 0.35) / 0.25)
    if t < 2.15: return 92.0
    if t < 2.55: return 92 - 92 * out_back((t - 2.15) / 0.40)
    if t < 3.05:
        u = (t - 2.55) / 0.5; return -5 * abs(math.sin(TAU * u)) * (1 - u)
    return 0.0
def head_rot(t):
    if t < 2.15: return 5 * env(t) * math.sin(TAU * 8 * t)
    if 2.55 <= t < 3.05:
        u = (t - 2.55) / 0.5; return 3 * math.sin(TAU * 2 * u) * (1 - u)
    return 0.0
def ear_rot(t, phase):
    if t < 0.35: return 3 * math.sin(TAU * 3 * t + phase) * clamp(t / 0.1)
    if t < 2.2: return 9 * env(t) * math.sin(TAU * 9 * t + phase)
    if t < 3.05: return 9 * math.exp(-(t - 2.3) * 5) * math.sin(TAU * 5 * (t - 2.3) + phase) if t > 2.3 else 0.0
    return 0.0
def face_state(t):
    if t < 0.15: return 'idle'
    if t < 0.60: return 'hungry'
    if t < 2.62: return 'shredding'
    return 'full'
def paw_scale(t):
    if t < 0.47: return 1.0
    if t < 0.56: return 1 - in_quad((t - 0.47) / 0.09)
    if t < 2.30: return 0.0
    if t < 2.52: return out_back((t - 2.30) / 0.22, 2.4)
    return 1.0

CARD_DUR = 0.42
CARDS = [dict(ts=0.30 + 0.11 * i, x0=[70, 128, 96, 58, 138][i], x1=[88, 112, 100, 93, 107][i],
              r0=[-18, 14, -6, 22, -12][i], r1=[-40, 30, 8, 50, -28][i], kind=i % 3) for i in range(5)]
LAND = [c['ts'] + CARD_DUR * 0.968 for c in CARDS]

rnd = random.Random(11)
PARTS = []
NP = 54
for i in range(NP):
    t0 = 1.08 + (1.86 - 1.08) * i / (NP - 1) + rnd.uniform(-0.02, 0.02)
    strip = rnd.random() < 0.72
    PARTS.append(dict(t0=t0, x0=rnd.uniform(62, 138), vx=rnd.uniform(-115, 115), vy=rnd.uniform(-385, -210),
                      life=min(rnd.uniform(1.0, 1.4), 3.0 - t0), rot0=rnd.uniform(0, 360), vr=rnd.uniform(-560, 560),
                      w=4.6 if strip else 7.5, h=rnd.uniform(13, 19) if strip else 7.5,
                      col=rnd.choice([WHITE, WHITE, PEACH, SKY, BLUEL, CARROT]), ph=rnd.uniform(0, TAU)))
G = 620.0

# ---------- artwork ----------
def ear(left, a):
    if left:
        return (f'<g transform="rotate({a:.2f} 85 84)"><path d="M74 84 C60 52 62 18 78 12 C92 8 100 44 96 82 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
                f'<path d="M80 72 C73 50 75 30 80 25 C87 30 89 52 87 72 Z" fill="{PEACH}"/></g>')
    return (f'<g transform="rotate({a:.2f} 115 84)"><path d="M106 82 C104 50 112 24 128 20 C144 18 166 34 172 50 C160 56 144 52 134 46 C128 58 126 70 124 84 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M113 72 C113 52 119 36 128 31 C131 36 126 54 122 72 Z" fill="{PEACH}"/></g>')

def face(state):
    o = [f'<ellipse cx="100" cy="104" rx="46" ry="38" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>']
    rx, ry, op = (10, 6.5, 0.9) if state == 'full' else (8, 5, 0.7)
    o.append(f'<ellipse cx="70" cy="112" rx="{rx}" ry="{ry}" fill="{PEACH}" opacity="{op}"/><ellipse cx="130" cy="112" rx="{rx}" ry="{ry}" fill="{PEACH}" opacity="{op}"/>')
    if state in ('idle', 'hungry'):
        big = state == 'hungry'
        rx, ry, hr, dy = (7.6, 10.6, 3.1, -2) if big else (6.5, 9.5, 2.4, 0)
        for cx in (84, 116):
            o.append(f'<ellipse cx="{cx}" cy="{97 + dy}" rx="{rx}" ry="{ry}" fill="{INK}"/><circle cx="{cx + 2.5}" cy="{93 + dy - (1.5 if big else 0)}" r="{hr}" fill="{WHITE}"/>')
            if big: o.append(f'<circle cx="{cx - 2.6}" cy="100" r="1.5" fill="{WHITE}"/>')
    elif state == 'shredding':
        o.append(f'<path d="M78 90 l11 7 l-11 7 M122 90 l-11 7 l11 7" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>')
    else:
        o.append(f'<path d="M77 100 q7 -10 14 0 M109 100 q7 -10 14 0" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')
    o.append(f'<path d="M95 104 h10 l-5 6 z" fill="{CARROT}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>')
    if state == 'idle':
        o.append(f'<path d="M100 110 v4 M91 115 q9 7 18 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><rect x="95.5" y="116" width="9" height="8" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>')
    elif state == 'hungry':
        o.append(f'<path d="M100 110 v3" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="119.5" rx="7" ry="6" fill="{INK}"/><ellipse cx="100" cy="122.5" rx="4" ry="2.4" fill="{CARROT}"/>')
    elif state == 'shredding':
        o.append(f'<path d="M100 110 v3" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><path d="M88 113 q12 18 24 0 z" fill="{INK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><rect x="95.5" y="113" width="9" height="7" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>')
    else:
        # full: the same smile and two upper front teeth as idle (Chris, 11 Dec 2026: the old tilted scrap read as a crooked lower tooth)
        o.append(f'<path d="M100 110 v4 M91 115 q9 7 18 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><rect x="95.5" y="116" width="9" height="8" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>')
    return ''.join(o)

BIN = (f'<path d="M46 138 h108 l-9 48 a9 9 0 0 1 -9 7 h-72 a9 9 0 0 1 -9 -7 z" fill="{BLUE}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
       f'<path d="M80 154 l3 26 M100 154 v26 M120 154 l-3 26" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" opacity="0.35"/>'
       f'<rect x="38" y="127" width="124" height="16" rx="8" fill="{BLUEL}" stroke="{INK}" stroke-width="5"/>')

def paws(s):
    if s <= 0.02: return ''
    return ''.join(f'<ellipse cx="{cx}" cy="128" rx="12" ry="8.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5" transform="translate({cx} 128) scale({s:.3f}) translate({-cx} -128)"/>' for cx in (72, 128))

def card(kind):
    if kind == 0:   # receipt
        return f'<rect x="-14" y="-19" width="28" height="38" rx="3.5" fill="{WHITE}" stroke="{INK}" stroke-width="3.5"/><path d="M-7 -9 h14 M-7 -2 h14 M-7 5 h9" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.45" fill="none"/>'
    if kind == 1:   # screenshot
        return f'<rect x="-14" y="-19" width="28" height="38" rx="5" fill="{SKY}" stroke="{INK}" stroke-width="3.5"/><rect x="-8" y="-12" width="16" height="9" rx="2" fill="{BLUEL}"/><path d="M-8 3 h16 M-8 10 h10" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.45" fill="none"/>'
    return f'<rect x="-16" y="-16" width="32" height="32" rx="3.5" fill="{WHITE}" stroke="{INK}" stroke-width="3.5"/><rect x="-10.5" y="-10.5" width="21" height="17" rx="1.5" fill="{PEACH}"/><circle cx="4" cy="-4" r="3.2" fill="{CARROT}"/>'

def star(cx, cy, r, s):
    if s <= 0.02: return ''
    k = 0.36 * r
    d = f'M0 {-r} L{k} {-k} L{r} 0 L{k} {k} L0 {r} L{-k} {k} L{-r} 0 L{-k} {-k} Z'
    return f'<path d="{d}" fill="{CARROT}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round" transform="translate({cx} {cy}) scale({s:.3f})"/>'

def frame_svg(t, bg=None):
    e = env(t)
    # bin: rumble plus a little squash each time a card lands
    pulse = sum(math.exp(-(t - tl) * 12) * math.cos((t - tl) * 38) for tl in LAND if t >= tl)
    dx = 2.6 * e * math.sin(TAU * 11 * t); rot = 1.6 * e * math.sin(TAU * 7.5 * t + 1)
    sy = 1 + 0.035 * e * math.sin(TAU * 5.5 * t) - 0.05 * pulse
    sx = 1 - 0.02 * e * math.sin(TAU * 5.5 * t) + 0.03 * pulse
    bin_tf = f'translate({dx:.2f} 0) rotate({rot:.2f} 100 195) translate(100 195) scale({sx:.4f} {sy:.4f}) translate(-100 -195)'
    D = head_drop(t); R = head_rot(t)
    sq = 1 - 0.22 * clamp(D / 60)   # squeeze through the bin opening while ducking
    head = f'<g transform="translate(0 {D:.2f}) rotate({R:.2f} 100 130) translate(100 0) scale({sq:.3f} 1) translate(-100 0)">{ear(True, ear_rot(t, 0))}{ear(False, ear_rot(t, 1.3))}{face(face_state(t))}</g>'
    cards = []
    for c in CARDS:
        p = (t - c['ts']) / CARD_DUR
        if 0 <= p <= 1:
            x = c['x0'] + (c['x1'] - c['x0']) * p; y = -125 + 275 * (p ** 1.6)
            r = c['r0'] + (c['r1'] - c['r0']) * p; s = 1 - 0.15 * p
            cards.append(f'<g transform="translate({x:.2f} {y:.2f}) rotate({r:.1f}) scale({s:.3f})">{card(c["kind"])}</g>')
    back, front = [], []
    for q in PARTS:
        a = t - q['t0']
        if a < 0 or a > q['life']: continue
        x = q['x0'] + q['vx'] * a + 4 * math.sin(6 * a + q['ph']); y = 132 + q['vy'] * a + 0.5 * G * a * a
        op = clamp((q['life'] - a) / 0.25)
        el = f'<rect x="{-q["w"] / 2:.2f}" y="{-q["h"] / 2:.2f}" width="{q["w"]:.2f}" height="{q["h"]:.2f}" rx="1.3" fill="{q["col"]}" stroke="{INK}" stroke-width="2.2" opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) rotate({q["rot0"] + q["vr"] * a:.1f})"/>'
        (back if a < 0.12 else front).append(el)
    lines = ''
    if e > 0.35:
        setA = int(t * 12) % 2 == 0
        d = 'M30 150 l-11 -3 M170 152 l11 -3 M27 168 l-10 2' if setA else 'M28 156 l-11 1 M172 146 l10 -4 M173 166 l11 3'
        lines = f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
    def star_s(t0, dur):
        u = (t - t0) / dur
        if u <= 0 or u >= 1: return 0
        return out_back(u / 0.3, 2.6) if u < 0.3 else (1 if u < 0.72 else 1 - (u - 0.72) / 0.28)
    stars = star(36, 58, 10, star_s(2.68, 0.40)) + star(170, 84, 7, star_s(2.76, 0.34))
    bgrect = f'<rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}">{bgrect}'
            f'<defs><clipPath id="above"><path d="M-80 -140 H280 V127 H158 V136 H42 V127 H-80 Z"/></clipPath></defs>'
            f'<g transform="scale({SC}) translate({OX} {OY})">'
            f'<g transform="{bin_tf}"><g clip-path="url(#above)">{head}</g></g>'
            f'<g clip-path="url(#above)">{"".join(cards)}</g>{"".join(back)}'
            f'<g transform="{bin_tf}">{BIN}{paws(paw_scale(t))}</g>{lines}{"".join(front)}{stars}</g></svg>')

def png(svg):
    return subprocess.run(['rsvg-convert', '-w', str(SIZE), '-h', str(SIZE), '-f', 'png'], input=svg.encode(), stdout=subprocess.PIPE, check=True).stdout

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'keys':
        times = [0.47, 0.53, 0.57, 0.66, 1.6, 2.2, 2.27, 3.4]
        os.makedirs('/home/claude/anim/keys', exist_ok=True)
        for i, t in enumerate(times):
            open(f'/home/claude/anim/keys/k{i:02d}.png', 'wb').write(png(frame_svg(t, CREAM)))
        print('keys', len(times))
    elif mode == 'render':
        out_mp4, out_webp = sys.argv[2], sys.argv[3]
        tmp_mp4 = out_mp4.replace('.mp4', '.part.mp4'); tmp_webp = out_webp.replace('.webp', '.part.webp')
        fc = (f'color=c=0xFFF6E9:s={SIZE}x{SIZE}:r={FPS},format=gbrp[bg];[0:v]split=2[a][b];'
              f'[bg][a]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p[v];'
              f'[b]scale=720:720:flags=lanczos[w]')
        cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-', '-filter_complex', fc,
               '-map', '[v]', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', tmp_mp4,
               '-map', '[w]', '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', '72', '-compression_level', '5', '-loop', '1', '-an', tmp_webp]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        with ThreadPoolExecutor(2) as ex:
            for data in ex.map(lambda i: png(frame_svg(i / FPS)), range(N)):
                ff.stdin.write(data)
        ff.stdin.close()
        if ff.wait() != 0: sys.exit('ffmpeg failed')
        os.replace(tmp_mp4, out_mp4); os.replace(tmp_webp, out_webp)
        print('rendered', N, 'frames')
