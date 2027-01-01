"""Groomed lock hair: tapered flattened strands laid over the skull, a looped bun, curtain bangs, loose strands and flyaways."""
import numpy as np
from scipy.spatial import cKDTree
from meshkit import *

class Skull:
    def __init__(s, B, c):
        s.B, s.c = B, np.array(c, float); r = B.rig; v = B.v[B.used]; v = v[v[:, 1] > r['Head']['head'][1] - .02]; d = v - s.c; R = np.linalg.norm(d, axis=1); D = d / R[:, None]; t = cKDTree(D)
        med = np.median(R[t.query(D, 60)[1]], 1); k = (R < med * 1.06) & (R > med * .8); s.D, s.R = D[k], R[k]; s.t = cKDTree(s.D)
    def at(s, p, lift=0.):
        d = nrm(np.asarray(p, float) - s.c); _, i = s.t.query(d, 14); return s.c + d * (s.R[i].mean(-1, keepdims=True) + np.asarray(lift)[..., None] if np.ndim(lift) else s.R[i].mean(-1, keepdims=True) + lift), d
    def push(s, p, lift):
        q, d = s.at(p, lift); r0 = np.linalg.norm(p - s.c, axis=-1, keepdims=True); return s.c + d * np.maximum(r0, np.linalg.norm(q - s.c, axis=-1, keepdims=True)), d

class Groom:
    def __init__(s, B, skull, seed=5): s.B, s.k, s.r, s.m = B, skull, np.random.default_rng(seed), []
    def lock(s, P, w, up, flat=.38, seg=6, n=14, tip=1., root=.55, bone='Head', bone2=None, tint=1., wave=0., tipc=.0):
        P = spline(P, n); t = np.linspace(0, 1, n)
        if wave: o = nrm(np.cross(np.gradient(P, axis=0), up if np.ndim(up) == 2 and len(up) == n else np.tile([0, 0, 1.], (n, 1)))); P = P + o * (wave * np.sin(t * s.r.uniform(5, 9) + s.r.uniform(0, 6)) * t)[:, None]
        up = np.asarray(up, float); up = spline(up, n) if up.ndim == 2 and len(up) != n else up
        W = w * (root + (1 - root) * np.sin(np.pi * np.clip(t * .8 + .05, 0, 1))) * (1 - t ** 1.9 * tip) * ss(-.03, .16, t); m = tube(P, np.maximum(W, w * .03), seg, up=up, flat=flat)
        k = np.repeat(t, seg + 1); c = tint * s.r.uniform(.82, 1.2); a = np.tile(np.linspace(0, 1, seg + 1), n); m.a['uv'] = np.stack([a * w * 60 + s.r.uniform(0, 1), k * 2 + s.r.uniform(0, 1)], 1).astype(np.float32)
        T = np.repeat(nrm(np.gradient(P, axis=0)), seg + 1, 0); m.a['_STRAND'] = T.astype(np.float32); m.a['col'] = (np.array([1., 1., 1.]) * c * (1 + .5 * tipc * k[:, None] ** 2) * (.72 + .28 * np.sin(np.pi * np.clip(a, 0, 1)))[:, None]).astype(np.float32); Wt = np.zeros((len(m.v), len(s.B.names)), np.float32); j = s.B.names.index
        if bone2: q = ss(.15, 1, k); Wt[:, j(bone)] = 1 - q; Wt[:, j(bone2)] = q
        else: Wt[:, j(bone)] = 1
        m.a['W'] = Wt; s.m.append(m); return m
    def over(s, a, b, n=10, lift=(.004, .010, .006), bulge=0.):
        """path over the skull from a to b"""
        t = np.linspace(0, 1, n)[:, None]; da, db = nrm(a - s.k.c), nrm(b - s.k.c); P = s.k.c + nrm(da * (1 - t) + db * t) * .1; L = np.interp(t[:, 0], [0, .5, 1], lift) + bulge * np.sin(np.pi * t[:, 0]); return s.k.at(P, L)
    def mesh(s): return merge(s.m)

def updo(B, sk, tie, bun, bun_r, hairline, part_z, seed=5, n_scalp=230, n_bun=120):
    """hairline(az)->point on the skull where hair starts; az 0 = face, +-pi = nape"""
    G = Groom(B, sk, seed); r = G.r; tie = np.asarray(tie, float); bun = np.asarray(bun, float)
    cap = np.array([[0, 1, 0]])
    for lay, (cnt, inset, lf, w) in enumerate([(n_scalp // 2, .0, (-.0015, .005, .006), .0125), (n_scalp // 2, .25, (.004, .009, .008), .011)]):
        for i in range(cnt):
            az = -np.pi + 2 * np.pi * (i + r.uniform(-.3, .3)) / cnt; a = hairline(az)
            if inset: a = a + (tie - a) * inset * r.uniform(.2, 1.6)
            P, d = G.over(a, tie + r.normal(0, .004, 3), lift=lf, bulge=.006 * (abs(az) < 1.3)); G.lock(P, w * r.uniform(.8, 1.15), d, flat=.30, tip=.45, n=12, root=.75)
    ax0 = nrm(bun - tie)
    for i in range(n_bun):   # bun: loops that wrap the ball at random tilts, denser and darker inside
        inner = i < n_bun * .35; R = bun_r * (r.uniform(.72, .85) if inner else r.uniform(.9, 1.08)); ax = nrm(r.normal(0, 1, 3) + ax0 * r.choice([-1, 1]) * r.uniform(.2, 1.8)); u = nrm(np.cross(ax, r.normal(0, 1, 3))); v = np.cross(ax, u); tilt = r.uniform(-.55, .55)
        a = np.linspace(0, r.uniform(2.2, 4.6), 12); P = np.cos(tilt) * (np.outer(np.cos(a), u) + np.outer(np.sin(a), v)) + np.sin(tilt) * ax; rad = R * (1 + .06 * np.sin(a * 2 + i)); sq = np.array([1.0, 1.02, .9]); P = bun + P * rad[:, None] * sq
        keep = (P - bun) @ -ax0 < bun_r * .9; G.lock(P, .011 * r.uniform(.6, 1.15), P - bun, flat=.42, n=18, tip=.8, tint=.7 if inner else 1., bone='HairBun', tipc=.3)
    for i in range(34):      # messy ends springing out of the bun
        d = nrm(r.normal(0, 1, 3) + [0, .5, -.1]); q = nrm(np.cross(d, r.normal(0, 1, 3))); L = r.uniform(.25, .6) * bun_r; P = bun + np.array([d * bun_r * .9 - q * L * .8, d * bun_r * 1.06, d * (bun_r * 1.05 + L * .55) + q * L * .7, d * (bun_r * 1.0 + L * .6) + q * L * 1.7 - np.array([0, L * .3, 0])])
        G.lock(P, r.uniform(.0012, .0045), d, flat=.5, n=12, seg=5, bone='HairBun', tipc=.9)
    return G

def family(G, inner, outer, cnt, w, bone2, sx, lift=.004, jitter=.004, tip_len=(.8, 1.08), stick=False, **kw):
    inner, outer = np.array(inner, float), np.array(outer, float); r = G.r
    for i in range(cnt):
        f = np.clip((i + r.uniform(-.5, .5)) / max(cnt - 1, 1), 0, 1); P = inner * (1 - f) + outer * f; P = spline(P, 9); P = P[0] + (P - P[0]); k = np.linspace(0, r.uniform(*tip_len), 9) * 8
        P = np.stack([np.interp(k, np.arange(9), P[:, j]) for j in range(3)], 1) + np.cumsum(r.normal(0, jitter / 3, (9, 3)), 0) * np.linspace(0, 1, 9)[:, None]; P = P * [sx, 1, 1]
        if stick: _, j = G.B.near(P); d = G.B.n[j]; P = G.B.v[j] + d * (lift + .010 * np.linspace(0, 1, 9)[:, None] ** 2); P = spline(P[::2], 9)
        else: P, d = G.k.push(P, lift + r.uniform(0, .005))
        G.lock(P, w * r.uniform(.6, 1.15), d, bone2=bone2, tipc=.6, **kw)
