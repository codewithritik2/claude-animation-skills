"""Small numpy mesh toolkit: Catmull-Clark as a linear operator, implicit clipping, tubes/locks, UV baking and a GLB writer."""
import json, struct
import numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

def catmull(faces, n, fuv=None, vt=None):
    """faces: quads (tris allowed). Returns S (new x old) sparse, new quads, and new per-corner uv (len,4,2)."""
    emap, ef, rows, cols, vals = {}, [], [], [], []
    nf = len(faces)
    for fi, f in enumerate(faces):
        for a, b in zip(f, f[1:] + f[:1]):
            k = (a, b) if a < b else (b, a)
            if k not in emap: emap[k] = len(ef); ef.append([k, []])
            ef[emap[k]][1].append(fi)
    ne = len(ef); F = sp.lil_matrix((nf, n))
    r = np.concatenate([[i] * len(f) for i, f in enumerate(faces)]); c = np.concatenate(faces); w = np.concatenate([[1 / len(f)] * len(f) for f in faces])
    F = sp.csr_matrix((w, (r, c)), (nf, n))
    er, ec, ew, fr, fc = [], [], [], [], []
    bnd = [[] for _ in range(n)]; val = np.zeros(n)
    Rr, Rc, Rw = [], [], []
    for i, (k, fs) in enumerate(ef):
        if len(fs) == 2:
            er += [i, i]; ec += list(k); ew += [.25, .25]; fr += [i, i]; fc += fs
        else:
            er += [i, i]; ec += list(k); ew += [.5, .5]; bnd[k[0]].append(k[1]); bnd[k[1]].append(k[0])
        val[k[0]] += 1; val[k[1]] += 1
        Rr += [k[0]] * 2 + [k[1]] * 2; Rc += list(k) * 2; Rw += [.5] * 4
    E = sp.csr_matrix((ew, (er, ec)), (ne, n)) + sp.csr_matrix(([.25] * len(fr), (fr, fc)), (ne, nf)) @ F
    R = sp.csr_matrix((Rw, (Rr, Rc)), (n, n))
    VF = sp.csr_matrix((np.ones(len(r)), (c, r)), (n, nf)); nfv = np.maximum(np.asarray(VF.sum(1)).ravel(), 1)
    val = np.maximum(val, 1); inter = np.array([len(b) == 0 for b in bnd])
    V = sp.diags(1 / val) @ (sp.diags(1 / nfv) @ VF @ F + sp.diags(2 / val) @ R) + sp.diags((val - 3) / val)
    bi = np.where(~inter)[0]; br, bc, bw = [], [], []
    for i in bi:
        nb = bnd[i][:2] if len(bnd[i]) == 2 else []
        br.append(i); bc.append(i); bw.append(.75 if nb else 1.)
        for j in nb: br.append(i); bc.append(j); bw.append(.125)
    V = sp.diags(inter.astype(float)) @ V + sp.csr_matrix((bw, (br, bc)), (n, n))
    S = sp.vstack([V, E, F]).tocsr()
    q, uv = [], []
    for fi, f in enumerate(faces):
        L = len(f); ei = [emap[(f[i], f[(i + 1) % L]) if f[i] < f[(i + 1) % L] else (f[(i + 1) % L], f[i])] for i in range(L)]
        if fuv is not None: t = vt[fuv[fi]]; cu = t.mean(0); mu = [(t[i] + t[(i + 1) % L]) / 2 for i in range(L)]
        for i in range(L):
            q.append([f[i], n + ei[i], n + ne + fi, n + ei[i - 1]])
            if fuv is not None: uv.append([t[i], mu[i], cu, mu[i - 1]])
    return S, np.array(q), (np.array(uv, np.float32) if fuv is not None else None)

def quads2tris(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def normals(v, t):
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v, dtype=np.float64)
    for k in range(3): np.add.at(n, t[:, k], fn)
    return nrm(n).astype(np.float32)

class Mesh:
    """verts + tris + any number of per-vertex attributes (uv, W weights, col, morphs as dict of deltas)."""
    def __init__(s, v, t, **a): s.v = np.asarray(v, np.float32); s.t = np.asarray(t, int).reshape(-1, 3); s.a = {k: np.asarray(x, np.float32) for k, x in a.items()}
    def compact(s):
        u, inv = np.unique(s.t, return_inverse=True); return Mesh(s.v[u], inv.reshape(-1, 3), **{k: x[u] for k, x in s.a.items()})
    def clip(s, f):
        """keep f>0, cutting triangles exactly on f=0 so edges stay smooth"""
        f = np.asarray(f, float); f = np.where(np.abs(f) < 1e-7, 1e-7, f); pos = f > 0; cnt = pos[s.t].sum(1)
        keep = [s.t[cnt == 3]]; nv, na, cache = [s.v], {k: [x] for k, x in s.a.items()}, {}; ev = []
        def cut(a, b):
            k = (a, b) if a < b else (b, a)
            if k not in cache: cache[k] = len(s.v) + len(ev); ev.append(k)
            return cache[k]
        new = []
        for tri in s.t[(cnt > 0) & (cnt < 3)]:
            p = [pos[i] for i in tri]; n = sum(p); i0 = p.index(n == 1); a, b, c = tri[i0], tri[(i0 + 1) % 3], tri[(i0 + 2) % 3]
            ab, ac = cut(a, b), cut(a, c)
            if n == 1: new.append([a, ab, ac])
            else: new += [[ab, b, c], [ab, c, ac]]
        if ev:
            e = np.array(ev); w = (f[e[:, 0]] / (f[e[:, 0]] - f[e[:, 1]]))[:, None]
            mix = lambda x: x[e[:, 0]] * (1 - w) + x[e[:, 1]] * w if x.ndim > 1 else x[e[:, 0]] * (1 - w[:, 0]) + x[e[:, 1]] * w[:, 0]
            nv.append(mix(s.v)); [na[k].append(mix(s.a[k])) for k in na]; keep.append(np.array(new))
        return Mesh(np.concatenate(nv), np.concatenate(keep), **{k: np.concatenate(x) for k, x in na.items()}).compact()
    def boundary(s):
        e = np.concatenate([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]]); S = {tuple(x) for x in e.tolist()}
        nx = {a: b for a, b in S if (b, a) not in S}; loops = []
        while nx:
            a0 = next(iter(nx)); L = [a0]; b = nx.pop(a0)
            while b != a0 and b in nx: L.append(b); b = nx.pop(b)
            loops.append(L)
        return [l for l in loops if len(l) > 5]
    def smooth(s, it, lam=.5, mask=None, attrs=()):
        n = len(s.v); e = np.concatenate([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
        A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A.data[:] = 1; A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        m = np.ones(n) if mask is None else mask; m = (m * lam)[:, None]
        for _ in range(it):
            s.v = (s.v + (A @ s.v - s.v) * m).astype(np.float32)
            for k in attrs: s.a[k] = s.a[k] + (A @ s.a[k] - s.a[k]) * m
        return s
    def n(s): return normals(s.v, s.t)

def merge(ms):
    o, v, t, a = 0, [], [], {k: [] for k in ms[0].a}
    for m in ms:
        v.append(m.v); t.append(m.t + o); o += len(m.v); [a[k].append(m.a[k]) for k in a]
    return Mesh(np.concatenate(v), np.concatenate(t), **{k: np.concatenate(x) for k, x in a.items()})

def resample(P, n):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, P[:, i]) for i in range(P.shape[1])], 1)
def spline(P, n):
    from scipy.interpolate import CubicSpline
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(P, axis=0), axis=1), 1e-6))]
    return CubicSpline(d, P)(np.linspace(0, d[-1], n))

def tube(P, r, seg=8, up=None, flat=1., closed=False, cap=True):
    """sweep. r: radius or per-point array; flat<1 flattens along 'up' (per-point normals) for ribbons and hair locks. uv = (around, along)"""
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,))
    T = nrm(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else nrm(np.gradient(P, axis=0))
    if up is None:
        u = np.cross(T[0], [0, 1, 0]); u = np.cross(T[0], [1, 0, 0]) if np.linalg.norm(u) < .1 else u; U = [nrm(u)]
        for i in range(1, n): U.append(nrm(U[-1] - T[i] * (U[-1] @ T[i])))
        U = np.array(U)
        if closed:
            twist = np.arctan2(np.cross(U[-1], U[0]) @ T[0], U[-1] @ U[0]); a = twist * np.arange(n) / n; B = np.cross(T, U); U = U * np.cos(a)[:, None] + B * np.sin(a)[:, None]
    else: up = np.broadcast_to(np.asarray(up, float), (n, 3)); U = nrm(up - T * (up * T).sum(1, keepdims=True))
    B = np.cross(T, U); a = np.linspace(0, 2 * np.pi, seg + 1)
    v = P[:, None] + (B[:, None] * np.cos(a)[None, :, None] + U[:, None] * np.sin(a)[None, :, None] * flat) * r[:, None, None]
    uv = np.stack(np.broadcast_arrays(np.linspace(0, 1, seg + 1)[None], (np.arange(n) / (n if closed else n - 1))[:, None]), -1)
    m = n if closed else n - 1; i = np.arange(m)[:, None]; j = np.arange(seg)[None]; I = lambda a, b: (a % n) * (seg + 1) + b
    q = np.stack([I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j)], -1).reshape(-1, 4)
    return Mesh(v.reshape(-1, 3), quads2tris(q), uv=uv.reshape(-1, 2))

def grid(P, flip=False):
    """(n,m,3) point grid -> Mesh"""
    n, m = P.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); I = lambda a, b: a * m + b
    q = np.stack([I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j)], -1).reshape(-1, 4); q = q[:, ::-1] if flip else q
    uv = np.stack(np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij')[::-1], -1)
    return Mesh(P.reshape(-1, 3), quads2tris(q), uv=uv.reshape(-1, 2))

def rasterize(uv, tri, attrs, size):
    """bake per-vertex attrs (corner arrays (t,3,k)) into a size x size map; returns map, mask"""
    k = attrs.shape[-1]; out = np.zeros((size, size, k), np.float32); mask = np.zeros((size, size), bool); P = uv * [size, size]
    P = P.copy(); P[..., 1] = size - P[..., 1]
    lo = np.floor(P.min(1) - 1).astype(int); hi = np.ceil(P.max(1) + 1).astype(int)
    for i in range(len(P)):
        x0, y0 = np.maximum(lo[i], 0); x1, y1 = np.minimum(hi[i], size)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a, b, c = P[i]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2
        e = .7 / max(1, min(x1 - x0, y1 - y0)); m = (w0 > -e) & (w1 > -e) & (w2 > -e); new = m & ~mask[y0:y1, x0:x1]
        out[y0:y1, x0:x1][new] = (w0[..., None] * attrs[i, 0] + w1[..., None] * attrs[i, 1] + w2[..., None] * attrs[i, 2])[new]; mask[y0:y1, x0:x1] |= m
    return out, mask

class GLB:
    """skinned GLB with morph targets; bones are axis aligned in the bind pose so poses are plain XYZ rotations"""
    def __init__(s, bones): 
        s.b = bones; s.names = list(bones); s.bin = bytearray(); s.acc = []; s.bv = []; s.meshes = []; s.mats = []; s.nodes = []
    def _acc(s, a, typ, ct, target=None, mm=False):
        a = np.ascontiguousarray(a); 
        while len(s.bin) % 4: s.bin.append(0)
        bv = dict(buffer=0, byteOffset=len(s.bin), byteLength=a.nbytes); 
        if target: bv['target'] = target
        s.bin += a.tobytes(); s.bv.append(bv); d = dict(bufferView=len(s.bv) - 1, componentType=ct, count=len(a), type=typ)
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        s.acc.append(d); return len(s.acc) - 1
    def add(s, name, m, W=None, color=(1, 1, 1), morphs=None, nrmls=None, double=False):
        W = m.a['W'] if W is None else W; k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        N = m.n() if nrmls is None else nrmls
        at = dict(POSITION=s._acc(m.v.astype('<f4'), 'VEC3', 5126, 34962, True), NORMAL=s._acc(N.astype('<f4'), 'VEC3', 5126, 34962), JOINTS_0=s._acc(k.astype('<u2'), 'VEC4', 5123, 34962), WEIGHTS_0=s._acc(w.astype('<f4'), 'VEC4', 5126, 34962))
        if 'uv' in m.a: at['TEXCOORD_0'] = s._acc(m.a['uv'].astype('<f4'), 'VEC2', 5126, 34962)
        if 'col' in m.a: at['COLOR_0'] = s._acc(m.a['col'].astype('<f4'), 'VEC3', 5126, 34962)
        if '_STRAND' in m.a: at['_STRAND'] = s._acc(m.a['_STRAND'].astype('<f4'), 'VEC3', 5126, 34962)
        pr = dict(attributes=at, indices=s._acc(m.t.ravel().astype('<u4'), 'SCALAR', 5125, 34963), material=len(s.mats))
        s.mats.append(dict(name=name, doubleSided=double, pbrMetallicRoughness=dict(baseColorFactor=[*color, 1], metallicFactor=0, roughnessFactor=.6)))
        me = dict(name=name, primitives=[pr])
        if morphs:
            pr['targets'] = [dict(POSITION=s._acc(d.astype('<f4'), 'VEC3', 5126, None, True), NORMAL=s._acc(dn.astype('<f4'), 'VEC3', 5126)) for d, dn in morphs.values()]
            me['extras'] = dict(targetNames=list(morphs)); me['weights'] = [0] * len(morphs)
        s.meshes.append(me)
    def save(s, path, extras=None):
        nb = len(s.names); ix = {n: i for i, n in enumerate(s.names)}; nodes = []
        for n in s.names:
            b = s.b[n]; p = s.b[b['parent']]['head'] if b['parent'] else np.zeros(3); nodes.append(dict(name=n, translation=[float(x) for x in b['head'] - p]))
        for n in s.names:
            c = [ix[m] for m in s.names if s.b[m]['parent'] == n]
            if c: nodes[ix[n]]['children'] = c
        ibm = np.tile(np.eye(4, dtype='<f4'), (nb, 1, 1))
        for n in s.names: ibm[ix[n], 3, :3] = -s.b[n]['head']
        ib = s._acc(ibm.reshape(nb, 16), 'MAT4', 5126)
        roots = [ix[n] for n in s.names if not s.b[n]['parent']]
        for i, m in enumerate(s.meshes): nodes.append(dict(name=m['name'], mesh=i, skin=0)); roots.append(len(nodes) - 1)
        j = dict(asset=dict(version='2.0', generator='EVA-Studio'), scene=0, scenes=[dict(nodes=roots, extras=extras or {})], nodes=nodes, meshes=s.meshes, materials=s.mats, skins=[dict(inverseBindMatrices=ib, joints=list(range(nb)))], accessors=s.acc, bufferViews=s.bv, buffers=[dict(byteLength=len(s.bin))])
        J = json.dumps(j).encode(); J += b' ' * (-len(J) % 4); B = bytes(s.bin) + b'\0' * (-len(s.bin) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(B)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(B), 0x004E4942) + B)
