# Blender 4.5: rebuild Goliath with authored ink lines and stronger fall poses.
#
#   blender --background --threads 1 --factory-startup \
#     --python scripts/blender/goliath_ink.py -- public/models/goliath.glb public/models/goliath-ink.glb
#
# What it does, in order (every number below is authored; nothing is traced from every edge):
#   1. imports goliath.glb (rig, 7 STEP clips of 3 held drawings, part materials, COLOR_0)
#   2. INK: hand-placed strokes (brows, frown knot, nose, under-eye, cheek, elbow creases, trouser
#      and cape folds) given in rest-pose coordinates (Z up, he faces -Y, +X is his left), projected
#      onto the surface they belong to, cape folds snapped into the nearest real fold valley, built as
#      tapered ribbons a few mm off the skin, and skinned with the weights of the nearest vertex of the
#      surface under them, so they ride their bones like painted lines. One mesh, "InkLines", material "ink".
#   3. POSES: additive anatomical rotations on the fall clips (fall_a, fall_b, fall_c, a touch of tip):
#      C/S action lines through the spine, one limb reaching and one tucked, cape chains billowing and
#      wrapping over a leg. The root bone is never touched (goliathFigure.ts measures each clip's whole-
#      figure turn from it); stand / hit / landed are unchanged. Drawings 1 and 2 carry slightly more /
#      less of the edit than drawing 0, so the boil reads as follow-through, not jitter.
#   4. exports GLB with STEP keys kept (no resampling), every bone, COLOR_0, Y up.
import bpy, bmesh, sys, math
from mathutils import Vector, Quaternion, Matrix, kdtree
from mathutils.bvhtree import BVHTree

# Importable: goliath_performance.py layers its second pass on these functions (load, build_ink,
# edit_quat, apply_poses, export); run directly, it does the first pass alone.
arm = None

def load(src):
    global arm
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)   # importer's bone-shape helper
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    arm.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    CACHE.clear()
    return arm

# ---------------------------------------------------------------- 1. ink strokes
# (target mesh, ray side, width m, offset m, mirror, points [(x, z)] or [(x, y)] for 'top'), rest pose.
# ray 'front' shoots +Y from in front of him; 'back' shoots -Y from behind.
FACE, BODY, CAPE, TROU = 'Body', 'Body', 'Cape', 'Trousers'
STROKES = [
    # heavy brows, sloping down into a scowl; a short frown knot between them
    ('brow',      FACE, 'front', 0.017, 0.004, True,  [(-0.205, 3.318), (-0.155, 3.333), (-0.10, 3.322), (-0.05, 3.296)]),
    ('frown',     FACE, 'front', 0.007, 0.004, True,  [(-0.024, 3.352), (-0.018, 3.322), (-0.014, 3.298)]),
    # one nose line, on the shadow side (key comes from his right, -X), hooking round the nostril
    ('nose',      FACE, 'front', 0.009, 0.004, False, [(0.028, 3.262), (0.034, 3.215), (0.040, 3.168), (0.058, 3.142), (0.072, 3.150)]),
    # under-eye bags and cheekbone crease
    ('undereye',  FACE, 'front', 0.006, 0.004, True,  [(-0.148, 3.230), (-0.118, 3.212), (-0.082, 3.212)]),
    ('cheek',     FACE, 'front', 0.008, 0.004, True,  [(-0.058, 3.160), (-0.088, 3.140), (-0.118, 3.122)]),
    # inner elbow creases (A-pose: elbow at (+-1.50, 2.13), arm running down-out at ~45 deg)
    ('elbow',     BODY, 'front', 0.012, 0.004, True,  [(-1.448, 2.090), (-1.498, 2.118), (-1.548, 2.172)]),
    # trousers: two pull folds per leg between kilt and greave, not mirrored exactly
    ('trouL1',    TROU, 'front', 0.011, 0.004, False, [(0.27, 1.28), (0.35, 1.22), (0.45, 1.19)]),
    ('trouL2',    TROU, 'front', 0.009, 0.004, False, [(0.49, 1.12), (0.42, 1.08), (0.36, 1.07)]),
    ('trouR1',    TROU, 'front', 0.011, 0.004, False, [(-0.28, 1.25), (-0.36, 1.20), (-0.44, 1.18)]),
    ('trouR2',    TROU, 'front', 0.009, 0.004, False, [(-0.47, 1.10), (-0.39, 1.05)]),
    # cape: long folds fanning from the shoulders, snapped into the real valleys of the cloth
    ('capeF1',    CAPE, 'back',  0.022, 0.007, False, [(-0.62, 2.25), (-0.70, 1.70), (-0.78, 1.15), (-0.86, 0.62)]),
    ('capeF2',    CAPE, 'back',  0.016, 0.007, False, [(-0.24, 2.05), (-0.27, 1.50), (-0.30, 0.95)]),
    ('capeF3',    CAPE, 'back',  0.022, 0.007, False, [(0.10, 2.30), (0.14, 1.75), (0.17, 1.20), (0.20, 0.70)]),
    ('capeF4',    CAPE, 'back',  0.016, 0.007, False, [(0.46, 2.10), (0.56, 1.55), (0.66, 1.00)]),
    ('capeF5',    CAPE, 'back',  0.014, 0.007, False, [(0.80, 1.60), (0.90, 1.10), (0.96, 0.66)]),
]

def rest_mesh(name):
    o = bpy.data.objects[name]
    dg = bpy.context.evaluated_depsgraph_get()
    e = o.evaluated_get(dg); me = e.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(e.matrix_world)
    bm.verts.ensure_lookup_table()
    bvh = BVHTree.FromBMesh(bm)
    kd = kdtree.KDTree(len(bm.verts))
    for v in bm.verts: kd.insert(v.co, v.index)
    kd.balance()
    groups = {g.index: g.name for g in o.vertex_groups}
    w = [[(groups[g.group], g.weight) for g in v.groups if g.weight > 1e-4] for v in o.data.vertices]
    e.to_mesh_clear(); bm.free()
    return {'bvh': bvh, 'kd': kd, 'w': w}

CACHE = {}
def hit(target, side, x, z):
    if target not in CACHE: CACHE[target] = rest_mesh(target)
    m = CACHE[target]
    if side == 'front': o, d = Vector((x, -5, z)), Vector((0, 1, 0))
    else: o, d = Vector((x, 5, z)), Vector((0, -1, 0))
    loc, nor, _, _ = m['bvh'].ray_cast(o, d)
    return (loc, nor) if loc else (None, None)

def valley(target, x, z, span=0.09):
    # the deepest point of the cloth near (x, z) seen from behind: the fold's valley
    best = None
    for k in range(-6, 7):
        xx = x + span * k / 6
        loc, nor = hit(target, 'back', xx, z)
        if loc and (best is None or loc.y < best[0].y - 1e-4 or (abs(loc.y - best[0].y) < 1e-4 and abs(k) < best[2])):
            best = (loc, nor, abs(k))
    return best[:2] if best else (None, None)

def catmull(pts, n):
    P = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(n):
            t = s / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out

def build_ink():
    verts, faces, weights, face_nor = [], [], [], []
    report = []
    for name, target, side, width, off, mirror, pts in STROKES:
        variants = [pts] + ([[(-x, z) for x, z in pts]] if mirror else [])
        for vi, cps in enumerate(variants):
            if target == CAPE:
                ctrl = [valley(target, x, z)[0] for x, z in cps]
                ctrl = [Vector((c.x, 0, c.z)) if c else None for c in ctrl]
            else:
                ctrl = [Vector((x, 0, z)) for x, z in cps]
            ctrl = [c for c in ctrl if c is not None]
            if len(ctrl) < 2: report.append((name, vi, 'MISSED')); continue
            samples = catmull(ctrl, 6)
            surf = []
            for s in samples:
                loc, nor = hit(target, side, s.x, s.z)
                if loc: surf.append((loc, nor))
            if len(surf) < 3: report.append((name, vi, 'MISSED')); continue
            # smooth normals along the stroke so the ribbon does not twist on small bumps
            nors = [n for _, n in surf]
            nors = [(nors[max(i - 1, 0)] + nors[i] * 2 + nors[min(i + 1, len(nors) - 1)]).normalized() for i in range(len(nors))]
            m = CACHE[target]
            base = len(verts)
            L = len(surf)
            for i, ((p, _), n) in enumerate(zip(surf, nors)):
                tng = (surf[min(i + 1, L - 1)][0] - surf[max(i - 1, 0)][0]).normalized()
                side_v = tng.cross(n).normalized()
                t = i / (L - 1)
                wdt = width * (0.18 + 0.82 * math.sin(math.pi * t) ** 0.7) * 0.5   # brush taper: thin ends, full belly
                c = p + n * off
                for sgn in (-1, 1):
                    q = c + side_v * wdt * sgn
                    verts.append(q)
                    _, idx, _ = m['kd'].find(p)
                    weights.append(m['w'][idx])
            for i in range(L - 1):
                a = base + 2 * i
                faces.append((a, a + 2, a + 3, a + 1)); face_nor.append(nors[i] + nors[i + 1])
            report.append((name, vi, L))
    me = bpy.data.meshes.new('InkLines')
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    # every ribbon faces outward, along the surface normal it was built on
    for poly, fn in zip(me.polygons, face_nor):
        if poly.normal.dot(fn) < 0: poly.flip()
    me.update()
    ob = bpy.data.objects.new('InkLines', me)
    bpy.context.scene.collection.objects.link(ob)
    mat = bpy.data.materials.new('ink'); mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (0, 0, 0, 1); bsdf.inputs['Roughness'].default_value = 1.0
    mat.diffuse_color = (0, 0, 0, 1)
    me.materials.append(mat)
    # COLOR_0 like the other parts: r = AO 1, g = tint 1, b = 0 (not a lining)
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for d in ca.data: d.color = (1, 1, 0, 1)
    me.color_attributes.active_color = ca
    for i, wl in enumerate(weights):
        for g, w in wl:
            vg = ob.vertex_groups.get(g) or ob.vertex_groups.new(name=g)
            vg.add([i], w, 'REPLACE')
    ob.parent = arm
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    for r in report: print('INK', *r)
    print('INK_TOTAL verts', len(verts), 'faces', len(faces))


# ---------------------------------------------------------------- 2. fall poses
# ('swing', bone, toward, deg): the bone's tip swings toward a rest-space direction (anatomical:
#   X his left, -Y his front, Z up); ('twist', bone, deg): about the bone's own length.
# Applied relative to the parent (q_new = B^-1 R B @ q_old), so the same edit means the same anatomy
# in every clip. FRONT/BACK/UP/DOWN/LEFT/RIGHT are his.
FRONT, BACK, UP, DOWN, LEFT, RIGHT = Vector((0, -1, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((0, 0, -1)), Vector((1, 0, 0)), Vector((-1, 0, 0))
POSES = {
    'fall_a': [   # was a symmetric starfish: now a C-curve, his left arm reaching, right arm and left knee tucked
        ('swing', 'spine', RIGHT, 9), ('swing', 'chest', RIGHT, 8), ('twist', 'chest', 12),
        ('swing', 'neck', LEFT, 8), ('swing', 'head', BACK, 12),
        ('swing', 'upper_arm_L', UP, 38), ('swing', 'forearm_L', UP, 10),
        ('swing', 'upper_arm_R', DOWN, 22), ('swing', 'upper_arm_R', FRONT, 20), ('swing', 'forearm_R', FRONT, 60),
        ('swing', 'thigh_L', FRONT, 48), ('swing', 'shin_L', BACK, 70),
        ('swing', 'thigh_R', RIGHT, 8), ('swing', 'thigh_R', BACK, 8),
        ('swing', 'cape_L1', LEFT, 18), ('swing', 'cape_L2', FRONT, 16), ('swing', 'cape_L3', FRONT, 16), ('swing', 'cape_L4', FRONT, 12),
        ('swing', 'cape_M1', BACK, 14), ('swing', 'cape_M2', BACK, 8), ('swing', 'cape_M3', FRONT, 10),
        ('swing', 'cape_R1', BACK, 22), ('swing', 'cape_R2', BACK, 10), ('swing', 'cape_R3', FRONT, 8),
    ],
    'fall_b': [   # the tumble: tighter tuck, arms split
        ('swing', 'spine', FRONT, 10), ('swing', 'chest', FRONT, 8),
        ('swing', 'upper_arm_L', UP, 22),
        ('swing', 'thigh_R', FRONT, 26), ('swing', 'shin_R', BACK, 30),
        ('swing', 'cape_M1', BACK, 12), ('swing', 'cape_R2', LEFT, 14), ('swing', 'cape_R3', FRONT, 14),
    ],
    'fall_c': [   # was symmetric, arms down: his right arm reaches for the ground, left pulled across, an S through the spine
        ('swing', 'spine', LEFT, 10), ('swing', 'chest', RIGHT, 6), ('twist', 'chest', -15),
        ('swing', 'head', RIGHT, 10),
        ('swing', 'upper_arm_R', UP, 26), ('swing', 'forearm_R', UP, 14),
        ('swing', 'upper_arm_L', FRONT, 30), ('swing', 'upper_arm_L', RIGHT, 14), ('swing', 'forearm_L', FRONT, 55),
        ('swing', 'thigh_L', BACK, 12), ('swing', 'shin_L', FRONT, 25),
        ('swing', 'thigh_R', FRONT, 34), ('swing', 'shin_R', BACK, 40),
        ('swing', 'cape_R1', RIGHT, 16), ('swing', 'cape_R2', FRONT, 16), ('swing', 'cape_R3', FRONT, 14),
        ('swing', 'cape_M1', BACK, 16), ('swing', 'cape_L1', BACK, 18), ('swing', 'cape_L2', BACK, 8),
    ],
    'tip': [      # going over: one arm flung back, head snapping up
        ('swing', 'upper_arm_R', UP, 14), ('swing', 'head', BACK, 8),
    ],
}
DRAWING_GAIN = {0: 1.0, 3: 1.08, 6: 0.93, 9: 0.93}   # frames of drawings 0, 1, 2 and the end key

def edit_quat(bone, op, amount):
    b = arm.data.bones[bone]
    B = b.matrix_local.to_quaternion()
    if op[0] == 'swing':
        d = (b.tail_local - b.head_local).normalized()
        ax = d.cross(op[2])
        if ax.length < 1e-6: return Quaternion()
        R = Quaternion(ax.normalized(), math.radians(op[3] * amount))
    else:
        R = Quaternion((b.tail_local - b.head_local).normalized(), math.radians(op[2] * amount))
    return B.inverted() @ R @ B

def apply_poses(poses=None):
    for clip, ops in (POSES if poses is None else poses).items():
        act = bpy.data.actions[clip]
        for op in ops:
            bone = op[1]
            assert bone != 'root'
            path = f'pose.bones["{bone}"].rotation_quaternion'
            fcs = [act.fcurves.find(path, index=i) for i in range(4)]
            assert all(fcs), (clip, bone)
            for k in range(len(fcs[0].keyframe_points)):
                f = int(round(fcs[0].keyframe_points[k].co[0]))
                q = Quaternion([fc.keyframe_points[k].co[1] for fc in fcs])
                q = (edit_quat(bone, op, DRAWING_GAIN.get(f, 1.0)) @ q).normalized()
                for i, fc in enumerate(fcs):
                    fc.keyframe_points[k].co[1] = q[i]
                    fc.keyframe_points[k].interpolation = 'CONSTANT'
        print('POSED', clip, len(ops), 'edits')

# ---------------------------------------------------------------- 3. export
def export(out, all_colors=False):
  arm.data.pose_position = 'POSE'
  bpy.ops.export_scene.gltf(
    filepath=out, export_format='GLB', use_selection=False,
    export_yup=True, export_apply=False, export_texcoords=True, export_normals=True,
    export_vertex_color='ACTIVE', export_all_vertex_colors=all_colors,
    export_materials='EXPORT', export_skins=True, export_def_bones=False, export_morph=False,
    export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False,
    export_optimize_animation_size=False, export_optimize_animation_keep_anim_armature=True,
    export_reset_pose_bones=True, export_rest_position_armature=True, export_anim_single_armature=True,
)
  print('EXPORTED', out)

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    load(argv[0])
    if '--no-ink' not in argv: build_ink()
    if '--no-poses' not in argv: apply_poses()
    export(argv[1])
