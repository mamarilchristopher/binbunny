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

def compose(face_svg, D=0.0, R=0.0, ear_l=0.0, ear_r=0.0, paw=None, bin_tf='', front='', body=False, bg=None, inside=''):
    sq = 1 - 0.22 * clamp(D / 60)
    head = f'<g transform="translate(0 {D:.2f}) rotate({R:.2f} 100 130) translate(100 0) scale({sq:.3f} 1) translate(-100 0)">{ear(True, ear_l)}{ear(False, ear_r)}{face_svg}</g>'
    bgrect = f'<rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>' if bg else ''
    tf = f' transform="{bin_tf}"' if bin_tf else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}">{bgrect}'
            f'<defs><clipPath id="above"><path d="M-80 -140 H280 V127 H158 V136 H42 V127 H-80 Z"/></clipPath></defs>'
            f'<g transform="scale({SC}) translate({OX} {OY})"><g{tf}><g clip-path="url(#above)">{BODY if body else ""}{head}{inside}</g></g>'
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

# ---------- carrot munch (added 2026-12-11) ----------
# Plays between two `shredding` clips on Cleared: spots a carrot in the bin, dives for it, munches it
# in four bites, tosses the leaves back in, settles to idle. Starts on the shredding clip's last frame
# (Full) and ends on idle, which is the shredding clip's first frame, so the three chain without a jump.
CARROT_L = 44.0                                   # carrot length, tip to top
BITES = [1.50, 1.80, 2.10, 2.40]                  # chomp times
BITE = 10.0                                       # length eaten per chomp

def carrot_half(s):                                # half thickness at distance s from the tip
    return 2.2 + 5.6 * clamp(s / CARROT_L)

def leaves(x, y, wig=0.0):
    o = ''
    for a, rx in ((-38, 8.0), (0, 10.0), (38, 8.0)):
        o += f'<ellipse cx="{x + rx - 1:.2f}" cy="{y:.2f}" rx="{rx}" ry="3.4" fill="{INK}" transform="rotate({a + wig:.1f} {x:.2f} {y:.2f})"/>'
    return o

def carrot(x, y, eaten=0.0, rot=0.0, wig=0.0):
    """Carrot lying left to right, its eaten end at (x, y). Leaves at the far end."""
    lv = CARROT_L - eaten
    o = ''
    if lv > 0.6:
        he = carrot_half(eaten)
        end = f'Q3 0 0 {-he:.2f}' if eaten > 0 else f'Q-2 0 0 {-he:.2f}'   # a bite notch once bitten
        o += (f'<path d="M0 {-he:.2f} L{lv:.2f} -7.8 Q{lv + 4:.2f} 0 {lv:.2f} 7.8 L0 {he:.2f} {end} Z" fill="{CARROT}" '
              f'stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>')
        for r in (12, 23, 34):
            if r > eaten + 3:
                xr = r - eaten
                o += f'<path d="M{xr:.2f} {-carrot_half(r) + 0.6:.2f} l1.6 3" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="0.5"/>'
    o = leaves(lv + 1.5, 0, wig) + o
    return f'<g transform="translate({x:.2f} {y:.2f}) rotate({rot:.1f})">{o}</g>'

_rc = __import__('random').Random(23)
CRUMBS = [dict(t0=tb + 0.02 * k, vx=_rc.uniform(-120, 120), vy=_rc.uniform(-190, -90), vr=_rc.uniform(-500, 500),
               col=_rc.choice([CARROT, CARROT, PEACH]), w=_rc.uniform(4.0, 6.0)) for tb in BITES for k in range(5)]

BITE_SPEED = 1.5                                  # how much faster the four bites play than drawn (Chris picked 1.5)
MUNCH_FROM, MUNCH_TO = 1.40, 2.62                 # the munching part of the drawn timeline

def munch_seconds():
    return 3.4 - (MUNCH_TO - MUNCH_FROM) * (1 - 1 / BITE_SPEED)

def sc_munch(t, bg=None):
    """The carrot clip with its munching part played BITE_SPEED times faster; the dive and toss keep their pace."""
    short = (MUNCH_TO - MUNCH_FROM) / BITE_SPEED
    if t < MUNCH_FROM: drawn = t
    elif t < MUNCH_FROM + short: drawn = MUNCH_FROM + (t - MUNCH_FROM) * BITE_SPEED
    else: drawn = t + (MUNCH_TO - MUNCH_FROM) - short
    return sc_munch_drawn(drawn, bg)

def sc_munch_drawn(t, bg=None):               # 3.4 s: Full -> spots a carrot -> dives -> munches -> tosses leaves -> idle
    # head: anticipation, dive, rummage, pop up with the carrot, a nod on each chomp, settle
    if t < 0.42: D = 0.0
    elif t < 0.50: D = -6 * out_cubic((t - 0.42) / 0.08)
    elif t < 0.72: D = -6 + 98 * in_back((t - 0.50) / 0.22)
    elif t < 1.02: D = 92.0
    elif t < 1.40: D = 92 - 92 * out_back((t - 1.02) / 0.38)
    else: D = sum(2.2 * tri(t, tb + 0.05, 0.09) for tb in BITES)
    R = 0.0
    if 0.10 <= t < 0.42: R = -4 * win(t, 0.10, 0.42, 0.08)                   # tilts toward the carrot
    if 1.40 <= t < 2.60: R = 1.8 * math.sin(TAU * 1.6 * (t - 1.40))           # happy sway while munching

    # the leaves peek over the rim, then get pulled in as Bin Bunny dives
    inside = ''
    peek = smooth(0.08, 0.30, t) * (1 - smooth(0.62, 0.72, t))
    if peek > 0.01:
        inside += carrot(146, 152 + 30 * (1 - peek), rot=-66, wig=10 * math.sin(TAU * 4 * t))
    # the leaves fly out of the paws after the last bite and drop back into the bin
    toss = (t - 2.62) / 0.34
    if 0 <= toss <= 1:
        x = 112 + 30 * toss; y = 116 - 70 * toss + 110 * toss * toss
        inside += f'<g transform="translate({x:.2f} {y:.2f}) rotate({-20 + 260 * toss:.1f})">{leaves(0, 0)}</g>'

    # face
    if t < 0.12:
        f = face(eyes('happy'), mouth('full', scrap_rot=18), blush=(10, 6.5, 0.9))
    elif t < 1.02:
        k = smooth(0.12, 0.30, t)
        f = face(eyes('open', big=True, blink=max(0, 1 - (t - 0.12) / 0.10) if t < 0.22 else 0, look=(3.2 * k, 2.5 * k)),
                 mouth('o') if t < 0.50 else mouth('open', open_=1.0), blush=(10 - 2 * k, 6.5 - 1.5 * k, 0.9 - 0.2 * k))
    elif t < 1.40:
        f = face(eyes('open', big=True), mouth('open', open_=0.8), blush=(9, 6, 0.85))
    elif t < 2.96:
        puff = sum(tri(t, tb + 0.06, 0.12) for tb in BITES)
        f = face(eyes('happy'), mouth('small'), blush=(10 + 1.6 * puff, 6.5 + 0.8 * puff, 0.9))
    else:
        k = smooth(2.96, 3.20, t)
        f = face(eyes('open', blink=tri(t, 3.02, 0.06)) if t >= 2.99 else eyes('happy'), mouth('idle'),
                 blush=(10 - 2 * k, 6.5 - 1.5 * k, 0.9 - 0.2 * k))

    # ears: perk at the carrot, wiggle in the dive, flick on each chomp, settle
    el = 6 * win(t, 0.12, 0.45, 0.08) * math.sin(TAU * 5 * t)
    er = -8 * win(t, 0.12, 0.45, 0.08) * abs(math.sin(TAU * 2.5 * t))
    for tb in BITES:
        if t >= tb:
            el += 5 * math.exp(-(t - tb) * 9) * math.sin(TAU * 6 * (t - tb))
            er += -6 * math.exp(-(t - tb) * 8) * math.sin(TAU * 6 * (t - tb) + 0.6)
    fade = 1 - smooth(3.05, 3.30, t)
    el *= fade; er *= fade

    # paws: vanish into the dive, come back up holding the carrot, then go back to the rim
    eaten = sum(BITE for tb in BITES if t >= tb + 0.05)
    lv = CARROT_L - eaten
    push = sum(-3 * tri(t, tb, 0.07) for tb in BITES)
    cx, cy = 101 + push, 121 + D
    hold = [(cx + 0.35 * lv + 4, cy + 9), (cx + 0.82 * lv + 2, cy + 8)]
    rest = [(72, 128), (128, 128)]
    if t < 0.56: ps = 1.0
    elif t < 0.64: ps = 1 - in_quad((t - 0.56) / 0.08)
    elif t < 1.16: ps = 0.0
    elif t < 1.36: ps = out_back((t - 1.16) / 0.20, 2.4)
    else: ps = 1.0
    back = smooth(2.62, 2.92, t)
    pos = [(h[0] + (r[0] - h[0]) * back, h[1] + (r[1] - h[1]) * back) for h, r in zip(hold, rest)] if t >= 1.16 else rest
    pw = paws(s=(ps, ps), dx=(pos[0][0] - 72, pos[1][0] - 128), dy=(pos[0][1] - 128, pos[1][1] - 128))
    held = ''
    if 1.16 <= t < 2.62 and lv > 0:
        held = carrot(cx, cy, eaten, wig=3 * math.sin(TAU * 3 * t))
        held = f'<g transform="translate({cx:.2f} {cy:.2f}) scale({min(1, ps):.3f}) translate({-cx:.2f} {-cy:.2f})">{held}</g>'
    paw_svg = pw + held

    # crumbs from each chomp, and a sparkle when the carrot comes up
    front = ''
    for q in CRUMBS:
        a = t - q['t0']
        if 0 <= a <= 0.5:
            x = 100 + q['vx'] * a; y = 120 + q['vy'] * a + 0.5 * A.G * a * a
            front += (f'<rect x="{-q["w"] / 2:.2f}" y="{-q["w"] / 2:.2f}" width="{q["w"]:.2f}" height="{q["w"]:.2f}" rx="1.2" fill="{q["col"]}" '
                      f'stroke="{INK}" stroke-width="2" opacity="{clamp((0.5 - a) / 0.15):.2f}" transform="translate({x:.2f} {y:.2f}) rotate({q["vr"] * a:.1f})"/>')
    st = (t - 1.30) / 0.42
    if 0 < st < 1:
        front += star(168, 70, 9, out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.7 else 1 - (st - 0.7) / 0.3))
    st = (t - 0.16) / 0.36
    if 0 < st < 1:
        front += star(182, 80, 7, out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.7 else 1 - (st - 0.7) / 0.3))

    # bin: rummage while the head is inside, a bump when the leaves land
    e = win(t, 0.70, 1.04, 0.06)
    land = math.exp(-(t - 2.96) * 12) * math.cos((t - 2.96) * 38) * (1 - smooth(3.15, 3.30, t)) if t >= 2.96 else 0
    bin_tf = (f'translate({1.8 * e * math.sin(TAU * 9 * t):.2f} 0) rotate({1.2 * e * math.sin(TAU * 6.5 * t + 1):.2f} 100 195) '
              + squash_tf(1 + 0.025 * land, 1 - 0.04 * land + 0.025 * e * math.sin(TAU * 5 * t)))
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=paw_svg, bin_tf=bin_tf, front=front, bg=bg, inside=inside)

# ---------- rummaging (added 2026-12-11) ----------
# Replaces sniffing on the Scan screen. Head down in the bin, tail up, back feet kicking, junk flung
# out over the rim; then a hop up out of the bin, a flip, and a dive back in. Pose from Chris's
# reference, drawn with the brand's own parts.
RUMMAGE_DIG = 2.4                                 # digging part of the loop
RUMMAGE_S = 3.6                                   # whole loop: dig, then the hop and dive

def hind_leg(x, y, angle):
    """A back leg from (x, y), pointing along `angle` degrees, sole and toe pads showing."""
    return (f'<g transform="translate({x:.2f} {y:.2f}) rotate({angle:.2f})">'
            f'<path d="M-3 -8 C12 -10 30 -9.5 36 -5 C40 -1 39 5 35 7.5 C28 10.5 12 10 -3 8 Z" fill="{CREAM}" stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<ellipse cx="27" cy="0.5" rx="6.2" ry="4.6" fill="{PEACH}"/>'
            f'<circle cx="35" cy="-4" r="1.9" fill="{PEACH}"/><circle cx="36.6" cy="0.6" r="1.9" fill="{PEACH}"/><circle cx="35" cy="5.2" r="1.9" fill="{PEACH}"/></g>')

def fluffy_tail(x, y, s=1.0):
    bumps = [(-7, 2, 6.5), (7, 2, 6.5), (-4, -5, 6.5), (4, -6, 6.8), (0, 4, 7)]
    outline = ''.join(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="{r + 2.2:.2f}" fill="{INK}"/>' for bx, by, r in bumps)
    fill = ''.join(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="{r:.2f}" fill="{WHITE}"/>' for bx, by, r in bumps)
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.3f})">{outline}{fill}</g>'

def rear_up(lift=0.0, bob=0.0, sway=0.0, kick_l=0.0, kick_r=0.0, fluff=1.0):
    y = bob + lift
    return (f'<g transform="translate(0 {y:.2f}) rotate({sway:.2f} 100 132)">'
            f'{hind_leg(82, 112, -128 + kick_l)}{hind_leg(118, 112, -52 + kick_r)}'
            f'<ellipse cx="100" cy="106" rx="32" ry="28" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
            f'{fluffy_tail(100, 80, fluff)}</g>')

def leaper(D, angle, flap):
    """Bin Bunny all the way out of the bin: feet, body, paws up, head. Turned by `angle` for the dive."""
    feet = ''.join(f'<ellipse cx="{x}" cy="173" rx="10" ry="6.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5"/>'
                   f'<ellipse cx="{x}" cy="174.5" rx="5" ry="3" fill="{PEACH}"/>' for x in (86, 114))
    body = f'<ellipse cx="100" cy="142" rx="33" ry="31" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
    arms = ''.join(f'<ellipse cx="{x}" cy="128" rx="10" ry="7.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5" '
                   f'transform="rotate({r} {x} 128)"/>' for x, r in ((70, -35), (130, 35)))
    f = face(eyes('happy'), mouth('laugh'), blush=(9.5, 6, 0.85))
    head = f'{ear(True, -10 * flap)}{ear(False, 12 * flap)}{f}'
    return f'<g transform="translate(0 {D:.2f}) rotate({angle:.2f} 100 120)">{feet}{body}{arms}{head}</g>'

def scrap(x, y, rot, col, op):
    return (f'<rect x="-2.4" y="-7.5" width="4.8" height="15" rx="1.3" fill="{col}" stroke="{INK}" stroke-width="2.2" '
            f'opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) rotate({rot:.1f})"/>')

# junk flung out while digging: (start, side, what, height); all gone before the hop
JUNK = [(0.10, -1, 1, 1.0), (0.45, 1, 's', 0.8), (0.80, 1, 0, 1.1), (1.15, -1, 's', 0.9), (1.40, -1, 2, 0.9),
        (1.65, 1, 1, 1.0), (1.78, -1, 's', 0.7)]

def sc_rummage(t, bg=None):                   # 3.6 s loop
    front = ''; behind = ''; lines = ''
    bump = 0.0
    if t < RUMMAGE_DIG:
        w = TAU * t / RUMMAGE_DIG              # whole turns per dig, so the dig joins the hop cleanly
        k = smooth(0.0, 0.25, t) * (1 - smooth(RUMMAGE_DIG - 0.25, RUMMAGE_DIG, t))
        bunny = rear_up(bob=2.2 * math.sin(4 * w) * k, sway=3 * math.sin(2 * w) * k,
                        kick_l=18 * math.sin(6 * w), kick_r=18 * math.sin(6 * w + math.pi), fluff=1 + 0.06 * math.sin(6 * w))
        if 0.15 < t < RUMMAGE_DIG - 0.1:
            set_a = int(t * 12) % 2 == 0
            d = ('M34 70 l-9 -5 M42 56 l-5 -9 M166 70 l9 -5 M158 56 l5 -9' if set_a else
                 'M32 78 l-10 -1 M38 62 l-8 -7 M168 78 l10 -1 M162 62 l8 -7')
            lines = f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
        for t0, side, what, hgt in JUNK:
            a = (t - t0) / 0.6
            if 0 <= a <= 1:
                x = 100 + side * (12 + 92 * a); y = 126 - 150 * hgt * a + 190 * a * a
                op = clamp((1 - a) / 0.25)
                if what == 's':
                    for j in range(3):
                        behind += scrap(x + side * 8 * j, y + 6 * j, side * (30 + 400 * a) + 50 * j, [WHITE, PEACH, SKY][j], op)
                else:
                    behind += (f'<g opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) rotate({side * (10 + 300 * a):.1f}) scale(0.75)">'
                               f'{A.card(what)}</g>')
        bin_tf = (f'translate({1.6 * k * math.sin(8 * w):.2f} 0) rotate({1.4 * k * math.sin(4 * w + 0.5):.2f} 100 195) '
                  + squash_tf(1 + 0.012 * k * math.sin(6 * w), 1 - 0.018 * k * math.sin(6 * w)))
    else:
        h = t - RUMMAGE_DIG
        if h < 0.18:                            # the rear drops into the bin
            bunny = rear_up(lift=70 * in_back(h / 0.18, 1.4))
            bump = -0.6 * math.sin(math.pi * h / 0.18)
        elif h < 0.92:                          # leap out, flip at the top, dive back in head first
            if h < 0.50: D = 130 - 202 * out_cubic((h - 0.18) / 0.32)
            elif h < 0.72: D = -72 - 5 * math.sin(math.pi * (h - 0.50) / 0.22)   # flips at the top, clear of the rim
            else: D = -72 + 152 * in_quad((h - 0.72) / 0.20)                    # then dives straight in, head first
            angle = 180 * smooth(0.50, 0.72, h)
            flap = math.sin(TAU * 4 * h) * (1 - smooth(0.80, 0.92, h))
            bunny = leaper(D, angle, flap)
            if h < 0.30: bump = math.exp(-(h - 0.18) * 14) * math.cos((h - 0.18) * 30)
            st = (h - 0.40) / 0.40
            if 0 < st < 1:
                sc = out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.65 else 1 - (st - 0.65) / 0.35)
                front += star(30, 30, 9, sc) + star(172, 14, 7, sc)
        else:                                   # lands; the rear pops back up, ready to dig again
            u = (h - 0.92) / (RUMMAGE_S - RUMMAGE_DIG - 0.92)
            bunny = rear_up(lift=60 * (1 - out_back(clamp(u / 0.8), 2.0)))
            bump = math.exp(-(h - 0.92) * 13) * math.cos((h - 0.92) * 34) * (1 - smooth(0.85, 1.0, u))
        bin_tf = squash_tf(1 + 0.03 * bump, 1 - 0.05 * bump)
    bgrect = f'<rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}">{bgrect}'
            f'<defs><clipPath id="above"><path d="M-80 -140 H280 V127 H158 V136 H42 V127 H-80 Z"/></clipPath></defs>'
            f'<g transform="scale({SC}) translate({OX} {OY})">{behind}'
            f'<g transform="{bin_tf}"><g clip-path="url(#above)">{bunny}</g>{BIN}</g>{lines}{front}</g></svg>')

def sc_shred_munch(t, bg=None):               # 6.5 s loop for Cleared: shredding, then the carrot, then round again
    return A.frame_svg(t, bg) if t < 3.5 else sc_munch(t - 3.5, bg)

# ---------- play fetch (drafted 2026-12-11, preview only) ----------
# For a one-photo-at-a-time mode: a left swipe tosses a mini carrot, Bin Bunny catches it in its mouth
# and eats it in two quick chomps, fast enough for the next photo; a right swipe (keep) gets a sad but
# cute face. Both start and end on idle's first frame, so they can restart on every swipe.
FETCH_S = 1.0
CATCH = 0.40                                      # the carrot reaches the mouth
CHOMPS = [0.52, 0.66]                             # two quick bites
MINI = 0.85                                       # mini carrot scale
_rf = __import__('random').Random(31)
FETCH_CRUMBS = [dict(t0=tb + 0.015 * k, vx=_rf.uniform(-110, 110), vy=_rf.uniform(-170, -80), vr=_rf.uniform(-500, 500),
                     col=_rf.choice([CARROT, CARROT, PEACH]), w=_rf.uniform(3.5, 5.2)) for tb in CHOMPS for k in range(4)]

def mini_carrot(x, y, rot, eaten=0.0, wig=0.0):
    """A small carrot, its tip (or bitten end) at (x, y)."""
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({MINI}) rotate({rot:.1f})">{carrot(0, 0, eaten, wig=wig)}</g>'

HOLD_X, HOLD_Y, HOLD_ROT = 97.0, 119.0, 188.0      # tip in the mouth, the rest sticking out to the left

def fetch_flight(u):
    """Thrown from low left of the frame in an arc into the mouth; u runs 0..1."""
    x0, y0, x1, y1, peak = -48.0, 214.0, HOLD_X, HOLD_Y, 108.0
    x = x0 + (x1 - x0) * u
    # a parabola through the start, the end and a peak above both
    a = (y0 - peak) ** 0.5; b = (y1 - peak) ** 0.5; m = a / (a + b)
    y = peak + (y0 - peak) * ((u - m) / m) ** 2 if u < m else peak + (y1 - peak) * ((u - m) / (1 - m)) ** 2
    return x, y

def sc_fetch(t, bg=None):                     # 1.0 s one-shot: idle -> tracks the carrot -> catch -> two chomps -> idle
    fly0 = 0.04
    u = clamp((t - fly0) / (CATCH - fly0))
    pu = in_quad(u) * 0.35 + u * 0.65
    cx, cy = fetch_flight(pu)
    nx, ny = fetch_flight(min(1.0, pu + 0.01)) if pu < 0.99 else fetch_flight(1.0)
    px, py = fetch_flight(max(0.0, pu - 0.01))
    aim = math.degrees(math.atan2(ny - py, nx - px)) + 180          # tip first, leaves trailing
    # eyes follow the carrot, the head reaches up to meet it, a snap on the catch, a nod on each chomp
    look_k = smooth(0.0, 0.10, t) * (1 - smooth(CATCH, CATCH + 0.08, t))
    lx = clamp((cx - 100) / 40, -1, 1) * 3.4 * look_k; ly = clamp((cy - 100) / 50, -1, 1) * 2.6 * look_k
    D = 3 * tri(t, CATCH + 0.04, 0.05) + sum(2.2 * tri(t, tb + 0.04, 0.07) for tb in CHOMPS)
    D *= 1 - smooth(0.80, 0.95, t)
    R = -3 * win(t, 0.06, CATCH + 0.04, 0.12) + 2.0 * math.sin(TAU * 2.2 * (t - CATCH)) * win(t, CATCH, 0.84, 0.1)
    # face
    if t < 0.16:
        f = face(eyes('open', big=t > 0.06, look=(lx, ly)), mouth('idle') if t < 0.08 else mouth('o'))
    elif t < CATCH:
        f = face(eyes('open', big=True, look=(lx, ly)), mouth('open', open_=0.55 + 0.45 * smooth(0.16, CATCH - 0.04, t)), blush=(8.5, 5.4, 0.8))
    elif t < 0.80:
        puff = sum(tri(t, tb + 0.05, 0.08) for tb in CHOMPS)
        f = face(eyes('happy'), mouth('small'), blush=(10 + 1.8 * puff, 6.5 + 0.9 * puff, 0.9))
    else:
        k = smooth(0.80, 0.94, t)
        f = face(eyes('open', blink=tri(t, 0.86, 0.05)) if t >= 0.83 else eyes('happy'), mouth('idle'),
                 blush=(10 - 2 * k, 6.5 - 1.5 * k, 0.9 - 0.2 * k))
    # ears perk while it flies, flick on the catch and each chomp, settle by the end
    el = -5 * win(t, 0.06, CATCH, 0.1); er = 7 * win(t, 0.06, CATCH, 0.1)
    for tb in [CATCH] + CHOMPS:
        if t >= tb:
            el += 5 * math.exp(-(t - tb) * 10) * math.sin(TAU * 6 * (t - tb))
            er += -6 * math.exp(-(t - tb) * 9) * math.sin(TAU * 6 * (t - tb) + 0.6)
    fade = 1 - smooth(0.82, 0.95, t)
    el *= fade; er *= fade
    front = ''
    if t < CATCH:
        if t >= fly0:   # spinning through the air, leaves trailing
            w = smooth(0.75, 1.0, u)
            spin = 360 * (1 - out_cubic(clamp(u / 0.8)))
            front += mini_carrot(cx, cy, (aim + spin) * (1 - w) + HOLD_ROT * w, wig=12 * math.sin(TAU * 6 * t))
    else:   # held in the mouth, sideways, eaten in two bites; the leaves flick off after the second
        eaten = sum(22.0 for tb in CHOMPS if t >= tb + 0.03)
        if eaten < CARROT_L - 1:
            push = sum(2.5 * tri(t, tb, 0.05) for tb in CHOMPS)
            front += mini_carrot(HOLD_X + push, HOLD_Y + D, HOLD_ROT, eaten, wig=4 * math.sin(TAU * 4 * t))
        lt = (t - (CHOMPS[-1] + 0.03)) / 0.24
        if 0 <= lt <= 1:
            front += f'<g transform="translate({92 - 44 * lt:.2f} {114 - 55 * lt + 95 * lt * lt:.2f}) rotate({190 - 300 * lt:.1f}) scale({MINI})" opacity="{1 - smooth(0.75, 1.0, lt):.2f}">{leaves(0, 0)}</g>'
    for q in FETCH_CRUMBS:
        a = t - q['t0']
        if 0 <= a <= 0.25:
            x = 98 + q['vx'] * a; y = 120 + D + q['vy'] * a + 0.5 * A.G * a * a
            front += (f'<rect x="{-q["w"] / 2:.2f}" y="{-q["w"] / 2:.2f}" width="{q["w"]:.2f}" height="{q["w"]:.2f}" rx="1.1" fill="{q["col"]}" '
                      f'stroke="{INK}" stroke-width="1.8" opacity="{clamp((0.25 - a) / 0.09):.2f}" transform="translate({x:.2f} {y:.2f}) rotate({q["vr"] * a:.1f})"/>')
    st = (t - CATCH) / 0.32
    if 0 < st < 1:
        front += star(160, 72, 8, out_back(st / 0.3, 2.6) if st < 0.3 else (1 if st < 0.6 else 1 - (st - 0.6) / 0.4))
    # paws hop on the catch
    hop = -4 * tri(t, CATCH + 0.03, 0.08)
    pw = paws(dy=(hop, hop))
    land = math.exp(-(t - CATCH) * 14) * math.cos((t - CATCH) * 40) * (1 - smooth(0.7, 0.88, t)) if t >= CATCH else 0
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=squash_tf(1 + 0.02 * land, 1 - 0.035 * land), front=front, bg=bg)

SAD_S = 1.6

def sad_brows(k, wob=0.0):
    """Worried brows, inner ends raised; k fades them in."""
    if k <= 0.01: return ''
    lift = 5 * k
    return (f'<path d="M76 {84 - 0.5 * lift + wob:.2f} Q83 {81 - lift + wob:.2f} 91 {79 - 1.4 * lift + wob:.2f} M109 {79 - 1.4 * lift + wob:.2f} Q117 {81 - lift + wob:.2f} 124 {84 - 0.5 * lift + wob:.2f}" '
            f'fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round" opacity="{k:.2f}"/>')

def sad_mouth(k, wob=0.0):
    """Idle mouth turning into a small wobbly frown."""
    if k < 0.5: return mouth('idle')
    c = 5 * (k - 0.5) * 2
    return f'<path d="M100 110 v4 M93 {119 + wob:.2f} q7 {-c:.2f} 14 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'

def tear(x, y, s, op):
    if op <= 0.01 or s <= 0.01: return ''
    return (f'<path d="M0 -7 C3 -2 5 1 5 3.5 A5 5 0 0 1 -5 3.5 C-5 1 -3 -2 0 -7 Z" fill="{SKY}" stroke="{INK}" stroke-width="2.2" '
            f'opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) scale({s:.3f})"/>')

def sigh(t0, t):
    a = (t - t0) / 0.5
    if not 0 <= a <= 1: return ''
    x = 78 - 26 * a; y = 124 - 22 * a
    return (f'<g opacity="{(1 - a) * smooth(0, 0.15, a):.2f}" transform="translate({x:.2f} {y:.2f}) scale({0.7 + 0.5 * a:.3f})">'
            f'<path d="M-9 2 a5 5 0 0 1 4 -8 a6 6 0 0 1 11 1 a4.5 4.5 0 0 1 2 8 z" fill="{WHITE}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/></g>')

def sc_sad(t, bg=None):                       # 1.6 s one-shot: idle -> watches the photo go -> sad -> sigh -> perks back up to idle
    k = smooth(0.14, 0.34, t) * (1 - smooth(1.12, 1.36, t))          # how sad
    look_k = smooth(0.0, 0.12, t) * (1 - smooth(0.22, 0.40, t))     # glances right, where the kept photo went
    wob = 0.8 * math.sin(TAU * 7 * t) * win(t, 0.36, 1.1, 0.1)       # lip and brow wobble
    glint = 1 + 0.25 * math.sin(TAU * 3 * t) * k
    f = face(eyes('open', big=k > 0.15, blink=tri(t, 1.42, 0.06), look=(4 * look_k, 3.2 * k)),
             sad_brows(k, 0.4 * wob) + sad_mouth(k, wob) + tear(126, 104 + 10 * smooth(0.55, 1.0, t), glint * smooth(0.40, 0.55, t), 1 - smooth(0.92, 1.05, t)),
             blush=(8 + 2.5 * k, 5 + 1.5 * k, 0.7 + 0.25 * k))
    # ears droop and spring back with a wobble; the head sinks a little and tilts
    el = -26 * k + (6 * math.exp(-(t - 1.24) * 7) * math.sin(TAU * 4 * (t - 1.24)) if t >= 1.24 else 0) * (1 - smooth(1.40, 1.55, t))
    er = 20 * k + (-7 * math.exp(-(t - 1.24) * 7) * math.sin(TAU * 4 * (t - 1.24) + 0.5) if t >= 1.24 else 0) * (1 - smooth(1.40, 1.55, t))
    D = 3 * k - 4 * tri(t, 1.30, 0.12)
    R = 5 * k + 2 * look_k
    sink = 2 * k
    pw = paws(dx=(2 * k, -2 * k), dy=(sink, sink))
    front = sigh(0.78, t)
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, front=front, bg=bg)

ANIMS = {  # name: (scene, seconds, loops)
    'idle-loop': (sc_idle, 4.0, True), 'sniffing-loop': (sc_sniffing, 2.0, True), 'hungry-loop': (sc_hungry, 2.0, True),
    'full-loop': (sc_full, 3.0, True), 'asleep-loop': (sc_asleep, 4.0, True),
    'hello': (sc_hello, 2.3, False), 'wake-up': (sc_wake, 2.0, False), 'celebrate': (sc_celebrate, 1.6, False),
    'munch-carrot': (sc_munch, munch_seconds(), False),
    'shred-munch-loop': (sc_shred_munch, 3.5 + munch_seconds(), True),
    'rummaging-loop': (sc_rummage, RUMMAGE_S, True),
    'fetch-catch': (sc_fetch, FETCH_S, False), 'sad-keep': (sc_sad, SAD_S, False),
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
