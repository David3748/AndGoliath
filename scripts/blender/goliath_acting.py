"""Acting stage for goliath_performance.py: authored anticipation / overshoot clips per beat.
Runs after every other clip (falls, reach, face, expressions) exists, before paint and toon normals.

Four new clips, each three held drawings (STEP keys at 0 / .125 / .25 / .375, frames 0 / 3 / 6 / 9), and a
revised fall_face, keyed the way a feature animator keys a beat: anticipation -> action -> overshoot/settle.

  reach_antic  wind-up before the NYC reach (fall_a's root and hips): right fist cocked back past the shoulder,
               elbow high, shoulder retracted, chest coiled away from the lens, eyes and head on the lens first,
               left arm counter-swung forward, legs drawn up, cape bunched and lagging. 0 -> 1 -> 2 coil further.
  reach_over   overshoot after the reach (fall_a's root and hips): open hand driven past fall_reach at the same
               lens, elbow locked, shoulder fully protracted, chest twisted further, head chasing the hand, legs
               thrown back the other way, cape whipping the opposite way. 0 is the extreme; 1 and 2 settle 30 %
               back toward fall_reach.
  face_antic   squash before the punchline take (fall_c's root and hips): head tucked into shrugged shoulders,
               brows down and in, eyes squeezed, mouth pinched, fists pulled to the chest, knees up.
  tip_antic    balance catch at the ledge, between hit and tip (root and hips = tip's drawing 0 in every
               drawing): arms windmilling (one high, one low, cycling over the three drawings), one foot off the
               ledge, back arched, head thrown back to the sky, cape flaring up.
  fall_face    revised so drawing 0 is the stretched extreme of the take (widest face, arms flung widest) and
               drawings 1 and 2 ease 20 % back (overshoot and settle). Root, hips, spine, chest, neck and head
               (its face-to-lens aim) are untouched.

No bones are added; the root bone is never keyed differently from its source clip (tip_antic holds tip's
drawing-0 root in all drawings, which is tip's root in every drawing).
"""
import bpy, sys, math
from mathutils import Vector, Quaternion

FRAMES = (0, 3, 6, 9)
FACE_BONES = ('brow_L', 'brow_R', 'eyes', 'mouth', 'helmet')
PATHS = (('location', 3), ('rotation_quaternion', 4), ('scale', 3))


class _P:   # the running goliath_performance namespace (its helpers and constants)
    def __init__(self, g): self.__dict__.update(g)


def _fcs(act, bone, path, n):
    return [act.fcurves.find(f'pose.bones["{bone}"].{path}', index=i) for i in range(n)]


def get(act, bone, path, n, f):
    fcs = _fcs(act, bone, path, n)
    k = [int(round(p.co[0])) for p in fcs[0].keyframe_points].index(f)
    v = [fc.keyframe_points[k].co[1] for fc in fcs]
    return Quaternion(v) if path == 'rotation_quaternion' else Vector(v)


def put(act, bone, path, n, f, v):
    fcs = _fcs(act, bone, path, n)
    k = [int(round(p.co[0])) for p in fcs[0].keyframe_points].index(f)
    for i, fc in enumerate(fcs):
        fc.keyframe_points[k].co[1] = v[i]; fc.keyframe_points[k].interpolation = 'CONSTANT'


def copy_bones(dst, src, bones, frame_map=None):
    for b in bones:
        for path, n in PATHS:
            for f in FRAMES:
                put(dst, b, path, n, f, get(src, b, path, n, (frame_map or {}).get(f, f)))


def new_clip(P, name, src):
    act = bpy.data.actions[src].copy(); act.name = name; act.use_fake_user = True
    assert act.name == name, act.name
    tr = P.gi.arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True
    return act


def body(P, act, ops_by_bone, gain=None, additive=False):
    # anatomical swings from the A-pose (as goliath_performance's BODY), or on top of the clip's keys
    for bone, ops in ops_by_bone.items():
        assert bone != 'root'
        for f in FRAMES:
            g = (gain or {}).get(f, 1.0)
            ops2 = [(o[0], o[1], o[2] * g, o[3]) if o[0] == 'swing' else (o[0], o[1] * g, o[2]) for o in ops]
            q = P.pose_quat(bone, ops2, {})
            put(act, bone, 'rotation_quaternion', 4, f, (q @ get(act, bone, 'rotation_quaternion', 4, f)) if additive else q)


def cape(P, act, clip, spec):
    P.CAPE[clip] = spec
    for col in 'LMR':
        for k in range(1, 5):
            bone = f'cape_{col}{k}'
            P.set_rot(act, bone, lambda f, col=col, k=k, bone=bone: P.pose_quat(bone, P.cape_ops(clip, col, k, min(f // 3, 2)), {}))


def face(P, act, lift, inner, eyes, mouth, take, helmet_back=0.0):
    # absolute face: brows lifted (m, - is down) and turned (deg, + inner ends up), eye/mouth scale, per drawing take
    arm = P.gi.arm
    for n, sgn in (('brow_L', -1), ('brow_R', 1)):
        B = arm.data.bones[n].matrix_local.to_quaternion()
        for f in FRAMES:
            t = take[f]
            put(act, n, 'location', 3, f, (0, lift * t, 0))
            put(act, n, 'rotation_quaternion', 4, f, B.inverted() @ Quaternion(Vector((0, -1, 0)), math.radians(inner * sgn * t)) @ B)
    for f in FRAMES:
        t = take[f]
        put(act, 'eyes', 'scale', 3, f, [1 + (e - 1) * t for e in eyes])
        put(act, 'mouth', 'scale', 3, f, [1 + (m - 1) * t for m in mouth])
        put(act, 'helmet', 'rotation_quaternion', 4, f, P.pose_quat('helmet', [P.S(P.BACK, helmet_back * t)], {}))
        put(act, 'helmet', 'location', 3, f, (0, 0, 0))


def frame(P, act, f):
    arm = P.gi.arm; arm.data.pose_position = 'POSE'; arm.animation_data.action = act
    bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
    return arm.pose.bones


def settle(act, ref, weights, skip=('root', 'hips')):
    # pull drawings toward a reference clip: value = ref + (act - ref) * w  (quaternions slerp)
    bones = {fc.data_path.split('"')[1] for fc in act.fcurves if fc.data_path.startswith('pose.bones')}
    for b in bones:
        if b in skip: continue
        for path, n in PATHS:
            if not all(_fcs(act, b, path, n)): continue
            for f, w in weights.items():
                a, r = get(act, b, path, n, f), get(ref, b, path, n, f)
                if path == 'rotation_quaternion':
                    if a.dot(r) < 0: a = -a
                    v = r.slerp(a, w)
                else:
                    v = r + (a - r) * w
                put(act, b, path, n, f, v)


# ------------------------------------------------------------------ 1. reach_antic
RIGHT_FINGERS = ('index1_R', 'index2_R', 'middle1_R', 'middle2_R', 'ring1_R', 'ring2_R', 'pinky1_R', 'pinky2_R', 'thumb1_R', 'thumb2_R')
COIL = {0: 1.0, 3: 1.07, 6: 1.12, 9: 1.12}     # the antic's slow-in: each drawing winds a little further


def reach_antic(P):
    act = new_clip(P, 'reach_antic', 'fall_reach')
    # a fist again: hand_R and its fingers (and the twin's hide) from fall_a, the arm at its own length
    copy_bones(act, bpy.data.actions['fall_a'], ('hand_R', 'hand_open_R', 'upper_arm_R') + RIGHT_FINGERS)
    S, T = P.S, P.T
    body(P, act, {
        'spine': [S(P.BACK, 8)], 'chest': [S(P.BACK, 6), T(22)],          # coiled away from the lens (fall_reach twists -24)
        'clavicle_R': [S(P.BACK, 20), S(P.UP, 12)],                          # shoulder retracted and raised
        'thigh_L': [S(P.FRONT, 50), S(P.LEFT, 8)], 'shin_L': [S(P.BACK, 82)], 'foot_L': [S(P.DOWN, 22)],
        'thigh_R': [S(P.FRONT, 40), S(P.RIGHT, 12)], 'shin_R': [S(P.BACK, 74)], 'foot_R': [S(P.DOWN, 18)],
        'hand_L': [S(P.BACK, 18)],
    }, COIL)
    C = P.REACH_CAM.normalized(); keys = {}
    arms = ('upper_arm_R', 'forearm_R', 'hand_R', 'upper_arm_L', 'forearm_L')
    for f in FRAMES:
        pbs = frame(P, act, f); c = COIL[f]
        side = (pbs['upper_arm_R'].head - pbs['upper_arm_L'].head).normalized()       # toward his right
        up = (pbs['head'].head - pbs['chest'].head).normalized()                        # toward his head
        # right: upper arm back past the shoulder, elbow high; fist cocked beside the head, wrist back
        aim = P.aim
        # (out to his side and up, so the cock reads in silhouette from the lens, not only in depth)
        aim(pbs['upper_arm_R'], side * 0.9 + up * 0.35 - C * 0.35 * c)
        aim(pbs['forearm_R'], -side * 0.2 + up * 0.65 - C * 0.4 * c)
        aim(pbs['hand_R'], -side * 0.1 + up * 0.5 - C * 0.6 * c)
        # left: counter-swung forward and out, toward the lens
        aim(pbs['upper_arm_L'], C * 0.6 - side * 0.65 - up * 0.1 * c)
        aim(pbs['forearm_L'], C * 0.55 - side * 0.3 + up * 0.3)
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in arms}
    for n in arms: P.set_rot(act, n, lambda f, n=n: keys[f][n])
    P.aim_face(act, C, neck_share=0.5)       # the eyes lead: head on the lens before the arm moves
    face(P, act, -0.012, -12, (1.3, 2.0, 1.3), (1.25, 0.9, 1.25), {0: 1.0, 3: 1.1, 6: 1.15, 9: 1.15}, helmet_back=4)
    cape(P, act, 'reach_antic', dict(lift=16, amp=(6, 9, 12), lay=14, spread=(3, 1, 0), sweep=(P.RIGHT, 12)))
    print('ACTING reach_antic')


# ------------------------------------------------------------------ 2. reach_over
SETTLE = {3: 0.7, 6: 0.7, 9: 0.7}     # drawings 1 and 2 settle 30 % back toward fall_reach


def reach_over(P):
    ref = bpy.data.actions['fall_reach']
    act = new_clip(P, 'reach_over', 'fall_reach')
    S, T = P.S, P.T
    body(P, act, {
        'chest': [T(-16)], 'spine': [S(P.FRONT, 8)],                          # twisted further into the reach
        'clavicle_R': [S(P.FRONT, 14)],                                       # shoulder fully protracted
        'neck': [S(P.FRONT, 10)], 'head': [S(P.FRONT, 8)],                    # head pushed after the hand
        'thigh_L': [S(P.BACK, 44), S(P.LEFT, 10)], 'shin_L': [S(P.BACK, 30)],    # legs thrown back: the opposite reaction
        'thigh_R': [S(P.BACK, 46), S(P.RIGHT, 12)], 'shin_R': [S(P.BACK, 22)],
        'upper_arm_L': [S(P.BACK, 40), S(P.LEFT, 15)], 'forearm_L': [S(P.BACK, 20)],   # the other arm flung back
    }, additive=True)
    C = P.REACH_CAM.normalized(); keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f)
        sh = pbs['upper_arm_R'].matrix.translation
        target = sh + C * 3.6 + Vector((1.45, 0, 0)) + (pbs['head'].matrix.translation - sh) * 0.18
        P.aim(pbs['upper_arm_R'], target - sh)
        el = pbs['forearm_R'].matrix.translation
        P.aim(pbs['forearm_R'], (target - el).normalized() - (pbs['head'].matrix.translation - el).normalized() * 0.08)   # locked, a hair past straight
        hd = pbs['hand_R']; fwd = target - hd.matrix.translation
        upv = (fwd - C * fwd.dot(C)).normalized()
        ylen = (upv * 0.88 + C * 0.12).normalized()
        nrm = (C - ylen * C.dot(ylen)).normalized()
        M = P.basis(ylen, nrm, P.OPEN_PALM).to_4x4(); M.translation = hd.matrix.translation
        hd.matrix = M; bpy.context.view_layer.update()
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('upper_arm_R', 'forearm_R', 'hand_R')}
    for n in ('upper_arm_R', 'forearm_R', 'hand_R'): P.set_rot(act, n, lambda f, n=n: keys[f][n])
    for f in FRAMES: put(act, 'upper_arm_R', 'scale', 3, f, (1.24, 1.24, 1.24))        # the push, past fall_reach's 1.10
    P.swap_hands(act, sides=('R',))                                                  # open hand rides the new hand_R keys
    for f in FRAMES:                                                                  # the take peaks: mouth wider, brows higher
        put(act, 'mouth', 'scale', 3, f, get(act, 'mouth', 'scale', 3, f) * 1.0 + Vector((0, 0.35, 0)))
        for n in ('brow_L', 'brow_R'): put(act, n, 'location', 3, f, get(act, n, 'location', 3, f) + Vector((0, 0.01, 0)))
    cape(P, act, 'reach_over', dict(lift=50, amp=(16, 24, 30), lay=-8, spread=(16, 8, 5), sweep=(P.RIGHT, 26)))
    settle(act, ref, SETTLE)
    print('ACTING reach_over')


# ------------------------------------------------------------------ 3. face_antic, and fall_face's take
SQUASH = {0: 1.0, 3: 1.05, 6: 1.08, 9: 1.08}


def face_antic(P):
    act = new_clip(P, 'face_antic', 'fall_c')
    S = P.S
    body(P, act, {
        'spine': [S(P.FRONT, 22)], 'chest': [S(P.FRONT, 16)],
        'neck': [S(P.FRONT, 30)], 'head': [S(P.FRONT, 14)],                   # head tucked down into the shoulders
        'clavicle_L': [S(P.UP, 18), S(P.FRONT, 8)], 'clavicle_R': [S(P.UP, 18), S(P.FRONT, 8)],   # shrug
        'upper_arm_L': [S(P.DOWN, 55), S(P.FRONT, 40), S(P.RIGHT, 12)], 'forearm_L': [S(P.FRONT, 70), S(P.UP, 55), S(P.RIGHT, 25)],
        'upper_arm_R': [S(P.DOWN, 55), S(P.FRONT, 40), S(P.LEFT, 12)], 'forearm_R': [S(P.FRONT, 70), S(P.UP, 55), S(P.LEFT, 25)],
        'hand_L': [S(P.FRONT, 20)], 'hand_R': [S(P.FRONT, 20)],
        'thigh_L': [S(P.FRONT, 78), S(P.RIGHT, 6)], 'shin_L': [S(P.BACK, 118)], 'foot_L': [S(P.UP, 10)],
        'thigh_R': [S(P.FRONT, 72), S(P.LEFT, 6)], 'shin_R': [S(P.BACK, 112)], 'foot_R': [S(P.UP, 10)],
    }, SQUASH)
    face(P, act, -0.026, -18, (1.4, 0.5, 1.4), (1.4, 0.55, 1.4), SQUASH, helmet_back=-6)
    cape(P, act, 'face_antic', dict(lift=18, amp=(6, 8, 10), lay=18, spread=(2, 1, 0), sweep=(P.LEFT, 4)))
    print('ACTING face_antic')


ARMS = ('clavicle_L', 'upper_arm_L', 'forearm_L', 'hand_L', 'clavicle_R', 'upper_arm_R', 'forearm_R', 'hand_R')


def take_fall_face(P):
    # drawing 0 becomes the stretched extreme (the take's widest drawing, arms flung widest); 1 and 2 ease
    # 20 % back toward the brace (fall_c) for the face rig and arms. Spine, chest, neck and head stay, so the
    # face keeps its aim at the punchline lens.
    act = bpy.data.actions['fall_face']; brace = bpy.data.actions['fall_c']; S = P.S
    widest = {b: {path: get(act, b, path, n, 3) for path, n in PATHS} for b in FACE_BONES}
    for b in FACE_BONES:
        for path, n in PATHS: put(act, b, path, n, 0, widest[b][path])
    body(P, act, {'upper_arm_R': [S(P.RIGHT, 38), S(P.UP, 16)], 'upper_arm_L': [S(P.LEFT, 38), S(P.UP, 16)],
                  'forearm_R': [S(P.RIGHT, 18)], 'forearm_L': [S(P.LEFT, 18)], 'hand_R': [S(P.RIGHT, 15)], 'hand_L': [S(P.LEFT, 15)]}, {0: 1.0, 3: 0.0, 6: 0.0, 9: 0.0}, additive=True)
    extreme = {b: {path: get(act, b, path, n, 0) for path, n in PATHS} for b in FACE_BONES + ARMS}
    for f in (3, 6, 9):
        w = 0.8 if f == 3 else 0.82
        for b in FACE_BONES + ARMS:
            for path, n in PATHS:
                a, r = extreme[b][path], get(brace, b, path, n, f)
                if path == 'rotation_quaternion':
                    if a.dot(r) < 0: a = -a
                    v = r.slerp(a, w)
                else: v = r + (a - r) * w
                put(act, b, path, n, f, v)
    print('ACTING fall_face take: drawing 0 extreme, 1/2 settle')


# ------------------------------------------------------------------ 4. tip_antic
def tip_antic(P):
    tip = bpy.data.actions['tip']
    act = new_clip(P, 'tip_antic', 'tip')
    hold0 = {f: 0 for f in FRAMES}
    copy_bones(act, tip, ('root', 'hips'), hold0)                                 # the stage attitude of tip's drawing 0
    copy_bones(act, tip, ('thigh_L', 'shin_L', 'foot_L', 'toe_L'), hold0)        # the planted foot stays planted
    copy_bones(act, bpy.data.actions['hit'], [f'cape_{c}{k}' for c in 'LMR' for k in range(1, 5)])
    S = P.S
    # on top of tip's own body (its root is already tipped far back; its spine and legs carry the balance)
    copy_bones(act, tip, ('spine', 'chest', 'neck', 'head', 'thigh_R', 'shin_R', 'foot_R'), hold0)
    body(P, act, {
        'spine': [S(P.BACK, 6)], 'chest': [S(P.BACK, 6)],                      # back arched over the drop
        'neck': [S(P.BACK, 12)], 'head': [S(P.BACK, 26)],                      # head thrown back to the sky
        'thigh_R': [S(P.FRONT, 34), S(P.RIGHT, 10)], 'shin_R': [S(P.BACK, 48)], 'foot_R': [S(P.DOWN, 20)],   # foot off the ledge
    }, additive=True)
    # windmill: each arm on a circle in its own side plane (0 = down, 90 = front, 180 = up, 270 = back),
    # a third of a turn per drawing, the arms out of phase and splayed differently (asymmetric)
    WIND = {'R': (200, 300, 60), 'L': (40, 150, 250)}
    for X, sgn in (('R', P.RIGHT), ('L', P.LEFT)):
        for f in FRAMES:
            th = math.radians(WIND[X][min(f // 3, 2)])
            d = (P.DOWN * math.cos(th) + P.FRONT * math.sin(th)).normalized() * 0.8 + sgn * (0.9 if X == 'R' else 0.7)
            b = P.gi.arm.data.bones[f'upper_arm_{X}']; B = b.matrix_local.to_quaternion()
            R = P.rest_dir(f'upper_arm_{X}').rotation_difference(d.normalized())
            put(act, f'upper_arm_{X}', 'rotation_quaternion', 4, f, B.inverted() @ R @ B)
            put(act, f'forearm_{X}', 'rotation_quaternion', 4, f, P.pose_quat(f'forearm_{X}', [S(P.FRONT, 28 if X == 'R' else 18)], {}))
            put(act, f'hand_{X}', 'rotation_quaternion', 4, f, P.pose_quat(f'hand_{X}', [S(P.BACK, 25)], {}))
    face(P, act, 0.03, 18, (1.4, 3.0, 1.4), (1.4, 3.4, 1.4), {0: 1.0, 3: 1.1, 6: 0.95, 9: 0.95}, helmet_back=12)
    # the spear stays in the hand that holds it in tip's drawing 0 (its bone isn't parented to the hand)
    pbs = frame(P, tip, 0)
    hand = min(('hand_R', 'hand_L'), key=lambda h: (pbs[h].matrix.translation - pbs['spear'].matrix.translation).length)
    rel = pbs[hand].matrix.inverted() @ pbs['spear'].matrix
    keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f)
        pbs['spear'].matrix = pbs[hand].matrix @ rel; bpy.context.view_layer.update()
        keys[f] = (pbs['spear'].location.copy(), pbs['spear'].rotation_quaternion.copy())
    for f in FRAMES:
        put(act, 'spear', 'location', 3, f, keys[f][0]); put(act, 'spear', 'rotation_quaternion', 4, f, keys[f][1])
    print('ACTING tip_antic spear in', hand)
    P.cape_sail('tip_antic', p=dict(lift=8, fan=(14, 0, 14), unroll=(0, 0, 0, 0), wave=(0, 8, 10, 12)))
    print('ACTING tip_antic')


# ------------------------------------------------------------------ 5. College Park: the double take on little David
# The page turns the figure by Ry(yaw) Rx(pitch) Rz(bank) once the clip's head-down flip is taken off; a page vector
# v is v' = (Ry Rx Rz)^-1 v in the clip (glTF), Blender (x, -z, y). Checked against REACH_CAM below.
def _page_to_clip(v, yaw, pitch, bank):
    from mathutils import Matrix
    g = (Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(pitch, 3, 'X') @ Matrix.Rotation(bank, 3, 'Z')).inverted() @ Vector(v)
    return Vector((g.x, -g.z, g.y)).normalized()

assert (_page_to_clip((0, 0, 1), -0.24, 0.14, -0.34) - Vector((0.179, -0.962, 0.207))).length < 2e-3
# the College Park shot at fall progress .25, between directFall's keys .205 (bank -.10, yaw .16, pitch .02) and
# .32 (bank .22, yaw .28, pitch -.10)
_T = (0.25 - 0.205) / (0.32 - 0.205)
LOOK_ATT = dict(yaw=0.16 + 0.12 * _T, pitch=0.02 - 0.12 * _T, bank=-0.10 + 0.32 * _T)
LOOK_LENS = _page_to_clip((0, 0, 1), **LOOK_ATT)          # toward the camera (the page looks along -Z, up +Y)
LOOK_UP = _page_to_clip((0, 1, 0), **LOOK_ATT)
# little David on the lawn: 25 deg right of and 30 deg below the axis from Goliath to the lens
LOOK_DAVID = _page_to_clip((math.sin(math.radians(25)) * math.cos(math.radians(30)), -math.sin(math.radians(30)),
                            math.cos(math.radians(25)) * math.cos(math.radians(30))), **LOOK_ATT)
# the face looks at him, turned 40 % of the way to the lens so the expression reads
LOOK_FACE = (Quaternion().slerp(LOOK_DAVID.rotation_difference(LOOK_LENS), 0.4) @ LOOK_DAVID).normalized()
LOOK_CLIPS = ('look_antic', 'look_take')
AIMS = {c: (LOOK_FACE, LOOK_LENS) for c in LOOK_CLIPS}     # clip: (face target, lens), re-aimed after proportions


def _face_fwd(pb):
    return (pb.matrix.to_3x3() @ pb.bone.matrix_local.to_3x3().inverted() @ Vector((0, -1, 0))).normalized()


def aim_face_fwd(P, act, target, neck=0.4, boil=None):
    # the face's own forward axis (head rest -Y, as goliath_design.reaim_face) onto target; the neck takes `neck`
    keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f)
        tgt = (Quaternion(LOOK_LENS, math.radians((boil or {}).get(f, 0))) @ target).normalized()
        for bone, share in (('neck', neck), ('head', 1.0)):
            q = Quaternion().slerp(_face_fwd(pbs['head']).rotation_difference(tgt), share)
            pb = pbs[bone]; M = pb.matrix.copy(); t = M.translation.copy()
            M2 = q.to_matrix().to_4x4() @ M; M2.translation = t; pb.matrix = M2; bpy.context.view_layer.update()
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('neck', 'head')}
    for n in ('neck', 'head'): P.set_rot(act, n, lambda f, n=n: keys[f][n])
    pbs = frame(P, act, 0)
    return round(math.degrees(_face_fwd(pbs['head']).angle(target)), 1)


def look_antic(P):
    # the glance: fall_a's dive, the head and eyes snap to little David, brows neutral, a small shoulder hunch
    act = new_clip(P, 'look_antic', 'fall_a'); S = P.S
    body(P, act, {'clavicle_L': [S(P.UP, 10), S(P.FRONT, 4)], 'clavicle_R': [S(P.UP, 10), S(P.FRONT, 4)]}, additive=True)
    face(P, act, 0.0, 0, (1.35, 2.5, 1.35), (1.2, 1.0, 1.2), {0: 1.0, 3: 1.03, 6: 0.98, 9: 0.98})
    off = aim_face_fwd(P, act, LOOK_FACE, neck=0.45, boil={0: 0, 3: 1.5, 6: -1.0, 9: -1.0})
    P.gd.clear_face('look_antic', cam=LOOK_LENS)
    print('ACTING look_antic: face %.1f deg off its target' % off)


LEGS = ('thigh_L', 'shin_L', 'foot_L', 'toe_L', 'thigh_R', 'shin_R', 'foot_R', 'toe_R')


def look_take(P):
    # the take: "oh no, it's him". Head pushed further at him, brows way up, eyes wide, mouth open, fists pulled in
    # to the chest, legs bicycling. Drawing 0 is the extreme; 1 and 2 settle 20 % back toward the glance.
    act = new_clip(P, 'look_take', 'fall_a'); S = P.S
    body(P, act, {
        'clavicle_L': [S(P.UP, 16), S(P.FRONT, 10)], 'clavicle_R': [S(P.UP, 16), S(P.FRONT, 10)],
        'upper_arm_L': [S(P.DOWN, 40), S(P.FRONT, 50), S(P.RIGHT, 6)], 'forearm_L': [S(P.FRONT, 65), S(P.UP, 50), S(P.RIGHT, 12)],
        'upper_arm_R': [S(P.DOWN, 40), S(P.FRONT, 50), S(P.LEFT, 6)], 'forearm_R': [S(P.FRONT, 65), S(P.UP, 50), S(P.LEFT, 12)],
        'hand_L': [S(P.FRONT, 15)], 'hand_R': [S(P.FRONT, 15)],
    })
    body(P, act, {'neck': [S(P.FRONT, 14)], 'chest': [S(P.FRONT, 6)]}, additive=True)     # the head pushed at him
    settle(act, bpy.data.actions['look_antic'], {3: 0.8, 6: 0.8, 9: 0.8},
           skip=('root', 'hips', 'neck', 'head', 'brow_L', 'brow_R', 'eyes', 'mouth', 'helmet') + LEGS)
    # legs bicycling: one knee comes up while the other goes down, swapping over the drawings
    BIKE = {0: (34, 10), 3: (12, 30), 6: (24, 18), 9: (24, 18)}
    for f, (l, r) in BIKE.items():
        for side, a in (('L', l), ('R', r)):
            for bone, ops in ((f'thigh_{side}', [S(P.FRONT, a)]), (f'shin_{side}', [S(P.BACK, a * 1.4)])):
                put(act, bone, 'rotation_quaternion', 4, f, P.pose_quat(bone, ops, {}) @ get(act, bone, 'rotation_quaternion', 4, f))
    face(P, act, 0.045, 24, (1.5, 3.4, 1.5), (1.45, 3.8, 1.45), {0: 1.0, 3: 0.8, 6: 0.82, 9: 0.82}, helmet_back=18)
    off = aim_face_fwd(P, act, LOOK_FACE, neck=0.55)
    P.gd.clear_face('look_take', cam=LOOK_LENS)
    print('ACTING look_take: face %.1f deg off its target' % off)


def _hook_design(P):
    # goliath_design.apply_proportions re-aims the punchline face and clears its arms after the rest changes; do the
    # same for every clip aimed here (AIMS: face forward to its target, arms clear of the face from its lens)
    gd = P.__dict__.get('gd')
    if gd is None or getattr(gd, '_look_hooked', False): return
    reaim0, clear0 = gd.reaim_face, gd.clear_face
    def reaim(*a, **k):
        reaim0(*a, **k)
        if not a and not k:
            for c, (tgt, lens) in AIMS.items(): reaim0((c,), tgt)
    def clear(*a, **k):
        clear0(*a, **k)
        if not a and not k:
            for c, (tgt, lens) in AIMS.items(): clear0(c, lens)
    gd.reaim_face, gd.clear_face, gd._look_hooked = reaim, clear, True


# ------------------------------------------------------------------ 6. a performance per chapter of the fall
# Four chapters reused fall_a / fall_c, so the middle of the fall repeated one dive. Each now has its own clip, with
# fall_a's root and hips (the head-down attitude and the page's residual are fall_a's) and a three-drawing cycle that
# boils. Cameras from directFall's key for each chapter, mapped as the look clips' (page vector -> clip).
def _cam(yaw, pitch, bank):
    return {k: _page_to_clip(v, yaw, pitch, bank) for k, v in (('lens', (0, 0, 1)), ('up', (0, 1, 0)), ('down', (0, -1, 0)))}

CHAPTER_CAM = {
    'fall_drift': _cam(0.12, 0.12, 0.38),      # Deep night, .40 key
    'fall_wonder': _cam(-0.18, 0.06, -0.18),   # Aurora, .49 key
    'fall_tumble': _cam(0.35, -0.08, 0.18),    # London, .715 key
    'fall_brace': _cam(0.24, 0.06, -0.20),     # Florence, .84 key
}
CHAPTER_CLIPS = tuple(CHAPTER_CAM)


def _toward(a, b, t):
    return (Quaternion().slerp(a.rotation_difference(b), t) @ a).normalized()


def _arms_aim(P, act, dirs, gain=None):
    # per drawing, aim upper arm, forearm (and hand) of each side along world directions dirs[side](f, pbs)
    keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f)
        for X, fn in dirs.items():
            ua, fa, hd = fn(f, pbs)
            P.aim(pbs[f'upper_arm_{X}'], ua); P.aim(pbs[f'forearm_{X}'], fa)
            if hd is not None: P.aim(pbs[f'hand_{X}'], hd)
        keys[f] = {f'{b}_{X}': pbs[f'{b}_{X}'].rotation_quaternion.copy() for X in dirs for b in ('upper_arm', 'forearm', 'hand')}
    for n in keys[0]: P.set_rot(act, n, lambda f, n=n: keys[f][n])


BREATH = {0: 1.0, 3: 1.03, 6: 0.97, 9: 0.97}      # a slow in-out over the three drawings
COUNTER = {0: 1.0, 3: 0.97, 6: 1.03, 9: 1.03}     # the same, half a cycle later (legs against arms)


def fall_drift(P):
    # Deep night, the long breath: almost asleep, limbs loose and open as if floating, head lolled back, eyes closed
    act = new_clip(P, 'fall_drift', 'fall_a'); S = P.S; cam = CHAPTER_CAM['fall_drift']
    body(P, act, {'spine': [S(P.BACK, 10)], 'chest': [S(P.BACK, 8)],
                  'upper_arm_L': [S(P.UP, 62), S(P.BACK, 14)], 'forearm_L': [S(P.FRONT, 24)], 'hand_L': [S(P.BACK, 16)],
                  'upper_arm_R': [S(P.UP, 52), S(P.BACK, 20)], 'forearm_R': [S(P.FRONT, 32)], 'hand_R': [S(P.BACK, 12)]}, BREATH)
    body(P, act, {'thigh_L': [S(P.LEFT, 14), S(P.FRONT, 12)], 'shin_L': [S(P.BACK, 26)], 'foot_L': [S(P.DOWN, 24)],
                  'thigh_R': [S(P.RIGHT, 18), S(P.BACK, 8)], 'shin_R': [S(P.BACK, 36)], 'foot_R': [S(P.DOWN, 22)]}, COUNTER)
    face(P, act, -0.006, 4, (1.2, 0.22, 1.2), (1.1, 0.85, 1.1), {0: 1.0, 3: 1.0, 6: 1.0, 9: 1.0})
    AIMS['fall_drift'] = (_toward(cam['lens'], cam['down'], 0.35), cam['lens'])        # lolled back, still to the lens
    off = aim_face_fwd(P, act, AIMS['fall_drift'][0], neck=0.5)
    P.gd.clear_face('fall_drift', cam=cam['lens'])
    cape(P, act, 'fall_drift', dict(lift=30, amp=(5, 7, 9), lay=-4, spread=(14, 6, 4), sweep=(P.LEFT, 4)))
    print('ACTING fall_drift: face %.1f deg off' % off)


def fall_wonder(P):
    # Aurora: looking up at the lights (page-up, his feet), mouth a little open, the right hand reaching up, open
    act = new_clip(P, 'fall_wonder', 'fall_a'); S = P.S; cam = CHAPTER_CAM['fall_wonder']
    body(P, act, {'spine': [S(P.BACK, 6)], 'chest': [S(P.BACK, 4), P.T(10)],
                  'upper_arm_L': [S(P.UP, 30), S(P.BACK, 22)], 'forearm_L': [S(P.FRONT, 36)], 'hand_L': [S(P.BACK, 14)]}, BREATH)
    body(P, act, {'thigh_L': [S(P.FRONT, 18)], 'shin_L': [S(P.BACK, 30)], 'foot_L': [S(P.DOWN, 22)],
                  'thigh_R': [S(P.BACK, 10)], 'shin_R': [S(P.BACK, 16)], 'foot_R': [S(P.DOWN, 20)]}, COUNTER)
    reach = _toward(cam['up'], cam['lens'], 0.25)
    def right(f, pbs):
        side = (pbs['upper_arm_R'].head - pbs['upper_arm_L'].head).normalized()
        d = (reach + side * 0.25).normalized(); b = BREATH[f]
        return d, (d + side * 0.05 * b).normalized(), (d - cam['lens'] * 0.15).normalized()
    _arms_aim(P, act, {'R': right})
    P.swap_hands(act, sides=('R',))                     # the reaching hand opens; the left stays a loose fist
    face(P, act, 0.016, 8, (1.35, 2.8, 1.35), (1.2, 1.8, 1.2), {0: 1.0, 3: 1.04, 6: 0.98, 9: 0.98})
    AIMS['fall_wonder'] = (_toward(cam['up'], cam['lens'], 0.4), cam['lens'])
    off = aim_face_fwd(P, act, AIMS['fall_wonder'][0], neck=0.5)
    P.gd.clear_face('fall_wonder', cam=cam['lens'])
    cape(P, act, 'fall_wonder', dict(lift=36, amp=(8, 10, 12), lay=-2, spread=(16, 8, 5), sweep=(P.RIGHT, 6)))
    print('ACTING fall_wonder: face %.1f deg off' % off)


def fall_tumble(P):
    # London: comic loss of control, mid-somersault, the cape wrapped over his head and right arm, legs splayed
    # unevenly, the left arm flailing round a little cycle
    act = new_clip(P, 'fall_tumble', 'fall_a'); S = P.S
    body(P, act, {'spine': [S(P.FRONT, 30)], 'chest': [S(P.FRONT, 24)], 'neck': [S(P.FRONT, 22)], 'head': [S(P.FRONT, 10)],
                  'upper_arm_R': [S(P.UP, 100), S(P.FRONT, 20)], 'forearm_R': [S(P.FRONT, 62)]})
    FLAIL = {0: (120, 10, 30), 3: (60, 45, 55), 6: (150, -30, 18), 9: (150, -30, 18)}    # left arm: up, front, elbow
    LEGS = {0: (85, 30, 40, 95), 3: (75, 38, 48, 85), 6: (92, 26, 34, 100), 9: (92, 26, 34, 100)}
    for f in FRAMES:
        up, fr, el = FLAIL[f]
        put(act, 'upper_arm_L', 'rotation_quaternion', 4, f, P.pose_quat('upper_arm_L', [S(P.UP, up), S(P.FRONT if fr >= 0 else P.BACK, abs(fr))], {}))
        put(act, 'forearm_L', 'rotation_quaternion', 4, f, P.pose_quat('forearm_L', [S(P.FRONT, el)], {}))
        tl, sl, tr, sr = LEGS[f]
        put(act, 'thigh_L', 'rotation_quaternion', 4, f, P.pose_quat('thigh_L', [S(P.FRONT, tl), S(P.LEFT, 25)], {}))
        put(act, 'shin_L', 'rotation_quaternion', 4, f, P.pose_quat('shin_L', [S(P.BACK, sl)], {}))
        put(act, 'thigh_R', 'rotation_quaternion', 4, f, P.pose_quat('thigh_R', [S(P.FRONT, tr), S(P.RIGHT, 40)], {}))
        put(act, 'shin_R', 'rotation_quaternion', 4, f, P.pose_quat('shin_R', [S(P.BACK, sr)], {}))
    face(P, act, 0.03, 16, (1.4, 3.0, 1.4), (1.3, 3.0, 1.3), {0: 1.0, 3: 1.08, 6: 0.95, 9: 0.95}, helmet_back=14)
    cape(P, act, 'fall_tumble', dict(lift=150, amp=(10, 14, 18), lay=22, spread=(6, 3, 2), sweep=(P.RIGHT, 30)))
    print('ACTING fall_tumble')


def fall_brace(P):
    # Florence: he sees the ground coming. Head craned past his body at it (page-down, his head's way) and toward the
    # lens so the fear reads, eyes wide, arms thrown out to break the fall (hands open), legs tucked. Drawing 0 is
    # the extreme; 1 and 2 settle 20 %.
    act = new_clip(P, 'fall_brace', 'fall_a'); S = P.S; cam = CHAPTER_CAM['fall_brace']
    SET = {0: 1.0, 3: 0.8, 6: 0.82, 9: 0.82}
    body(P, act, {'spine': [S(P.FRONT, 10)], 'thigh_L': [S(P.FRONT, 70)], 'shin_L': [S(P.BACK, 100)], 'foot_L': [S(P.UP, 10)],
                  'thigh_R': [S(P.FRONT, 62), S(P.RIGHT, 8)], 'shin_R': [S(P.BACK, 95)], 'foot_R': [S(P.UP, 10)]}, SET)
    def arm(X):
        def fn(f, pbs):
            side = (pbs['upper_arm_R'].head - pbs['upper_arm_L'].head).normalized() * (1 if X == 'R' else -1)
            k = SET[f]
            d = (cam['down'] * (0.8 * k + 0.2) + cam['lens'] * 0.25 + side * (0.55 + 0.3 * (1 - k))).normalized()
            return d, (d - side * 0.08).normalized(), (d - cam['lens'] * 0.2).normalized()
        return fn
    _arms_aim(P, act, {'R': arm('R'), 'L': arm('L')})
    P.swap_hands(act, sides=('R', 'L'))
    face(P, act, 0.04, 22, (1.5, 3.4, 1.5), (1.4, 3.2, 1.4), SET, helmet_back=12)
    AIMS['fall_brace'] = (_toward(cam['down'], cam['lens'], 0.5), cam['lens'])
    off = aim_face_fwd(P, act, AIMS['fall_brace'][0], neck=0.55)
    P.gd.clear_face('fall_brace', cam=cam['lens'])
    cape(P, act, 'fall_brace', dict(lift=60, amp=(12, 18, 24), lay=4, spread=(22, 10, 6), sweep=(P.LEFT, 6)))
    print('ACTING fall_brace: face %.1f deg off' % off)


# ------------------------------------------------------------------ 7. the smear: rolling off the ledge
# One drawing on ones over the page's hard switch tip -> fall_b -> fall_a, while the page rolls him ~180 deg. He
# goes over backwards, so the head and back lead the arc and the front of him trails: both arms and both legs are
# straightened along the trailing arc and stretched along their bone axes (scale Y only: straight chains inherit
# the stretch along the same axis, so no shear); the right side trails hardest, the left at 70 % of the extra.
# Hands and feet smear into long tapered shapes, the cape chain streams long toward his feet, the head squashes
# into the lead. Drawing 0 is the strongest smear; 1 and 2 relax so the page can step out of it. Fists.
SMEAR = {0: 1.6, 3: 1.35, 6: 1.15, 9: 1.15}     # limb stretch per drawing (the trailing right side)


def fall_smear(P):
    act = new_clip(P, 'fall_smear', 'fall_b'); S = P.S
    body(P, act, {
        'spine': [S(P.BACK, 12)], 'chest': [S(P.BACK, 8)], 'neck': [S(P.BACK, 14)], 'head': [S(P.BACK, 10)],
        # arms swept down and forward along the trailing arc, straight (forearm and hand on the upper arm's line)
        'upper_arm_R': [S(P.DOWN, 34), S(P.FRONT, 58)], 'upper_arm_L': [S(P.DOWN, 40), S(P.FRONT, 46)],
        # legs swept forward, straight; feet pointed along the shin
        'thigh_R': [S(P.FRONT, 38), S(P.RIGHT, 6)], 'thigh_L': [S(P.FRONT, 26), S(P.LEFT, 10)],
        'foot_R': [S(P.DOWN, 70)], 'foot_L': [S(P.DOWN, 70)],
    })
    for b in ('forearm_R', 'forearm_L', 'hand_R', 'hand_L', 'shin_R', 'shin_L'):
        for f in FRAMES: put(act, b, 'rotation_quaternion', 4, f, Quaternion())
    for f in FRAMES:
        k = SMEAR[f]; kl = 1 + (k - 1) * 0.7; t = (k - 1) / 0.6           # t: 1 at the strongest drawing
        for bone, v in (('upper_arm_R', k), ('thigh_R', k), ('upper_arm_L', kl), ('thigh_L', kl)):
            put(act, bone, 'scale', 3, f, (1, v, 1))
        for bone in ('hand_R', 'hand_L', 'foot_R', 'foot_L'):           # extremities taper long on top of the limb
            put(act, bone, 'scale', 3, f, (1 - 0.15 * t, 1 + 0.35 * t, 1 - 0.15 * t))
        put(act, 'head', 'scale', 3, f, (1 + 0.1 * t, 1 - 0.2 * t, 1 + 0.1 * t))   # squashed into the lead
        for c in 'LMR':
            put(act, f'cape_{c}1', 'scale', 3, f, (1 - 0.1 * t, 1 + 0.55 * t, 1))      # the cape streaks out behind
    face(P, act, 0.03, 16, (1.4, 3.0, 1.4), (1.3, 2.8, 1.3), {0: 1.0, 3: 0.9, 6: 0.85, 9: 0.85}, helmet_back=10)
    cape(P, act, 'fall_smear', dict(lift=6, amp=(2, 3, 4), lay=0, spread=(4, 2, 1), sweep=(P.RIGHT, 4)))
    print('ACTING fall_smear', SMEAR)


# ------------------------------------------------------------------ 8. drawn breakdowns on the key transitions
# The in-between an animator draws to define the arc, instead of a computer blend: one clip per transition, root
# and hips identical to the clips it sits between.
def mix(act, a, b, bones, t, frames=FRAMES):
    # act <- a + (b - a) * t for these bones (quaternions slerp); t may be a dict per frame
    for bone in bones:
        for path, n in PATHS:
            if not all(_fcs(act, bone, path, n)): continue
            for f in frames:
                w = t[f] if isinstance(t, dict) else t
                x, y = get(a, bone, path, n, f), get(b, bone, path, n, f)
                if path == 'rotation_quaternion':
                    if x.dot(y) < 0: y = -y
                    v = x.slerp(y, w)
                else: v = x + (y - x) * w
                put(act, bone, path, n, f, v)


LEG_BONES = ('thigh_L', 'shin_L', 'foot_L', 'toe_L', 'thigh_R', 'shin_R', 'foot_R', 'toe_R')
ARM_L = ('clavicle_L', 'upper_arm_L', 'forearm_L', 'hand_L')
CAPE_BONES = tuple(f'cape_{c}{k}' for c in 'LMR' for k in range(1, 5))
DRAG = {0: 1.0, 3: 0.85, 6: 0.8, 9: 0.8}       # drawing 0 strongest; 1 and 2 a little less


def reach_break(P):
    # reach_antic -> fall_reach (page ~.582): the arm whips forward led by the elbow, the forearm and open hand
    # dragging behind on a broken wrist, the shoulder already through, the chest unwinding, the head ahead of the arm
    antic, reach = bpy.data.actions['reach_antic'], bpy.data.actions['fall_reach']
    act = new_clip(P, 'reach_break', 'fall_reach'); S, T = P.S, P.T
    mix(act, antic, reach, LEG_BONES + ARM_L + CAPE_BONES, 0.5)              # the rest of him half way through
    body(P, act, {'spine': [S(P.FRONT, 4)], 'chest': [S(P.FRONT, 4), T(-8)],   # unwinding: between +22 and -24
                  'clavicle_R': [S(P.FRONT, 18)]})                               # the shoulder already through
    C = P.REACH_CAM.normalized(); keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f); k = DRAG[f]
        side = (pbs['upper_arm_R'].head - pbs['upper_arm_L'].head).normalized()
        up = (pbs['head'].head - pbs['chest'].head).normalized()
        ua = (C * 0.8 + side * 0.45 + up * 0.2).normalized()                     # the elbow leads, at the lens
        trail = (-C * 0.35 + side * 0.8 + up * 0.45).normalized()                # the forearm drags back and out (reads in the picture plane)
        fa = (ua.lerp(trail, 0.75 * k)).normalized()
        hd = (fa.lerp((-C * 0.5 + side * 0.3 + up * 0.7).normalized(), 0.7 * k)).normalized()    # broken wrist, fingers trailing
        P.aim(pbs['upper_arm_R'], ua); P.aim(pbs['forearm_R'], fa); P.aim(pbs['hand_R'], hd)
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('upper_arm_R', 'forearm_R', 'hand_R')}
    for n in keys[0]: P.set_rot(act, n, lambda f, n=n: keys[f][n])
    for f in FRAMES: put(act, 'upper_arm_R', 'scale', 3, f, (1.05, 1.05, 1.05))
    P.swap_hands(act, sides=('R', 'L'))                  # open hands, as fall_reach (fingers trail with the wrist)
    face(P, act, 0.012, 8, (1.35, 2.4, 1.35), (1.2, 1.4, 1.2), {0: 1.0, 3: 1.0, 6: 1.0, 9: 1.0}, helmet_back=8)
    AIMS['reach_break'] = (C, C)
    off = aim_face_fwd(P, act, C, neck=0.5)              # the head is already on the lens, ahead of the arm
    P.gd.clear_face('reach_break', cam=C)
    print('ACTING reach_break: face %.1f deg off' % off)


STRETCH = {0: 1.0, 3: 0.85, 6: 0.8, 9: 0.8}


def face_break(P):
    # face_antic -> fall_face (page ~.168): the stretch between the squash and the take. Elongated along the spine
    # (each segment slid out along its own axis, so nothing above it is scaled), chest narrower, arms flying out and
    # lagging, head snapping to the lens with the brows already going up and the mouth opening
    antic, take = bpy.data.actions['face_antic'], bpy.data.actions['fall_face']
    act = new_clip(P, 'face_break', 'fall_face'); S = P.S
    mix(act, antic, take, LEG_BONES + CAPE_BONES, 0.6)
    mix(act, antic, take, ('clavicle_L', 'upper_arm_L', 'clavicle_R', 'upper_arm_R'), 0.7)
    mix(act, antic, take, ('forearm_L', 'hand_L', 'forearm_R', 'hand_R'), 0.35)     # forearms and hands lag
    for f in FRAMES:
        k = STRETCH[f]
        for bone, d in (('spine', 0.10), ('chest', 0.14), ('neck', 0.12), ('head', 0.04)):
            put(act, bone, 'location', 3, f, (0, d * k, 0))
        put(act, 'chest', 'scale', 3, f, (1 - 0.08 * k, 1, 1 - 0.08 * k))
    face(P, act, 0.024, 12, (1.4, 2.2, 1.4), (1.3, 2.2, 1.3), STRETCH, helmet_back=10)
    cam = P.FACE_CAM.normalized(); AIMS['face_break'] = (cam, cam)
    off = aim_face_fwd(P, act, cam, neck=0.45)
    P.gd.clear_face('face_break', cam=cam)
    print('ACTING face_break: face %.1f deg off' % off)


TIP_CAM = Vector((0.0, -1.0, 0.1)).normalized()      # the ledge, front


def tip_break(P):
    # tip_antic -> tip, on the ledge: balance lost. Both arms flung up overhead, the back arched hard past vertical,
    # one leg kicking up, the spear slipping out of the hand. Root and hips = tip's drawing 0 (as tip_antic).
    act = new_clip(P, 'tip_break', 'tip_antic'); S = P.S
    body(P, act, {'spine': [S(P.BACK, 14)], 'chest': [S(P.BACK, 12)], 'neck': [S(P.BACK, 10)],
                  'thigh_R': [S(P.FRONT, 40)], 'shin_R': [S(P.FRONT, 30)], 'foot_R': [S(P.DOWN, 20)]}, DRAG, additive=True)
    for X, sgn, wob in (('R', P.RIGHT, (0, 8, -6)), ('L', P.LEFT, (0, -6, 8))):
        for f in FRAMES:
            d = (P.UP * 0.75 + P.BACK * 0.2 + sgn * 0.7).normalized()      # a V overhead, so it reads from the front
            d = Quaternion(P.FRONT, math.radians(wob[min(f // 3, 2)])) @ d
            b = P.gi.arm.data.bones[f'upper_arm_{X}']; B = b.matrix_local.to_quaternion()
            put(act, f'upper_arm_{X}', 'rotation_quaternion', 4, f, B.inverted() @ P.rest_dir(f'upper_arm_{X}').rotation_difference(d) @ B)
            put(act, f'forearm_{X}', 'rotation_quaternion', 4, f, P.pose_quat(f'forearm_{X}', [S(P.BACK, 12)], {}))
            put(act, f'hand_{X}', 'rotation_quaternion', 4, f, P.pose_quat(f'hand_{X}', [S(P.BACK, 30)], {}))
    # the spear slips: carried by the right hand as in tip_antic, slid half a metre along its shaft and turning out
    pbs = frame(P, bpy.data.actions['tip'], 0)
    rel = pbs['hand_R'].matrix.inverted() @ pbs['spear'].matrix
    keys = {}
    for f in FRAMES:
        pbs = frame(P, act, f); M = pbs['hand_R'].matrix @ rel
        slide = 0.5 * (1 + 0.3 * min(f // 3, 2))
        ax = M.to_3x3() @ Vector((0, 1, 0))
        R = Quaternion(M.to_3x3() @ Vector((1, 0, 0)), math.radians(20 + 6 * min(f // 3, 2))).to_matrix().to_4x4()
        M2 = R @ M; M2.translation = M.translation - ax.normalized() * slide
        pbs['spear'].matrix = M2; bpy.context.view_layer.update()
        keys[f] = (pbs['spear'].location.copy(), pbs['spear'].rotation_quaternion.copy())
    for f in FRAMES:
        put(act, 'spear', 'location', 3, f, keys[f][0]); put(act, 'spear', 'rotation_quaternion', 4, f, keys[f][1])
    face(P, act, 0.035, 20, (1.45, 3.2, 1.45), (1.4, 3.6, 1.4), DRAG, helmet_back=16)
    tgt = _toward(TIP_CAM, Vector((0, 0, 1)), 0.35)      # head thrown back toward the sky, still on the lens
    AIMS['tip_break'] = (tgt, TIP_CAM)
    off = aim_face_fwd(P, act, tgt, neck=0.5)
    P.gd.clear_face('tip_break', cam=TIP_CAM)
    print('ACTING tip_break: face %.1f deg off' % off)


POSE_INK_KEEP = ('take',)     # the other sets aren't used by the page (dropped for the 5 MB budget)


def silhouette_pass(P):
    # Stage the two arms on different tangents. Directions are in the flipped
    # clip's frame (X across the picture, Z up, negative Y toward the lens).
    # Wrist changes lag the elbow by a drawing rather than moving as one rod.
    keys = {
        'fall_face': {
            'L': ((-.83,-.33,.53), (-.4,-.25,.94), (-.68,-.16,.7)),
            'R': ((.9,-.48,-.22), (.82,-.56,.32), (.85,-.34,.44)),
        },
        'look_antic': {
            'L': ((-.7,.14,-.76), (-.33,-.19,-1), (.04,-.35,-.85)),
            'R': ((.9,-.24,.22), (.51,-.47,.81), (.03,-.48,.96)),
        },
        'look_take': {
            'L': ((-.73,-.36,.54), (.16,-.9,-.42), (.53,-.5,-.71)),
            'R': ((.81,-.14,-.56), (-.19,-.78,.74), (-.59,-.67,.51)),
        },
        'fall_wonder': {
            'L': ((-.91,.22,-.36), (-.56,.22,-.83), (-.21,.1,-1)),
            'R': ((.83,-.38,.28), (.28,-.31,.94), (.08,-.42,.97)),
        },
        'fall_reach': {'L': ((-.96,.34,-.12), (-.86,.51,-.37), (-.3,.53,-.83))},
        'reach_over': {'L': ((-.88,.52,.2), (-.93,.33,-.04), (-.72,.37,-.58))},
        'fall_brace': {
            'L': ((-.96,.04,-.26), (-.43,-.56,-.72), (-.21,-.61,-.8)),
            'R': ((.72,-.34,-.6), (.16,-.63,-.85), (-.23,-.47,-.97)),
        },
    }
    # One long trailing leg, one folding knee, to break parallel shins.
    S, T = P.S, P.T
    for name in ('fall_wonder', 'reach_antic', 'reach_break', 'fall_reach', 'reach_over'):
        act = bpy.data.actions[name]
        fold = {'fall_wonder': 38, 'reach_antic': 69, 'reach_break': 61,
                'fall_reach': 46, 'reach_over': 23}[name]
        body(P, act, {
            'thigh_L': [S(P.LEFT, 15), S(P.BACK, 13)],
            'shin_L': [S(P.BACK, 14)],
            'thigh_R': [S(P.RIGHT, 36), S(P.FRONT, fold), T(-44)],
            'shin_R': [S(P.BACK, fold+39)],
        }, COUNTER)
    for name, sides in keys.items():
        act = bpy.data.actions[name]
        def lead(directions):
            def pose(f, pbs):
                elbow, forearm, wrist = map(Vector, directions)
                elbow.z += {0: 0, 3: .045, 6: -.033, 9: -.033}[f]
                wrist.z += {0: -.07, 3: .03, 6: .06, 9: .06}[f]
                return elbow, forearm, wrist
            return pose
        _arms_aim(P, act, {side: lead(dirs) for side, dirs in sides.items()})
        if name in ('fall_reach', 'reach_over', 'fall_brace', 'fall_wonder'):
            P.swap_hands(act, ('R',) if name == 'fall_wonder' else ('R','L'))
    # His gaze picks up the leading hand before the shoulder comes through,
    # then drops with it past the catch. Keep the lens as a clearance check.
    for name, direction in (
        ('reach_antic', (.32,-1,.22)), ('reach_break', (.42,-1,.13)),
        ('fall_reach', (.45,-1,.04)), ('reach_over', (.38,-1,-.18)),
    ):
        AIMS[name] = (Vector(direction).normalized(), P.REACH_CAM)
    # The face shot needs the shoulders below the jaw rather than a folded torso.
    body(P, bpy.data.actions['fall_face'], {
        'spine': [S(P.FRONT, 14), S(P.LEFT, 11)],
        'chest': [S(P.FRONT, 21), T(13)],
    }, BREATH)
    for name in ('look_antic','look_take','fall_wonder'):
        body(P, bpy.data.actions[name], {'spine': [S(P.FRONT, 15), S(P.RIGHT, 7)],
                                         'chest': [S(P.FRONT, 10), T(14)]}, BREATH)


def build_acting(perf=None):
    P = _P(perf if perf is not None else sys._getframe(1).f_globals)
    reach_antic(P)
    reach_over(P)
    face_antic(P)
    take_fall_face(P)
    tip_antic(P)
    look_antic(P)
    look_take(P)
    fall_drift(P)
    fall_wonder(P)
    fall_tumble(P)
    fall_brace(P)
    fall_smear(P)
    reach_break(P)
    face_break(P)
    tip_break(P)
    silhouette_pass(P)
    _hook_design(P)
    if '--no-pose-ink' not in sys.argv:              # per-pose interior lines, InkSet_<name> meshes (goliath_pose_ink.py)
        import importlib.util, os
        spec = importlib.util.spec_from_file_location('goliath_pose_ink', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'goliath_pose_ink.py'))
        gpi = importlib.util.module_from_spec(spec); spec.loader.exec_module(gpi)
        gpi.SETS = {k: v for k, v in gpi.SETS.items() if k in POSE_INK_KEEP}
        gpi.build_pose_ink(P.gi.arm)
    print('ACTING done', [a for a in ('reach_antic', 'reach_over', 'face_antic', 'tip_antic') + LOOK_CLIPS + CHAPTER_CLIPS + ('fall_smear', 'reach_break', 'face_break', 'tip_break') if a in bpy.data.actions])
    print('LOOK lens', [round(x, 3) for x in LOOK_LENS], 'up', [round(x, 3) for x in LOOK_UP], 'david', [round(x, 3) for x in LOOK_DAVID], 'face', [round(x, 3) for x in LOOK_FACE], LOOK_ATT)
