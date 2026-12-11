import math, sys, os, subprocess
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anim as A
from anim import INK, CREAM, PEACH, BLUE, BLUEL, CARROT, WHITE, SKY, TAU, clamp, in_quad, out_cubic, in_back, out_back, ear, BIN, star, png, SIZE, SC, OX, OY, FPS

def smooth(a, b, x):
    p = clamp((x - a) / (b - a)); return p * p * (3 - 2 * p)
def win(t, a, b, e=0.15): return smooth(a, a + e, t) * (1 - smooth(b - e, b, t))
def tri(t, t0, half=0.075): return max(0.0, 1 - abs(t - t0) / half)

# ---------- face parts ----------
def eyes(kind='open', big=False, blink=0.0, look=(0, 0)):
    lx, ly = look
    if kind == 'open':
        rx, ry, hr, dy = (7.6, 10.6, 3.1, -2) if big else (6.5, 9.5, 2.4, 0)
        k = max(0.08, 1 - 0.92 * blink); o = ''
        for cx in (84, 116):
            x = cx + lx; y = 97 + dy + ly
            inner = f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="{rx}" ry="{ry}" fill="{INK}"/><circle cx="{x + 2.5 + lx * 0.25:.2f}" cy="{y - 4 - (1.5 if big else 0):.2f}" r="{hr}" fill="{WHITE}"/>'
            if big: inner += f'<circle cx="{x - 2.6:.2f}" cy="{y + 5:.2f}" r="1.5" fill="{WHITE}"/>'
            o += f'<g transform="translate(0 {y:.2f}) scale(1 {k:.3f}) translate(0 {-y:.2f})">{inner}</g>'
        return o
    d = {'happy': 'M77 100 q7 -10 14 0 M109 100 q7 -10 14 0', 'sleep': 'M77 96 q7 8 14 0 M109 96 q7 8 14 0', 'squeeze': 'M78 90 l11 7 l-11 7 M122 90 l-11 7 l11 7'}[kind]
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'

def mouth(kind='idle', open_=1.0, scrap_rot=18.0):
    L = f'fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"'
    if kind == 'idle':
        return f'<path d="M100 110 v4 M91 115 q9 7 18 0" {L}/><rect x="95.5" y="116" width="9" height="8" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>'
    if kind == 'small': return f'<path d="M100 111 v4 M93 116 q7 5 14 0" {L}/>'
    if kind == 'open':
        ry = 6 * open_
        return f'<path d="M100 110 v3" {L}/><ellipse cx="100" cy="{113.5 + ry:.2f}" rx="7" ry="{ry:.2f}" fill="{INK}"/><ellipse cx="100" cy="{113.5 + ry * 1.5:.2f}" rx="4" ry="{2.4 * open_:.2f}" fill="{CARROT}"/>'
    if kind == 'laugh':
        return f'<path d="M100 110 v3" {L}/><path d="M88 113 q12 18 24 0 z" fill="{INK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><rect x="95.5" y="113" width="9" height="7" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="2.5"/>'
    if kind == 'full':
        return f'<path d="M100 110 v4 M92 115 q8 6 16 0" {L}/><rect x="101" y="113" width="10" height="8" rx="1.5" fill="{WHITE}" stroke="{INK}" stroke-width="2.5" transform="rotate({scrap_rot:.1f} 106 117)"/>'
    if kind == 'sleep': return f'<path d="M100 110 v3 M96 115 q4 3 8 0" {L}/>'
    if kind == 'o': return f'<path d="M100 110 v3" {L}/><ellipse cx="100" cy="118.5" rx="4" ry="5" fill="{INK}"/>'

def face(eyes_svg, mouth_svg, blush=(8, 5, 0.7), nose=1.0):
    rx, ry, op = blush
    return (f'<ellipse cx="100" cy="104" rx="46" ry="38" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
            f'<ellipse cx="70" cy="112" rx="{rx:.2f}" ry="{ry:.2f}" fill="{PEACH}" opacity="{op}"/><ellipse cx="130" cy="112" rx="{rx:.2f}" ry="{ry:.2f}" fill="{PEACH}" opacity="{op}"/>'
            f'{eyes_svg}<path d="M95 104 h10 l-5 6 z" fill="{CARROT}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round" transform="translate(100 106) scale({nose:.3f}) translate(-100 -106)"/>{mouth_svg}')

def paws(s=(1, 1), dx=(0, 0), dy=(0, 0)):
    o = ''
    for i, cx in enumerate((72, 128)):
        if s[i] <= 0.02: continue
        x = cx + dx[i]; y = 128 + dy[i]
        o += f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="12" ry="8.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5" transform="translate({x:.2f} {y:.2f}) scale({s[i]:.3f}) translate({-x:.2f} {-y:.2f})"/>'
    return o

def zed(x, y, s, op):
    if op <= 0.01: return ''
    return f'<path d="M-8.5 -9.5 h17 l-17 19 h17" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) scale({s:.3f})"/>'

BODY = f'<ellipse cx="100" cy="142" rx="36" ry="36" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'

def compose(face_svg, D=0.0, R=0.0, ear_l=0.0, ear_r=0.0, paw=None, bin_tf='', front='', body=False, bg=None):
    sq = 1 - 0.22 * clamp(D / 60)
    head = f'<g transform="translate(0 {D:.2f}) rotate({R:.2f} 100 130) translate(100 0) scale({sq:.3f} 1) translate(-100 0)">{ear(True, ear_l)}{ear(False, ear_r)}{face_svg}</g>'
    bgrect = f'<rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>' if bg else ''
    tf = f' transform="{bin_tf}"' if bin_tf else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}">{bgrect}'
            f'<defs><clipPath id="above"><path d="M-80 -140 H280 V127 H158 V136 H42 V127 H-80 Z"/></clipPath></defs>'
            f'<g transform="scale({SC}) translate({OX} {OY})"><g{tf}><g clip-path="url(#above)">{BODY if body else ""}{head}</g></g>'
            f'<g{tf}>{BIN}{paws() if paw is None else paw}</g>{front}</g></svg>')

def squash_tf(sx, sy): return f'translate(100 195) scale({sx:.4f} {sy:.4f}) translate(-100 -195)'

# ---------- loops ----------
def sc_idle(t, bg=None):                      # 4.0 s
    fade = 1 - smooth(3.6, 4.0, t)
    er = 10 * math.exp(-(t - 1.0) * 4) * math.sin(TAU * 4 * (t - 1.0)) * fade if t >= 1.0 else 0
    el = 6 * math.exp(-(t - 2.6) * 5) * math.sin(TAU * 4.5 * (t - 2.6)) * fade if t >= 2.6 else 0
    blink = max(tri(t, 0.6), tri(t, 3.0), tri(t, 3.28))
    f = face(eyes('open', blink=blink, look=(2.2 * win(t, 1.7, 2.5, 0.18), 0)), mouth('idle'))
    return compose(f, D=1.2 * math.sin(TAU * t / 2), ear_l=el, ear_r=er, bg=bg)

def sniff_arcs(side, t):
    ph = (3 * t) % 1.0
    g = f'<g transform="translate({5 * ph:.2f} 0)" opacity="{1 - ph:.2f}"><path d="M154 98 q6 7 0 14 M163 92 q9 11 0 24" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/></g>'
    return g if side > 0 else f'<g transform="translate(200 0) scale(-1 1)">{g}</g>'
def sc_sniffing(t, bg=None):                  # 2.0 s
    s = math.sin(TAU * t / 2)
    arcs = sniff_arcs(1, t) if s > 0.35 else (sniff_arcs(-1, t) if s < -0.35 else '')
    f = face(eyes('open', look=(3.2 * s, 1)), mouth('small'), nose=1.12 + 0.2 * abs(math.sin(TAU * 3 * t)))
    return compose(f, D=1.5 * math.sin(TAU * t), R=6 * s, ear_l=-4 * math.sin(TAU * t / 2 - 0.8), ear_r=-4 * math.sin(TAU * t / 2 - 1.1), front=arcs, bg=bg)

def sc_hungry(t, bg=None):                    # 2.0 s
    b = abs(math.sin(TAU * 0.75 * t))
    f = face(eyes('open', big=True), mouth('open', open_=0.6 + 0.4 * abs(math.sin(TAU * 1.5 * t))))
    pw = paws(dy=(-4 * max(0, math.sin(TAU * 3 * t)), -4 * max(0, math.sin(TAU * 3 * t + math.pi))))
    stars = star(36, 59, 10, 0.85 + 0.25 * math.sin(TAU * t)) + star(168, 85, 7, 0.85 + 0.25 * math.sin(TAU * t + 2.2))
    return compose(f, D=-6 * b, ear_l=5 * math.sin(TAU * 1.5 * t + 1), ear_r=-6 * math.sin(TAU * 1.5 * t + 0.3), paw=pw, front=stars, bg=bg)

def sc_full(t, bg=None):                      # 3.0 s
    c = math.sin(TAU * 2 * t)
    f = face(eyes('happy'), mouth('full', scrap_rot=18 + 12 * c), blush=(10 + 0.9 * c, 6.5 + 0.5 * c, 0.9))
    return compose(f, D=1.5 * math.sin(TAU * t / 1.5), R=2.5 * math.sin(TAU * t / 3), ear_l=2 * math.sin(TAU * t / 3), ear_r=3 * math.sin(TAU * t / 3 + 0.9) - 3 * math.sin(0.9), bg=bg)

def sc_asleep(t, bg=None):                    # 4.0 s
    zs = ''
    for i in range(3):
        p = (t / 4 + i / 3) % 1.0
        zs += zed(46 - 30 * p + 5 * math.sin(TAU * p * 1.5), 62 - 62 * p, 0.55 + 0.75 * p, min(clamp(p / 0.15), clamp((1 - p) / 0.3)))
    br = math.sin(TAU * t / 4)
    f = face(eyes('sleep'), mouth('sleep'))
    return compose(f, D=8 + 2.2 * br, ear_l=-3 + 2 * math.sin(TAU * t / 4 + 0.5), ear_r=4 + 3 * math.sin(TAU * t / 4 + 0.9), front=zs, bg=bg)

# ---------- one-shots ----------
def sc_hello(t, bg=None):                     # 2.3 s: empty bin -> ears -> eyes peek -> pop up -> idle
    if t < 0.15: D = 92.0
    elif t < 0.45: D = 92 - 28 * out_cubic((t - 0.15) / 0.3)
    elif t < 0.70: D = 64.0
    elif t < 0.90: D = 64 - 40 * smooth(0.70, 0.90, t)
    elif t < 1.30: D = 24.0
    elif t < 1.68: D = 24 - 24 * out_back((t - 1.30) / 0.38, 2.6)
    else: D = 0.0
    wig = win(t, 0.42, 0.74, 0.08)
    flick = 9 * math.exp(-(t - 1.5) * 6) * math.sin(TAU * 5 * (t - 1.5)) * (1 - smooth(2.0, 2.2, t)) if t >= 1.5 else 0
    el = 8 * wig * math.sin(TAU * 6 * t) + flick * 0.6; er = -8 * wig * math.sin(TAU * 6 * t + 0.8) + flick
    look = (-3.2 * win(t, 0.92, 1.12, 0.06) + 3.2 * win(t, 1.10, 1.30, 0.06), -1.5 * win(t, 0.88, 1.32, 0.05))
    f = face(eyes('open', blink=tri(t, 1.86), look=look), mouth('idle'))
    ps = out_back((t - 1.50) / 0.2, 2.4) if t >= 1.50 else 0
    st = (t - 1.55) / 0.42
    sp = star(170, 62, 8, (out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.7 else 1 - (st - 0.7) / 0.3)) if 0 < st < 1 else 0)
    return compose(f, D=D, ear_l=el, ear_r=er, paw=paws(s=(ps, ps)), front=sp, bg=bg)

def sc_wake(t, bg=None):                      # 2.0 s: asleep -> jolt -> idle
    if t < 0.30: D = 8.0
    elif t < 0.55: D = 8 - 14 * out_back((t - 0.30) / 0.25, 2.2)
    else: D = -6 * (1 - smooth(0.55, 1.2, t))
    R = 6 * math.exp(-(t - 0.5) * 5) * math.sin(TAU * 5 * (t - 0.5)) * (1 - smooth(1.2, 1.5, t)) if t >= 0.5 else 0
    k = smooth(0.30, 0.45, t)
    el = -3 * (1 - k) + (7 * math.exp(-(t - 0.4) * 6) * math.sin(TAU * 6 * (t - 0.4)) * (1 - smooth(1.3, 1.6, t)) if t >= 0.4 else 0)
    er = 4 * (1 - k) + (-10 * math.exp(-(t - 0.4) * 5) * math.sin(TAU * 5.5 * (t - 0.4)) * (1 - smooth(1.3, 1.6, t)) if t >= 0.4 else 0)
    if t < 0.36: f = face(eyes('sleep'), mouth('sleep'))
    elif t < 1.05: f = face(eyes('open', big=True, blink=tri(t, 0.80, 0.06)), mouth('o'))
    else: f = face(eyes('open', blink=max(tri(t, 1.12, 0.07), tri(t, 1.55))), mouth('idle'))
    pop = clamp((t - 0.30) / 0.22)
    zs = '' if pop >= 1 else zed(32.5 - 10 * pop, 55.5 - 10 * pop, 1 + 0.5 * pop, 1 - pop) + zed(53.5 + 6 * pop, 26 - 12 * pop, 0.65 + 0.4 * pop, 1 - pop)
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, front=zs, bg=bg)

def sc_celebrate(t, bg=None):                 # 1.6 s: idle -> jump with sparkles -> idle
    if t < 0.15: D = 5 * out_cubic(t / 0.15); u = 0
    elif t < 0.75:
        u = (t - 0.15) / 0.6; D = 5 - 116 * u * (1 - u) - u
    else: D = 4 * math.exp(-(t - 0.75) * 9) * math.cos(TAU * 3 * (t - 0.75)) * (1 - smooth(1.15, 1.35, t)); u = 0
    hump = math.sin(math.pi * u) if 0.15 <= t < 0.75 else 0
    land = math.exp(-(t - 0.75) * 12) * math.cos((t - 0.75) * 38) if t >= 0.75 else 0
    crouch = (D / 5 if t < 0.15 else 0)
    bin_tf = squash_tf(1 + 0.03 * land + 0.015 * crouch, 1 - 0.05 * land - 0.02 * crouch)
    joy = 0.15 <= t < 1.0
    f = face(eyes('happy') if joy else eyes('open', blink=tri(t, 1.12)), mouth('laugh') if joy else mouth('idle'), blush=(9.5, 6, 0.85) if joy else (8, 5, 0.7))
    pw = paws(dx=(-7 * hump, 7 * hump), dy=(D * 0.95 * (1 if hump else 0) - 6 * hump, D * 0.95 * (1 if hump else 0) - 6 * hump))
    fl = (8 * math.exp(-(t - 0.75) * 6) * math.sin(TAU * 5 * (t - 0.75)) * (1 - smooth(1.2, 1.4, t)) if t >= 0.75 else -6 * hump)
    stars = ''
    for i, (x, y, r) in enumerate([(22, 84, 9), (182, 88, 8), (34, 30, 7), (186, 26, 7), (100, -36, 6)]):
        st = (t - 0.33 - 0.06 * i) / 0.55
        if 0 < st < 1:
            stars += star(x, y, r, out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.65 else 1 - (st - 0.65) / 0.35))
    return compose(f, D=D, ear_l=fl * 0.7, ear_r=-fl, paw=pw, bin_tf=bin_tf, front=stars, body=True, bg=bg)

ANIMS = {  # name: (scene, seconds, loops)
    'idle-loop': (sc_idle, 4.0, True), 'sniffing-loop': (sc_sniffing, 2.0, True), 'hungry-loop': (sc_hungry, 2.0, True),
    'full-loop': (sc_full, 3.0, True), 'asleep-loop': (sc_asleep, 4.0, True),
    'hello': (sc_hello, 2.3, False), 'wake-up': (sc_wake, 2.0, False), 'celebrate': (sc_celebrate, 1.6, False),
}

def render(name, outdir):
    fn, dur, loop = ANIMS[name]; n = int(round(dur * FPS))
    mp4 = f'{outdir}/mp4/bin-bunny-{name}.mp4'; webp = f'{outdir}/webp/bin-bunny-{name}-transparent.webp'
    tm, tw = mp4.replace('.mp4', '.part.mp4'), webp.replace('.webp', '.part.webp')
    fc = (f'color=c=0xFFF6E9:s={SIZE}x{SIZE}:r={FPS},format=gbrp[bg];[0:v]split=2[a][b];'
          f'[bg][a]overlay=format=gbrp:shortest=1,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p[v];[b]scale=720:720:flags=lanczos[w]')
    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-', '-filter_complex', fc,
           '-map', '[v]', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', tm,
           '-map', '[w]', '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', '72', '-compression_level', '5', '-loop', '0' if loop else '1', '-an', tw]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with ThreadPoolExecutor(2) as ex:
        for data in ex.map(lambda i: png(fn(i / FPS)), range(n)): ff.stdin.write(data)
    ff.stdin.close()
    if ff.wait() != 0: sys.exit(f'ffmpeg failed on {name}')
    os.replace(tm, mp4); os.replace(tw, webp)
    return n

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'keys':
        os.makedirs('/home/claude/anim/keys2', exist_ok=True)
        for r, (name, (fn, dur, loop)) in enumerate(ANIMS.items()):
            for c in range(6):
                t = dur * c / 6 if loop else dur * c / 5
                if name == 'hello': t = [0.3, 0.6, 1.0, 1.2, 1.5, 2.2][c]
                if name == 'wake-up': t = [0.1, 0.4, 0.55, 0.8, 1.12, 1.9][c]
                if name == 'celebrate': t = [0.12, 0.33, 0.45, 0.62, 0.8, 1.5][c]
                open(f'/home/claude/anim/keys2/r{r}c{c}.png', 'wb').write(png(fn(t, CREAM)))
        print('keys done')
    elif mode == 'seam':   # loops: frame at t=dur must equal frame at t=0
        from PIL import Image, ImageChops; import io
        for name, (fn, dur, loop) in ANIMS.items():
            a = Image.open(io.BytesIO(png(fn(0.0, CREAM)))).convert('RGB')
            if loop:
                b = Image.open(io.BytesIO(png(fn(dur, CREAM)))).convert('RGB')
                print(name, 'loop seam max pixel diff:', max(ImageChops.difference(a, b).getextrema(), key=lambda e: e[1])[1])
            else:
                b = Image.open(io.BytesIO(png(fn(dur - 1 / FPS, CREAM)))).convert('RGB')
                c = Image.open(io.BytesIO(png(sc_idle(0.0, CREAM)))).convert('RGB')
                print(name, 'last frame vs idle start, max pixel diff:', max(ImageChops.difference(b, c).getextrema(), key=lambda e: e[1])[1])
        b = Image.open(io.BytesIO(png(A.frame_svg(3.5 - 1 / FPS, CREAM)))).convert('RGB'); c = Image.open(io.BytesIO(png(sc_full(0.0, CREAM)))).convert('RGB')
        print('shredding last frame vs full-loop start:', max(ImageChops.difference(b, c).getextrema(), key=lambda e: e[1])[1])
    elif mode == 'render':
        out = sys.argv[2]; os.makedirs(out + '/mp4', exist_ok=True); os.makedirs(out + '/webp', exist_ok=True)
        for name in ANIMS: print(name, render(name, out), 'frames', flush=True)
