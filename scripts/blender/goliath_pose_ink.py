"""Pose ink: hand-placed interior lines per key pose (Imageworks style: lines drawn per pose, not one rule set).

Called from goliath_acting.build_acting() after every clip exists. Each SET is drawn for one key pose, seen from
that beat's page camera, and becomes its own skinned mesh, InkSet_<name> (material `ink`, the same rigged
ribbons as goliath_ink.py: tapered, a few mm off the skin, weights blended from the surface under them). The
page shows a set only in its clips (SETS[...]['clips']); every set is hidden elsewhere.

How a stroke is placed: its control points come from the posed rig at drawing 0 of the set's clip, either
  ('L', bone, t, a)       a point on the limb: t along the bone, a = fraction of the limb's on-screen half
                          width across it (-1..1, measured by ray casts from the camera), or
  ('F', bone, (dx,dy,dz)) a rest-space offset from the bone's head, carried by the bone (face lines).
The spline through them is cast from the page camera onto the posed surface; a sample is kept only where the
target mesh is the first thing the camera sees (nothing drawn on hidden sides or under armour). Each kept hit is
taken back to rest through its triangle (barycentric), and the ribbon is built in rest with that triangle's
normal and blended skin weights, so it rides the skin in every drawing of the clip.
"""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform, intersect_point_tri

REACH_CAM = (0.179, -0.962, 0.207)     # goliath_performance.REACH_CAM (NYC key)
FACE_CAM = (0.274, -0.952, 0.134)      # goliath_performance.FACE_CAM (punchline key)
LEDGE_CAM = (0.0, -1.0, 0.1)           # the ledge beats, front

# name: clip to draw on, clips that show it, camera (clip frame, toward the camera), strokes (name, width m, anchors)
SETS = {
    # reach: from the NYC lens the arm comes straight at the camera, so the open hand and bracer hide it; the
    # tension is drawn where it shows, in the splayed hand: a tendon fan from the palm heel and the wrist crease
    'reach': dict(clip='fall_reach', clips=('fall_reach', 'reach_over'), cam=REACH_CAM, strokes=[
        ('palm_tension1', 0.010, [('L', 'hand_open_R', 0.15, -0.15), ('L', 'hand_open_R', 0.7, -0.35), ('L', 'hand_open_R', 1.15, -0.55)], 'HandOpen_R'),
        ('palm_tension2', 0.011, [('L', 'hand_open_R', 0.2, 0.05), ('L', 'hand_open_R', 0.75, 0.05), ('L', 'hand_open_R', 1.2, 0.05)], 'HandOpen_R'),
        ('palm_tension3', 0.010, [('L', 'hand_open_R', 0.15, 0.25), ('L', 'hand_open_R', 0.7, 0.45), ('L', 'hand_open_R', 1.1, 0.6)], 'HandOpen_R'),
        ('wrist_crease', 0.012, [('L', 'hand_open_R', 0.08, -0.75), ('L', 'hand_open_R', 0.05, 0.0), ('L', 'hand_open_R', 0.08, 0.75)], 'HandOpen_R'),
    ]),
    # wind-up: the cocked elbow folds, the shoulder bunches, the trousers fold at the drawn-up hip and knee
    'windup': dict(clip='reach_antic', clips=('reach_antic',), cam=REACH_CAM, strokes=[
        ('elbow_crease', 0.014, [('L', 'forearm_R', 0.04, -0.7), ('L', 'forearm_R', 0.02, 0.0), ('L', 'forearm_R', 0.06, 0.6)]),
        ('shoulder_bunch', 0.012, [('L', 'upper_arm_R', 0.12, -0.7), ('L', 'upper_arm_R', 0.06, 0.0), ('L', 'upper_arm_R', 0.12, 0.7)]),
        ('hip_fold_R', 0.013, [('L', 'thigh_R', 0.15, -0.8), ('L', 'thigh_R', 0.1, 0.0), ('L', 'thigh_R', 0.18, 0.75)], 'Trousers'),
        ('knee_fold_L', 0.010, [('L', 'thigh_L', 0.55, -0.6), ('L', 'thigh_L', 0.5, 0.1), ('L', 'thigh_L', 0.58, 0.6)], 'Trousers'),
    ]),
    # take: brows flung up (arcs over them) and a forehead line (beard and moustache hide the mouth's corners)
    'take': dict(clip='fall_face', clips=('fall_face',), cam=FACE_CAM, strokes=[
        ('brow_arc_L', 0.011, [('F', 'brow_L', (-0.06, 0, 0.045)), ('F', 'brow_L', (0.0, 0, 0.065)), ('F', 'brow_L', (0.07, 0, 0.05))]),
        ('brow_arc_R', 0.011, [('F', 'brow_R', (0.06, 0, 0.045)), ('F', 'brow_R', (0.0, 0, 0.065)), ('F', 'brow_R', (-0.07, 0, 0.05))]),
        ('forehead', 0.008, [('F', 'brow_R', (0.03, 0, 0.095)), ('F', 'brow_R', (0.115, 0, 0.105)), ('F', 'brow_L', (-0.03, 0, 0.095))]),
    ]),
    # squash: the nose bridge scrunched and both elbows folded tight (the tucked head hides crow's feet)
    'squash': dict(clip='face_antic', clips=('face_antic',), cam=FACE_CAM, strokes=[
        ('nose_scrunch', 0.007, [('F', 'eyes', (-0.035, -0.03, 0.0)), ('F', 'eyes', (0.0, -0.03, 0.008)), ('F', 'eyes', (0.035, -0.03, 0.0))]),
        ('elbow_fold_L', 0.012, [('L', 'forearm_L', 0.05, -0.7), ('L', 'forearm_L', 0.02, 0.0), ('L', 'forearm_L', 0.05, 0.7)]),
        ('elbow_fold_R', 0.012, [('L', 'forearm_R', 0.05, -0.7), ('L', 'forearm_R', 0.02, 0.0), ('L', 'forearm_R', 0.05, 0.7)]),
    ]),
    # windmill: strain down the bare stretch of both upper arms (pauldrons and bracers cover the rest)
    'windmill': dict(clip='tip_antic', clips=('tip_antic', 'hit'), cam=LEDGE_CAM, strokes=[
        ('arm_strain_R', 0.012, [('L', 'upper_arm_R', 0.05, 0.45), ('L', 'upper_arm_R', 0.2, 0.4), ('L', 'upper_arm_R', 0.36, 0.35)]),
        ('arm_strain_L', 0.012, [('L', 'upper_arm_L', 0.08, -0.45), ('L', 'upper_arm_L', 0.35, -0.4), ('L', 'upper_arm_L', 0.6, -0.35)]),
        ('arm_strain_L2', 0.009, [('L', 'upper_arm_L', 0.12, 0.45), ('L', 'upper_arm_L', 0.55, 0.4)]),
    ]),
}
TARGET = 'Body'
OFFSET = 0.004
WEIGHT = 1.7     # line weight: the page sees him small; these must read at that size


def _catmull(pts, n):
    P = [pts[0]] + pts + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(n):
            t = s / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1]); return out


class Scene:
    """The posed clip at one drawing: one BVH over every visible mesh, each triangle mapped back to its rest mesh."""
    def __init__(self, arm, act, frame=0):
        arm.data.pose_position = 'POSE'; arm.animation_data.action = act
        bpy.context.scene.frame_set(frame); bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        co, tris, self.owner, self.start, self.posed = [], [], [], {}, {}
        for ob in bpy.data.objects:
            if ob.type != 'MESH' or ob.name.startswith('InkSet_') or not ob.data.materials or ob.data.materials[0].name == 'ink': continue
            e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
            base = len(co); M = e.matrix_world
            self.start[ob.name] = len(tris); self.posed[ob.name] = [M @ v.co for v in me.vertices]
            co.extend(self.posed[ob.name])
            for lt in me.loop_triangles:
                tris.append(tuple(base + i for i in lt.vertices)); self.owner.append(ob.name)
            e.to_mesh_clear()
        self.bvh = BVHTree.FromPolygons(co, tris); self.rest = {}

    def _rest(self, name):
        if name not in self.rest:
            ob = bpy.data.objects[name]; me = ob.data; me.calc_loop_triangles()
            groups = {g.index: g.name for g in ob.vertex_groups}
            self.rest[name] = ([tuple(lt.vertices) for lt in me.loop_triangles], [v.co.copy() for v in me.vertices],
                               [[(groups[g.group], g.weight) for g in v.groups if g.weight > 1e-4] for v in me.vertices])
        return self.rest[name]

    def cast(self, p, cam, target):
        """First surface the camera sees through p: (posed point, triangle index) if it is the target, else None."""
        loc, nor, idx, _ = self.bvh.ray_cast(p + cam * 30, -cam)
        if loc is None or self.owner[idx] != target: return None
        return loc, idx

    def to_rest(self, loc, idx):
        name = self.owner[idx]; tri, rco, rw = self._rest(name); posed = self.posed[name]
        a, b, c = tri[idx - self.start[name]]; pa, pb, pc = posed[a], posed[b], posed[c]
        ra, rb, rc = rco[a], rco[b], rco[c]
        r = barycentric_transform(loc, pa, pb, pc, ra, rb, rc)
        n = (rb - ra).cross(rc - ra).normalized()
        area = lambda x, y, z: (y - x).cross(z - x).length
        tot = area(pa, pb, pc) or 1e-9
        wa, wb, wc = area(loc, pb, pc) / tot, area(pa, loc, pc) / tot, area(pa, pb, loc) / tot
        w = {}
        for vi, k in ((a, wa), (b, wb), (c, wc)):
            for g, x in rw[vi]: w[g] = w.get(g, 0) + x * k
        return r, n, w


def _anchor(sc, arm, a, cam, target):
    pbs = arm.pose.bones; M = arm.matrix_world
    if a[0] == 'F':
        b = arm.data.bones[a[1]]; rest = b.head_local + Vector(a[2])
        return M @ (pbs[a[1]].matrix @ b.matrix_local.inverted() @ rest)
    _, bone, t, frac = a
    pb = pbs[bone]; A = M @ pb.head.lerp(pb.tail, t)
    ax = (M.to_3x3() @ (pb.tail - pb.head)); ax = (ax - cam * ax.dot(cam)).normalized()
    across = ax.cross(cam).normalized() * (1 if frac >= 0 else -1)
    if sc.cast(A, cam, target) is None: return None
    s, step = 0.0, 0.004
    while s < 0.8 and sc.cast(A + across * (s + step), cam, target) is not None: s += step
    return A + across * s * abs(frac)


def build_set(arm, name, spec):
    act = bpy.data.actions[spec['clip']]
    sc = Scene(arm, act, 0)
    cam = Vector(spec['cam']).normalized()
    verts, faces, weights, fnor, report = [], [], [], [], []
    for st in spec['strokes']:
        sname, width, anchors = st[:3]; target = st[3] if len(st) > 3 else TARGET
        pts = [_anchor(sc, arm, a, cam, target) for a in anchors]
        pts = [p for p in pts if p is not None]
        if len(pts) < 2: report.append((sname, 'no anchors')); continue
        runs, cur = [], []
        tol = 0.12 if anchors[0][0] == 'F' else 0.4     # the hit must be this close to the stroke, not a part in front of it
        for p in _catmull(pts, 8):
            h = sc.cast(p, cam, target)
            if h and (h[0] - p).length < tol: cur.append(sc.to_rest(*h))
            elif cur: runs.append(cur); cur = []
        if cur: runs.append(cur)
        run = max(runs, key=len) if runs else []
        if len(run) < 4: report.append((sname, 'hidden', len(run))); continue
        nors = [n for _, n, _ in run]
        nors = [(nors[max(i - 1, 0)] + nors[i] * 2 + nors[min(i + 1, len(nors) - 1)]).normalized() for i in range(len(nors))]
        L = len(run); base = len(verts)
        for i, ((p, _, w), n) in enumerate(zip(run, nors)):
            tng = (run[min(i + 1, L - 1)][0] - run[max(i - 1, 0)][0]).normalized()
            side = tng.cross(n).normalized()
            t = i / (L - 1)
            wd = WEIGHT * width * (0.15 + 0.85 * math.sin(math.pi * t) ** 0.7) * 0.5
            for sgn in (-1, 1):
                verts.append(p + n * OFFSET + side * wd * sgn); weights.append(w)
        for i in range(L - 1):
            a = base + 2 * i; faces.append((a, a + 2, a + 3, a + 1)); fnor.append(nors[i] + nors[i + 1])
        report.append((sname, L))
    me = bpy.data.meshes.new(f'InkSet_{name}')
    me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    for poly, fn in zip(me.polygons, fnor):
        if poly.normal.dot(fn) < 0: poly.flip()
    me.update()
    ob = bpy.data.objects.new(f'InkSet_{name}', me); bpy.context.scene.collection.objects.link(ob)
    me.materials.append(bpy.data.materials['ink'])
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for d in ca.data: d.color = (1, 1, 0, 1)
    me.color_attributes.active_color = ca
    for i, wl in enumerate(weights):
        top = sorted(wl.items(), key=lambda kv: -kv[1])[:4]      # glTF carries four influences
        tot = sum(x for _, x in top) or 1
        for g, x in top:
            vg = ob.vertex_groups.get(g) or ob.vertex_groups.new(name=g)
            vg.add([i], x / tot, 'REPLACE')
    ob.parent = arm
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    print('POSE_INK', name, 'clips', spec['clips'], 'strokes', report, 'verts', len(verts))
    return ob


def build_pose_ink(arm):
    out = {name: build_set(arm, name, spec).name for name, spec in SETS.items()}
    print('POSE_INK sets', out)
    return out
