"""Builds EVA's master asset: assets/characters/eva/eva.glb plus textures. Run: python3 build_eva.py [out_dir]"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from eva_shape import eva
from mhbase import BASE
from meshkit import *
from body import Body
from cloth import *
from hair import *
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/characters/eva'); os.makedirs(OUT, exist_ok=True)
b = eva()
WAIST, CUFF = 1.045, .150; NECK = b.rig()['Neck']['head'][1]
BOT = 1.118
def tank(v):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; w = ss(.005, .045, z); I = np.interp
    xiF = I(y, [1.24, 1.272, 1.282, 1.305, 1.335, 1.40], [-.08, -.01, .028, .052, .068, .076]); xiB = I(y, [1.20, 1.225, 1.24, 1.30, 1.40], [-.08, -.01, .030, .048, .074])
    xaF = I(y, [1.20, 1.235, 1.265, 1.30, 1.34, 1.42], [.170, .150, .120, .104, .098, .100]); xaB = I(y, [1.17, 1.205, 1.235, 1.28, 1.34, 1.42], [.170, .145, .095, .077, .084, .100])
    return np.minimum(np.minimum(y - BOT - .018, (xaF * w + xaB * (1 - w)) - x), np.minimum(x - (xiF * w + xiB * (1 - w)), NECK + .045 - y))
hide = lambda v: ((v[:, 1] < WAIST - .03) & (np.abs(v[:, 0]) < .30) & (v[:, 1] > CUFF + .03) & (np.hypot(v[:, 0] - np.sign(v[:, 0]) * .30, 0) >= 0) & ~((np.abs(v[:, 0]) > .22) & (v[:, 1] > .8))) | (v[:, 1] < .085) | (tank(v) > .006)
B = Body(b, hide); r = B.rig
# extra joints: eyes, hair and earrings (secondary motion)
def joint(n, parent, p): r[n] = dict(head=np.asarray(p, np.float32), tail=np.asarray(p, np.float32), parent=parent); B.names.append(n); B.W = np.c_[B.W, np.zeros(len(B.W), np.float32)]
joint('LeftEye', 'Head', B.eye['l'][0]); joint('RightEye', 'Head', B.eye['r'][0])
EY = B.eye['l'][0][1]; EX = B.eye['l'][0][0]; print('eye', B.eye['l'])
earm = np.asarray(Image.open(BASE + '/masks/mpfb_ears.jpg').convert('L')); H = r['Head']['head']
ev = B.v[B.used]; ear = ev[(ev[:, 0] > .058) & (np.abs(ev[:, 1] - EY + .01) < .05) & (ev[:, 2] < .06)]; print('ear', ear.min(0), ear.max(0))
ez = .018; lob = ear[(ear[:, 0] > ear[:, 0].max() - .013) & (np.abs(ear[:, 2] - ez) < .016)]; lobe = lob[lob[:, 1].argmin()] + [.0, .003, .0]; print('lobe', lobe)
TIE = np.array([0, EY + .098, -.020]); BUN = np.array([0, EY + .112, -.078]); BR = .070
joint('HairBun', 'Head', TIE)
for s, n in ((1, 'Left'), (-1, 'Right')): joint(n + 'Bang', 'Head', [s * .03, EY + .09, .10]); joint(n + 'Strand', 'Head', [s * .07, EY + .04, .06]); joint(n + 'Ear', 'Head', lobe * [s, 1, 1])
names = B.names; g = GLB({n: r[n] for n in names})

# ---------------------------------------------------------------- skin
rnd = np.random.default_rng(8)
def srgb(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def mix(c, col, k): return c + (srgb(col) - c) * np.clip(k, 0, 1)[..., None]
lidU = {s: cKDTree(B.lid_curve(s, True)) for s in 'lr'}; lidL = {s: cKDTree(B.lid_curve(s, False)) for s in 'lr'}
from scipy.ndimage import gaussian_filter, distance_transform_edt
def noise(shape, sg, seed): n = gaussian_filter(np.random.default_rng(seed).normal(0, 1, shape), sg, mode='wrap'); return n / n.std()
def paint(P, N, mask):
    S = P.shape[0]; face =  P[..., 1][mask].min() > 1.38; x, y, z = P[..., 0], P[..., 1] - EY, P[..., 2]; ax = np.abs(x); c = np.ones((S, S, 3)) * srgb('cf9a7a')
    c += (noise((S, S), S / 90, 1)[..., None] * 1.6 + noise((S, S), S / 400, 2)[..., None] * 1.0) * [1, .9, .8]
    g3 = lambda cx, cy, cz, sx, sy, sz: np.exp(-(((ax - cx) / sx) ** 2 + ((y - cy) / sy) ** 2 + ((z - cz) / sz) ** 2))
    for nm in ('Hand', 'ForeArm', 'LeftHandMiddle2'): pass
    hd = r['LeftHandMiddle2']['head']; c = mix(c, 'd98d74', .35 * np.exp(-((ax - hd[0]) ** 2 + (P[..., 1] - hd[1]) ** 2 + (z - hd[2]) ** 2) / .045 ** 2))
    if P[..., 1][mask].max() > 1.45:
        c = mix(c, 'cf5f5a', .44 * g3(.044, -.031, .11, .021, .015, .06)); c = mix(c, 'dd7a6c', .38 * g3(0, -.030, .155, .016, .010, .022)); c = mix(c, 'e0927c', .25 * g3(0, -.075, .135, .02, .012, .03))
        c = mix(c, 'f0c3a6', .30 * g3(0, .045, .14, .035, .022, .05)); c = mix(c, 'c98367', .22 * ss(-.085, -.12, y) * (z > .0)); c = mix(c, 'd9806e', .3 * (ax > .06) * (np.abs(y + .01) < .035) * (z < .055))
        front = z > .05
        for s, sg in (('l', 1), ('r', -1)):
            m = mask & front & (x * sg > .006) & (x * sg < .085) & (np.abs(y) < .045); q = P[m]; du, iu = lidU[s].query(q); dl, il = lidL[s].query(q); e, _ = B.eye[s]; above = ss(-.0035, .0012, q[:, 1] - lidU[s].data[iu][:, 1]); f = iu / 39.; cc = c[m]
            sh = np.exp(-(du / (.0085 + .004 * f)) ** 2) * above; cc = mix(cc, '8a4a3d', .62 * sh * (.55 + .45 * f)); cc = mix(cc, 'b5705c', .4 * np.exp(-((du - .010) / .006) ** 2) * above)
            lo = np.exp(-(dl / .0042) ** 2) * (1 - above); cc = mix(cc, '8a4a3d', .5 * lo * (.3 + .7 * il / 39)); cc = mix(cc, '1d100d', .95 * ss(.0020 + .0022 * f, .0008, du) * (f > .04)); cc = mix(cc, '4a221c', .7 * ss(.0012, .0003, dl))
            oc = lidU[s].data[-1]; u = np.array([sg * .0108, .0052]); L = np.hypot(*u); a = ((q[:, 0] - oc[0]) * u[0] + (q[:, 1] - oc[1]) * u[1]) / L / L; dd = np.abs((q[:, 0] - oc[0]) * u[1] - (q[:, 1] - oc[1]) * u[0]) / L; cc = mix(cc, '1d100d', .95 * ss(.0022, .0010, dd + .0021 * np.clip(a, 0, 2)) * (a > -.25) * (a < 1)); 
            # brow: dense tapered shape broken up by directional hair strokes
            bx = np.array([.0105, .018, .028, .040, .050, .060]); by = np.array([.0172, .0186, .0216, .0258, .0262, .0215]); bt = np.array([.0036, .0052, .0054, .0044, .0029, .0006]); X = q[:, 0] * sg; yy = np.interp(X, bx, by); th = np.interp(X, bx, bt); v = (q[:, 1] - EY - yy) / th
            al = .88 * ss(1.12, .5, np.abs(v)) * ss(.0090, .0135, X) * ss(.0615, .057, X); near = (np.abs(v) < 1.9) & (X > .006) & (X < .066); qx, qy = X[near], q[near, 1] - EY; hr = np.zeros(near.sum()); br = np.random.default_rng(11)
            for k in range(190):   # individual brow hairs: upright at the inner end, sweeping outward along the arch
                hx = br.uniform(.0100, .0590); hv = br.uniform(-1, .75); y0 = np.interp(hx, bx, by) + hv * np.interp(hx, bx, bt) * .95; an = np.interp(hx, [.010, .018, .035, .060], [1.35, .85, .38, -.25]) - .25 * hv + br.normal(0, .08); ln = br.uniform(.0038, .0062) * np.interp(hx, [.01, .03, .06], [.9, 1, .75]); dx, dy = np.cos(an), np.sin(an)
                t_ = (qx - hx) * dx + (qy - y0) * dy; o = np.abs((qx - hx) * dy - (qy - y0) * dx); w_ = .00022 * (1.15 - np.clip(t_ / ln, 0, 1)); hr = np.maximum(hr, ss(1.7, .5, o / w_) * (t_ > 0) * (t_ < ln) * br.uniform(.6, 1))
            al[near] = np.maximum(al[near], hr * .92); cc = mix(cc, '1a0e0a', al * .97); c[m] = cc
        # lips
        if face:
            x0, y0, x1, y1 = .74, .30, 1.0, .74; lm = Image.open(BASE + '/masks/mpfb_lips.jpg').convert('L'); w, h = lm.size; lm = np.asarray(lm.crop((int(x0 * w), int((1 - y1) * h), int(x1 * w), int((1 - y0) * h))).resize((S, S), Image.BICUBIC), float) / 255; lm = gaussian_filter(lm, S / 700)
            c = mix(c, 'a04a48', .75 * lm); md = b.v[b.gverts('helper-upper-teeth')][:, 1].min(); c = mix(c, '7a2c2c', .55 * lm * np.exp(-((P[..., 1] - md - .002) / .0022) ** 2)); c = mix(c, 'dd857c', .30 * lm * np.exp(-((P[..., 1] - md + .007) / .004) ** 2))
            t = cKDTree(P[mask & (z > .06)][::7]); idx = np.argwhere(mask & (z > .06))[::7]
            for k in range(190):   # freckles over cheeks and the bridge of the nose
                u = rnd.uniform(-1, 1); px = np.sign(u) * abs(u) ** .8 * .062; py = EY - .024 + rnd.normal(0, .0095) + .004 * abs(u); cand = np.array([px, py, .15 - .9 * px ** 2 * 8]); d, i = t.query(cand)
                if d > .02: continue
                j0, i0 = idx[i]; R = S / .30 * rnd.uniform(.00020, .00042); w = int(R * 3) + 1; yy, xx = np.ogrid[-w:w + 1, -w:w + 1]; sl = np.s_[max(j0 - w, 0):j0 + w + 1, max(i0 - w, 0):i0 + w + 1]; kk = np.exp(-(xx ** 2 + yy ** 2) / R ** 2)
                if c[sl].shape[:2] == kk.shape: c[sl] = mix(c[sl], 'a35a3f', kk * rnd.uniform(.25, .6))
    c = np.clip(c, 0, 255); i = distance_transform_edt(~mask, return_distances=False, return_indices=True); return c[i[0], i[1]].astype(np.uint8)
FAST = os.environ.get('FAST')   # FAST=1 keeps the existing skin textures and only rebuilds geometry
tx, mor = B.build(g, paint, size=0 if FAST else 3072)
if not FAST: tx['face'].resize((2048, 2048), Image.LANCZOS).save(OUT + '/face.jpg', quality=93); tx['body'].save(OUT + '/body.jpg', quality=90)
B.inner(g, mor); B.eyes(g); B.lashes(g, mor)

# ---------------------------------------------------------------- iris
S = 1024; yy, xx = np.mgrid[0:S, 0:S] / S - .5; rr = np.hypot(xx, yy) * 2.6; an = np.arctan2(yy, xx); RI = .50
fib = np.zeros_like(rr); q = np.random.default_rng(4)
for k in range(60): fib += q.uniform(.4, 1) * np.sin(an * q.integers(20, 130) + q.uniform(0, 6) + 2 * np.sin(rr * q.uniform(4, 16) + q.uniform(0, 6)))
fib /= fib.std(); e = np.ones((S, S, 3)) * srgb('f3ebe6'); e = mix(e, 'd9a79b', .45 * ss(.75, 1.25, rr)); t = rr / RI
ir = np.ones_like(e) * srgb('565b36'); ir = mix(ir, '7c5a2c', ss(.75, .38, t + .04 * fib)); ir = mix(ir, '363f26', ss(.72, .98, t + .03 * fib)); ir = ir * (1 + .17 * fib[..., None]); ir = mix(ir, 'a89450', .22 * ss(.1, -.6, -yy / .25 * -1 - .2) * ss(.45, .75, t)); ir = mix(ir, '1b2112', ss(.86, 1.0, t)); ir = mix(ir, '070504', ss(.43, .385, t))
e = e + (ir - e) * ss(1.03, .97, t)[..., None]; e = e * (1 - .38 * ss(.0, -.28, yy) * ss(1.3, .2, rr))[..., None]; Image.fromarray(np.clip(e, 0, 255).astype(np.uint8)).save(OUT + '/iris.jpg', quality=94)

# ---------------------------------------------------------------- tank top
T_ = shell(B, tank, gap=.0045, relax=14); skin(B, T_); y = T_.v[:, 1]; T_.a['uv'] = np.stack([np.arctan2(T_.v[:, 0], T_.v[:, 2] - .01) * .12 / .0052, y / .0052], 1).astype(np.float32); rest = T_.a.pop('rest')
# wing emblem sits on the fabric as its own decal
f = np.minimum(.021 - np.abs(T_.v[:, 0] - .078), .015 - np.abs(T_.v[:, 1] - 1.262)); f = np.where(T_.v[:, 2] > .05, f, -1); dec = Mesh(T_.v + T_.n() * .0007, T_.t, W=T_.a['W'], uv=np.stack([(T_.v[:, 0] - .057) / .042, (1.277 - T_.v[:, 1]) / .030], 1)).clip(f)
hm = [skin(B, h) for h in hems(B, T_, r=.0030)]; g.add('tank', T_, color=(.9, .88, .88), double=True); g.add('tank_hem', merge(hm), color=(.9, .88, .88)); g.add('logo', dec)
from PIL import ImageDraw
im = Image.new('RGBA', (840, 600), (43, 40, 48, 0)); d = ImageDraw.Draw(im)
for s in (1, -1):
    fx = lambda P: [(420 + s * x, y) for x, y in P]
    for F in ([(18, 250), (120, 200), (390, 60), (350, 190), (150, 300), (40, 330)], [(40, 345), (150, 318), (325, 225), (280, 330), (130, 390), (52, 400)], [(52, 415), (130, 405), (240, 360), (190, 440), (100, 480), (56, 470)]): d.polygon(fx(F), fill=(43, 40, 48, 255))
d.polygon([(420, 210), (446, 300), (420, 540), (394, 300)], fill=(43, 40, 48, 255)); im.resize((420, 300), Image.LANCZOS).save(OUT + '/logo.png')

# ---------------------------------------------------------------- cargo trousers, belt
prof = [(.80, .098, .117, 0, .0), (.70, .099, .116, 0, .0), (.555, .095, .110, 0, 0), (.42, .090, .103, 0, -.005), (.30, .088, .100, 0, -.005), (.235, .078, .090, 0, 0), (.195, .052, .062, 0, .002), (.14, .047, .056, 0, .002)]
TR = Trousers(B, prof, WAIST, CUFF, cuff=.045); m = TR.m; cx, cz = TR.centre(m.v[:, 1]); m.a['uv'] = np.stack([(m.v[:, 0] + m.v[:, 2]) * 9, m.v[:, 1] * 9], 1).astype(np.float32); BLK = (.055, .05, .058); g.add('pants', m, color=BLK, double=True)
pk, sm = [], []; PI = np.pi
for s in (1, -1):
    pk += [TR.patch(s, -.62, .62, .565, .775, .015, puff=.008), TR.patch(s, -.68, .68, .735, .800, .021, puff=.004)]
    pk.append(tube(np.array([[0, 0, 0]]) + 0, .001) if False else TR.patch(s, -.045, .045, .752, .768, .0265, n=(10, 10), rnd=.5))
    sm += [TR.seam(s, [(0, WAIST - .03), (0, .8)]), TR.seam(s, [(0, .56), (0, CUFF + .05)]), TR.seam(s, [(PI - .15, .56), (PI - .1, CUFF + .05)]), TR.seam(s, [(1.15, WAIST - .035), (.95, .975), (.45, .925), (.02, .905)], r=.0016), TR.seam(s, [(1.12, WAIST - .043), (.90, .969), (.43, .918), (.02, .897)]),
           TR.seam(s, [(-1.5, .985), (-.8, .995), (0, 1.0)]), TR.seam(s, [(-1.35, .945), (-.45, .955)], r=.0015)]
    for k in range(3): sm.append(TR.seam(s, [(a, CUFF + .012 + k * .012) for a in np.linspace(0, 2 * PI, 12)], r=.0022, n=60))
fl = np.array([[.0, WAIST - .03], [.0, .90]]); Pz = lambda x, y: np.array([x, y, .0])
def front(x, y):
    q = TR.m.v[(np.abs(TR.m.v[:, 0] - x) < .012) & (np.abs(TR.m.v[:, 1] - y) < .012)]; return np.array([x, y, q[:, 2].max() + .0006])
sm += [tube(spline([front(0, yy) for yy in np.linspace(WAIST - .03, .885, 7)], 40), .0016, 5), tube(spline([front(.026, yy) for yy in np.linspace(WAIST - .03, .945, 5)] + [front(.018, .92), front(.002, .902)], 40), .0011, 5)]
bk = lambda y: np.array([0, y, TR.m.v[(np.abs(TR.m.v[:, 0]) < .01) & (np.abs(TR.m.v[:, 1] - y) < .012)][:, 2].min() - .0006]); sm.append(tube(spline([bk(yy) for yy in np.linspace(WAIST - .03, .87, 8)], 40), .0016, 5))
def W8(m): m = skin(B, m, 'split'); m.a = {k: m.a[k] for k in ('uv', 'W')}; return m
def leg(m):   # details copy the trousers' own weights so they never slide
    _, i = TR.tree.query(m.v); m.a['W'] = TR.m.a['W'][i]; m.a = {k: m.a[k] for k in ('uv', 'W')}; return m
pk = [leg(m) for m in pk]
for m in pk: m.a['uv'] = np.stack([(m.v[:, 0] + m.v[:, 2]) * 9, m.v[:, 1] * 9], 1).astype(np.float32)
g.add('pockets', merge(pk), color=BLK, double=True); g.add('seams', merge([leg(m) for m in sm]), color=(.03, .028, .032))
wb = leg(band(TR, WAIST - .040, WAIST + .002, .004, .001)); g.add('waistband', wb, color=BLK, double=True)
be = leg(band(TR, WAIST - .034, WAIST - .004, .0035, .0055)); g.add('belt', be, color=(.02, .018, .02), double=True)
Fy = WAIST - .019; z0 = be.v[np.abs(be.v[:, 0]) < .01][:, 2].max() + .002; q = [(-.021, -.0165), (.021, -.0165), (.021, .0165), (-.021, .0165)]; Q = resample(np.array([(*p, 0) for p in q + q[:1]]), 41)[:-1]; bu = [tube(Q + [0, Fy, z0], .0026, 6, closed=True), tube(np.array([[-.021, 0, .001], [.0, 0, .003], [.017, 0, .002]]) + [0, Fy, z0], .0017, 6)]
g.add('buckle', merge([leg(m) for m in bu]), color=(.55, .55, .58)); lo = []
R, dr = TR.ring(Fy, .010, 120)
for k in (22, 38, 62 - 0, 82, 98, 118 % 120): p, dd = R[k], dr[k]; tn = np.cross([0, 1, 0], dd); lo.append(leg(rbox(p, (.0055, .0225, .0022), .6, 3, np.stack([tn, [0, 1, 0], dd], 1))))
g.add('belt_loops', merge(lo), color=BLK)

# ---------------------------------------------------------------- trainers
WH = (.86, .84, .85)
for k, m in shoes(B).items(): g.add(k, m, color={'shoe': WH, 'shoe_panel': (.80, .78, .80), 'shoe_sole': (.9, .88, .88), 'shoe_lace': (.95, .94, .94)}[k], double=True)

# ---------------------------------------------------------------- hair
sk = Skull(B, (0, EY + .018, .035))
def hairline(az):
    a = np.abs(az); h = np.interp(a, [0, .35, .8, 1.15, 1.45, 1.75, 2.1, 2.6, np.pi], [.080, .075, .060, .038, .024, .014, -.022, -.050, -.056]); rad = .098 - .02 * ss(1.6, 2.6, a); return np.stack([np.sin(az) * rad, EY + h, .035 + np.cos(az) * rad], -1)
G = updo(B, sk, TIE, BUN, BR, hairline, .1)
E3 = lambda P: [(x, EY + y, z) for x, y, z in P]
for s, n in ((1, 'Left'), (-1, 'Right')):
    family(G, E3([(.001, .088, .112), (.009, .086, .132), (.027, .058, .140), (.049, .022, .124), (.066, -.016, .094)]), E3([(.003, .106, .080), (.034, .112, .084), (.070, .078, .080), (.088, .030, .062), (.090, -.022, .050)]), 34, .0088, n + 'Bang', s, flat=.34, n=16, wave=.003, tip_len=(.55, 1.12))
    family(G, E3([(.060, .052, .080), (.073, .010, .078), (.074, -.045, .072), (.066, -.105, .066), (.072, -.145, .072)]), E3([(.070, .050, .050), (.084, .005, .050), (.088, -.050, .046), (.078, -.115, .050), (.090, -.160, .052)]), 9, .0030, n + 'Strand', s, lift=.003, flat=.5, n=20, seg=5, wave=.006, jitter=.008, tip_len=(.55, 1.05))
    family(G, E3([(.030, .095, .09), (.07, .085, .075), (.098, .045, .06), (.110, .010, .055), (.105, -.02, .06)]), E3([(.05, .07, .0), (.085, .05, .0), (.108, .01, -.005), (.118, -.03, .0), (.108, -.07, .01)]), 11, .0018, n + 'Strand', s, lift=.008, flat=.6, n=18, seg=5, wave=.008, jitter=.012, tip_len=(.45, 1.1))
    family(G, E3([(.012, .100, .110), (.050, .075, .118), (.076, .030, .098), (.086, -.020, .082), (.082, -.060, .078)]), E3([(.030, .108, .040), (.078, .080, .040), (.100, .030, .035), (.102, -.030, .030), (.094, -.080, .032)]), 26, .0060, n + 'Bang', s, flat=.4, n=18, wave=.006, lift=.007, jitter=.007, tip_len=(.6, 1.1))   # side volume framing the cheeks
    family(G, E3([(.034, -.045, -.05), (.036, -.075, -.045), (.038, -.100, -.03), (.046, -.120, -.03)]), E3([(.008, -.045, -.05), (.010, -.08, -.045), (.007, -.105, -.04), (.014, -.125, -.04)]), 7, .0018, None, s, stick=True, flat=.6, n=12, seg=5, wave=.004, lift=.002)
family(G, E3([(.0, .088, .118), (-.006, .070, .146), (-.005, .045, .149), (.003, .022, .150)]), E3([(.0, .088, .118), (-.003, .070, .146), (-.001, .045, .150), (.006, .026, .150)]), 2, .0013, 'LeftBang', 1, flat=.6, seg=5, lift=.001)
for i in range(46):   # flyaways
    a = G.r.uniform(-2.6, 2.6); p = sk.at(hairline(a) + (TIE - hairline(a)) * G.r.uniform(.2, .9), .012)[0]; d = nrm(p - sk.c); q = nrm(np.cross(d, G.r.normal(0, 1, 3))); L = G.r.uniform(.02, .05); G.lock(np.array([p, p + q * L * .5 + d * L * .25, p + q * L + d * L * .3, p + q * L * 1.5 + d * L * .1]), .0006, d, seg=3, n=8, flat=1)
hm = G.mesh(); g.add('hair', hm, color=(1, 1, 1), double=True)
def capf(v):
    d = nrm(v - sk.c); h = nrm(hairline(np.arctan2(v[:, 0], v[:, 2] - .035)) - sk.c); return (np.arcsin(d[:, 1]) - np.arcsin(h[:, 1])) * .1 - .007
sel = B.v[:, 1] > EY - .1; f = np.full(len(B.v), -1.); f[sel] = capf(B.v[sel]); ok = (np.abs(B.v[:, 0]) < lobe[0] - .004) | (B.v[:, 1] > EY + .03); f[~ok] = -1; cp = Mesh(B.v + B.n * .002, B.tri, W=B.W).clip(f); B.rigid(cp, 'Head'); g.add('scalp', cp, color=(.035, .02, .016))
ax = nrm(BUN - TIE); u = nrm(np.cross(ax, [1, 0, 0])); q = np.linspace(0, 2 * np.pi, 40, endpoint=False); g.add('hair_tie', B.rigid(tube(TIE + ax * .012 + (np.outer(np.cos(q), [1, 0, 0]) + np.outer(np.sin(q), u)) * .030, .0062, 8, closed=True), 'HairBun'), color=(.16, .15, .17))

# ---------------------------------------------------------------- jewellery
ho = []
for s, n in ((1, 'Left'), (-1, 'Right')): q = np.linspace(0, 2 * np.pi, 72, endpoint=False); L = lobe * [s, 1, 1]; ho.append(B.rigid(tube(L + np.stack([np.sin(q) * .004 * s, -.0265 + .0265 * np.cos(q), np.sin(q) * .0250], 1), .00155, 8, closed=True), n + 'Ear'))
a = np.linspace(0, 2 * np.pi, 140, endpoint=False); aa = np.minimum(a, 2 * np.pi - a); NY = r['Neck']['head'][1]; yc = NY + .014 - .066 * np.exp(-(aa / .62) ** 2.0); P = np.stack([np.sin(a) * .2, yc, np.cos(a) * .2], 1); c0 = np.stack([0 * a, yc, 0 * a + .005], 1)
def cast(c, d, gap):
    t = np.linspace(.02, .2, 160); X = c[:, None] + d[:, None] * t[:, None]; sd = B.signed(X.reshape(-1, 3)).reshape(len(c), -1); i = np.argmax(sd > 0, 1); return c + d * (t[i] + gap)[:, None]
d = nrm(np.stack([np.sin(a), 0 * a, np.cos(a)], 1)); N = cast(c0, d, .0); 
for _ in range(10): N = (np.roll(N, 1, 0) + 2 * N + np.roll(N, -1, 0)) / 4
N = B.outside(N, .0016); ch = tube(N, .0011, 6, closed=True); skin(B, ch); p = N[0] + [0, -.004, .002]; pe = merge([rbox(p + [0, -.016, .0015], (.0042, .0135, .0016), .5, 4), tube(p + np.stack([np.zeros(16), .0025 * np.cos(np.linspace(0, 6.28, 16)) - .0005, .0025 * np.sin(np.linspace(0, 6.28, 16))], 1), .0007, 5)]); skin(B, pe); pe.a['W'][:] = B.weights_at(p[None])[0]
g.add('silver', merge(ho + [ch, pe]), color=(.8, .8, .82))
e, w = r['RightForeArm']['head'], r['RightHand']['head']; ax = nrm(w - e); c = w - ax * .022; u = nrm(np.cross(ax, [0, 1, 0])); vv = np.cross(ax, u); q = np.linspace(0, 2 * np.pi, 60, endpoint=False); D = np.outer(np.cos(q), u) + np.outer(np.sin(q), vv); rr = cast(np.tile(c, (60, 1)), D, .0025); rr2 = [rr + ax * h + D * t for h, t in ((-.0085, 0), (-.0085, .0038), (.0085, .0038), (.0085, 0))]; P = np.stack(rr2, 1); P = np.concatenate([P, P[:1]]); bd = skin(B, grid(P)); g.add('wristband', bd, color=(.03, .028, .03), double=True)
g.save(OUT + '/eva.glb', dict(eye_y=float(EY), height=float(B.v[:, 1].max())))
print('saved', os.path.getsize(OUT + '/eva.glb') // 1024, 'KB', sum(len(m['primitives']) for m in g.meshes), 'meshes', g.acc[0]['count'])
