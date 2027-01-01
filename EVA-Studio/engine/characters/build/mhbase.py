"""CC0 MakeHuman base topology: loads the mesh, applies shape targets, and gives rig joints, skin weights and face shapes.
Everything here is unit metres, Y up, facing +Z (glTF convention)."""
import gzip, json, os, glob
import numpy as np
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/characters/base')
NV = 19158

def read_target(path):
    op = gzip.open if path.endswith('.gz') else open
    d = np.zeros((NV, 3), np.float32)
    with op(path, 'rt') as f:
        for l in f:
            p = l.split()
            if len(p) == 4 and p[0][0] != '#':
                d[int(p[0])] = [float(x) for x in p[1:]]
    return d * 0.1

_idx = {}
for p in glob.glob(BASE + '/targets/**/*.target*', recursive=True):
    _idx[os.path.basename(p).split('.target')[0]] = p

def T(name): return read_target(_idx[name])

class Base:
    def __init__(s):
        v, vt, s.faces, s.fuv, s.groups = [], [], [], [], {}
        g = 'body'
        for l in open(BASE + '/base.obj'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': v.append([float(x) * .1 for x in p[1:4]])
            elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
            elif p[0] == 'g': g = p[1]
            elif p[0] == 'f':
                a = [q.split('/') for q in p[1:]]
                s.groups.setdefault(g, []).append(len(s.faces))
                s.faces.append([int(q[0]) - 1 for q in a]); s.fuv.append([int(q[1]) - 1 for q in a])
        s.v = np.array(v, np.float32); s.vt = np.array(vt, np.float32)
    def apply(s, mods):
        """mods: {target: weight}. 'lr:' prefix applies to l- and r- versions."""
        for k, w in mods.items():
            for n in ([f'l-{k[3:]}', f'r-{k[3:]}'] if k.startswith('lr:') else [k]):
                s.v += T(n) * w
        return s
    def gverts(s, g): return np.unique([i for f in s.groups[g] for i in s.faces[f]])
    def rig(s):
        r = json.load(open(BASE + '/rigs/rig.mixamo.json'))['bones']
        def pos(d):
            if d['strategy'] == 'CUBE': return s.v[s.gverts(d['cube_name'])].mean(0)
            return s.v[d['vertex_indices']].mean(0)
        return {k.split(':')[1]: dict(head=pos(b['head']), tail=pos(b['tail']), parent=b['parent'].split(':')[-1] if b['parent'] else None) for k, b in r.items()}
    def weights(s):
        w = json.load(open(BASE + '/rigs/weights.mixamo.json'))['weights']
        names = [k.split(':')[1] for k in w]
        W = np.zeros((NV, len(names)), np.float32)
        for j, k in enumerate(w):
            for i, x in w[k]: W[i, j] = x
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
        return names, W

ARKIT = sorted(os.path.basename(p).split('.')[0] for p in glob.glob(BASE + '/targets/faceunits/*.target*'))
