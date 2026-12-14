# Blender 4.5: Goliath second pass, "performance": a designed cape and new fall silhouettes, layered on the
# first pass (goliath_ink.py) and the original goliath.glb.
#
#   blender --background --threads 1 --factory-startup \
#     --python scripts/blender/goliath_performance.py -- public/models/goliath.glb $SCRATCH/goliath-performance.float.glb
#   then quantize (scripts/blender/quantize_goliath.mjs) to public/models/goliath-performance.glb
#
#   1. CAPE SCULPT (rest pose, applies everywhere): the flat 27-column slab is subdivided once, then reshaped
#      as designed cloth: four big folds that fan out from the shoulders and deepen toward the hem, an
#      irregular hem that tapers to one long tail on his left and rides short on his right, a narrowed right
#      edge, and a hem that curls outward and up into a lip showing the lining. Same displacement on both faces
#      of the slab, so its thickness and lining survive. Weights interpolate from the original.
#   2. INK: the first pass's face, frown, nose, cheek and elbow strokes, with new cape strokes along the
#      sculpted fold valleys (trouser folds dropped: hidden by kilt and greaves).
#   3. CAPE RIG: in fall_a, fall_b and fall_c the cape chains (cape_L/M/R 1-4) are re-posed as a stream: the
#      first segment lifts the cloth off his back, the rest carry a wave whose phase runs down each chain and
#      advances one third of a cycle per drawing, offset between the three columns, so drawings 0-1-2 loop
#      as a flutter instead of holding a board.
#   4. FALL SILHOUETTES: fall_a is re-posed from the A-pose (spine, neck, head, arms, legs,
#      hands, feet; fingers, hips and root keep the clip's keys):
#        fall_a: the dive. Arched back, his left arm reaching long overhead, right arm open and bent, one leg
#                long with a pointed foot, the other folded back at the knee; trailing wrists and feet.
#   5. FALL_REACH, a new eighth clip (see below): a copy of fall_a's root and hips, so the same head-down
#      attitude, with the right arm aimed at the lens, an open fanned palm, the shoulder driving in, the
#      left arm trailing and the legs opened in depth.
#      fall_c is the brace several chapters hold (direction.ts): it keeps the first pass's additive body
#      edits and only gains the cape stream (opened wide into a sail). fall_b and tip keep the first pass's
#      additive edits too. stand, hit and landed are untouched, and so is
#      the root bone in every clip.
import bpy, bmesh, sys, os, math, importlib.util
sys.dont_write_bytecode = True
from mathutils import Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
def _mod(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, name + '.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
gi, gh, gp = _mod('goliath_ink'), _mod('goliath_hand'), _mod('goliath_paint')
gd, ga = _mod('goliath_design'), _mod('goliath_acting')
regalia = _mod('goliath_regalia')
FRONT, BACK, UP, DOWN, LEFT, RIGHT = gi.FRONT, gi.BACK, gi.UP, gi.DOWN, gi.LEFT, gi.RIGHT

def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ 1. cape sculpt
Z0, Z1 = 2.68, 0.38            # the cape's top (at the roll) and hem in rest
H = Z0 - Z1
FOLDS = [  # ridge centre u at the shoulders, at the hem, half-width in u, strength, where it starts (v)
    (-0.50, -0.66, 0.20, 1.00, 0.18),
    (-0.10, -0.16, 0.17, 0.70, 0.10),
    (0.24, 0.30, 0.19, 1.15, 0.08),
    (0.52, 0.70, 0.16, 0.80, 0.30),
]

CURL = 0.5   # scale on the hem curl (pass 3 had 1.0; halved so tip's sail reads broad, the falls keep a lip)

def half_width(v): return 0.77 + 0.34 * v

def hem_length(u):   # length factor of each column: long tail on his left, short on his right, a notch
    return (1.02 + .12*u + .27*math.exp(-((u-.74)/.17)**2)
            - .21*math.exp(-((u+.12)/.115)**2) - .14*math.exp(-((u+.66)/.1)**2))

def sculpt_cape(ob):
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co
        vv = min(1.0, max(0.0, (Z0 - z) / H))
        u = max(-1.0, min(1.0, x / half_width(vv)))
        s = smooth(0.04, 0.35, vv)            # the shoulders stay where the roll and brooches hold them
        # folds: ridges pushed out from the back (+Y), fanning wider and deeper toward the hem
        dy = 0.0
        for u0, u1, w, a, v0 in FOLDS:
            c = u0 + (u1 - u0) * vv
            d = abs(u - c) / (w * (0.8 + 0.4 * vv))
            if d < 1: dy += a * (0.5 + 0.5 * math.cos(math.pi * d)) * smooth(v0, v0 + 0.35, vv)
        dy *= 0.22 * vv ** 0.8
        # silhouette: irregular hem lengths, right edge narrowed, left edge flaring a touch
        L = 1 + (hem_length(u) - 1) * vv ** 1.5
        nz = Z0 - vv * H * L
        sx = 1 - 0.14 * vv ** 2 * min(1.0, -u * 1.6) if u < 0 else 1 + 0.06 * vv ** 2
        # hem curl: the last fifth rolls outward and up, tighter on the long tail
        t = smooth(0.0, 1.0, (vv - 0.76) / 0.24) if vv > 0.76 else 0.0
        curl = CURL * math.radians(70 + 60 * max(0.0, u) + 20 * math.sin(5.0 * u)) * t ** 1.3
        arc = (vv - 0.76) * H * L if vv > 0.76 else 0.0
        cy = arc * math.sin(curl * 0.5) * 0.95
        cz = arc * (1 - math.cos(curl)) * 0.55
        # Carry the outside corner beyond the legs, with a long bias cut on the return.
        flare = vv**1.8
        v.co = Vector((x * (1 + (sx - 1) * s + .28*flare) + .29*flare, y + dy * s + cy, nz + cz))
    bm.to_mesh(me); bm.free()
    me.shade_smooth()
    if me.has_custom_normals:
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
    me.update()

# ------------------------------------------------------------------ 2. ink (cape strokes along the new valleys)
def cape_strokes():
    out = []
    # valleys sit between the ridges; each stroke starts where its fold starts and stops above the curl
    for name, uu, w, v0, v1 in (('capeV1', (-0.30, -0.42), 0.020, 0.22, 0.78), ('capeV2', (0.06, 0.08), 0.017, 0.16, 0.76),
                                ('capeV3', (0.40, 0.52), 0.020, 0.30, 0.79), ('capeV4', (-0.80, -0.90), 0.015, 0.40, 0.74)):
        pts = []
        for k in range(4):
            vv = v0 + (v1 - v0) * k / 3
            u = uu[0] + (uu[1] - uu[0]) * vv
            pts.append((u * half_width(vv), Z0 - vv * H * (1 + (hem_length(u) - 1) * vv ** 1.5)))
        out.append((name, gi.CAPE, 'back', w, 0.007, False, pts))
    return out

# ------------------------------------------------------------------ 3/4. poses
def rest_dir(bone):
    b = gi.arm.data.bones[bone]; return (b.tail_local - b.head_local).normalized()

def pose_quat(bone, ops, gain):
    """Absolute local rotation from the A-pose: ops are applied in order in rest (anatomical) axes,
    each swing turning the bone's current direction toward a direction, relative to its parent."""
    b = gi.arm.data.bones[bone]; B = b.matrix_local.to_quaternion()
    R = Quaternion(); d = rest_dir(bone)
    for op in ops:
        g = gain.get(op[-1], 1.0) if isinstance(op[-1], str) else 1.0
        if op[0] == 'swing':
            ax = d.cross(op[1])
            if ax.length < 1e-5: continue
            r = Quaternion(ax.normalized(), math.radians(op[2] * g))
        else:
            r = Quaternion(d, math.radians(op[1] * g))
        R = r @ R; d = r @ rest_dir(bone) if False else (r @ d)
    return B.inverted() @ R @ B

S = lambda t, a, tag='': ('swing', t, a, tag)
T = lambda a, tag='': ('twist', a, tag)
BODY = {
    'fall_a': {   # the dive
        'spine': [S(BACK, 12), S(LEFT, 7)], 'chest': [S(BACK, 10), T(10)],
        'neck': [S(BACK, 10)], 'head': [S(BACK, 16, 'x'), S(RIGHT, 7)],
        'upper_arm_L': [S(UP, 128), S(FRONT, 12)], 'forearm_L': [S(FRONT, 10)], 'hand_L': [S(BACK, 28, 'x')],
        'upper_arm_R': [S(UP, 58), S(BACK, 28)], 'forearm_R': [S(UP, 40), S(FRONT, 18)], 'hand_R': [S(DOWN, 32, 'x')],
        'thigh_L': [S(BACK, 12), S(LEFT, 7)], 'shin_L': [S(BACK, 6)], 'foot_L': [S(DOWN, 38, 'x')],
        'thigh_R': [S(RIGHT, 42), S(FRONT, 16), T(-70)], 'shin_R': [S(BACK, 104)], 'foot_R': [S(DOWN, 32, 'x')],
    },
}
GAIN = {0: {}, 3: {'x': 1.25}, 6: {'x': 0.85}, 9: {'x': 0.85}}     # trailing extremities lag and overshoot
BODY_GAIN = {0: 1.0, 3: 1.03, 6: 0.98, 9: 0.98}

CAPE = {  # per clip: lift of segment 1, wave amplitudes for 2-4, side spread per column, whole-cape sweep
    'fall_a': dict(lift=34, amp=(14, 20, 26), lay=-6, spread=(10, 4, 3), sweep=(RIGHT, 14)),
    'fall_b': dict(lift=26, amp=(10, 14, 18), lay=-4, spread=(8, 3, 2), sweep=(LEFT, 8)),
    'fall_c': dict(lift=52, amp=(12, 18, 24), lay=4, spread=(22, 10, 6), sweep=(LEFT, 6)),
}
PHASE = {'L': 0.0, 'M': 1.3, 'R': 2.6}

def cape_ops(clip, col, k, d):
    c = CAPE[clip]; ops = []
    side = LEFT if col == 'L' else RIGHT if col == 'R' else None
    if k == 1:
        ops.append(S(BACK, c['lift'] + 4 * math.sin(2 * math.pi * d / 3 + PHASE[col])))
        ops.append(S(c['sweep'][0], c['sweep'][1]))
        if side: ops.append(S(side, c['spread'][0]))
    else:
        a = c['amp'][k - 2] * math.sin(2 * math.pi * d / 3 - 1.1 * k + PHASE[col])
        ops.append(S(BACK, c['lay'] + a))
        if side: ops.append(S(side, c['spread'][min(k - 1, 2)] * (1 if k < 4 else 0.5)))
        ops.append(T(6 * math.sin(2 * math.pi * d / 3 - k + PHASE[col])))
    return ops

def set_rot(act, bone, frame_idx_q):
    path = f'pose.bones["{bone}"].rotation_quaternion'
    fcs = [act.fcurves.find(path, index=i) for i in range(4)]
    assert all(fcs), (act.name, bone)
    for k in range(len(fcs[0].keyframe_points)):
        f = int(round(fcs[0].keyframe_points[k].co[0]))
        q = frame_idx_q(f).normalized()
        for i, fc in enumerate(fcs):
            fc.keyframe_points[k].co[1] = q[i]; fc.keyframe_points[k].interpolation = 'CONSTANT'

def apply_performance():
    for clip, bones in BODY.items():
        act = bpy.data.actions[clip]
        for bone, ops in bones.items():
            assert bone != 'root'
            def q_at(f, bone=bone, ops=ops):
                g = dict(GAIN.get(f, {})); scale = BODY_GAIN.get(f, 1.0)
                ops2 = [(o[0], o[1], o[2] * scale, o[3]) if o[0] == 'swing' else (o[0], o[1] * scale, o[2]) for o in ops]
                return pose_quat(bone, ops2, g)
            set_rot(act, bone, q_at)
        print('REPOSED', clip, len(bones), 'bones')
    for clip in CAPE:
        act = bpy.data.actions[clip]
        for col in 'LMR':
            for k in range(1, 5):
                bone = f'cape_{col}{k}'
                set_rot(act, bone, lambda f, col=col, k=k: pose_quat(bone, cape_ops(clip, col, k, min(f // 3, 2)), {}))
        print('CAPE', clip)

# ------------------------------------------------------------------ 5. fall_reach (new eighth clip)
# The NYC close-up: a near hand driving at the lens. The clip copies fall_a (same root and hips keys, so the
# same head-down attitude and the same residual for goliathFigure.ts), then:
#   - the body turns into the reach: spine flexes toward camera, chest twists to bring the right shoulder
#     forward, the right clavicle protracts, head tilts toward the hand to sight along it;
#   - the right arm is AIMED in world space at the camera axis (Blender -Y = glTF +Z), drawing by drawing,
#     upper arm then forearm, with the elbow a few degrees soft, so the arm reads as a straight line from the
#     chest to the palm, foreshortened by the lens rather than by scaling;
#   - the hand extends back so the open palm faces the lens, fingers straight and fanned, thumb out;
#   - the left arm trails up and back behind him, the legs open in depth (one toward the lens, one away).
# Drawings: the reach pushes 3 % further on drawing 1 and settles on 2; fingers fan wider on 1.
REACH_BODY = {
    'spine': [S(FRONT, 12)], 'chest': [S(FRONT, 8), T(-24)], 'neck': [S(FRONT, 6)],
    'head': [S(RIGHT, 10, 'x'), S(FRONT, 6)],
    'clavicle_R': [S(FRONT, 22, 'x')],      # the shoulder drives into the reach (further on drawing 1)
    'upper_arm_L': [S(BACK, 58), S(LEFT, 18)], 'forearm_L': [S(BACK, 34)], 'hand_L': [S(BACK, 30, 'x')],
    'thigh_L': [S(BACK, 22), S(LEFT, 8)], 'shin_L': [S(BACK, 38)], 'foot_L': [S(DOWN, 34, 'x')],
    'thigh_R': [S(FRONT, 30), S(RIGHT, 10)], 'shin_R': [S(BACK, 72)], 'foot_R': [S(DOWN, 26, 'x')],
}
REACH_CAM = Vector((0.179, -0.962, 0.207))
FINGER_FAN = {'thumb1_R': 30, 'index1_R': 12, 'middle1_R': 0, 'ring1_R': 10, 'pinky1_R': 20}

def aim(pb, target_dir, soft=0.0):
    # rotate a pose bone (armature space) so its length points along target_dir, keeping its roll
    M = pb.matrix.copy(); cur = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = cur.rotation_difference(target_dir.normalized())
    if soft: q = Quaternion().slerp(q, 1 - soft)
    R = q.to_matrix().to_4x4()
    head = M.translation.copy()
    M2 = R @ M; M2.translation = head
    pb.matrix = M2
    bpy.context.view_layer.update()

PALM = None   # the fist's palm normal in hand_R's own axes (Hand_R)
OPEN_PALM = Vector((-1, 0, 0))   # HandOpen_R is modelled palm toward hand_R's -X (goliath_hand.py)

def palm_axis():
    # fingers curl toward the palm: in the stand clip (gripping the spear) the second index joint bends
    # off the first one toward the palm side; that bend, in the hand's frame, is the palm normal
    global PALM
    arm = gi.arm; arm.animation_data.action = bpy.data.actions['stand']
    bpy.context.scene.frame_set(0); bpy.context.view_layer.update()
    pbs = arm.pose.bones
    d1 = (pbs['index1_R'].tail - pbs['index1_R'].head).normalized()
    d2 = (pbs['index2_R'].tail - pbs['index2_R'].head).normalized()
    n = (d2 - d1 * d2.dot(d1)).normalized()
    Hm = pbs['hand_R'].matrix.to_3x3()
    nl = Hm.inverted() @ n; nl.y = 0; PALM = nl.normalized()
    print('PALM axis (hand_R local)', [round(x, 3) for x in PALM])

def basis(ylen, nrm, nl):
    # 3x3 rotation taking local Y to ylen and local nl (perpendicular to Y) to nrm
    from mathutils import Matrix
    a = Matrix((Vector((0, 1, 0)), nl, Vector((0, 1, 0)).cross(nl))).transposed()
    b = Matrix((ylen, nrm, ylen.cross(nrm))).transposed()
    return b @ a.inverted()

def mirror_hand():
    # HandOpen_L: HandOpen_R mirrored across his centre line (the rig is symmetric), on hand_open_L
    src = bpy.data.objects['HandOpen_R']
    me = src.data.copy(); me.name = 'HandOpen_L'
    bm = bmesh.new(); bm.from_mesh(me)
    for v in bm.verts: v.co.x = -v.co.x
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free(); me.update()
    ob = bpy.data.objects.new('HandOpen_L', me); bpy.context.scene.collection.objects.link(ob)
    # Blender's copied mesh retains its right-hand deform groups. Clear those before
    # creating the mirrored groups, or export normalizes every vertex to 50% R / 50% L,
    # leaving a small detached hand between the two wrists in the reach.
    ob.vertex_groups.clear()
    for g in src.vertex_groups:
        ng = ob.vertex_groups.new(name=g.name.replace('_R', '_L'))
    for v in src.data.vertices:
        for gr in v.groups:
            ob.vertex_groups[src.vertex_groups[gr.group].name.replace('_R', '_L')].add([v.index], gr.weight, 'REPLACE')
    ob.parent = gi.arm
    m = ob.modifiers.new('Armature', 'ARMATURE'); m.object = gi.arm
    print('HAND HandOpen_L mirrored', len(me.vertices))

def swap_hands(act, sides=('R', 'L')):
    # hand_open_X takes hand_X's keys (same parent and rest, so the same place) at full size; the fist
    # hand_X and its fingers shrink into the wrist
    for X in sides:
        for path, n in (('location', 3), ('rotation_quaternion', 4)):
            for i in range(n):
                src_fc = act.fcurves.find(f'pose.bones["hand_{X}"].{path}', index=i)
                dst_fc = act.fcurves.find(f'pose.bones["hand_open_{X}"].{path}', index=i)
                for a, b in zip(src_fc.keyframe_points, dst_fc.keyframe_points): b.co[1] = a.co[1]; b.interpolation = 'CONSTANT'
        for i in range(3):
            for bone, v in ((f'hand_open_{X}', 1.0), (f'hand_{X}', HIDE)):
                for kp in act.fcurves.find(f'pose.bones["{bone}"].scale', index=i).keyframe_points: kp.co[1] = v; kp.interpolation = 'CONSTANT'

def build_reach():
    global PALM
    gi.arm.data.pose_position = 'POSE'      # (the ink build leaves the rig in rest position)
    bpy.context.view_layer.update()
    palm_axis()                             # (the fist's own palm, used for Hand_R's finger fan below)
    hand_palm = PALM.copy()
    src = bpy.data.actions['fall_a']
    act = src.copy(); act.name = 'fall_reach'; act.use_fake_user = True
    arm = gi.arm
    tr = arm.animation_data.nla_tracks.new(); tr.name = 'fall_reach'
    tr.strips.new('fall_reach', 0, act); tr.mute = True
    for t in arm.animation_data.nla_tracks: t.mute = True
    # body, from the A-pose (as fall_a), written into the copy first
    for bone, ops in REACH_BODY.items():
        set_rot(act, bone, lambda f, bone=bone, ops=ops: pose_quat(bone, ops, dict(GAIN.get(f, {}))))
    # open hand: the rest pose is a fist round the spear, so each finger joint is straightened onto its
    # parent's line (first joints onto the hand, tipped 8 degrees back for a little hyperextension), then
    # fanned about the palm normal away from the middle finger; the thumb opens 55 degrees in the palm plane
    hb = arm.data.bones['hand_R']; n_arm = (hb.matrix_local.to_3x3() @ hand_palm).normalized()
    hand_dir = (hb.tail_local - hb.head_local).normalized()
    mid = arm.data.bones['middle1_R'].head_local
    for b in [x.name for x in arm.data.bones if x.name.endswith('_R') and x.name.rstrip('_R').rstrip('12') in ('thumb', 'index', 'middle', 'ring', 'pinky')]:
        bone = arm.data.bones[b]; B = bone.matrix_local.to_quaternion()
        dirb = (bone.tail_local - bone.head_local).normalized()
        par = bone.parent; pdir = (par.tail_local - par.head_local).normalized()
        first = b.split('_')[0].endswith('1')
        thumb = b.startswith('thumb')
        side = bone.head_local - mid
        sgn = 1 if n_arm.cross(hand_dir).dot(side) >= 0 else -1
        def fq(f, B=B, b=b, dirb=dirb, pdir=pdir, first=first, thumb=thumb, sgn=sgn):
            g = 1.3 if f == 3 else 1.0
            if first:
                aimd = Quaternion(n_arm.cross(hand_dir).normalized(), math.radians(-8)) @ hand_dir   # a touch back
                if thumb: aimd = Quaternion(n_arm, math.radians(55 * g) * sgn) @ hand_dir
                else: aimd = Quaternion(n_arm, math.radians(FINGER_FAN.get(b, 0) * g) * sgn) @ aimd
                R = dirb.rotation_difference(aimd)
            else:
                R = dirb.rotation_difference(pdir)          # straight onto the first joint
            return B.inverted() @ R @ B
        set_rot(act, b, fq)
    # aim the reaching arm at the lens, per drawing, through the posed chest
    arm.animation_data.action = act
    pbs = arm.pose.bones
    keys = {}
    # The NYC key's camera, in the clip's own frame. The page turns the figure by
    # Ry(yaw) Rx(pitch) Rz(bank) once the clip's head-down flip is taken off (GoliathFall.tsx leapQuat);
    # with yaw -.24, pitch .14, bank -.34 the camera (+Z in the page) is glTF (0.179, 0.207, 0.962) in the
    # clip, Blender (0.179, -0.962, 0.207). Retune REACH_CAM if direction.ts moves that key.
    toward = REACH_CAM.normalized()
    for f in (0, 3, 6, 9):
        bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
        push = {0: 1.0, 3: 1.03, 6: 0.99, 9: 0.99}[f]
        # a touch outward and toward his head so the arm doesn't hide the face from the lens
        sh = pbs['upper_arm_R'].matrix.translation
        # out past the torso's edge on the reaching side, so the palm has open air behind it
        target = sh + toward * 3.0 * push + Vector((0.95, 0, 0)) + (pbs['head'].matrix.translation - sh) * 0.22
        aim(pbs['upper_arm_R'], target - sh)
        el = pbs['forearm_R'].matrix.translation
        # soft elbow: the forearm gives a few degrees back toward his head, so the arm isn't locked
        aim(pbs['forearm_R'], (target - el).normalized() + (pbs['head'].matrix.translation - el).normalized() * 0.14)
        # palm to the lens: the hand's length runs on along the arm's screen direction (wrist extended),
        # its palm normal (measured from the grip, see palm_axis) turned to face the camera
        hd = pbs['hand_R']
        fwd = (target - hd.matrix.translation)
        up = (fwd - toward * fwd.dot(toward)).normalized()          # the arm's direction across the screen
        ylen = (up * 0.92 + toward * 0.08).normalized()
        nrm = (toward - ylen * toward.dot(ylen)).normalized()      # palm normal points at the lens
        M3 = basis(ylen, nrm, OPEN_PALM)   # HandOpen_R's palm (its -X) to the lens
        M = M3.to_4x4(); M.translation = hd.matrix.translation
        hd.matrix = M; bpy.context.view_layer.update()
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('upper_arm_R', 'forearm_R', 'hand_R')}
    for n in ('upper_arm_R', 'forearm_R', 'hand_R'):
        set_rot(act, n, lambda f, n=n: keys.get(f, keys[9])[n])
    # the animator's push: the reaching arm grows 10-14 % (uniform, so the hand keeps its shape), which
    # carries the hand nearer the lens and lets the wide lens do the rest
    for i in range(3):
        fc = act.fcurves.find('pose.bones["upper_arm_R"].scale', index=i)
        for kp in fc.keyframe_points:
            kp.co[1] = {0: 1.10, 3: 1.14, 6: 1.08, 9: 1.08}[int(round(kp.co[0]))]; kp.interpolation = 'CONSTANT'
    # the swap: hand_open_R takes hand_R's keys (same parent and rest, so the same place), at full size;
    # hand_R (the fist and its fingers) shrinks into the wrist
    swap_hands(act)
    print('REACH built', {f: [round(x, 3) for x in keys[f]['upper_arm_R']] for f in keys})
    return act

# ------------------------------------------------------------------ 6. face: brows, eyes, mouth, helmet
# Two new bones, brow_L and brow_R (children of head, at each brow's centre, pointing up), carry the brow
# and frown-knot ink; the original 62 bones keep their names and rest. In the falls the face goes to alarm:
# brows lift 3 cm with their inner ends up, the glowing eyes open taller, the mouth opens, and the helmet is
# knocked back and askew off the brow so the expression reads in close shots (fall_c is the punchline
# close-up). Every other clip holds the brows at rest. Drawings 0-1-2 make a small take: 1 is the widest.
HIDE = 0.001   # scale that hides a hand inside the wrist
BROWS = {'brow_L': Vector((0.115, -0.268, 3.312)), 'brow_R': Vector((-0.115, -0.268, 3.312))}
EXPR = {  # clip: (brow lift m, brow inner-up deg, eye scale (x, y, z), mouth scale, helmet back deg, helmet tilt deg, helmet lift m)
    'fall_a':     (0.030, 16, (1.12, 1.55, 1.12), (1.15, 1.7, 1.15), 16, 9, 0.06),
    'fall_b':     (0.022, 10, (1.08, 1.35, 1.08), (1.1, 1.4, 1.1), 10, -7, 0.04),
    'fall_c':     (0.034, 20, (1.15, 1.7, 1.15), (1.2, 2.0, 1.2), 20, -12, 0.08),
    'fall_reach': (0.028, 12, (1.1, 1.45, 1.1), (1.1, 1.5, 1.1), 14, 10, 0.05),
}
TAKE = {0: 1.0, 3: 1.15, 6: 0.92, 9: 0.92}

def add_brow_bones():
    arm = gi.arm
    bpy.context.view_layer.objects.active = arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    head = arm.data.edit_bones['head']
    for n, p in BROWS.items():
        eb = arm.data.edit_bones.new(n); eb.head = p; eb.tail = p + Vector((0, 0, 0.06)); eb.roll = 0
        eb.parent = head; eb.use_deform = True
    # hand_open_R: hand_R's twin (same rest, same parent) that carries HandOpen_R
    hr = arm.data.edit_bones['hand_R']
    eb = arm.data.edit_bones.new('hand_open_R'); eb.head = hr.head.copy(); eb.tail = hr.tail.copy(); eb.roll = hr.roll
    eb.parent = hr.parent; eb.use_connect = False; eb.use_deform = True
    hl = arm.data.edit_bones['hand_L']
    eb = arm.data.edit_bones.new('hand_open_L'); eb.head = hl.head.copy(); eb.tail = hl.tail.copy(); eb.roll = hl.roll
    eb.parent = hl.parent; eb.use_connect = False; eb.use_deform = True
    bpy.ops.object.mode_set(mode='OBJECT')
    for act in bpy.data.actions:           # rest keys in every clip, so the mixer always has a value
        for n in list(BROWS) + ['hand_open_R', 'hand_open_L']:
            sc = (HIDE,) * 3 if n.startswith('hand_open') else (1, 1, 1)     # the open hand is scaled away by default
            for path, vals in (('location', (0, 0, 0)), ('rotation_quaternion', (1, 0, 0, 0)), ('scale', sc)):
                for i, v in enumerate(vals):
                    fc = act.fcurves.new(f'pose.bones["{n}"].{path}', index=i, action_group=n)
                    for f in (0, 3, 6, 9):
                        kp = fc.keyframe_points.insert(f, v); kp.interpolation = 'CONSTANT'
    print('BROWS added', list(BROWS))

def rig_brow_ink():
    ob = bpy.data.objects['InkLines']; n = 0
    gL = ob.vertex_groups.get('brow_L') or ob.vertex_groups.new(name='brow_L')
    gR = ob.vertex_groups.get('brow_R') or ob.vertex_groups.new(name='brow_R')
    for v in ob.data.vertices:
        c = v.co
        if 3.28 < c.z < 3.38 and c.y < -0.12 and abs(c.x) < 0.24:
            for g in ob.vertex_groups: g.remove([v.index])
            (gL if c.x > 0 else gR).add([v.index], 1.0, 'REPLACE'); n += 1
    print('BROW ink verts', n)

def set_keys(act, bone, path, n, fn):
    fcs = [act.fcurves.find(f'pose.bones["{bone}"].{path}', index=i) for i in range(n)]
    for k in range(len(fcs[0].keyframe_points)):
        f = int(round(fcs[0].keyframe_points[k].co[0])); v = fn(f, [fc.keyframe_points[k].co[1] for fc in fcs])
        for i, fc in enumerate(fcs): fc.keyframe_points[k].co[1] = v[i]; fc.keyframe_points[k].interpolation = 'CONSTANT'

def apply_expressions():
    arm = gi.arm
    for clip, (lift, inner, eye, mouth, hb, ht, hl) in EXPR.items():
        act = bpy.data.actions[clip]
        for n, sgn in (('brow_L', -1), ('brow_R', 1)):
            set_keys(act, n, 'location', 3, lambda f, v: (0, lift * TAKE[f], 0))
            # inner end up: about his front axis, opposite on each side (bone frame = rest axes turned up)
            B = arm.data.bones[n].matrix_local.to_quaternion()
            set_rot(act, n, lambda f, B=B, sgn=sgn: B.inverted() @ Quaternion(Vector((0, -1, 0)), math.radians(inner * sgn * TAKE[f])) @ B)
        set_keys(act, 'eyes', 'scale', 3, lambda f, v: tuple(v[i] * (1 + (eye[i] - 1) * TAKE[f]) for i in range(3)))
        set_keys(act, 'mouth', 'scale', 3, lambda f, v: tuple(v[i] * (1 + (mouth[i] - 1) * TAKE[f]) for i in range(3)))
        # helmet knocked back and askew, lifted off the brow
        def hq(f, act=act):
            fcs = [act.fcurves.find('pose.bones["helmet"].rotation_quaternion', index=i) for i in range(4)]
            k = [int(round(p.co[0])) for p in fcs[0].keyframe_points].index(f)
            q0 = Quaternion([fc.keyframe_points[k].co[1] for fc in fcs])
            return pose_quat('helmet', [S(BACK, hb * TAKE[f]), S(RIGHT, ht * TAKE[f])], {}) @ q0
        set_rot(act, 'helmet', hq)
        set_keys(act, 'helmet', 'location', 3, lambda f, v: (v[0], v[1] + hl * TAKE[f], v[2]))
    print('EXPRESSIONS', list(EXPR))

# ------------------------------------------------------------------ 6b. fall_face (new clip, the punchline)
# fall_c's brace with the head brought out from behind the chest toward the lens: the neck flexes forward
# (the head moves in front of the belly), the head tips back on it so the face turns to the camera, and a
# side-bend through spine/chest/neck carries it clear of the torso's silhouette. Same root and hips keys as
# fall_c (the same head-down attitude); a bigger alarm than fall_c's.
FACE_POSE = [   # a crunch pulls the belly back and brings the head up in front of it, leaning clear of it
    ('swing', 'spine', FRONT, 30), ('swing', 'chest', FRONT, 26), ('swing', 'spine', LEFT, 12), ('swing', 'chest', LEFT, 8),
    ('twist', 'chest', 14),
    # the brace's arms open out of the face's way: hands flung wide (the take)
    ('swing', 'upper_arm_R', RIGHT, 34), ('swing', 'forearm_R', RIGHT, 16), ('swing', 'upper_arm_L', LEFT, 22),
]
# The punchline key's camera in the clip frame (direction.ts .18: yaw -.30, pitch .08, bank -.20; see REACH_CAM)
FACE_CAM = Vector((0.274, -0.952, 0.134))

def aim_face(act, cam, neck_share=0.45):
    # turn the eye line (head -> eyes) to the camera: the neck takes part of the turn, the head the rest
    arm = gi.arm; arm.animation_data.action = act; pbs = arm.pose.bones; keys = {}
    for f in (0, 3, 6, 9):
        bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
        def face_dir():
            return (pbs['eyes'].matrix.translation - pbs['head'].matrix.translation).normalized()
        q = face_dir().rotation_difference(cam.normalized())
        for bone, share in (('neck', neck_share), ('head', 1.0)):
            qq = Quaternion().slerp(face_dir().rotation_difference(cam.normalized()), share) if bone == 'head' else Quaternion().slerp(q, share)
            pb = pbs[bone]; M = pb.matrix.copy(); t = M.translation.copy()
            M2 = qq.to_matrix().to_4x4() @ M; M2.translation = t; pb.matrix = M2
            bpy.context.view_layer.update()
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('neck', 'head')}
    for n in ('neck', 'head'):
        set_rot(act, n, lambda f, n=n: keys[f][n])
    print('FACE aimed', round(math.degrees((pbs['eyes'].matrix.translation - pbs['head'].matrix.translation).normalized().angle(cam.normalized())), 1), 'deg off the lens')

def build_face():
    act = bpy.data.actions['fall_c'].copy(); act.name = 'fall_face'; act.use_fake_user = True
    tr = gi.arm.animation_data.nla_tracks.new(); tr.name = 'fall_face'; tr.strips.new('fall_face', 0, act); tr.mute = True
    gi.apply_poses({'fall_face': FACE_POSE})
    gi.arm.data.pose_position = 'POSE'; bpy.context.view_layer.update()
    aim_face(act, FACE_CAM)
    EXPR['fall_face'] = (0.040, 24, (1.2, 1.9, 1.2), (1.3, 2.3, 1.3), 26, -14, 0.10)
    print('FACE built')

# ------------------------------------------------------------------ 7. cape in tip and hit: the sail, in world space
# The sculpted cape is narrower and its hem curls, so the original keys gave tip and hit a smaller sail. In both
# clips the cape is already flung up off his back, so a swing about the bones' rest axes turns into a twist about
# the chain (pass 3 tried that: in tip the three columns rolled into a tube behind the head). The sail is aimed in
# world space instead, drawing by drawing, on top of each clip's own keys:
#   - segment 1 of every column lifts toward world up (tip: the sheet turns its face to the ledge camera) and the
#     L/R columns fan out sideways in the sheet's plane, so the three columns spread into one broad sheet;
#   - segments 2-4 can bend toward the lining side (unroll; negative bends the hem toward its outer face) and
#     carry a small wave, phase-offset per column, so the three drawings flutter.
# Body, root and every other bone keep the clip's keys.
CAPE_SAIL = {
    'tip': dict(lift=20, fan=(34, 0, 34), unroll=(0, 0, 0, -10), wave=(0, 6, 8, 10)),
    'hit': dict(lift=0, fan=(22, 0, 22), unroll=(0, 0, 0, 0), wave=(0, 5, 6, 8)),
}

def cape_sail(clip, p=None):
    p = p or CAPE_SAIL[clip]
    arm = gi.arm; act = bpy.data.actions[clip]; pbs = arm.pose.bones
    arm.data.pose_position = 'POSE'; arm.animation_data.action = act
    bones = [f'cape_{c}{k}' for c in 'LMR' for k in range(1, 5)]
    keys = {}
    def turn(v, axis, deg):
        return Quaternion(axis.normalized(), math.radians(deg)) @ v if axis.length > 1e-6 else v
    for f in (0, 3, 6, 9):
        bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
        d = min(f // 3, 2)
        seg = lambda n: (pbs[n].tail - pbs[n].head).normalized()
        span = (pbs['cape_L1'].head - pbs['cape_R1'].head).normalized()        # across the shoulders, to his left
        mean = (seg('cape_L1') + seg('cape_M1') + seg('cape_R1')).normalized()
        up_axis = mean.cross(Vector((0, 0, 1)))                                  # one lift for the whole sheet
        for ci, c in enumerate('LMR'):
            sgn = {'L': 1, 'M': 0, 'R': -1}[c]
            d1 = turn(seg(f'cape_{c}1'), up_axis, p['lift'])
            d1 = turn(d1, d1.cross(span), sgn * p['fan'][ci])
            aim(pbs[f'cape_{c}1'], d1)
            for k in range(2, 5):
                n = f'cape_{c}{k}'
                # the lining side of the parent segment (rest -Y, carried by its pose): the way that unrolls the curl
                par = pbs[f'cape_{c}{k - 1}']
                lin = (par.matrix.to_3x3() @ arm.data.bones[par.name].matrix_local.to_3x3().inverted() @ Vector((0, -1, 0))).normalized()
                dk = seg(n)
                a = p['unroll'][k - 1] + p['wave'][k - 1] * math.sin(2 * math.pi * d / 3 - 1.1 * k + PHASE[c])
                aim(pbs[n], turn(dk, dk.cross(lin), a))
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in bones}
    for n in bones:
        set_rot(act, n, lambda f, n=n: keys[f][n])
    print('CAPE_SAIL', clip, p)

# ------------------------------------------------------------------ 8. toon normals (shading only, no vertex moves)
# The toon shader cuts hard bands at N.L = 0.12 / 0.58, so every small lump in the sculpt became a blotch
# ("camouflage" on the arms, legs and torso). The toon-pipeline fix (Guilty Gear Xrd's normal editing) is
# to shade with simplified normals: Body's normal field is diffused over the surface, and each hand gets a proxy
# copy smoothed hard (Taubin, so it doesn't shrink) until the small lumps are gone and the big forms (chest, deltoid, biceps, calf, belly, face planes)
# survive; the proxy's normals are mixed into the real mesh's as custom normals. Positions are untouched.
# Coincident vertices (glTF splits at seams) are welded first and all get the same normal, so the
# inverted-hull outline, which extrudes along the normal, stays closed across seams.
TOON_NORMALS = {   # mesh: (method, steps, mix, mix on the face)
    # Body: the normal field itself is diffused over the surface (renormalized each step). Measured with the page's
    # crease formula, Taubin-smoothing a proxy *added* islands on the arms (55 -> 61; its passband ripples), while
    # diffusing the normals 300 steps at 0.95 took Body from 48 to 5 islands with the crease term off. Big forms
    # survive: the spread of N.L over the arms under the key only drops 0.589 -> 0.571. 1000 steps over-diffuses.
    'Body': ('diffuse', 300, 0.95, 0.4),
    'Hand_L': ('taubin', 200, 0.85, None), 'Hand_R': ('taubin', 200, 0.85, None),
    'HandOpen_L': ('taubin', 40, 0.6, None), 'HandOpen_R': ('taubin', 40, 0.6, None),
}

REGIONS = ['upper_arm_L', 'forearm_L', 'upper_arm_R', 'forearm_R', 'thigh_L', 'shin_L', 'thigh_R', 'shin_R', 'foot', 'toe', 'neck', 'head']

def toon_normals(table=None):
    import numpy as np
    head = gi.arm.data.bones['head'].head_local
    for name, (method, iters, mix, face_mix) in (table or TOON_NORMALS).items():
        ob = bpy.data.objects.get(name)
        if ob is None: print('TOON_NORMALS missing', name); continue
        me = ob.data; nv = len(me.vertices)
        co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        _, inv = np.unique(np.round(co / 1e-5).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel()
        nw = inv.max() + 1
        P = np.zeros((nw, 3)); np.add.at(P, inv, co); P /= np.bincount(inv, minlength=nw)[:, None]
        e = np.empty(len(me.edges) * 2, dtype=np.int64); me.edges.foreach_get('vertices', e)
        e = inv[e.reshape(-1, 2)]; e = e[e[:, 0] != e[:, 1]]; e = np.unique(np.sort(e, 1), axis=0)
        deg = np.maximum(np.bincount(e.ravel(), minlength=nw), 1).astype(float)[:, None]
        def lap(X):
            S = np.zeros_like(X); np.add.at(S, e[:, 0], X[e[:, 1]]); np.add.at(S, e[:, 1], X[e[:, 0]])
            return S / deg - X
        # the mesh's own normals (the corner normals it has now), averaged per welded vertex
        cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
        lv = np.empty(len(me.loops), dtype=np.int64); me.loops.foreach_get('vertex_index', lv)
        ON = np.zeros((nw, 3)); np.add.at(ON, inv[lv], cn)
        ON /= np.maximum(np.linalg.norm(ON, axis=1), 1e-12)[:, None]
        if method == 'diffuse':
            # per limb region: an edge couples two vertices by how much their skin weights share a region
            # (arm, leg, head or torso), so an arm's normals don't blend into the torso's at the armpit
            gn = [g.name for g in ob.vertex_groups]; R = np.zeros((nw, len(REGIONS) + 1))
            for v in me.vertices:
                for g in v.groups:
                    r = next((i for i, pre in enumerate(REGIONS) if gn[g.group].startswith(pre)), len(REGIONS))
                    R[inv[v.index], r] += g.weight
            R /= np.maximum(R.sum(1, keepdims=True), 1e-9)
            ew = np.minimum(R[e[:, 0]], R[e[:, 1]]).sum(1)[:, None]
            dw = np.zeros((nw, 1)); np.add.at(dw, e[:, 0], ew); np.add.at(dw, e[:, 1], ew); dw = np.maximum(dw, 1e-9)
            SN = ON.copy()
            for _ in range(iters):
                S = np.zeros_like(SN); np.add.at(S, e[:, 0], SN[e[:, 1]] * ew); np.add.at(S, e[:, 1], SN[e[:, 0]] * ew)
                SN += 0.5 * (S / dw - SN); SN /= np.maximum(np.linalg.norm(SN, axis=1), 1e-12)[:, None]
            soft = R[:, REGIONS.index('toe')] + R[:, REGIONS.index('foot')]     # toes keep their own shapes
        else:
            X = P.copy()
            for _ in range(iters):
                X += 0.5 * lap(X); X -= 0.53 * lap(X)
            me.calc_loop_triangles()
            tri = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', tri)
            tri = inv[tri.reshape(-1, 3)]
            fn = np.cross(X[tri[:, 1]] - X[tri[:, 0]], X[tri[:, 2]] - X[tri[:, 0]])
            SN = np.zeros_like(X)
            for k in range(3): np.add.at(SN, tri[:, k], fn)
            SN /= np.maximum(np.linalg.norm(SN, axis=1), 1e-12)[:, None]
        w = np.full((nw, 1), mix)
        if face_mix is not None:   # the face keeps more of its own planes (brows, nose, cheekbones)
            t = np.clip((P[:, 2] - (head.z - 0.06)) / 0.12, 0, 1) * np.clip((head.y + 0.05 - P[:, 1]) / 0.1, 0, 1)
            t = t * t * (3 - 2 * t); w = (mix + (face_mix - mix) * t)[:, None]
        if method == 'diffuse': w = w + (0.4 - w) * np.clip(soft, 0, 1)[:, None]
        N = ON * (1 - w) + SN * w
        N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
        for poly in me.polygons: poly.use_smooth = True
        me.normals_split_custom_set_from_vertices([tuple(v) for v in N[inv]])
        ang = np.degrees(np.arccos(np.clip((N * ON).sum(1), -1, 1)))
        print('TOON_NORMALS', name, nv, 'verts', nw, 'welded', 'iters', iters, 'mix', mix, 'turn mean %.1f max %.1f deg' % (ang.mean(), ang.max()))

# The other half of the camouflage is the baked AO in COLOR_0.r. FS_TOON darkens creases by
# crease = (1 - ao) * (1 - smoothstep(.25, .5, ao)) * 0.9, and 40 % of Body's vertices bake below 0.5 in small
# mottled spots, so every spot became a dark island. Measured with that formula (six key directions, islands
# under 1 dm2, Body diffused normals): raw AO 116, AO softened 10 steps 29, 30 steps 16; keeping the deepest
# spots (< 0.15) raw leaves 80. So Body's AO is softened 30 steps everywhere but the face (which keeps its bake);
# real creases (armpit, elbow, knee) stay as broad dark shapes. Hands keep theirs (palm creases).
TOON_AO = {'Body': (30, 0.0)}   # mesh: (blur steps, keep the raw bake below)

def toon_ao(table=None):
    import numpy as np
    head = gi.arm.data.bones['head'].head_local
    for name, (steps, keep) in (table or TOON_AO).items():
        me = bpy.data.objects[name].data; nv = len(me.vertices)
        ca = me.color_attributes.get('Color') or me.color_attributes[0]
        lv = np.empty(len(me.loops), dtype=np.int64); me.loops.foreach_get('vertex_index', lv)
        c = np.empty(len(ca.data) * 4); ca.data.foreach_get('color', c); c = c.reshape(-1, 4)
        if ca.domain == 'CORNER':
            raw = np.zeros(nv); np.add.at(raw, lv, c[:, 0]); raw /= np.maximum(np.bincount(lv, minlength=nv), 1)
        else: raw = c[:, 0].copy()
        e = np.empty(len(me.edges) * 2, dtype=np.int64); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
        deg = np.maximum(np.bincount(e.ravel(), minlength=nv), 1)
        a = raw.copy()
        for _ in range(steps):
            S = np.zeros(nv); np.add.at(S, e[:, 0], a[e[:, 1]]); np.add.at(S, e[:, 1], a[e[:, 0]]); a = 0.5 * a + 0.5 * S / deg
        P = np.empty(nv * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        t = np.clip((P[:, 2] - (head.z - 0.06)) / 0.12, 0, 1) * np.clip((head.y + 0.05 - P[:, 1]) / 0.1, 0, 1)
        t = t * t * (3 - 2 * t)
        new = np.where(raw < keep, raw, a) * (1 - t) + raw * t
        if ca.domain == 'CORNER':
            # each corner moves by its vertex's change, so per-corner detail (if any) is kept
            c[:, 0] = np.clip(c[:, 0] + (new - raw)[lv], 0, 1)
        else: c[:, 0] = new
        ca.data.foreach_set('color', c.ravel())
        print('TOON_AO', name, ca.domain, 'mean %.3f -> %.3f, min %.3f -> %.3f' % (raw.mean(), new.mean(), raw.min(), new.min()))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    gi.load(argv[0])
    if '--no-design' not in argv: gd.apply_design()          # character design: proportions, hands, boots (goliath_design.py)
    if '--no-cape' not in argv: sculpt_cape(bpy.data.objects['Cape'])
    bpy.context.view_layer.update()
    keep = ('brow', 'frown', 'nose', 'undereye', 'cheek', 'elbow')
    gi.STROKES = [s for s in gi.STROKES if s[0] in keep] + cape_strokes()
    add_brow_bones()
    bpy.context.view_layer.update()
    gi.build_ink()
    rig_brow_ink()
    if '--no-design' not in argv: regalia.build(gi.arm)
    gh.build(gi.arm, bone='hand_open_R')
    mirror_hand()
    # fall_b and tip keep the first pass's body edits (its cape edits give way to the stream below)
    gi.apply_poses({c: [op for op in gi.POSES[c] if not op[1].startswith('cape_')] for c in ('fall_b', 'fall_c', 'tip')})
    apply_performance()
    for clip in CAPE_SAIL: cape_sail(clip)
    if '--no-reach' not in argv:
        act = build_reach()
        CAPE['fall_reach'] = dict(lift=36, amp=(9, 13, 18), lay=-6, spread=(17, 8, 4), sweep=(LEFT, 31))
        for col in 'LMR':
            for k in range(1, 5):
                bone = f'cape_{col}{k}'
                set_rot(act, bone, lambda f, col=col, k=k, bone=bone: pose_quat(bone, cape_ops('fall_reach', col, k, min(f // 3, 2)), {}))
    if '--no-face' not in argv: build_face()
    apply_expressions()
    if '--no-acting' not in argv: ga.build_acting()          # authored antic/overshoot clips (goliath_acting.py)
    gh.rig_fan(gi.arm)
    # COLOR_1 paint masks (scripts/blender/goliath_paint.py, owned by the site's shader work), in rest
    gi.arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    if '--no-paint' not in argv:
        gp.apply_paint()
    if '--no-design' not in argv: gd.apply_proportions()     # rest-pose proportions, last, so every clip, ink stroke and paint mask follows
    if '--no-design' not in argv: regalia.key_lids(ga)
    if '--no-toon-normals' not in argv:
        toon_normals()
        toon_ao()
    gi.export(argv[1], all_colors='--no-paint' not in argv)
