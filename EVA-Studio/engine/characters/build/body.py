"""Turns a shaped Base into render meshes: skin (face / body), eyes, lashes, teeth, tongue, with ARKit face shapes and skin weights."""
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image
from mhbase import ARKIT, T, BASE
from meshkit import *

EYE_R = .965   # eyeball slightly smaller than the socket helper so lids always cover it

class Body:
    def __init__(s, b, hide):
        s.b = b; s.names, s.W0 = b.weights(); s.rig = b.rig()
        fs = b.groups['body']; s.S, s.q, uv = catmull([b.faces[f] for f in fs], len(b.v), [b.fuv[f] for f in fs], b.vt)
        s.v = (s.S @ b.v).astype(np.float32); s.W = np.asarray(s.S @ s.W0, np.float32); s.tri = quads2tris(s.q); s.n = normals(s.v, s.tri)
        s.cuv = np.concatenate([uv[:, [0, 1, 2]], uv[:, [0, 2, 3]]])
        s.used = np.unique(s.q); s.tree = cKDTree(s.v[s.used])
        s.eye = {k: s.sphere(k) for k in 'lr'}
        s.hide = hide(s.v)
    def sphere(s, side):
        p = s.b.v[s.b.gverts(f'helper-{side}-eye')]; A = np.c_[2 * p, np.ones(len(p))]; x = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)[0]
        return x[:3], float(np.sqrt(x[3] + x[:3] @ x[:3]))
    def near(s, p, k=1):
        d, i = s.tree.query(p, k); return d, s.used[i]
    def weights_at(s, p, k=6, side=None):
        p = np.asarray(p); W = np.zeros((len(p), s.W.shape[1]), np.float32)
        for sg in ((0,) if side is None else (1, -1)):
            m = np.ones(len(p), bool) if sg == 0 else (p[:, 0] * sg >= 0); u = s.used if sg == 0 else s.used[s.v[s.used, 0] * sg > -.002]
            if m.any():
                d, i = cKDTree(s.v[u]).query(p[m], k); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); W[m] = (s.W[u[i]] * w[..., None]).sum(1)
        return W
    def outside(s, p, gap):
        """push points so they sit at least gap outside the skin"""
        d, i = s.near(p); sd = ((p - s.v[i]) * s.n[i]).sum(1); k = np.maximum(gap - sd, 0)[:, None] * (d[:, None] < .06); return p + s.n[i] * k
    def signed(s, p):
        d, i = s.near(p); return np.where(((p - s.v[i]) * s.n[i]).sum(1) >= 0, d, -d)
    def rigid(s, m, bone):
        W = np.zeros((len(m.v), len(s.names)), np.float32); W[:, s.names.index(bone)] = 1; m.a['W'] = W; return m

    def morphs(s):
        """ARKit deltas on the base verts, rescaled for the enlarged eyes and head"""
        out = {k: (T(k) * s.b.S).astype(np.float32) for k in ARKIT if not k.startswith('eyeLook') and k != 'tongueOut'}
        import scipy.sparse as sp   # spread smile displacements over the cheek so no hard fold appears beside the mouth
        q = np.concatenate([np.c_[f, np.roll(f, 1)] for f in (np.asarray(s.b.faces[i]) for i in s.b.groups['body'])]); n = len(s.b.v); A = sp.csr_matrix((np.ones(2 * len(q)), (np.r_[q[:, 0], q[:, 1]], np.r_[q[:, 1], q[:, 0]])), (n, n)); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        t = s.b.v[s.b.gverts('helper-upper-teeth')]; c = np.array([0, t[:, 1].min() + .012, t[:, 2].max() + .02]); m = ss(.026, .040, np.linalg.norm((s.b.v - c) * [1, 1.5, .5], axis=1)); m[np.setdiff1d(np.arange(n), q.ravel())] = 0
        for k in out:
            if k.startswith(('mouthSmile', 'mouthDimple', 'cheekSquint', 'mouthUpperUp', 'noseSneer')):
                for _ in range(10): out[k] = (out[k] + (A @ out[k] - out[k]) * (m * .7)[:, None]).astype(np.float32)
        return out

    def build(s, g, paint, size=4096, hide_tri=None, face_box=(.74, .30, 1.0, .74)):
        mor = s.morphs(); keep = ~s.hide[s.tri].all(1) & ~s.mouth_bag()[s.tri].any(1); P = s.cuv; x0, y0, x1, y1 = face_box
        inside = ((P[..., 0] > x0) & (P[..., 1] > y0) & (P[..., 0] < x1) & (P[..., 1] < y1)).all(1) & (s.v[s.tri][..., 1].min(1) > s.rig['Neck']['head'][1])
        out, jobs = {}, {}
        for name, sel in (('face', keep & inside), ('body', keep & ~inside)):
            c = P[sel].copy()
            if name == 'face': c = (c - [x0, y0]) / [x1 - x0, y1 - y0]
            idx = s.tri[sel]; key = np.c_[idx.ravel(), np.round(c.reshape(-1, 2) * 65536).astype(int)]
            u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]
            m = Mesh(s.v[vi], inv.reshape(-1, 3), uv=c.reshape(-1, 2)[first] * [1, -1] + [0, 1], W=s.W[vi]); N = s.n[vi]
            mm = {}
            for k, d in mor.items():
                D = (s.S @ d).astype(np.float32); nn = normals(s.v + D, s.tri) - s.n; mm[k] = (D[vi], nn[vi])
            g.add(name, m, morphs=mm, nrmls=N)
            if not size: continue
            jobs[name] = (c, np.concatenate([s.v[idx], s.n[idx]], 2), size if name == 'face' else size // 2)
        if jobs:   # bake both maps side by side in forked workers
            import multiprocessing as mp_, tempfile; ctx = mp_.get_context('fork'); d = tempfile.mkdtemp()
            def work(nm):
                c, A, sz = jobs[nm]; mp, mask = rasterize(c, None, A, sz); np.save(f'{d}/{nm}.npy', paint(mp[..., :3], mp[..., 3:], mask))
            ps = [ctx.Process(target=work, args=(n,)) for n in jobs]; [p.start() for p in ps]; [p.join() for p in ps]; out = {n: Image.fromarray(np.load(f'{d}/{n}.npy')) for n in jobs}
        return out, mor

    def mouth_bag(s):
        """verts of the sealed bag behind the lips; it sits in front of the teeth, so it is dropped and replaced by a dark cavity in inner()"""
        t = s.b.v[s.b.gverts('helper-upper-teeth')]; ty, tz = t[:, 1].min(), t[:, 2].max(); v, n = s.v, s.n; ax = np.abs(v[:, 0]); mid = ax < .0015
        ok = (ax < .0245) & (np.abs(v[:, 1] - ty) < .045) & (v[:, 2] < tz + .006) & ((n[:, 2] < .05) | (v[:, 0] * np.sign(v[:, 0]) * n[:, 0] * np.sign(v[:, 0]) < -.15 * ax) | ((v[:, 2] < tz - .018) & (ax < .022)))
        m = ok & (ax < .004) & (v[:, 2] > tz - .07) & (v[:, 2] < tz - .02) & (v[:, 1] > ty)
        for _ in range(200):
            h = m[s.tri].any(1); q = m.copy(); q[s.tri[h].ravel()] = True; q &= ok
            if (q == m).all(): break
            m = q
        print('mouth bag verts', m.sum()); return m

    def inner(s, g, mor):
        t = s.b.v[s.b.gverts('helper-upper-teeth')]; th, ph = np.meshgrid(np.linspace(0, np.pi, 17), np.linspace(0, 2 * np.pi, 33), indexing='ij'); d = np.stack([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)], -1).reshape(-1, 3)
        cv = (d * [.033, .019, .042] + [0, t[:, 1].min() + .002, t[:, 2].max() - .047]).astype(np.float32); k = np.arange(16 * 33).reshape(16, 33)[:, :32].ravel(); ct = np.concatenate([np.c_[k, k + 1, k + 33], np.c_[k + 1, k + 34, k + 33]]); W = np.zeros((len(cv), len(s.names)), np.float32); W[:, s.names.index('Head')] = 1
        if np.einsum('ij,ij->i', d[ct[:, 0]], np.cross(cv[ct[:, 1]] - cv[ct[:, 0]], cv[ct[:, 2]] - cv[ct[:, 0]])).sum() > 0: ct = ct[:, ::-1]   # faces point inward
        jl = mor['jawOpen'][s.b.gverts('helper-lower-teeth')].mean(0); D = (jl * np.clip(.5 - d[:, 1:2] * 2, 0, 1)).astype(np.float32); g.add('mouth', Mesh(cv, ct, W=W), color=(.1, .02, .02), morphs={'jawOpen': (D, D * 0)})
        for name, gr, col in (('teeth', ['helper-upper-teeth'], (.93, .9, .84)), ('tongue', ['helper-tongue'], (.62, .25, .25))):
            fs = [s.b.faces[f] for q in gr for f in s.b.groups[q]]; S, q, _ = catmull(fs, len(s.b.v)); t = quads2tris(q); u, inv = np.unique(t, return_inverse=True); t = inv.reshape(-1, 3)
            v = (S @ s.b.v)[u].astype(np.float32); v -= np.float32([0, .0165, .014]) * (name == 'tongue'); v[:, 0] *= 1.3 if name == 'tongue' else 1; 
            if name == 'teeth': up = (S @ np.isin(np.arange(len(s.b.v)), s.b.gverts('helper-upper-teeth')).astype(float))[u] > .5; v[up, 1] -= .0062; v[up, 2] -= .002; v[~up, 0] *= .84; v[~up, 1] -= .0105 + 9 * np.maximum(np.abs(v[~up, 0]) - .010, 0) ** 1.5 * .25
            W = np.zeros((len(v), len(s.names)), np.float32); W[:, s.names.index('Head')] = 1; n0 = normals(v, t)
            mm = {k: ((S @ d)[u].astype(np.float32), normals(v + (S @ d)[u], t) - n0) for k, d in mor.items() if k.startswith(('jaw', 'mouthClose'))}
            g.add(name, Mesh(v, t, W=W), color=col, morphs=mm)

    def eyes(s, g):
        """smooth eyeballs with a slight corneal bulge; uv is angular from the +Z pole so the iris texture stays round"""
        for side, bone in (('l', 'LeftEye'), ('r', 'RightEye')):
            c, r = s.eye[side]; r *= EYE_R; th = np.r_[np.linspace(0, .7, 22), np.linspace(.78, 2.2, 16)]; ph = np.linspace(0, 2 * np.pi, 49)
            d = np.stack([np.sin(th)[:, None] * np.cos(ph), np.sin(th)[:, None] * np.sin(ph), np.cos(th)[:, None] * np.ones(49)], -1)
            bulge = 1 + .045 * (1 - ss(.0, .62, th))[:, None, None]; m = grid(c + d * r * bulge, flip=True)
            m.a['uv'] = np.stack([.5 + th[:, None] / 2.6 * np.cos(ph), .5 - th[:, None] / 2.6 * np.sin(ph)], -1).reshape(-1, 2).astype(np.float32)
            g.add(f'eye_{side}', s.rigid(m, bone), nrmls=nrm(m.v - c).astype(np.float32))

    def lid_curve(s, side, upper=True):
        """inner-to-outer curve along the visible lid margin, read from a depth comparison of skin against eyeball"""
        if not hasattr(s, '_lids'): s._lids = {}
        if side not in s._lids:
            c, r = s.eye[side]; r = r * EYE_R; h = .00018; n = 300; sg = 1 if side == 'l' else -1; ax = (np.arange(n) - n / 2) * h; Z = np.full((n, n), -1.); T = s.v[s.tri]; k = (np.abs(T - c) < .034).all((1, 2)); k[k] &= (np.cross(T[k][:, 1] - T[k][:, 0], T[k][:, 2] - T[k][:, 0])[:, 2] > 0)
            for t in T[k]:
                q = (t[:, :2] - c[:2]) / h + n / 2; lo = np.maximum(np.floor(q.min(0)).astype(int), 0); hi = np.minimum(np.ceil(q.max(0)).astype(int) + 1, n)
                if (hi <= lo).any(): continue
                X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
                if abs(d) < 1e-9: continue
                u = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / d; w = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d; m = (u >= -.01) & (w >= -.01) & (u + w <= 1.01); z = t[0, 2] * (1 - u - w) + t[1, 2] * u + t[2, 2] * w; S = Z[lo[1]:hi[1], lo[0]:hi[0]]; S[m] = np.maximum(S[m], z[m])
            X, Y = np.meshgrid(ax, ax); rr = r * r - X ** 2 - Y ** 2; E = np.where(rr > 0, c[2] + np.sqrt(np.maximum(rr, 0)), -2); vis = E > Z; from scipy.ndimage import label; L, _ = label(vis); vis = L == L[n // 2, n // 2]; cols = np.where(vis.any(0))[0]; up, dn = [], []
            for x in cols:
                y = np.where(vis[:, x])[0]; 
                for lst, yy in ((up, min(y[-1] + 1, n - 1)), (dn, max(y[0] - 1, 0))): lst.append([c[0] + ax[x], c[1] + ax[yy], max(Z[yy, x], E[y[len(y) // 2], x] - .02)])
            f = lambda P: (lambda P: resample(np.stack([gaussian_filter1d(P[:, i], 4, mode='nearest') for i in range(3)], 1), 40))(np.array(P)[::sg]); from scipy.ndimage import gaussian_filter1d; s._lids[side] = (f(up), f(dn))
        return s._lids[side][0 if upper else 1]
    def lashes(s, g, mor, n=64, length=.0098, lower=True, seed=1):
        rnd = np.random.default_rng(seed); ms = []
        for side in 'lr':
            sg = 1 if side == 'l' else -1; c, r = s.eye[side]
            for up, N, ln, rad in ((True, n, length, .00058), (False, 22, length * .34, .00022)):
                if not up and not lower: continue
                C = s.lid_curve(side, up)
                for i in range(N):
                    f = (i + rnd.uniform(-.3, .3)) / (N - 1); f = np.clip(f, .02, 1); p = C[int(f * 39)]; out = nrm(p - c); side_dir = np.array([sg * (f * 1.5 - .45), 0, 0]); y = np.array([0, 1. if up else -1., 0])
                    l = ln * (.55 + .6 * np.sin(np.pi * min(f * .62 + .2, 1))) * rnd.uniform(.85, 1.1) * (1.25 if f > .75 and up else 1)
                    d0 = nrm(out + side_dir * .6 + y * .05); d1 = nrm(out * .35 + side_dir * .8 + y * 1.05); t = np.linspace(0, 1, 6)[:, None]
                    cl = np.sin(i * 2.1) * .12; P = p - out * .0006 + (d0 * t + (d1 - d0 + side_dir * cl) * t ** 2 * .55) * l; m = tube(P, rad * (1 - t[:, 0] * .92), 4); m.a['root'] = np.tile(p, (len(m.v), 1)).astype(np.float32); ms.append(m)
                if up:   # solid liner band that closes the gap between lashes and ends in a small wing
                    w = C[-1] + np.array([sg * .0062, .0034, -.0022]); P = spline(np.r_[C[2::6], [C[-1], w]], 30); o = nrm(P - c); P = P + o * .0005
                    f = np.linspace(0, 1, 30); m = tube(P, .0003 + .0011 * np.sin(np.pi * np.clip(f * .9 + .03, 0, 1)) ** .7 * (.45 + .55 * f), 6, up=o, flat=.35); k = np.minimum((np.repeat(np.arange(30), 7)), 27); m.a['root'] = P[k].astype(np.float32); ms.append(m)
        m = merge(ms); _, i = s.near(m.a['root']); root = m.a.pop('root'); s.rigid(m, 'Head'); mm = {}
        for k, d in mor.items():
            if k.startswith(('eye', 'brow', 'cheek')): D = (s.S @ d).astype(np.float32)[i]; mm[k] = (D, np.zeros_like(D))
        g.add('lashes', m, color=(.02, .012, .01), morphs=mm)
