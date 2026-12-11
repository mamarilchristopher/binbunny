"""Carrot easter egg clips (draft, preview only, 11 December 2026).

Three options for each of three moments, for Chris to pick from:
  beg-*    one-shot burst when a scan finds carrot photos. Starts and ends on idle's first frame,
           so it can play once and drop back into idle-loop. Kept short on purpose (rare and short).
  feast-*  one-shot on Cleared after iOS confirms the carrot snack. Starts on idle's first frame,
           ends on the shared "stuffed" pose S.
  full-*   a short settle (S -> the pose) and a calm loop for Cleared.
Drawn with the same parts as anims.py. Once Chris picks, the chosen scenes move into anims.py.
"""
import math, sys, os, io, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anim as A
from anim import INK, CREAM, PEACH, BLUE, BLUEL, CARROT, WHITE, SKY, TAU, clamp, in_quad, out_cubic, in_back, out_back, ear, BIN, star, SIZE, SC, OX, OY, FPS
from anims import (smooth, win, tri, eyes, mouth, face, paws, compose, squash_tf, carrot, leaves, CARROT_L, sad_brows,
                   tear, sigh, hind_leg, sc_idle)


# ---------- shared parts ----------
def pop(t, t0, dur, hold=0.65):
    """0 -> overshoot to 1 -> hold -> fade, for sparkles."""
    u = (t - t0) / dur
    if u <= 0 or u >= 1: return 0.0
    return out_back(u / 0.3, 2.6) if u < 0.3 else (1.0 if u < hold else 1 - (u - hold) / (1 - hold))

def mouth_x(kind, ph=0.0):
    """Extra mouths: a chewing squiggle and a tiny burp 'o'."""
    L = f'fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"'
    if kind == 'chew':
        a = 3 * math.cos(ph)
        return f'<path d="M100 110 v3 M92 {117 - 0.5 * a:.2f} q4 {-a:.2f} 8 0 q4 {a:.2f} 8 0" {L}/>'
    if kind == 'open_teeth':   # open mouth with the two upper front teeth showing
        ry = 6 * ph
        return (f'<path d="M100 110 v3" {L}/><ellipse cx="100" cy="{113.5 + ry:.2f}" rx="7" ry="{ry:.2f}" fill="{INK}"/>'
                f'<ellipse cx="100" cy="{113.5 + ry * 1.55:.2f}" rx="4" ry="{2.2 * ph:.2f}" fill="{CARROT}"/>'
                f'<rect x="95.8" y="113" width="8.4" height="5.6" rx="1.6" fill="{WHITE}" stroke="{INK}" stroke-width="2.2"/>')
    if kind == 'burp':
        return f'<path d="M100 110 v3" {L}/><ellipse cx="100" cy="118" rx="3.2" ry="3.6" fill="{INK}"/>'

def face_puff(eyes_svg, mouth_svg, puff=0.0, blush=(8, 5, 0.7), nose=1.0):
    """The face with stuffed cheeks bulging out at the sides. puff 0 is the normal face."""
    if puff <= 0.01: return face(eyes_svg, mouth_svg, blush, nose)
    off = 34 + 7 * puff; rx = 8 + 10 * puff; ry = 7 + 8.5 * puff; cy = 117
    shapes = [('ellipse', 100, 104, 46, 38), ('ellipse', 100 - off, cy, rx, ry), ('ellipse', 100 + off, cy, rx, ry)]
    outline = ''.join(f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="{a:.2f}" ry="{b:.2f}" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>' for _, x, y, a, b in shapes)
    fill = ''.join(f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="{a:.2f}" ry="{b:.2f}" fill="{CREAM}"/>' for _, x, y, a, b in shapes)
    brx, bry, op = blush
    bx = 30 + 9 * puff
    bl = (f'<ellipse cx="{100 - bx:.2f}" cy="{113 + 2 * puff:.2f}" rx="{brx:.2f}" ry="{bry:.2f}" fill="{PEACH}" opacity="{op}"/>'
          f'<ellipse cx="{100 + bx:.2f}" cy="{113 + 2 * puff:.2f}" rx="{brx:.2f}" ry="{bry:.2f}" fill="{PEACH}" opacity="{op}"/>')
    nose_svg = f'<path d="M95 104 h10 l-5 6 z" fill="{CARROT}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round" transform="translate(100 106) scale({nose:.3f}) translate(-100 -106)"/>'
    return outline + fill + bl + eyes_svg + nose_svg + mouth_svg

def carrot_eye(cx, cy, s, rot=0.0):
    """A little carrot in place of an eye, like heart eyes. Tip down, Ink leaves up."""
    if s <= 0.02: return ''
    lv = ''.join(f'<ellipse cx="0" cy="-11" rx="2.2" ry="4.8" fill="{INK}" transform="rotate({a} 0 -6.5)"/>' for a in (-38, 0, 38))
    body = (f'<path d="M-6.8 -5.5 Q0 -9 6.8 -5.5 L1.5 9.5 Q0 11.8 -1.5 9.5 Z" fill="{CARROT}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
            f'<path d="M-4.2 -0.5 l2.6 1.1 M3.6 3.8 l-2.2 0.9" fill="none" stroke="{INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>'
            f'<circle cx="-2.6" cy="-3.2" r="1.5" fill="{WHITE}"/>')
    return f'<g transform="translate({cx:.2f} {cy:.2f}) rotate({rot:.2f}) scale({s:.3f})">{lv}{body}</g>'

def paw(x, y, rot=0.0, s=1.0):
    if s <= 0.02: return ''
    return (f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="12" ry="8.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5" '
            f'transform="translate({x:.2f} {y:.2f}) rotate({rot:.2f}) scale({s:.3f}) translate({-x:.2f} {-y:.2f})"/>')

def puff_cloud(x, y, a, s=1.0):
    """A small puff (burp or sigh) that rises and fades; a runs 0..1."""
    if not 0 <= a <= 1: return ''
    return (f'<g opacity="{(1 - a) * smooth(0, 0.15, a):.2f}" transform="translate({x:.2f} {y - 20 * a:.2f}) scale({(0.6 + 0.6 * a) * s:.3f})">'
            f'<path d="M-9 2 a5 5 0 0 1 4 -8 a6 6 0 0 1 11 1 a4.5 4.5 0 0 1 2 8 z" fill="{WHITE}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/></g>')

def crumbs(t, list_, ox, oy, life=0.45, gy=A.G):
    o = ''
    for q in list_:
        a = t - q['t0']
        if 0 <= a <= life:
            x = ox + q['vx'] * a; y = oy + q['vy'] * a + 0.5 * gy * a * a
            o += (f'<rect x="{-q["w"] / 2:.2f}" y="{-q["w"] / 2:.2f}" width="{q["w"]:.2f}" height="{q["w"]:.2f}" rx="1.2" fill="{q["col"]}" '
                  f'stroke="{INK}" stroke-width="2" opacity="{clamp((life - a) / 0.15):.2f}" transform="translate({x:.2f} {y:.2f}) rotate({q["vr"] * a:.1f})"/>')
    return o

def make_crumbs(seed, times, k=4, spread=120, vy=(-190, -90)):
    r = random.Random(seed)
    return [dict(t0=tb + 0.015 * j, vx=r.uniform(-spread, spread), vy=r.uniform(*vy), vr=r.uniform(-500, 500),
                 col=r.choice([CARROT, CARROT, PEACH]), w=r.uniform(3.8, 5.8)) for tb in times for j in range(k)]

def svg_wrap(inner, bg=None):
    bgrect = f'<rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" width="{SIZE}" height="{SIZE}">{bgrect}'
            f'<defs><clipPath id="above"><path d="M-80 -140 H280 V127 H158 V136 H42 V127 H-80 Z"/></clipPath></defs>'
            f'<g transform="scale({SC}) translate({OX} {OY})">{inner}</g></svg>')

def bunch(x, y, rot=0.0, n=4, band=True):
    """A bunch of carrots tied with a Bin blue band: tips at (x, y) pointing down, leaves up."""
    o = ''
    for i in range(n):
        a = (i - (n - 1) / 2) * 11
        o += f'<g transform="rotate({a:.1f} 0 -26)">{carrot(0, 0, rot=-90)}</g>'
    if band:
        o += f'<rect x="-11" y="-42" width="22" height="7" rx="3" fill="{BLUEL}" stroke="{INK}" stroke-width="2.6"/>'
    return f'<g transform="translate({x:.2f} {y:.2f}) rotate({rot:.1f}) scale(0.8)">{o}</g>'


# the stuffed pose every feast ends on, and every full clip starts from
S_BLUSH = (10, 6.5, 0.9)
S_MOUTH = mouth('idle')                       # the logo's smile with its upper front teeth
def sc_S(t=0.0, bg=None):
    return compose(face(eyes('happy'), S_MOUTH, blush=S_BLUSH), bg=bg)

def idle0(bg=None): return sc_idle(0.0, bg)


# ======================================================================================
# BEGGING: one-shot bursts, idle -> idle
# ======================================================================================

# --- Beg A: "Pretty please" (1.8 s). Paws clasped under the chin, three quick hops, puppy-dog eyes, a head tilt.
BEG_A_S = 1.8
def sc_beg_please(t, bg=None):
    if t >= 1.72: return idle0(bg)
    on = smooth(0.04, 0.20, t) * (1 - smooth(1.40, 1.64, t))
    clasp = smooth(0.08, 0.26, t) * (1 - smooth(1.36, 1.62, t))
    hop = abs(math.sin(math.pi * (t - 0.24) / 0.30)) if 0.24 <= t < 1.14 else 0.0
    D = -14 * on - 8 * hop
    lands = [0.54, 0.84, 1.14]
    land = sum(math.exp(-(t - tl) * 14) * math.cos((t - tl) * 40) for tl in lands if t >= tl) * (1 - smooth(1.30, 1.46, t))
    R = 8 * win(t, 1.10, 1.58, 0.12)
    q = math.sin(TAU * 11 * t) * on
    el = 5 * on + 3 * q + (5 * math.exp(-(t - 1.5) * 8) * math.sin(TAU * 4 * (t - 1.5)) * (1 - smooth(1.6, 1.7, t)) if t >= 1.5 else 0)
    er = -8 * on - 3 * q
    shimmer = 1 + 0.3 * math.sin(TAU * 4 * t) * on
    big = on > 0.3
    ey = eyes('open', big=big, blink=tri(t, 1.58, 0.05), look=(0, -1.5 * on))
    if big:
        for cx in (84, 116):
            ey += f'<circle cx="{cx - 2.2:.2f}" cy="{99.5 - 1.5 * on:.2f}" r="{1.6 * shimmer:.2f}" fill="{WHITE}"/>'
    mo = mouth_x('open_teeth', 0.55 + 0.15 * math.sin(TAU * 5 * t)) if big else mouth('idle')
    f = face(ey + sad_brows(on), mo, blush=(8 + 2 * on, 5 + 1.2 * on, 0.7 + 0.15 * on))
    # paws: from the rim to clasped under the chin, rubbing together
    rub = 1.6 * math.sin(TAU * 9 * t) * on
    y_c = 131 + 0.45 * D
    pl = (72 + (90.5 - 72) * clasp + rub, 128 + (y_c - 128) * clasp)
    pr = (128 + (109.5 - 128) * clasp - rub, 128 + (y_c - 128) * clasp)
    pw = paw(*pl, rot=22 * clasp) + paw(*pr, rot=-22 * clasp)
    front = star(34, 58, 9, pop(t, 0.30, 0.5)) + star(170, 72, 7, pop(t, 0.62, 0.45)) + star(26, 104, 6, pop(t, 0.94, 0.45))
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=squash_tf(1 + 0.03 * land, 1 - 0.05 * land), front=front, bg=bg)

# --- Beg B: "Carrot eyes" (1.6 s). Eyes turn into thumping carrots, drool, paws drum the rim.
BEG_B_S = 1.6
def sc_beg_eyes(t, bg=None):
    if t >= 1.52: return idle0(bg)
    on = smooth(0.04, 0.16, t) * (1 - smooth(1.20, 1.40, t))
    # eyes: big -> squash shut -> carrots pop in, thump like hearts -> carrots shrink -> eyes back
    ce_in = out_back(clamp((t - 0.16) / 0.14), 2.4) if t >= 0.16 else 0
    ce_out = 1 - in_quad(clamp((t - 1.10) / 0.10))
    ce = ce_in * ce_out
    thump = 1 + 0.24 * sum(tri(t, tb, 0.07) for tb in (0.42, 0.58, 0.82, 0.98))
    if 0.16 <= t < 1.20:
        ey = carrot_eye(84, 96, ce * thump * 1.1, -8) + carrot_eye(116, 96, ce * thump * 1.1, 8)
    else:
        bl = 0.0
        if 0.08 <= t < 0.16: bl = smooth(0.08, 0.15, t)
        if 1.20 <= t < 1.30: bl = 1 - smooth(1.20, 1.30, t)
        bl = max(bl, tri(t, 1.40, 0.05))
        ey = eyes('open', big=0.02 < t < 1.34, blink=bl)
    open_ = 0.9 + 0.1 * math.sin(TAU * 6 * t) if 0.14 < t < 1.22 else (0.6 if 1.22 <= t < 1.32 else 0)
    mo = mouth('open', open_=open_) if open_ > 0 else mouth('idle')
    # a drool drop grows at the corner of the mouth, then gets slurped back up
    dr = smooth(0.40, 0.95, t) * (1 - smooth(1.06, 1.16, t))
    drool = tear(108.5, 124 + 5 * dr, 0.75 * dr, 1.0) if dr > 0.05 else ''
    f = face(ey + drool, mo, blush=(8 + 2.5 * on, 5 + 1.5 * on, 0.7 + 0.2 * on))
    D = -5 * on + 2 * abs(math.sin(TAU * 5 * t)) * on
    R = 5 * math.sin(TAU * 2.5 * t) * on
    el = 7 * math.sin(TAU * 6 * t) * on; er = -9 * math.sin(TAU * 6 * t + 0.7) * on
    # paws drum the rim, fast and alternating
    dk = win(t, 0.18, 1.18, 0.08)
    d1 = -6 * max(0, math.sin(TAU * 7 * t)) * dk; d2 = -6 * max(0, math.sin(TAU * 7 * t + math.pi)) * dk
    pw = paws(dy=(d1, d2))
    lines = ''
    if 0.25 < t < 1.12:
        lines = (f'<path d="M52 118 l-8 -6 M50 128 l-10 0" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>' if d1 < -2 else '') + \
                (f'<path d="M148 118 l8 -6 M150 128 l10 0" fill="none" stroke="{INK}" stroke-width="3.2" stroke-linecap="round"/>' if d2 < -2 else '')
    front = lines + star(36, 60, 8, pop(t, 0.40, 0.45)) + star(168, 66, 8, pop(t, 0.80, 0.45))
    shake = 1.4 * math.sin(TAU * 13 * t) * dk
    bin_tf = f'translate({shake:.2f} 0) rotate({1.0 * dk * math.sin(TAU * 7 * t):.2f} 100 195)'
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=bin_tf, front=front, bg=bg)

# --- Beg AB: "Pretty please with carrot eyes" (2.0 s), Chris's combo of A and B. Paws clasp under the
# chin, the eyes pop into carrots, three quick hops with the carrots thumping, a hopeful head tilt with a
# drool drop, then the eyes come back, the drool is slurped up and it settles to idle.
BEG_AB_S = 2.0
def sc_beg_combo(t, bg=None):
    if t >= 1.94: return idle0(bg)
    on = smooth(0.04, 0.20, t) * (1 - smooth(1.58, 1.80, t))
    clasp = smooth(0.06, 0.24, t) * (1 - smooth(1.56, 1.80, t))
    hop = abs(math.sin(math.pi * (t - 0.30) / 0.28)) if 0.30 <= t < 1.14 else 0.0
    D = -14 * on - 8 * hop
    lands = [0.58, 0.86, 1.14]
    land = sum(math.exp(-(t - tl) * 14) * math.cos((t - tl) * 40) for tl in lands if t >= tl) * (1 - smooth(1.30, 1.46, t))
    R = 8 * win(t, 1.14, 1.62, 0.12)
    q = math.sin(TAU * 11 * t) * on
    el = 5 * on + 3 * q + (5 * math.exp(-(t - 1.66) * 8) * math.sin(TAU * 4 * (t - 1.66)) * (1 - smooth(1.78, 1.88, t)) if t >= 1.66 else 0)
    er = -8 * on - 3 * q
    # eyes: big -> squash -> carrots pop in and thump on every landing and twice in the tilt -> eyes back
    ce = (out_back(clamp((t - 0.22) / 0.14), 2.4) if t >= 0.22 else 0) * (1 - in_quad(clamp((t - 1.44) / 0.10)))
    thump = 1 + 0.24 * sum(tri(t, tb, 0.07) for tb in (0.60, 0.88, 1.16, 1.30, 1.42))
    if 0.22 <= t < 1.54:
        ey = carrot_eye(84, 96, ce * thump * 1.1, -8) + carrot_eye(116, 96, ce * thump * 1.1, 8)
    else:
        bl = smooth(0.14, 0.21, t) if 0.14 <= t < 0.22 else 0.0
        if 1.54 <= t < 1.64: bl = 1 - smooth(1.54, 1.64, t)
        bl = max(bl, tri(t, 1.84, 0.05))
        ey = eyes('open', big=0.02 < t < 1.70, blink=bl, look=(0, -1.5 * on))
    mo = mouth_x('open_teeth', 0.6 + 0.15 * math.sin(TAU * 5 * t)) if 0.06 < t < 1.66 else mouth('idle')
    dr = smooth(1.10, 1.40, t) * (1 - smooth(1.46, 1.56, t))
    drool = tear(108.5, 124 + 5 * dr, 0.75 * dr, 1.0) if dr > 0.05 else ''
    brow = on * (1 - smooth(0.14, 0.22, t)) + on * smooth(1.50, 1.60, t)   # pleading brows only around the carrot eyes
    f = face(ey + sad_brows(brow) + drool, mo, blush=(8 + 2.5 * on, 5 + 1.5 * on, 0.7 + 0.2 * on))
    rub = 1.6 * math.sin(TAU * 9 * t) * on
    y_c = 131 + 0.45 * D
    pl = (72 + (90.5 - 72) * clasp + rub, 128 + (y_c - 128) * clasp)
    pr = (128 + (109.5 - 128) * clasp - rub, 128 + (y_c - 128) * clasp)
    pw = paw(*pl, rot=22 * clasp) + paw(*pr, rot=-22 * clasp)
    front = star(34, 58, 9, pop(t, 0.36, 0.45)) + star(170, 70, 8, pop(t, 0.66, 0.45)) + star(26, 104, 6, pop(t, 0.98, 0.42))
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=squash_tf(1 + 0.03 * land, 1 - 0.05 * land), front=front, bg=bg)

# --- Beg C: "Binky" (1.9 s). The real rabbit joy-jump: leaps out, twists and kicks in the air, lands, begs.
BEG_C_S = 1.9
def bunny_out(D, spin, kick, tilt, face_svg, el, er, arm_up):
    """Bin Bunny out of the bin: feet, body, head (clipped above the rim) and the front paws (on top)."""
    sp = f'translate(100 0) scale({spin:.4f} 1) translate(-100 0)'
    feet = ''.join(f'<ellipse cx="{x}" cy="172" rx="10" ry="6.5" fill="{CREAM}" stroke="{INK}" stroke-width="4.5"/>'
                   f'<ellipse cx="{x}" cy="173.5" rx="5" ry="3" fill="{PEACH}"/>' for x in (86, 114))
    lower = f'<g transform="rotate({kick:.2f} 100 140)">{feet}<ellipse cx="100" cy="142" rx="34" ry="32" fill="{CREAM}" stroke="{INK}" stroke-width="5"/></g>'
    head = f'<g transform="rotate({tilt:.2f} 100 130)">{ear(True, el)}{ear(False, er)}{face_svg}</g>'
    body = f'<g transform="translate(0 {D:.2f}) {sp}">{lower}{head}</g>'
    arms = (f'<g transform="translate(0 {D:.2f}) {sp}">'
            f'{paw(72 - 6 * arm_up, 128 - 10 * arm_up, -30 * arm_up)}{paw(128 + 6 * arm_up, 128 - 10 * arm_up, 30 * arm_up)}</g>')
    return body, arms

def sc_beg_binky(t, bg=None):
    if t >= 1.82 or t < 0.02: return idle0(bg)
    u = clamp((t - 0.14) / 0.58)
    if t < 0.14: D = 6 * out_cubic(t / 0.14)
    elif t < 0.72: D = 6 * (1 - u) - 330 * u * (1 - u)
    elif t < 0.92: D = 7 * math.sin(math.pi * (t - 0.72) / 0.20)
    elif t < 1.46: D = -5 * abs(math.sin(math.pi * (t - 0.92) / 0.27))
    else: D = 0.0
    air = 0.14 <= t < 0.72
    spin = math.cos(TAU * smooth(0.22, 0.78, u)) if air else 1.0
    kick = -34 * math.sin(math.pi * smooth(0.15, 0.85, u)) if air else 0.0
    tilt = 14 * math.sin(math.pi * u) if air else 0.0
    arm_up = math.sin(math.pi * u) if air else 0.0
    if t < 0.14:
        f = face(eyes('open', big=True), mouth('o'))
        el, er = -4 * smooth(0, 0.14, t), 5 * smooth(0, 0.14, t)
    elif air:
        f = face(eyes('happy'), mouth('laugh'), blush=(9.5, 6, 0.85))
        flap = math.sin(TAU * 3 * (t - 0.14))
        el, er = -14 * flap, 16 * flap
    elif t < 1.50:
        k = smooth(0.72, 0.82, t) * (1 - smooth(1.36, 1.50, t))
        f = face(eyes('open', big=True, look=(2 * k, -2 * k)) + sad_brows(k), mouth('open', open_=0.5), blush=(9, 5.8, 0.8))
        el = 6 * math.exp(-(t - 0.72) * 7) * math.sin(TAU * 5 * (t - 0.72)) + 4 * k
        er = -7 * math.exp(-(t - 0.72) * 6) * math.sin(TAU * 5 * (t - 0.72) + 0.6) - 7 * k
    else:
        k = smooth(1.50, 1.70, t)
        f = face(eyes('open', blink=tri(t, 1.74, 0.05)), mouth('idle'), blush=(9 - k, 5.8 - 0.8 * k, 0.8 - 0.1 * k))
        el = er = 0.0
    land = math.exp(-(t - 0.72) * 12) * math.cos((t - 0.72) * 36) * (1 - smooth(1.2, 1.4, t)) if t >= 0.72 else 0
    crouch = D / 6 if t < 0.14 else 0
    bin_tf = squash_tf(1 + 0.04 * land + 0.015 * crouch, 1 - 0.07 * land - 0.025 * crouch)
    body, arms = bunny_out(D, spin, kick, tilt, f, el, er, arm_up)
    stars = ''.join(star(x, y, r, pop(t, t0, 0.42)) for x, y, r, t0 in ((24, 40, 9, 0.30), (178, 30, 8, 0.38), (20, 120, 7, 0.74), (182, 116, 7, 0.78)))
    inner = (f'<g transform="{bin_tf}"><g clip-path="url(#above)">{body}</g></g>'
             f'<g transform="{bin_tf}">{BIN}</g>{arms}{stars}')
    return svg_wrap(inner, bg)


# ======================================================================================
# FEAST: one-shots, idle -> S
# ======================================================================================

# --- Feast A: "Carrot rain" (3.1 s). Five carrots rain down, alternating sides; it catches each one
# sideways in its mouth and slurps it in like a noodle, cheeks filling up; chew, gulp, a happy sigh.
RAIN = [(0.24, 138, 1), (0.48, 62, -1), (0.72, 144, 1), (0.94, 56, -1), (1.14, 132, 1)]   # start, x, side it lands on
FALL = 0.26; SLURP = 0.11
def _caught(ts): return ts + FALL + SLURP
RAIN_CRUMBS = make_crumbs(41, [_caught(ts) for ts, _, _ in RAIN], k=4)
FEAST_A_S = 3.1
def sc_feast_rain(t, bg=None):
    if t >= 2.94: return sc_S(bg=bg)
    grow = sum(out_back(clamp((t - _caught(ts)) / 0.12), 2.0) for ts, _, _ in RAIN if t >= _caught(ts))
    chew_on = win(t, 1.52, 2.00, 0.04)
    gulp = smooth(2.00, 2.12, t)
    puff = 0.2 * grow * (1 - gulp) + 0.07 * math.sin(TAU * 7 * t) * chew_on
    hunt = smooth(0.06, 0.20, t) * (1 - smooth(1.46, 1.58, t))
    lean = sum(side * win(t, ts - 0.10, _caught(ts) + 0.02, 0.10) for ts, _, side in RAIN)
    look = (3.2 * lean * hunt, -2.5 * hunt)
    D = (-4 * hunt + sum(2.4 * tri(t, _caught(ts) + 0.03, 0.07) for ts, _, _ in RAIN) + 3.5 * tri(t, 2.08, 0.08)
         + 1.6 * math.sin(TAU * 7 * t) * chew_on)
    R = 5 * lean * hunt
    if t < 0.06:
        f = face(eyes('open', big=t > 0.03), mouth('idle'))
    elif t < 1.50:
        chomp = any(_caught(ts) <= t < _caught(ts) + 0.07 for ts, _, _ in RAIN)
        mo = mouth_x('chew', TAU * 4 * t) if chomp else mouth_x('open_teeth', 1.0)
        f = face_puff(eyes('open', big=True, look=look), mo, puff, blush=(9 + 2 * puff, 6, 0.85))
    elif t < 2.00:
        f = face_puff(eyes('happy'), mouth_x('chew', TAU * 7 * t), puff, blush=(11, 7, 0.9))
    elif t < 2.14:
        f = face_puff(eyes('squeeze'), mouth('small'), puff, blush=(11, 7, 0.9))
    else:
        k = smooth(2.55, 2.85, t)
        f = face(eyes('happy'), mouth('o') if 2.18 <= t < 2.34 else S_MOUTH, blush=(11 - k, 7 - 0.5 * k, 0.9))
    el = 5 * hunt + sum(5 * math.exp(-(t - _caught(ts)) * 9) * math.sin(TAU * 6 * (t - _caught(ts))) for ts, _, _ in RAIN if t >= _caught(ts))
    er = -8 * hunt - sum(6 * math.exp(-(t - _caught(ts)) * 8) * math.sin(TAU * 6 * (t - _caught(ts)) + 0.6) for ts, _, _ in RAIN if t >= _caught(ts))
    if t >= 2.08:
        el += 7 * math.exp(-(t - 2.08) * 6) * math.sin(TAU * 4 * (t - 2.08)); er -= 8 * math.exp(-(t - 2.08) * 6) * math.sin(TAU * 4 * (t - 2.08) + 0.5)
    fade = 1 - smooth(2.62, 2.88, t); el *= fade; er *= fade
    # the carrots: fall tip first, swing round to lie sideways, then slurped in from the side
    my = 117 + D
    front = ''
    for ts, x0, side in RAIN:
        a = t - ts; mx = 100 + side * 5
        if a < 0: continue
        if a < FALL:
            p = a / FALL
            x = x0 + (mx - x0) * smooth(0.35, 1.0, p); y = -100 + (my + 100) * p ** 1.3
            rot = -90 + side * 90 * smooth(0.40, 0.95, p) + 14 * (1 - p) * math.sin(TAU * 2.2 * a + x0)
            front += carrot(x, y, rot=rot, wig=10 * math.sin(TAU * 6 * a))
        elif a < FALL + SLURP:
            e = CARROT_L * (a - FALL) / SLURP
            front += carrot(mx, my, eaten=e, rot=0 if side > 0 else 180, wig=6 * math.sin(TAU * 8 * a))
        elif a < FALL + SLURP + 0.40:
            lt = (a - FALL - SLURP) / 0.40
            front += (f'<g opacity="{1 - smooth(0.7, 1.0, lt):.2f}" transform="translate({mx + side * (6 + 60 * lt):.2f} {my - 4 - 50 * lt + 120 * lt * lt:.2f}) '
                      f'rotate({side * 300 * lt + (0 if side > 0 else 180):.1f})">{leaves(0, 0)}</g>')
    front += crumbs(t, RAIN_CRUMBS, 100, my)
    front += star(166, 66, 9, pop(t, 2.16, 0.42)) + star(34, 72, 7, pop(t, 2.24, 0.40))
    front += puff_cloud(72, 116, (t - 2.22) / 0.55)
    pw = paws(dy=(-4 * hunt, -4 * hunt))
    bump = sum(math.exp(-(t - _caught(ts)) * 14) * math.cos((t - _caught(ts)) * 40) for ts, _, _ in RAIN if t >= _caught(ts)) * (1 - smooth(1.6, 1.8, t))
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=squash_tf(1 + 0.02 * bump, 1 - 0.035 * bump), front=front, bg=bg)

# --- Feast B: "Typewriter" (3.3 s). Three carrots drop into the bin. It grabs one at a time and eats it
# end to end like corn on the cob, the head snapping back at the end of each ("ding"), faster each time.
TW_BIN = [(134, -6), (145, 4), (156, 12)]                                  # carrots standing in the bin: x, tilt
TW = [(0.60, 0.76, 1.16), (1.22, 1.36, 1.68), (1.74, 1.86, 2.12)]          # grab, start eating, done
TW_CRUMBS = make_crumbs(53, [a + 0.05 * j for _, a, b in TW for j in range(int((b - a) / 0.05))], k=2, spread=110, vy=(-90, -20))
TW_MX = 106.0
FEAST_B_S = 3.3
def _tw_carrot(i, t, D):
    """Where carrot i is: (tip x, tip y, rotation, eaten, in front of the bin?) or None."""
    bx, tilt = TW_BIN[i]; g, a, b = TW[i]
    my = 117 + D
    if t < 0.16 + 0.04 * i: return None
    if t < g:
        p = clamp((t - 0.16 - 0.04 * i) / 0.30)
        y = -90 + (160 + 90) * in_quad(p)
        if t >= 0.46: y = 160 + 4 * math.exp(-(t - 0.46) * 12) * math.sin((t - 0.46) * 30)
        return bx, y, -90 + tilt, 0.0, False
    if t < a:
        p = (t - g) / (a - g)
        x = bx + (TW_MX - bx) * smooth(0.2, 1.0, p); y = 160 + (my - 160) * out_cubic(p)
        return x, y, (-90 + tilt) * (1 - smooth(0.25, 1.0, p)), 0.0, p > 0.4
    if t < b:
        p = (t - a) / (b - a)
        e = clamp(CARROT_L * (p + 0.03 * math.sin(TAU * 10 * (t - a))), 0, CARROT_L) if p < 0.95 else CARROT_L * p
        return TW_MX, my, 0.0, e, True
    return None

def sc_feast_type(t, bg=None):
    if t >= 3.14: return sc_S(bg=bg)
    look_up = smooth(0.06, 0.16, t) * (1 - smooth(0.34, 0.44, t))
    look_bin = smooth(0.38, 0.50, t) * (1 - smooth(0.62, 0.74, t))
    eating = next((i for i, (g, a, b) in enumerate(TW) if a <= t < b), None)
    dings = [b for g, a, b in TW]
    chew_on = win(t, 2.14, 2.54, 0.04)
    R = sum(-7 * math.exp(-(t - d) * 10) * math.sin(TAU * 3 * (t - d)) for d in dings if t >= d) * (1 - smooth(2.5, 2.7, t))
    R += (1.2 * math.sin(TAU * 10 * t) if eating is not None else 0) + 4 * look_bin
    D = (-3 * look_up + (1.0 * math.sin(TAU * 10 * t) if eating is not None else 0) + 3.5 * tri(t, 2.60, 0.08)
         + 1.5 * math.sin(TAU * 7 * t) * chew_on)
    done = sum(1.0 if t >= b else ((t - a) / (b - a) if t >= a else 0.0) for g, a, b in TW)
    gulp = smooth(2.54, 2.64, t)
    puff = 0.34 * done * (1 - gulp) + 0.07 * math.sin(TAU * 7 * t) * chew_on
    if t < 0.06: f = face(eyes('open'), mouth('idle'))
    elif t < 0.38: f = face(eyes('open', big=True, look=(1.5 * look_up, -3 * look_up)), mouth('o'))
    elif t < 0.60: f = face(eyes('open', big=True, look=(3.2 * look_bin, 2.5 * look_bin)), mouth_x('open_teeth', 0.7))
    elif t < 2.14:
        if eating is not None: f = face_puff(eyes('happy'), mouth_x('chew', TAU * 10 * t), puff, blush=(10, 6.5, 0.9))
        else: f = face_puff(eyes('open', big=True, look=(3, 2)), mouth_x('open_teeth', 0.8), puff, blush=(10, 6.5, 0.9))
    elif t < 2.54: f = face_puff(eyes('happy'), mouth_x('chew', TAU * 7 * t), puff, blush=(11, 7, 0.9))
    elif t < 2.66: f = face_puff(eyes('squeeze'), mouth('small'), puff, blush=(11, 7, 0.9))
    else:
        k = smooth(2.80, 3.08, t)
        f = face(eyes('happy'), mouth('o') if t < 2.76 else S_MOUTH, blush=(11 - k, 7 - 0.5 * k, 0.9))
    el = 5 * look_up + sum(6 * math.exp(-(t - d) * 8) * math.sin(TAU * 5 * (t - d)) for d in dings if t >= d)
    er = -8 * look_up - 6 * look_bin - sum(7 * math.exp(-(t - d) * 8) * math.sin(TAU * 5 * (t - d) + 0.6) for d in dings if t >= d)
    if t >= 2.60: el += 6 * math.exp(-(t - 2.60) * 7) * math.sin(TAU * 4 * (t - 2.60)); er -= 7 * math.exp(-(t - 2.60) * 7) * math.sin(TAU * 4 * (t - 2.60))
    fade = 1 - smooth(2.86, 3.10, t); el *= fade; er *= fade
    inside = ''; held = ''
    for i in range(3):
        c = _tw_carrot(i, t, D)
        if not c: continue
        x, y, rot, e, fr = c
        svg = carrot(x, y, eaten=e, rot=rot, wig=4 * math.sin(TAU * 4 * t + i))
        if fr: held += svg
        else: inside += svg
    # leaves of each finished carrot get flicked back into the bin
    for g, a, b in TW:
        lt = (t - b) / 0.36
        if 0 <= lt <= 1:
            inside += f'<g transform="translate({TW_MX + 2 + 44 * lt:.2f} {117 + D - 4 - 70 * lt + 150 * lt * lt:.2f}) rotate({-20 + 300 * lt:.1f})">{leaves(0, 0)}</g>'
    # paws: rest on the rim, reach into the bin for each carrot, hold it while it's eaten
    lp, rp = (72.0, 128.0), (128.0, 128.0)
    for i, (g, a, b) in enumerate(TW):
        if g - 0.06 <= t < b + 0.10:
            c = _tw_carrot(i, t, D) or (TW_MX, 117 + D, 0.0, CARROT_L, True)
            x, y, rot, e, _ = c
            L = CARROT_L - e
            cr, sr = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            hl = (x + 0.30 * L * cr + 2, y + 0.30 * L * sr + 9); hr = (x + 0.85 * L * cr + 1, y + 0.85 * L * sr + 8)
            if rot < -45: hl = (x - 14, 126.0)
            w = smooth(g - 0.06, g + 0.06, t) * (1 - smooth(b, b + 0.10, t))
            lp = (lp[0] + (hl[0] - lp[0]) * w * (1 if rot > -45 else 0), lp[1] + (hl[1] - lp[1]) * w * (1 if rot > -45 else 0))
            rp = (rp[0] + (hr[0] - rp[0]) * w, rp[1] + (hr[1] - rp[1]) * w)
    pw = held + paw(*lp) + paw(*rp)
    land = math.exp(-(t - 0.46) * 12) * math.cos((t - 0.46) * 36) * (1 - smooth(0.7, 0.8, t)) if t >= 0.46 else 0
    front = crumbs(t, TW_CRUMBS, TW_MX - 3, 118 + D, life=0.35)
    front += ''.join(star(52, 98, 8, pop(t, d, 0.30)) for d in dings[:-1])
    front += star(166, 64, 9, pop(t, 2.62, 0.40)) + star(36, 74, 7, pop(t, 2.68, 0.38))
    front += puff_cloud(72, 116, (t - 2.66) / 0.45)
    return compose(f, D=D, R=R, ear_l=el, ear_r=er, paw=pw, bin_tf=squash_tf(1 + 0.025 * land, 1 - 0.04 * land), front=front, bg=bg, inside=inside)

# --- Feast C: "Bin dive" (3.5 s). A tied bunch drops past it into the bin; it dives in after it; the bin
# goes wild with carrot bits flying; it pops up with stuffed cheeks and a leaf stuck on its head; chew, gulp.
def compose_bh(face_svg, D=0.0, R=0.0, ear_l=0.0, ear_r=0.0, paw=None, bin_tf='', front='', bg=None, behind='', inside=''):
    """compose(), with an extra layer behind the head (still inside the bin's opening)."""
    sq = 1 - 0.22 * clamp(D / 60)
    head = f'<g transform="translate(0 {D:.2f}) rotate({R:.2f} 100 130) translate(100 0) scale({sq:.3f} 1) translate(-100 0)">{ear(True, ear_l)}{ear(False, ear_r)}{face_svg}</g>'
    tf = f' transform="{bin_tf}"' if bin_tf else ''
    return svg_wrap(f'<g{tf}><g clip-path="url(#above)">{behind}{head}{inside}</g></g><g{tf}>{BIN}{paws() if paw is None else paw}</g>{front}', bg)

_rd = random.Random(61)
DIVE_PARTS = []
for i in range(34):
    t0 = 0.94 + (1.84 - 0.94) * i / 33 + _rd.uniform(-0.02, 0.02)
    DIVE_PARTS.append(dict(t0=t0, x0=_rd.uniform(66, 134), vx=_rd.uniform(-110, 110), vy=_rd.uniform(-360, -220),
                           life=_rd.uniform(0.8, 1.1), rot0=_rd.uniform(0, 360), vr=_rd.uniform(-500, 500),
                           kind='leaf' if _rd.random() < 0.14 else 'chunk', col=_rd.choice([CARROT, CARROT, CARROT, PEACH]), w=_rd.uniform(5.5, 8.0)))
FEAST_C_S = 3.5
def sc_feast_dive(t, bg=None):
    if t >= 3.32: return sc_S(bg=bg)
    e = win(t, 0.90, 1.96, 0.10)
    if t < 0.10: D = 0.0
    elif t < 0.30: D = -6 * out_cubic((t - 0.10) / 0.20)
    elif t < 0.56: D = -6 + 4 * smooth(0.30, 0.56, t)
    elif t < 0.66: D = -2 - 5 * out_cubic((t - 0.56) / 0.10)
    elif t < 0.88: D = -7 + 99 * in_back((t - 0.66) / 0.22)
    elif t < 1.96: D = 92.0
    elif t < 2.34: D = 92 - 92 * out_back((t - 1.96) / 0.38)
    else: D = 1.8 * math.sin(TAU * 7 * t) * win(t, 2.40, 2.80, 0.04) + 3.5 * tri(t, 2.88, 0.08)
    R = 5 * e * math.sin(TAU * 8 * t) + 4 * win(t, 0.30, 0.62, 0.08) + (3 * math.sin(TAU * 2 * (t - 2.34)) * (1 - clamp((t - 2.34) / 0.5)) if 2.34 <= t < 2.84 else 0)
    gulp = smooth(2.82, 2.92, t)
    puff = 1.15 * smooth(1.90, 1.96, t) * (1 - gulp) + 0.08 * math.sin(TAU * 7 * t) * win(t, 2.40, 2.80, 0.04)
    look = (3.0 * smooth(0.10, 0.24, t), -3 * smooth(0.10, 0.24, t) + 6 * smooth(0.30, 0.52, t))
    if t < 0.08: f = face(eyes('open'), mouth('idle'))
    elif t < 0.66: f = face(eyes('open', big=True, look=look), mouth('o') if t < 0.40 else mouth_x('open_teeth', 1.0))
    elif t < 1.96: f = face(eyes('squeeze'), mouth('laugh'))
    elif t < 2.34: f = face_puff(eyes('squeeze'), mouth_x('chew', 0), puff, blush=(11, 7, 0.9))
    elif t < 2.82: f = face_puff(eyes('happy'), mouth_x('chew', TAU * 7 * t), puff, blush=(11, 7, 0.9))
    elif t < 2.94: f = face_puff(eyes('squeeze'), mouth('small'), puff, blush=(11, 7, 0.9))
    else:
        k = smooth(3.02, 3.28, t)
        f = face(eyes('happy'), mouth('o') if t < 3.06 else S_MOUTH, blush=(11 - k, 7 - 0.5 * k, 0.9))
    el = 4 * win(t, 0.08, 0.60, 0.06) + 9 * e * math.sin(TAU * 9 * t)
    er = -7 * win(t, 0.08, 0.60, 0.06) + 9 * e * math.sin(TAU * 9 * t + 1.3)
    if t >= 2.34: el += 8 * math.exp(-(t - 2.34) * 5) * math.sin(TAU * 5 * (t - 2.34)); er -= 9 * math.exp(-(t - 2.34) * 5) * math.sin(TAU * 5 * (t - 2.34) + 0.4)
    if t >= 2.88: el += 5 * math.exp(-(t - 2.88) * 7) * math.sin(TAU * 4 * (t - 2.88))
    fade = 1 - smooth(3.04, 3.28, t); el *= fade; er *= fade
    # the bunch drops past it on the right, behind its head, into the bin
    behind = ''
    p = (t - 0.14) / 0.36
    if 0 <= p <= 1:
        behind = bunch(150, -70 + 270 * in_quad(p), rot=10 * math.sin(TAU * 1.2 * p))
    # a leaf tuft stuck on its head after the dive, knocked off by the gulp
    head_leaf = ''
    if 1.96 <= t < 2.90:
        head_leaf = f'<g transform="translate(0 {D:.2f}) rotate({R:.2f} 100 130)"><g transform="translate(104 66) rotate({-96 + 6 * math.sin(TAU * 3 * t):.1f})">{leaves(0, 0)}</g></g>'
    lt = (t - 2.90) / 0.40
    if 0 <= lt <= 1:
        head_leaf = f'<g opacity="{1 - smooth(0.7, 0.95, lt):.2f}" transform="translate({104 + 30 * lt:.2f} {66 - 50 * lt + 140 * lt * lt:.2f}) rotate({-96 + 280 * lt:.1f})">{leaves(0, 0)}</g>'
    back, fr = [], []
    for q in DIVE_PARTS:
        a = t - q['t0']
        if a < 0 or a > q['life']: continue
        x = q['x0'] + q['vx'] * a; y = 132 + q['vy'] * a + 0.5 * A.G * a * a
        op = clamp((q['life'] - a) / 0.25)
        tf = f'translate({x:.2f} {y:.2f}) rotate({q["rot0"] + q["vr"] * a:.1f})'
        if q['kind'] == 'leaf':
            el_ = f'<g opacity="{op:.2f}" transform="{tf} scale(0.9)">{leaves(0, 0)}</g>'
        else:
            el_ = f'<rect x="{-q["w"] / 2:.2f}" y="{-q["w"] / 2:.2f}" width="{q["w"]:.2f}" height="{q["w"] * 0.8:.2f}" rx="1.6" fill="{q["col"]}" stroke="{INK}" stroke-width="2.2" opacity="{op:.2f}" transform="{tf}"/>'
        (back if a < 0.12 else fr).append(el_)
    lines = ''
    if e > 0.35:
        set_a = int(t * 12) % 2 == 0
        d = 'M30 150 l-11 -3 M170 152 l11 -3 M27 168 l-10 2' if set_a else 'M28 156 l-11 1 M172 146 l10 -4 M173 166 l11 3'
        lines = f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
    if t < 0.76: ps = 1.0
    elif t < 0.84: ps = 1 - in_quad((t - 0.76) / 0.08)
    elif t < 2.10: ps = 0.0
    elif t < 2.30: ps = out_back((t - 2.10) / 0.20, 2.4)
    else: ps = 1.0
    land = math.exp(-(t - 0.46) * 12) * math.cos((t - 0.46) * 38) * (1 - smooth(0.66, 0.76, t)) if t >= 0.46 else 0
    land += math.exp(-(t - 0.86) * 12) * math.cos((t - 0.86) * 38) * (1 - smooth(1.0, 1.1, t)) if t >= 0.86 else 0
    bin_tf = (f'translate({2.6 * e * math.sin(TAU * 11 * t):.2f} 0) rotate({1.8 * e * math.sin(TAU * 7.5 * t + 1):.2f} 100 195) '
              + squash_tf(1 - 0.02 * e * math.sin(TAU * 5.5 * t) + 0.03 * land, 1 + 0.04 * e * math.sin(TAU * 5.5 * t) - 0.05 * land))
    stars = star(36, 58, 10, pop(t, 2.94, 0.34)) + star(170, 84, 7, pop(t, 3.00, 0.28))
    front = ''.join(back) + lines + ''.join(fr) + head_leaf + stars + puff_cloud(72, 116, (t - 2.94) / 0.36)
    return compose_bh(f, D=D, R=R, ear_l=el, ear_r=er, paw=paws(s=(ps, ps)), bin_tf=bin_tf, front=front, bg=bg, behind=behind)


# ======================================================================================
# FULL: settle (S -> pose) + a calm loop
# ======================================================================================
S_FACE = lambda: face(eyes('happy'), S_MOUTH, blush=S_BLUSH)

# --- Full A: "Lounging belly up". Kicks back in the bin like a bathtub: head propped on the rim, paws
# behind its head, round belly up, feet up on the far rim. Belly rises and falls, toes wiggle, a little burp.
def _head_pt(px, py, hx, hy, hr):
    c, s = math.cos(math.radians(hr)), math.sin(math.radians(hr))
    return (100 + (px - 100) * c - (py - 104) * s + hx - 100, 104 + (px - 100) * s + (py - 104) * c + hy - 104)

def lounge(k, face_svg, breath=0.0, feet=(0.0, 0.0), ears=(0.0, 0.0), bounce=0.0, lean=0.0):
    hx, hy, hr = 100 + (62 - 100) * k, 104 + (92 - 104) * k + bounce, -16 * k + lean
    # paws: one drapes over the near rim, the other rests on the belly
    pk = smooth(0.0, 0.8, k)
    by_ = 176 + (110 - 176) * k + 0.4 * bounce
    spots = [((72, 128), (30, 128 + 0.4 * bounce), -30), ((128, 128), (128, by_ - 25 - 1.2 * breath), 15)]
    paws_front = ''.join(paw(r[0] + (s_[0] - r[0]) * pk, r[1] + (s_[1] - r[1]) * pk, rot * pk) for r, s_, rot in spots)
    behind = ''
    head = (f'<g transform="translate({hx - 100:.2f} {hy - 104:.2f}) rotate({hr:.2f} 100 104)">'
            f'{ear(True, ears[0] - 10 * k)}{ear(False, ears[1] - 4 * k)}{behind}{face_svg}</g>')
    by = 176 + (110 - 176) * k + 0.4 * bounce
    belly = (f'<g transform="translate(120 {by:.2f}) rotate(-6) scale({1 + 0.02 * breath:.4f} {1 + 0.05 * breath:.4f})">'
             f'<ellipse cx="0" cy="0" rx="38" ry="27" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
             f'<path d="M-6 -10 q4 3 8 0" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/></g>')
    fk = out_back(clamp((k - 0.4) / 0.6), 2.0) if k < 1 else 1.0
    legs = ''
    if fk > 0.02:
        legs = f'<g transform="translate(0 {(1 - fk) * 50:.2f})">{hind_leg(146, by - 2, -42 + feet[0])}{hind_leg(152, by + 8, -14 + feet[1])}</g>'
    return f'{legs}{belly}{head}', paws_front

LOUNGE_S = 3.6
def sc_lounge_loop(t, bg=None):
    breath = math.sin(TAU * t / 1.8)
    feet = (8 * math.sin(TAU * t / 1.2), 8 * math.sin(TAU * t / 1.2 + 1.6))
    ears = (3 * math.sin(TAU * t / 3.6), 2.5 * math.sin(TAU * t / 3.6 + 1))
    burp = 1.50 <= t < 1.70
    f = face(eyes('happy'), mouth_x('burp') if burp else S_MOUTH, blush=(10 + 0.5 * breath, 6.5 + 0.3 * breath, 0.9))
    body, pf = lounge(1.0, f, breath=breath, feet=feet, ears=ears, lean=1.5 * math.sin(TAU * t / 3.6))
    mx, my = _head_pt(92, 120, 62, 92, -16)
    front = puff_cloud(mx - 4, my - 6, (t - 1.52) / 0.7, 0.9) + star(186, 40, 7, pop(t, 1.66, 0.45))
    return svg_wrap(f'<g clip-path="url(#above)">{body}</g>{BIN}{pf}{front}', bg)

def sc_lounge_settle(t, bg=None):                # 0.8 s: S -> lounging
    if t >= 0.74: return sc_lounge_loop(0.0, bg)
    if t < 0.14:
        return compose(S_FACE(), R=3 * math.sin(math.pi * t / 0.14), bg=bg)
    k = out_back(clamp((t - 0.14) / 0.42), 1.5)
    land = math.exp(-(t - 0.50) * 12) * math.cos((t - 0.50) * 30) * (1 - smooth(0.62, 0.72, t)) if t >= 0.50 else 0
    kk = smooth(0.30, 0.70, t)
    feet = ((14 * math.exp(-(t - 0.5) * 8) * math.sin(TAU * 4 * (t - 0.5)) * (1 - smooth(0.62, 0.72, t)) if t > 0.5 else 0), 8 * math.sin(1.6) * kk)
    f = face(eyes('happy'), mouth('o') if t < 0.44 else S_MOUTH, blush=S_BLUSH)
    body, pf = lounge(k, f, feet=feet, ears=(0.0, 2.5 * math.sin(1) * kk), bounce=-3 * land)
    return svg_wrap(f'<g transform="{squash_tf(1 + 0.03 * land, 1 - 0.05 * land)}"><g clip-path="url(#above)">{body}</g>{BIN}</g>{pf}'
                    + star(28, 50, 8, pop(t, 0.40, 0.32)), bg)

# --- Full B: "Tummy pat" (Chris's idea). Hops up to sit on the front rim, legs dangling over the bin,
# round full tummy out, and pats it. Feet swing, a contented sway.
def rimsit(face_svg, off=0.0, lean=0.0, swing=(0.0, 0.0), pat=0.0, jig=0.0, ears=(0.0, 0.0), paws_k=1.0):
    """Sitting on the front rim. off moves the whole bunny down (into the bin) for the hop up."""
    head = f'<g transform="translate(0 {-42 + off:.2f}) rotate({lean:.2f} 100 150)">{ear(True, ears[0])}{ear(False, ears[1])}{face_svg}</g>'
    feet = ''.join(f'<g transform="rotate({a:.2f} {x} {136 + off:.2f})"><ellipse cx="{x}" cy="{152 + off:.2f}" rx="10" ry="7" fill="{CREAM}" stroke="{INK}" stroke-width="4.5"/>'
                   f'<ellipse cx="{x}" cy="{154 + off:.2f}" rx="5" ry="3" fill="{PEACH}"/></g>' for x, a in ((86, swing[0]), (114, swing[1])))
    body = (f'<g transform="translate(100 {112 + off:.2f}) scale({1 + 0.02 * jig:.4f} {1 - 0.035 * jig:.4f})">'
            f'<ellipse cx="0" cy="0" rx="35" ry="31" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
            f'<path d="M-4 12 q4 3 8 0" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/></g>')
    rest = [(72, 128), (128, 128)]
    sit = [(80, 118 + off), (116, 104 + off - pat)]
    pw = ''.join(paw(r[0] + (s[0] - r[0]) * paws_k, r[1] + (s[1] - r[1]) * paws_k, rot * paws_k)
                 for r, s, rot in zip(rest, sit, (-35, 25)))
    return feet + body + head, pw

TUMMY_S = 3.0
def sc_tummy_loop(t, bg=None):
    pats = [0.30, 0.58, 1.80, 2.08]
    pat = sum(7 * math.sin(math.pi * clamp((t - p) / 0.20)) for p in pats)
    jig = sum(math.exp(-(t - (p + 0.18)) * 12) * math.cos((t - (p + 0.18)) * 34) for p in pats if t >= p + 0.18) * (1 - smooth(2.6, 2.9, t))
    sway = 2.5 * math.sin(TAU * t / 3.0)
    swing = (10 * math.sin(TAU * t / 1.5), 10 * math.sin(TAU * t / 1.5 + math.pi))
    f = face(eyes('happy'), S_MOUTH, blush=(10.5, 6.8, 0.9))
    body, pw = rimsit(f, lean=-3 + sway, swing=swing, pat=pat, jig=jig, ears=(2 * math.sin(TAU * t / 3), 2 * math.sin(TAU * t / 3 + 1)))
    ticks = ''
    for p in pats:
        a = (t - (p + 0.18)) / 0.18
        if 0 <= a <= 1:
            ticks += f'<path d="M140 100 l9 -4 M142 110 l10 1" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity="{1 - a:.2f}"/>'
    front = ticks + star(30, 30, 7, pop(t, 1.0, 0.5)) + puff_cloud(70, 74, (t - 2.30) / 0.6, 0.8)
    return svg_wrap(f'{BIN}{body}{pw}{front}', bg)

def sc_tummy_settle(t, bg=None):                 # 0.7 s: hops up out of the bin onto the rim
    if t >= 0.66: return sc_tummy_loop(0.0, bg)
    if t < 0.10:
        return compose(S_FACE(), D=4 * out_cubic(t / 0.10), bin_tf=squash_tf(1 + 0.01 * t / 0.1, 1 - 0.02 * t / 0.1), bg=bg)
    u = clamp((t - 0.10) / 0.34)
    off = 46 * (1 - u) - 70 * u * (1 - u) if t < 0.44 else 0.0
    land = math.exp(-(t - 0.44) * 13) * math.cos((t - 0.44) * 32) * (1 - smooth(0.56, 0.64, t)) if t >= 0.44 else 0
    f = face(eyes('happy'), mouth('laugh') if t < 0.44 else S_MOUTH, blush=(10 + 0.5 * smooth(0.44, 0.6, t), 6.5 + 0.3 * smooth(0.44, 0.6, t), 0.9))
    body, pw = rimsit(f, off=off + 3 * land, lean=-3 * smooth(0.3, 0.6, t), jig=land, paws_k=smooth(0.12, 0.42, t),
                      ears=(0.0, 2 * math.sin(1) * smooth(0.3, 0.6, t)))
    clip_body = t < 0.30
    inner = (f'<g clip-path="url(#above)">{body}</g>{BIN}' if clip_body else f'{BIN}{body}') + pw
    return svg_wrap(f'<g transform="{squash_tf(1 + 0.03 * land, 1 - 0.05 * land)}">{inner}</g>' + star(170, 40, 8, pop(t, 0.34, 0.26)), bg)

# --- Full C: "Hiccups". So full it gets the hiccups: content and round-cheeked, then once a loop a
# hiccup jolts it up and a little bubble floats out and pops.
HIC_S = 3.6
HIC = 1.30
def bubble(x, y, s, op=1.0):
    if s <= 0.02: return ''
    return (f'<g opacity="{op:.2f}" transform="translate({x:.2f} {y:.2f}) scale({s:.3f})"><circle r="6.5" fill="{WHITE}" stroke="{INK}" stroke-width="2.4"/>'
            f'<path d="M-3 -2.5 a3.5 3.5 0 0 1 3 -2" fill="none" stroke="{SKY}" stroke-width="2" stroke-linecap="round"/></g>')
def sc_hic_loop(t, bg=None):
    h = t - HIC
    jolt = 0.0
    if 0 <= h < 0.07: jolt = out_cubic(h / 0.07)
    elif h >= 0.07: jolt = math.exp(-(h - 0.07) * 8) * math.cos((h - 0.07) * 18)
    jolt *= 1 - smooth(0.9, 1.2, h) if h >= 0 else 1
    sway = 2.5 * math.sin(TAU * t / 3.6); breath = math.sin(TAU * t / 1.8)
    D = -10 * jolt + 1.0 * breath
    surprised = 0 <= h < 0.34
    puff = 0.45 + 0.05 * breath
    if surprised:
        f = face_puff(eyes('open', big=True, blink=tri(h, 0.26, 0.06)), mouth('o'), puff, blush=(10.5, 6.8, 0.9))
    else:
        f = face_puff(eyes('happy'), S_MOUTH, puff, blush=(10.5, 6.8, 0.9))
    el = 3 * math.sin(TAU * t / 3.6) + (9 * jolt if h >= 0 else 0); er = 2 * math.sin(TAU * t / 3.6 + 1) - (11 * jolt if h >= 0 else 0)
    # the bubble floats up and pops
    front = ''
    bt = (t - (HIC + 0.04)) / 0.80
    if 0 <= bt < 1:
        s = out_back(clamp(bt / 0.15), 2.2) * (1 + 0.25 * smooth(0.85, 1.0, bt))
        front += bubble(108 + 64 * out_cubic(bt) + 3 * math.sin(TAU * 2 * bt), 120 + D - 34 * out_cubic(bt), s * 1.5, 1 - smooth(0.88, 1.0, bt))
    pt = (t - (HIC + 0.84)) / 0.22
    if 0 <= pt <= 1:
        cx, cy = 172, 92
        front += f'<path d="M{cx} {cy - 10 - 4 * pt:.2f} v-4 M{cx + 9 + 3 * pt:.2f} {cy - 4:.2f} h4 M{cx - 9 - 3 * pt:.2f} {cy - 4:.2f} h-4 M{cx + 7:.2f} {cy - 11:.2f} l3 -3 M{cx - 7:.2f} {cy - 11:.2f} l-3 -3" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round" opacity="{1 - pt:.2f}"/>'
    hop = -3 * jolt if h >= 0 else 0
    return compose(f, D=D, R=sway, ear_l=el, ear_r=er, paw=paws(dy=(hop, hop)), front=front, bg=bg)

def sc_hic_settle(t, bg=None):                   # 0.4 s: S -> round content face
    if t >= 0.36: return sc_hic_loop(0.0, bg)
    k = smooth(0.0, 0.34, t)
    f = face_puff(eyes('happy'), S_MOUTH, 0.45 * k, blush=(10 + 0.5 * k, 6.5 + 0.3 * k, 0.9))
    return compose(f, ear_r=2 * math.sin(1) * k, bg=bg)



CLIPS = {  # name: (scene, seconds, loops)
    'beg-a-pretty-please': (sc_beg_please, BEG_A_S, False),
    'beg-b-carrot-eyes': (sc_beg_eyes, BEG_B_S, False),
    'beg-c-binky': (sc_beg_binky, BEG_C_S, False),
    'beg-ab-please-carrot-eyes': (sc_beg_combo, BEG_AB_S, False),
    'feast-a-carrot-rain': (sc_feast_rain, FEAST_A_S, False),
    'feast-b-typewriter': (sc_feast_type, FEAST_B_S, False),
    'feast-c-bin-dive': (sc_feast_dive, FEAST_C_S, False),
    'full-a-lounge-settle': (sc_lounge_settle, 0.8, False),
    'full-a-lounge-loop': (sc_lounge_loop, LOUNGE_S, True),
    'full-b-tummy-pat-settle': (sc_tummy_settle, 0.7, False),
    'full-b-tummy-pat-loop': (sc_tummy_loop, TUMMY_S, True),
    'full-c-hiccups-settle': (sc_hic_settle, 0.4, False),
    'full-c-hiccups-loop': (sc_hic_loop, HIC_S, True),
}
