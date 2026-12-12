# Compare two Goliath GLBs where it matters to the site (run with Blender's Python for numpy/mathutils):
#   blender --background --threads 1 --factory-startup --python scripts/blender/verify_goliath.py -- A.glb B.glb [--verts]
# - clip names, durations, key times, interpolation
# - per clip and drawing (t = 0, .125, .25 + .001, as goliathToon.setPose samples): each joint's
#   world deformation from rest, world(joint, t) @ world(joint, rest)^-1 -- what moves its vertices,
#   independent of the bone's local axes (Blender re-rolls them) and of the original's quantization
#   (its inverse bind matrices carry the dequantization, so they can't be compared directly)
# - the root bone's per-clip turn d = q_clip * q_rest^-1 in its parent's frame (goliathFigure.ts residuals)
# - materials, meshes, COLOR_0 presence
import sys, json, struct
import numpy as np
from mathutils import Quaternion, Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5122: np.int16, 5120: np.int8, 5125: np.uint32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

class G:
    def __init__(s, path):
        d = open(path, 'rb').read()
        l = struct.unpack('<I', d[12:16])[0]
        s.j = json.loads(d[20:20 + l]); s.bin = d[20 + l + 8:]
        s.names = [n.get('name', f'n{i}') for i, n in enumerate(s.j['nodes'])]
        s.parent = {}
        for i, n in enumerate(s.j['nodes']):
            for c in n.get('children', []): s.parent[c] = i
        s.anims = {a['name']: a for a in s.j['animations']}
        s.ibm = {}
        for sk in s.j['skins']:
            m = s.acc(sk['inverseBindMatrices'])
            for k, jn in enumerate(sk['joints']): s.ibm.setdefault(jn, Matrix(m[k].reshape(4, 4).T.tolist()))
    def acc(s, i):
        a = s.j['accessors'][i]; bv = s.j['bufferViews'][a['bufferView']]
        dt = CT[a['componentType']]; n = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride', 0); size = np.dtype(dt).itemsize * n
        if stride and stride != size:
            raw = np.frombuffer(s.bin, np.uint8, a['count'] * stride, off).reshape(a['count'], stride)[:, :size].copy()
            arr = raw.view(dt).reshape(a['count'], n)
        else:
            arr = np.frombuffer(s.bin, dt, a['count'] * n, off).reshape(a['count'], n)
        arr = arr.astype(np.float64)
        if a.get('normalized'):
            arr = {np.int16: lambda x: np.maximum(x / 32767, -1), np.uint16: lambda x: x / 65535, np.int8: lambda x: np.maximum(x / 127, -1), np.uint8: lambda x: x / 255}[dt](arr)
        return arr
    def local(s, i, over):
        n = s.j['nodes'][i]
        t = over.get((i, 'translation'), n.get('translation', [0, 0, 0]))
        r = over.get((i, 'rotation'), n.get('rotation', [0, 0, 0, 1]))
        sc = over.get((i, 'scale'), n.get('scale', [1, 1, 1]))
        q = Quaternion((r[3], r[0], r[1], r[2]))
        return Matrix.Translation(t) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1))
    def sample(s, clip, t):
        a = s.anims[clip]; over = {}
        for ch in a['channels']:
            sm = a['samplers'][ch['sampler']]
            ts = s.acc(sm['input'])[:, 0]; vs = s.acc(sm['output'])
            k = max(0, np.searchsorted(ts, t, side='right') - 1)
            if sm['interpolation'] == 'STEP' or k >= len(ts) - 1: v = vs[k]
            else:
                f = (t - ts[k]) / (ts[k + 1] - ts[k]); v = vs[k] * (1 - f) + vs[k + 1] * f
            over[(ch['target']['node'], ch['target']['path'])] = list(v)
        return over
    def world(s, over):
        W = {}
        def w(i):
            if i in W: return W[i]
            m = s.local(i, over)
            if i in s.parent: m = w(s.parent[i]) @ m
            W[i] = m; return m
        for i in range(len(s.j['nodes'])): w(i)
        return W
    def byname(s, W): return {s.names[i]: m for i, m in W.items()}

A, B = G(argv[0]), G(argv[1])
print('CLIPS A', sorted(A.anims), 'B', sorted(B.anims))
for c in sorted(A.anims):
    def info(g):
        a = g.anims[c]; ins = {tuple(np.round(g.acc(sm['input'])[:, 0], 4)) for sm in a['samplers']}
        return len(a['channels']), {sm['interpolation'] for sm in a['samplers']}, ins
    print('CLIP', c, 'A', info(A), 'B', info(B))
jointsA = {A.names[j] for sk in A.j['skins'] for j in sk['joints']}
jointsB = {B.names[j] for sk in B.j['skins'] for j in sk['joints']}
print('JOINTS A', len(jointsA), 'B', len(jointsB), 'missing in B', sorted(jointsA - jointsB))
rootA, rootB = A.names.index('root'), B.names.index('root')
print('ROOT parent A', A.names[A.parent[rootA]] if rootA in A.parent else None, 'B', B.names[B.parent[rootB]] if rootB in B.parent else None)
WA0, WB0 = A.byname(A.world({})), B.byname(B.world({}))
pA = WA0[A.names[A.parent[rootA]]] if rootA in A.parent else Matrix(); pB = WB0[B.names[B.parent[rootB]]] if rootB in B.parent else Matrix()
print('ROOT parent world rotation A', [round(x, 4) for x in pA.to_quaternion()], 'B', [round(x, 4) for x in pB.to_quaternion()])
restA = Quaternion([A.j['nodes'][rootA].get('rotation', [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)])
restB = Quaternion([B.j['nodes'][rootB].get('rotation', [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)])
skinB_ibm = {B.names[j]: B.ibm[j] for j in B.ibm}
skinA_ibm = {A.names[j]: A.ibm[j] for j in A.ibm}
for c in sorted(A.anims):
    for d in range(3):
        t = d * 0.125 + 0.001
        oa, ob = A.sample(c, t), B.sample(c, t)
        WA, WB = A.byname(A.world(oa)), B.byname(B.world(ob))
        errs = {}
        for jn in jointsA & jointsB:
            Sa = WA[jn] @ WA0[jn].inverted(); Sb = WB[jn] @ WB0[jn].inverted()
            e = max(abs(Sa[r][k] - Sb[r][k]) for r in range(3) for k in range(4))
            pe = (WA[jn].translation - WB[jn].translation).length
            errs[jn] = max(e, pe)
        worst = sorted(errs.items(), key=lambda kv: -kv[1])[:4]
        qa = Quaternion([oa.get((rootA, 'rotation'), [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)]) @ restA.inverted()
        qb = Quaternion([ob.get((rootB, 'rotation'), [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)]) @ restB.inverted()
        dq = qa.rotation_difference(qb).angle
        hd = (WA['head'].translation - WB['head'].translation).length
        print(f'POSE {c} d{d}: root-turn diff {np.degrees(dq):.4f} deg, head pos diff {hd:.4f} m, max deform diff {max(errs.values()):.4f}, worst {[(k, round(v, 3)) for k, v in worst]}')
for g, nm in ((A, 'A'), (B, 'B')):
    mats = [m['name'] for m in g.j['materials']]
    meshes = {}
    for n in g.j['nodes']:
        if 'mesh' in n:
            prims = g.j['meshes'][n['mesh']]['primitives']
            meshes[n['name']] = ('COLOR_0' in prims[0]['attributes'], len(prims))
    nocol = [k for k, v in meshes.items() if not v[0]]
    print(f'ASSET {nm}: {len(meshes)} meshes, materials {sorted(mats)}, without COLOR_0 {nocol}, skins {len(g.j["skins"])}, ext {g.j.get("extensionsUsed")}')

# Vertex check (same vertex order needed, e.g. a float GLB vs its quantized copy): every mesh's skinned
# vertices in world space, at rest and at drawing 0 of every clip; reports the worst offset in metres.
def skinned(g, over):
    W = g.world(over); out = {}
    for i, n in enumerate(g.j['nodes']):
        if 'mesh' not in n: continue
        prim = g.j['meshes'][n['mesh']]['primitives'][0]; at = prim['attributes']
        P = np.c_[g.acc(at['POSITION']), np.ones(g.j['accessors'][at['POSITION']]['count'])]
        if 'skin' in n:
            sk = g.j['skins'][n['skin']]; ibm = g.acc(sk['inverseBindMatrices'])
            M = np.array([np.array(W[jn]) @ ibm[k].reshape(4, 4).T for k, jn in enumerate(sk['joints'])])
            J = g.acc(at['JOINTS_0']).astype(int); Wt = g.acc(at['WEIGHTS_0']); Wt = Wt / Wt.sum(1, keepdims=True)
            V = sum(Wt[:, k, None] * np.einsum('nij,nj->ni', M[J[:, k]], P) for k in range(4))[:, :3]
        else:
            V = (np.array(W[i]) @ P.T).T[:, :3]
        out[n['name']] = V
    return out
if '--verts' in argv:
    for c in [None] + sorted(A.anims):
        va, vb = skinned(A, A.sample(c, 0.001) if c else {}), skinned(B, B.sample(c, 0.001) if c else {})
        errs = {k: float(np.abs(va[k] - vb[k]).max()) for k in va if k in vb and va[k].shape == vb[k].shape}
        skipped = [k for k in va if k not in errs]
        w = max(errs, key=errs.get)
        print(f'VERTS {c or "rest"}: {len(errs)} meshes, max offset {errs[w] * 1000:.2f} mm ({w}), median mesh {np.median(list(errs.values())) * 1000:.3f} mm, body {errs.get("Body", 0) * 1000:.3f} mm, skipped {skipped}')

# Clips only B has (e.g. fall_reach): their key layout, and their root turn against a clip both share,
# --same-root NEW=REF (goliathFigure.ts needs the new clip's whole-figure attitude to match REF's).
for c in sorted(set(B.anims) - set(A.anims)):
    a = B.anims[c]
    ins = {tuple(np.round(B.acc(sm['input'])[:, 0], 4)) for sm in a['samplers']}
    print('NEWCLIP', c, len(a['channels']), {sm['interpolation'] for sm in a['samplers']}, ins)
for pair in [x.split('=') for x in argv if '=' in x and x.split('=')[0] in B.anims]:
    new, ref = pair
    for d in range(3):
        t = d * 0.125 + 0.001
        qn = Quaternion([B.sample(new, t).get((rootB, 'rotation'), [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)])
        qr = Quaternion([A.sample(ref, t).get((rootA, 'rotation'), [0, 0, 0, 1])[k] for k in (3, 0, 1, 2)])
        dn = qn @ restB.inverted(); dr = qr @ restA.inverted()
        WN, WR = B.byname(B.world(B.sample(new, t))), A.byname(A.world(A.sample(ref, t)))
        print(f'SAMEROOT {new} vs original {ref} d{d}: root-turn diff {np.degrees(dn.rotation_difference(dr).angle):.4f} deg, hips pos diff {(WN["hips"].translation - WR["hips"].translation).length:.4f} m')
