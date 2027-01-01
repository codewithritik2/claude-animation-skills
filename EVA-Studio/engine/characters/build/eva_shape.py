"""EVA's body and face proportions, tuned against references/ (Five-View turnaround for the body, Neon Host portrait for the face)."""
import numpy as np
from mhbase import Base, T
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

MACRO = {'caucasian-female-young': .8, 'asian-female-young': .2,
  'universal-female-young-averagemuscle-averageweight': .75, 'universal-female-young-averagemuscle-minweight': .25,
  'female-young-averagemuscle-averageweight-maxcup-maxfirmness': .72}
BODY = {'measure-waist-circ-decr': 1.0, 'measure-hips-circ-incr': .5, 'hip-scale-horiz-incr': .1, 'buttocks-volume-incr': .35,
  'measure-neck-circ-decr': .6, 'neck-scale-vert-decr': .25, 'breast-trans-up': 1.0, 'breast-volume-vert-up': .4, 'breast-point-decr': 1.0, 'lr:upperarm-fat-decr': .8,
  'upperlegs-height-incr': .3, 'lowerlegs-height-incr': .45, 'stomach-tone-incr': .3}
FACE = {'head-oval': .35, 'head-round': .12, 'head-scale-horiz-decr': .85, 'head-scale-vert-decr': .8, 'head-age-decr': .08, 'head-fat-incr': .0,
  'chin-width-decr': .35, 'chin-triangle': .1, 'chin-prominent-incr': .45, 'chin-prognathism-incr': .1, 'chin-height-incr': .05,
  'lr:cheek-bones-incr': .35, 'lr:cheek-volume-incr': .2, 'lr:cheek-inner-incr': .35,
  'nose-scale-horiz-decr': .35, 'nose-point-width-decr': .25, 'nose-nostrils-width-decr': .35, 'nose-width1-decr': .35,
  'nose-width2-decr': .3, 'nose-point-up': .08, 'nose-hump-decr': .3, 'nose-volume-decr': .2, 'nose-scale-depth-decr': .4, 'nose-scale-vert-decr': .35, 'nose-curve-concave': .1, 'nose-greek-incr': .15,
  'mouth-upperlip-volume-incr': .05, 'mouth-lowerlip-volume-incr': .15, 'mouth-upperlip-height-incr': .3, 'mouth-lowerlip-height-incr': .25,
  'mouth-cupidsbow-incr': .5, 'mouth-scale-horiz-incr': .2, 'mouth-philtrum-volume-decr': .5, 'mouth-angles-up': .25, 'mouth-trans-up': .2,
  'lr:eye-scale-incr': .5, 'lr:eye-corner2-up': 1.0, 'lr:eye-corner1-down': .2, 'lr:eye-height2-incr': .1, 'eyeBlinkLeft': .05, 'eyeBlinkRight': .05, 'eyeSquintLeft': .2, 'eyeSquintRight': .2,
  'lr:eye-bag-decr': .8, 'lr:eye-push1-out': .15, 'eyebrows-trans-backward': 1.0, 'eyebrows-angle-up': .3, 'forehead-trans-forward': .25, 'forehead-temple-incr': .3, 'lr:ear-scale-decr': .5, 'lr:ear-wing-decr': .4}
EYE_SCALE, HEAD_SCALE = 1.42, 1.16

def eva():
    """Returns the Base with .v shaped as EVA and .S, the per-vertex scale that face-shape deltas need after the local enlargements."""
    b = Base().apply(MACRO).apply(BODY).apply(FACE)
    b.S = np.ones((len(b.v), 3), np.float32)
    def grow(c, k):                       # scale by (1+k) around c, k per vertex
        k = k[:, None] * np.ones(3) if k.ndim == 1 else k
        b.v = (b.v + (b.v - c) * k).astype(np.float32); b.S *= 1 + k
    v = b.v
    for side in 'lr':                     # larger almond eyes; eyeball, lids and lashes move together
        c = v[b.gverts(f'helper-{side}-eye')].mean(0)
        q = (v - c) * [1 if side == 'l' else -1, 1, 1]; d = np.linalg.norm(q * np.stack([np.where(q[:, 0] > 0, 1.35, .85), np.ones(len(q)), np.full(len(q), .8)], 1), axis=1)   # fades fast toward the temple so the cheekbones stay narrow
        k = (EYE_SCALE - 1) * (1 - ss(.016, .046, d))
        k[b.gverts(f'helper-{side}-eye')] = EYE_SCALE - 1
        for g in b.groups:
            if g.startswith(f'helper-{side}-eyelashes'): k[b.gverts(g)] = EYE_SCALE - 1
        kz = k * (1 - ss(.013, .024, d)); kz[k == EYE_SCALE - 1] = EYE_SCALE - 1   # only the lids grow forward, never the brow or cheek
        grow(c, np.stack([k, k, kz], 1))
        b.v[:, 0] += (.005 if side == 'l' else -.005) * k / (EYE_SCALE - 1)   # wider set, as on the sheet
        b.v[:, 2] -= .003 * k / (EYE_SCALE - 1)   # keep the bigger eyes set into the sockets
    n = b.rig()['Head']['head']
    head = ss(n[1] - .03, n[1] + .07, b.v[:, 1]) * (np.abs(b.v[:, 0]) < .2)
    grow(np.array([0, n[1], n[2]]), head * (HEAD_SCALE - 1))
    smooth_face(b)
    b.v[:, 1] -= b.v[b.gverts('body'), 1].min()
    return b

def smooth_face(b, it=8):
    """Relaxes cheeks, temples, forehead and under-eye while leaving lids, lips, nose tip, ears and nostrils sculpted."""
    import scipy.sparse as sp
    body = b.groups['body']; E = set()
    for f in body:
        q = b.faces[f]
        for i in range(len(q)): E.add((q[i], q[i - 1])); E.add((q[i - 1], q[i]))
    E = np.array(list(E)); n = len(b.v)
    A = sp.csr_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)); A = sp.diags(1 / np.maximum(A.sum(1).A1 if hasattr(A.sum(1), 'A1') else np.asarray(A.sum(1)).ravel(), 1)) @ A
    v = b.v; m = np.zeros(n); m[b.gverts('body')] = 1
    hy = b.rig()['Head']['head'][1]
    m *= ss(hy + .02, hy + .05, v[:, 1]) * ss(.0, .03, v[:, 2])
    for s in 'lr':
        c = v[b.gverts(f'helper-{s}-eye')].mean(0); d = np.linalg.norm((v - c) * [.8, 1.1, .6], axis=1); m *= ss(.0155, .024, d)
    teeth = v[b.gverts('helper-upper-teeth')]; mc = np.array([0, teeth[:, 1].min(), teeth[:, 2].max()])
    m *= ss(.022, .036, np.linalg.norm((v - mc) * [.75, 1.1, .5], axis=1))
    front = v[(np.abs(v[:, 0]) < .004) & (m >= 0) & (v[:, 1] > hy)]; tip = front[front[:, 2].argmax()]
    m *= ss(.014, .03, np.linalg.norm((v - tip) * [1, .8, .6], axis=1)) * (1 - ss(.055, .065, np.abs(v[:, 0])))
    c = v[(np.isin(np.arange(n), b.gverts("body"))) & (v[:, 1] > hy - .42) & (v[:, 1] < hy - .20) & (np.abs(v[:, 0]) < .12)]; c = c[c[:, 2].argmax()]   # round the chest under the knit top
    q = np.zeros(n); q[b.gverts('body')] = 1; q *= np.exp(-(((np.abs(v[:, 0]) - abs(c[0])) / .075) ** 2 + ((v[:, 1] - c[1]) / .075) ** 2) ** 2) * (v[:, 2] > .0)
    from scipy.spatial import cKDTree   # kernel average on area-weighted samples, so dense edge loops do not pinch the surface
    w = np.zeros(n)
    for f in body: k = b.faces[f]; p0 = v[k]; w[k] += np.linalg.norm(np.cross(p0[2] - p0[0], p0[-1] - p0[1])) / 2
    near = np.where((q > .01) | ((np.abs(v[:, 0]) < .2) & (v[:, 2] > .0) & (np.abs(v[:, 1] - c[1]) < .18) & (w > 0)))[0]; near = near[w[near] > 0]; tr = cKDTree(v[near]); new = v.copy()
    for i in np.where(q > .01)[0]:
        j = near[tr.query_ball_point(v[i], .075)]; X = (v[j] - v[i])[:, :2]; g = w[j] * np.exp(-(X ** 2).sum(1) / (2 * .027 ** 2)); M = np.c_[np.ones(len(j)), X]; new[i, 2] = v[i, 2] * (1 - q[i]) + q[i] * (np.linalg.lstsq(M * np.sqrt(g)[:, None], v[j, 2] * np.sqrt(g), rcond=None)[0][0])
    b.v = new.astype(np.float32)
    for _ in range(it): b.v = (b.v + (A @ b.v - b.v) * (m * .6)[:, None]).astype(np.float32)
