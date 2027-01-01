"""Garments built from the body: clipped and relaxed knit shells, SDF trousers, trainers, belts and jewellery."""
import numpy as np
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from meshkit import *

def shell(B, region, gap=.004, relax=0, clip=None, it_gap=None):
    """offset copy of the skin where region(v)>-margin, relaxed like stretched knit, then cut exactly on region==0"""
    f = region(B.v); t = B.tri[(f[B.tri] > -.03).any(1)]; m = Mesh(B.v + B.n * gap, t, W=B.W, n0=B.n).compact(); m.a['rest'] = m.v.copy()
    n0 = m.a['n0']; fr = region(m.a['rest']); inn = ss(.002, .028, fr)
    for _ in range(relax):   # knit spans hollows instead of following every contour
        m.smooth(6, .6, mask=.12 + .88 * inn); d = ((m.a['rest'] - m.v) * n0).sum(1); m.v = (m.v + n0 * np.clip(d, 0, .02)[:, None] * .12).astype(np.float32)
    e = B.outside(m.v, gap); m.v = (m.v + n0 * .0015 + (e - m.v) * (1 - inn)[:, None]).astype(np.float32)
    m = m.clip(region(m.a['rest'])); m.a.pop('n0'); return m

def hems(B, m, r=.0022, seg=8, flat=.7, n=None):
    out = []
    for L in m.boundary():
        P = m.v[L]; k = n or max(40, int(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / .006)); P = resample(np.r_[P, P[:1]], k + 1)[:-1]
        for _ in range(6): P = (np.roll(P, 1, 0) + P * 2 + np.roll(P, -1, 0)) / 4
        _, i = B.near(P); out.append(tube(P + B.n[i] * r * .25, r, seg, up=B.n[i], flat=flat, closed=True))
    return out

def skin(B, m, side=None, sm=0):
    m.a['W'] = B.weights_at(m.v, 8, side)
    return m

def ell(x, z, cx, cz, rx, rz):
    k = np.sqrt(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2); return (k - 1) * np.minimum(rx, rz)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)

class Trousers:
    """prof: [(y, half_width, half_depth, dx, dz)] per leg from the crotch down; hips follow the body with ease"""
    def __init__(s, B, prof, top, bottom, ease=.007, step=.007, cuff=None, wrinkle=.006, seed=3, hip_ease=.012):
        r = B.rig; s.B = B; s.prof = np.array(sorted(prof)); s.top, s.bottom = top, bottom; J = np.array([r[k]['head'] for k in ('LeftFoot', 'LeftLeg', 'LeftUpLeg')]); s.J = J
        ax = [np.arange(-.34, .34, step), np.arange(bottom - .04, top + .05, step), np.arange(-.26, .27, step)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1); p = G.reshape(-1, 3)
        u = B.used[B.v[B.used, 1] < top + .12]; u = u[np.abs(B.v[u, 0]) < .27]; d, i = cKDTree(B.v[u]).query(p); i = u[i]; sd = np.where(((p - B.v[i]) * B.n[i]).sum(1) >= 0, d, -d)
        hand = B.v[i, 1] > top + .1; sd[hand] = .1
        cx, cz = s.centre(p[:, 1]); pr = lambda k: np.interp(p[:, 1], s.prof[:, 0], s.prof[:, k])
        leg = ell(np.abs(p[:, 0]), p[:, 2], cx + pr(3), cz + pr(4), pr(1), pr(2)); leg = np.where(p[:, 1] < s.prof[-1, 0] + .03, leg, leg + (p[:, 1] - s.prof[-1, 0] - .03) * 1.2)
        e = ease + (hip_ease - ease) * ss(top, top - .15, p[:, 1]); f = smin(sd - e, leg, .035); f = f.reshape(G.shape[:3])
        from scipy.ndimage import gaussian_filter
        f = gaussian_filter(f, 1.1); v, t, _, _ = marching_cubes(f, 0, spacing=(step,) * 3); v = v + [a[0] for a in ax]; m = Mesh(v, t[:, ::-1])
        if (np.einsum('ij,ij->i', m.v[m.t[:, 0]], np.cross(m.v[m.t[:, 1]], m.v[m.t[:, 2]])).sum()) < 0: m.t = m.t[:, ::-1]
        m.smooth(6, .5)
        rnd = np.random.default_rng(seed); n = m.n(); y = m.v[:, 1]; cx, cz = s.centre(y); sg = np.sign(m.v[:, 0]); th = np.arctan2(m.v[:, 2] - cz, np.abs(m.v[:, 0]) - cx); w = np.zeros(len(y))
        knee = J[1][1]; cuffy = bottom + (cuff or 0)
        for k in range(26):   # drape folds: slanted bands, strongest above the cuff and behind the knee
            a, ph, fr = rnd.uniform(-1.6, 1.6), rnd.uniform(0, 6.3), rnd.uniform(45, 110); amp = rnd.uniform(.3, 1); s0 = 1 if k % 2 else -1
            w += np.where(sg == s0, 1, 0) * amp * np.sin(y * fr * .7 + a * th * 3.4 + ph + np.sin(th * 2 + ph)) * np.exp(-((th - rnd.uniform(-3, 3)) / 1.1) ** 2)
        zone = .25 + .9 * (1 - ss(cuffy, cuffy + .17, y)) * ss(cuffy - .01, cuffy + .02, y) + .55 * np.exp(-((y - knee) / .07) ** 2) + .35 * np.exp(-((y - .83) / .05) ** 2)
        zone *= (1 - ss(top - .11, top - .03, y)); m.v = (m.v + n * (w * zone * wrinkle * .55)[:, None]).astype(np.float32)
        m.smooth(2, .5); m.v = B.outside(m.v, .004).astype(np.float32); m = m.clip(np.minimum(top - m.v[:, 1] + .0 * y, m.v[:, 1] - bottom)); s.m = m; s.tree = cKDTree(m.v); s.nm = m.n()
        skin(B, m, 'split'); m.smooth(0)
        for _ in range(8): m = s._smW(m)
    def _smW(s, m): v = m.v.copy(); m.smooth(1, .6, attrs=('W',)); m.v = v; return m
    def centre(s, y): J = s.J; return np.interp(y, J[:, 1], J[:, 0]), np.interp(y, J[:, 1], J[:, 2])
    def on(s, side, th, y, lift=0.):
        """points on the fabric at angle th (0 = outer side, pi/2 = front) and height y"""
        y = np.broadcast_to(y, np.shape(th)).astype(float); cx, cz = s.centre(np.minimum(y, s.J[2][1])); hi = ss(.84, .95, y); cx = cx * (1 - hi) + .07 * hi
        d = np.stack([np.cos(th), 0 * y, np.sin(th)], -1); o = np.stack([cx, y, cz], -1); best = np.zeros(np.shape(th)) + .02; q0 = s.m.v[:, 0] * side > -.004; M = s.m.v[q0] * [side, 1, 1]
        t = np.linspace(.03, .26, 60); P = o[..., None, :] + d[..., None, :] * t[:, None]; q = cKDTree(M); dist, i = q.query(P.reshape(-1, 3)); N = s.nm[q0] * [side, 1, 1]
        sd = ((P.reshape(-1, 3) - M[i]) * N[i]).sum(1).reshape(P.shape[:-1]); ins = sd < 0; last = ins.shape[-1] - 1 - np.argmax(ins[..., ::-1], -1); last = np.minimum(last, len(t) - 2)
        a = np.take_along_axis(sd, last[..., None], -1)[..., 0]; b = np.take_along_axis(sd, last[..., None] + 1, -1)[..., 0]; R = t[last] + (t[1] - t[0]) * np.clip(-a / np.maximum(b - a, 1e-6), 0, 1)
        return o, d, R + lift
    def patch(s, side, th0, th1, y0, y1, thick, n=(28, 34), rnd=.16, blur=3, puff=.0):
        from scipy.ndimage import gaussian_filter
        u = np.linspace(0, 1, n[0]); w = np.linspace(0, 1, n[1]); U, V = np.meshgrid(u, w, indexing='ij'); o, d, R = s.on(side, th0 + (th1 - th0) * U, y0 + (y1 - y0) * V); R = gaussian_filter(R, blur, mode='nearest')
        e = np.minimum(np.minimum(U, 1 - U) * 1.0, np.minimum(V, 1 - V) * (y1 - y0) / .15); k = np.clip(e / rnd * 2.2, 0, 1); k = np.sqrt(1 - (1 - k) ** 2); R = R - .004 + (thick + .004) * k + puff * np.sin(np.pi * U) * np.sin(np.pi * V)
        P = (o + d * R[..., None]) * [side, 1, 1]; return grid(P, flip=side > 0)
    def seam(s, side, pts, r=.0011, n=60, lift=.0004):
        q = spline(np.array(pts, float), n) if len(pts) > 2 else resample(np.array(pts, float), n); o, d, R = s.on(side, q[:, 0], q[:, 1], lift); from scipy.ndimage import gaussian_filter1d
        R = gaussian_filter1d(R, 1.5, mode='nearest'); return tube((o + d * R[:, None]) * [side, 1, 1], r, 5)
    def ring(s, y, lift=.003, n=120, slope=0.):
        """closed section of the waistband"""
        a = np.linspace(0, 2 * np.pi, n, endpoint=False); t = np.linspace(.03, .26, 90); d = np.stack([np.cos(a), 0 * a, np.sin(a)], -1); c = np.array([0, y, .02]); M = s.m.v
        P = c + d[:, None] * t[:, None]; _, i = s.tree.query(P.reshape(-1, 3)); ins = (((P.reshape(-1, 3) - M[i]) * s.nm[i]).sum(1).reshape(n, -1) < 0); ins[:, :8] = True; R = t[np.argmax(~ins, 1) - 1]; from scipy.ndimage import median_filter; R = median_filter(R, 9, mode='wrap')
        for _ in range(8): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
        return c + d * (R + lift)[:, None], d

def band(s, y0, y1, thick, lift=.002, n=140):
    A, d = s.ring(y0, lift, n); C, _ = s.ring(y1, lift, n); mid, _ = s.ring((y0 + y1) / 2, lift, n); pr = [(A, 0), (A, .8), (A * .85 + C * .15, 1), (C * .85 + A * .15, 1), (C, .8), (C, 0)]
    P = np.stack([p + d * thick * k for p, k in pr] , 1); P = np.concatenate([P, P[:1]], 0); return grid(P, flip=False)

def rbox(c, half, r=.3, n=5, R=np.eye(3)):
    """rounded box as a superellipsoid-like cube sphere"""
    fs = []; u = np.linspace(-1, 1, 2 * n + 1); U, V = np.meshgrid(u, u, indexing='ij'); half = np.asarray(half, float); rr = r * half.min()
    for a in range(3):
        for sg in (1, -1):
            P = np.zeros(U.shape + (3,)); P[..., a] = sg; P[..., (a + 1) % 3] = U; P[..., (a + 2) % 3] = V; q = P * half; inn = np.clip(q, -(half - rr), half - rr); q = inn + nrm(q - inn + 1e-12 * P) * rr
            fs.append(grid(q @ np.asarray(R).T + c, flip=sg < 0))
    return merge(fs)

def shoes(B, style='trainer'):
    """chunky trainers fitted to each foot; returns {material: mesh}"""
    out = {}
    def put(k, m, side): m.a['W'] = W(m.v, side); out.setdefault(k, []).append(m)
    for side, nm in ((1, 'Left'), (-1, 'Right')):
        an, toe = B.rig[nm + 'Foot']['head'], B.rig[nm + 'ToeBase']['head']; f = (toe - an) * [1, 0, 1]; f = nrm(f); r = np.array([f[2], 0, -f[0]]); ft = B.v[B.used]; ft = ft[(ft[:, 1] < .09) & (ft[:, 0] * side > 0)]; loc = np.c_[(ft - an) @ r, ft[:, 1], (ft - an) @ f]
        z0, z1 = loc[:, 2].min() - .012, loc[:, 2].max() + .014; L = z1 - z0; mid = lambda z: np.interp(z, zz, mx); zz = np.linspace(z0 + .02, z1 - .02, 12); mx = [loc[np.abs(loc[:, 2] - z) < .02, 0].mean() if (np.abs(loc[:, 2] - z) < .02).any() else 0 for z in zz]
        def W(v, side=side, an=an, toe=toe, f=f, nm=nm):
            w = np.zeros((len(v), len(B.names)), np.float32); k = ss(-.02, .03, (v - toe) @ f); w[:, B.names.index(nm + 'ToeBase')] = k; w[:, B.names.index(nm + 'Foot')] = 1 - k; return w
        wr = lambda x, y, z: an * [1, 0, 1] + np.asarray(x)[..., None] * r + np.asarray(y)[..., None] * [0, 1, 0] + np.asarray(z)[..., None] * f
        hw = lambda t: .0445 * np.interp(t, [0, .04, .12, .3, .5, .7, .86, .95, 1], [.0, .5, .78, .86, .88, 1.06, 1.0, .68, .0]); ht = lambda t: np.interp(t, [0, .05, .14, .3, .42, .55, .7, .85, .95, 1], [.085, .112, .122, .118, .104, .088, .072, .06, .046, .03]); SO = .036
        t = (1 - np.cos(np.linspace(0, np.pi, 60))) / 2; a = np.linspace(0, np.pi, 30); tt, aa = np.meshgrid(t, a, indexing='ij'); ca, sa = np.cos(aa), np.sin(aa); x = np.sign(ca) * np.abs(ca) ** .62 * hw(tt); y = SO - .008 + (ht(tt) - SO + .008) * sa ** (.72 + .25 * ss(.35, .1, tt)); z = z0 + .006 + tt * (L - .012)
        P = wr(x + mid(z), y, z); up = grid(P, flip=True); up.a['tp'] = np.stack([tt, aa], -1).reshape(-1, 2).astype(np.float32)
        if (up.n()[len(up.v) // 2] @ np.array([0, 1, 0])) < 0: up.t = up.t[:, ::-1]
        N = up.n(); T, A = up.a['tp'].T
        def panel(fn, lift): m = Mesh(up.v + N * lift, up.t, uv=up.a['uv'], f=fn(T, A)); m = m.clip(m.a['f']); m.a.pop('f'); return m
        up.a.pop('tp'); put('shoe', up, side)
        S = np.sin(A)
        put('shoe_panel', panel(lambda T, A: np.minimum(.985 - S - .18 * ss(.2, .5, T), np.minimum(T - .28, .74 - T + .25 * (1 - S))), .0022), side)   # eyestay / quarter
        put('shoe_panel', panel(lambda T, A: T - .80 - .05 * S + .0, .002), side)        # toe cap
        put('shoe_panel', panel(lambda T, A: .16 - T + .06 * (1 - S), .0026), side)      # heel counter
        o = np.linspace(0, 2 * np.pi, 91); ox = np.sign(np.cos(o)) * np.abs(np.cos(o)) ** .8; zc = (z0 + z1) / 2; te = (np.sin(o) + 1) / 2
        lay = [(0, .9), (.003, 1.0), (.012, 1.05), (.016, 1.02), (.019, 1.06), (.031, 1.07), (.036, 1.0), (.036, .8)]; rows = []
        tz = (1 - np.cos(np.linspace(0, np.pi, 46))) / 2; loop = np.r_[np.c_[np.ones(46), tz], np.c_[-np.ones(44), tz[-2:0:-1]]]; loop = np.r_[loop, loop[:1]]
        for h, k in lay:
            zl = z0 + loop[:, 1] * L; xx = loop[:, 0] * (hw(np.clip(loop[:, 1], .012, .988)) * 1.0 + .004) * k; lift = .010 * ss(.78, 1, loop[:, 1]) + .004 * ss(.12, 0, loop[:, 1]); rows.append(wr(xx + mid(zl), h * (1 + .12 * ss(.35, .0, loop[:, 1])) + lift * (1 - h / .05), zc + (zl - zc) * (1 + (k - 1) * .35)))
        so = grid(np.stack(rows, 1)); so = so if (so.n()[200] @ r) * side * (1 if 200 // 8 < 46 else -1) > -9 else so; c = wr(mid(np.array([zc])), np.array([.036]), np.array([zc]))[0]
        if ((so.v - c) * so.n()).sum() < 0: so.t = so.t[:, ::-1]
        put('shoe_sole', so, side)
        st = lambda tv, al, lift=.004: wr(np.cos(al) * hw(tv) * .9 + mid(z0 + tv * L), SO - .008 + (ht(tv) - SO + .008) * np.sin(al) ** .75 + lift, z0 + .006 + tv * (L - .012))
        for i in range(6):
            tv = .36 + i * .062; al = np.linspace(1.02, np.pi - 1.02, 14); put('shoe_lace', tube(st(np.full(14, tv) + (.0 if i % 2 else .012) * np.cos(al), al, .0046), .0027, 6, flat=.55), side)
        for sg in (1, -1):
            b = st(np.array([.35]), np.array([np.pi / 2]), .008)[0]; q = np.linspace(0, 2 * np.pi, 18); lp = b + np.outer(.5 - .5 * np.cos(q), r * sg * .03) + np.outer(np.sin(q) * .008, f) + np.outer(-.006 * (1 - np.cos(q)), [0, 1, 0]); put('shoe_lace', tube(lp, .0019, 5), side)
        cz = z0 + .06 * 1.25; q = np.linspace(0, 2 * np.pi, 48, endpoint=False); ry = .114 + .006 * np.cos(q) * 0 - .012 * np.sin(q); put('shoe', tube(wr(np.cos(q) * .036 + mid(cz), ry, cz - .002 + np.sin(q) * .046), .0085, 8, closed=True), side)
        tg = np.linspace(-1, 1, 9); w = np.linspace(0, 1, 9); TG = np.stack([wr(tg * (.021 - .003 * k), (.098 + k * .024 - .004 * tg ** 2), z0 + L * (.40 - .03 * k) + .002 - .004 * tg ** 2) for k in w]); m = grid(TG); put('shoe', merge([m, Mesh(m.v - f * .005, m.t[:, ::-1], **m.a)]), side)
    return {k: merge([Mesh(m.v, m.t, uv=m.a['uv'], W=m.a['W']) for m in v]) for k, v in out.items()}
