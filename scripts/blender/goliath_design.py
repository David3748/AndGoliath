"""Character design stage for goliath_performance.py: proportions, hands, boots.

apply_design()      runs right after the source GLB is imported (before the cape sculpt, ink, hands, clips):
                    the greaves and sandals are redesigned as armour and strapped leather (rigid, bone-parented
                    meshes, so their edits are plain mesh work in their own frames).
apply_proportions() runs at the end of the build (after every clip, the ink, the open hands and the paint
                    exist, before toon normals): a rest-pose change that every clip inherits. Each bone gets a
                    length / girth / uniform scale; every skinned vertex is moved by the weighted blend of its
                    bones' rest-to-rest transforms (so the stretch follows the skinning exactly), bone-parented
                    armour is carried (and stretched where its bone stretches), and the armature's rest is
                    rewritten with the same bone orientations, so every clip's rotation keys still mean what
                    they meant. The hips rise by exactly what the legs grow, so the ankles (and so the soles)
                    stay where they were: the page stands him by his root at the heels.

Running it last means every number authored in the old rest (ink stroke control points, brow bones, cape
sculpt bands, paint masks, the reach and face solves) stays valid: they're built on the old body and carried
by the same deformation as the skin.
Everything here is an authored number; nothing is generated."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

# ------------------------------------------------------------------ proportions
# bone: (length, girth, uniform). Uniform passes on to the bone's children (fingers follow the hand,
# helmet/eyes/mouth/brows follow the head); length and girth don't. Girth is the bone's X/Z.
SPEC = {
    'spine': (1.16, 0.93, 1.0), 'chest': (1.05, 1.0, 1.0), 'neck': (1.04, 0.96, 1.0),
    'head': (1.0, 1.0, 0.90),
    'thigh_L': (1.25, 0.94, 1.0), 'thigh_R': (1.25, 0.94, 1.0),
    'shin_L': (1.27, 0.92, 1.0), 'shin_R': (1.27, 0.92, 1.0),
    'foot_L': (1.0, 1.0, 1.06), 'foot_R': (1.0, 1.0, 1.06),
    'upper_arm_L': (1.08, 1.05, 1.0), 'upper_arm_R': (1.08, 1.05, 1.0),
    'forearm_L': (1.12, 1.14, 1.0), 'forearm_R': (1.12, 1.14, 1.0),
    'hand_L': (1.0, 1.0, 1.22), 'hand_R': (1.0, 1.0, 1.22),
    'hand_open_L': (1.0, 1.0, 1.22), 'hand_open_R': (1.0, 1.0, 1.22),
}
KEEP_SIZE = {'spear'}            # the spear rides the bigger fist but keeps its size
GROUND_CLIPS = ('stand', 'hit', 'landed')


def _arm():
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE')


def _deformations(arm, hips_lift):
    """Per bone: (D, D_rigid, head_new, tail_new), armature space. D maps old rest to new rest."""
    out, U = {}, {}
    def go(b):
        l, g, u = SPEC.get(b.name, (1.0, 1.0, 1.0))
        pu = U[b.parent.name] if b.parent and b.name not in KEEP_SIZE else 1.0
        U[b.name] = pu * u
        h0 = b.head_local.copy()
        if b.parent is None: h1 = h0.copy()
        else: h1 = out[b.parent.name][0] @ h0
        if b.name == 'hips': h1 = h1 + Vector((0, 0, hips_lift))
        R = b.matrix_local.to_3x3()
        S = Matrix.Diagonal((g * U[b.name], l * U[b.name], g * U[b.name]))
        L = (R @ S @ R.transposed()).to_4x4()
        D = Matrix.Translation(h1) @ L @ Matrix.Translation(-h0)
        Dr = Matrix.Translation(h1 - h0)
        out[b.name] = (D, Dr, h1, D @ b.tail_local)
        for c in b.children: go(c)
    for b in arm.data.bones:
        if b.parent is None: go(b)
    return out


def _foot_drop(arm):
    D = _deformations(arm, 0.0)
    return sum((D[f][2].z - arm.data.bones[f].head_local.z) for f in ('foot_L', 'foot_R')) * 0.5


def _skinned(arm):
    return [o for o in bpy.data.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == arm for m in o.modifiers)]


def _ground(arm, clips):
    """Lowest point of the feet (Body + sandals) in drawing 0 of each clip."""
    sc = bpy.context.scene; arm.data.pose_position = 'POSE'
    ad = arm.animation_data or arm.animation_data_create(); prev = ad.action
    res = {}
    for c in clips:
        act = bpy.data.actions.get(c)
        if act is None: continue
        ad.action = act; sc.frame_set(0); bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get(); zs = []
        for n in ('Body', 'Sandal_L', 'Sandal_R'):
            ob = bpy.data.objects.get(n)
            if ob is None: continue
            ev = ob.evaluated_get(dg); me = ev.to_mesh()
            co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
            M = np.array(ob.matrix_world)
            zs.append(float((co @ M[:3, :3].T + M[:3, 3])[:, 2].min()))
            ev.to_mesh_clear()
        res[c] = min(zs)
    ad.action = prev; arm.data.pose_position = 'REST'; sc.frame_set(0); bpy.context.view_layer.update()
    return res


def apply_proportions():
    arm = _arm()
    arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    # contact is held against the source model as imported (measured in apply_design, before the new sandals)
    before = _GROUND0 or _ground(arm, GROUND_CLIPS)
    lift = -_foot_drop(arm)                    # hips rise by exactly what the legs grow
    DEF = _deformations(arm, lift)
    heights0 = {n: (arm.data.bones[n].head_local.z) for n in ('hips', 'neck', 'head')}

    # 1. skinned meshes: per vertex, the weighted blend of its bones' D
    names = [b.name for b in arm.data.bones]
    Ds = np.array([np.array(DEF[n][0]) for n in names])            # (nb, 4, 4)
    for ob in _skinned(arm):
        me = ob.data; nv = len(me.vertices)
        W = np.zeros((nv, len(names)))
        gidx = {g.index: names.index(g.name) for g in ob.vertex_groups if g.name in names}
        for v in me.vertices:
            for g in v.groups:
                j = gidx.get(g.group)
                if j is not None: W[v.index, j] += g.weight
        tot = W.sum(1, keepdims=True); none = tot[:, 0] < 1e-9
        W = W / np.maximum(tot, 1e-9)
        A = np.einsum('vb,bij->vij', W, Ds)
        A[none] = np.eye(4)
        Mw = np.array(ob.matrix_world); Mi = np.linalg.inv(Mw)
        A = np.einsum('ij,vjk,kl->vil', Mi, A, Mw)                   # into the object's own frame
        co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        P = np.c_[co, np.ones(nv)]
        new = np.einsum('vij,vj->vi', A, P)[:, :3]
        custom = me.has_custom_normals
        if custom:
            cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
            lv = np.empty(len(me.loops), dtype=np.int64); me.loops.foreach_get('vertex_index', lv)
            IT = np.transpose(np.linalg.inv(A[:, :3, :3]), (0, 2, 1))
            nn = np.einsum('lij,lj->li', IT[lv], cn); nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-12)[:, None]
        me.vertices.foreach_set('co', new.ravel())
        if custom: me.normals_split_custom_set([tuple(n) for n in nn])
        me.update()

    # 2. bone-parented armour: carried rigidly; where its bone scales, the scale is baked into its mesh
    rigid = {}
    for ob in bpy.data.objects:
        if ob.parent == arm and ob.parent_type == 'BONE' and ob.parent_bone in DEF:
            D, Dr, _, _ = DEF[ob.parent_bone]
            W0 = ob.matrix_world.copy(); W1 = Dr @ W0
            if any(abs(D[i][j] - Dr[i][j]) > 1e-7 for i in range(3) for j in range(4)):
                ob.data.transform(W1.inverted() @ D @ W0)
                ob.data.update()
            rigid[ob.name] = W1

    # 3. the armature's rest: same orientations (and rolls), new heads and lengths
    bpy.context.view_layer.objects.active = arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for eb in arm.data.edit_bones:
        _, _, h1, t1 = DEF[eb.name]
        roll = eb.roll; conn = eb.use_connect
        eb.use_connect = False
        eb.head = h1; eb.tail = t1; eb.roll = roll
        eb.use_connect = conn
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()
    for n, W1 in rigid.items():
        bpy.data.objects[n].matrix_world = W1
    bpy.context.view_layer.update()

    # 4. feet on the ground in the upright clips: the hips' (zero) translation keys take up any residue
    for _ in range(2):
        after = _ground(arm, GROUND_CLIPS)
        for c, z0 in before.items():
            dz = z0 - after[c]
            if abs(dz) < 0.002: continue
            act = bpy.data.actions[c]; b = arm.pose.bones['hips'].bone
            ad = arm.animation_data; prev = ad.action; ad.action = act
            arm.data.pose_position = 'POSE'; bpy.context.scene.frame_set(0); bpy.context.view_layer.update()
            # a pose bone's location is in its rest frame under its parent's pose: d = P_parent R_rel L
            M = arm.pose.bones['root'].matrix.to_3x3() @ (b.parent.matrix_local.inverted() @ b.matrix_local).to_3x3()
            dl = M.inverted() @ Vector((0, 0, dz))
            for fc in act.fcurves:
                if fc.data_path == 'pose.bones["hips"].location':
                    for kp in fc.keyframe_points: kp.co[1] += dl[fc.array_index]
            ad.action = prev; arm.data.pose_position = 'REST'
        bpy.context.scene.frame_set(0); bpy.context.view_layer.update()
    reaim_face()
    clear_face()
    express()
    heavy_brows()
    fixed = _ground(arm, GROUND_CLIPS)
    h = {n: arm.data.bones[n].head_local.z for n in heights0}
    print('DESIGN proportions: hips lift %.3f m, neck %.3f -> %.3f, head %.3f -> %.3f' % (lift, heights0['neck'], h['neck'], heights0['head'], h['head']))
    print('DESIGN ground (lowest foot z, drawing 0: before, after):', {c: (round(before[c], 4), round(fixed[c], 4)) for c in before})


# ------------------------------------------------------------------ the punchline face, re-aimed after proportions
# goliath_performance.aim_face turns the head->eyes vector to the lens; that vector runs from the neck joint up and
# forward to the eyes (about 45 deg above where the face looks), so the lens saw the brow and helmet. Here, once the
# rest is final, the face's own forward axis (the head's rest -Y: where the eyes, nose and mouth point) is turned
# onto the punchline camera, the neck taking FACE_NECK of the turn and the head the rest. Root, hips and every
# other bone keep their keys.
FACE_CAM = Vector((0.274, -0.952, 0.134))     # goliath_performance.FACE_CAM (direction.ts .18 key)
FACE_NECK = 0.4
FACE_CLIPS = ('fall_face',)

def _face_fwd(pb):
    return (pb.matrix.to_3x3() @ pb.bone.matrix_local.to_3x3().inverted() @ Vector((0, -1, 0))).normalized()

def reaim_face(clips=FACE_CLIPS, cam=FACE_CAM):
    arm = _arm(); ad = arm.animation_data; prev = ad.action; sc = bpy.context.scene
    arm.data.pose_position = 'POSE'; cam = cam.normalized(); out = {}
    for c in clips:
        act = bpy.data.actions.get(c)
        if act is None: continue
        ad.action = act; keys = {}; before = []; after = []
        for f in (0, 3, 6, 9):
            sc.frame_set(f); bpy.context.view_layer.update(); pbs = arm.pose.bones
            before.append(round(math.degrees(_face_fwd(pbs['head']).angle(cam)), 1))
            for bone, share in (('neck', FACE_NECK), ('head', 1.0)):
                q = _face_fwd(pbs['head']).rotation_difference(cam)
                q = Quaternion().slerp(q, share)
                pb = pbs[bone]; M = pb.matrix.copy(); t = M.translation.copy()
                M2 = q.to_matrix().to_4x4() @ M; M2.translation = t; pb.matrix = M2
                bpy.context.view_layer.update()
            after.append(round(math.degrees(_face_fwd(pbs['head']).angle(cam)), 1))
            keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('neck', 'head')}
        for n in ('neck', 'head'):
            for i in range(4):
                fc = act.fcurves.find(f'pose.bones["{n}"].rotation_quaternion', index=i)
                for kp in fc.keyframe_points: kp.co[1] = keys[int(round(kp.co[0]))][n][i]
        out[c] = (before[:3], after[:3])
        for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
    ad.action = prev; arm.data.pose_position = 'REST'; sc.frame_set(0); bpy.context.view_layer.update()
    print('DESIGN face re-aimed (face forward to FACE_CAM, deg, d0/d1/d2 before -> after):', out)


# The bigger forearms (proportions) cross the face from the lens in the take. Each arm whose upper arm, forearm or
# hand passes in front of the face, nearer than FACE_CLEAR in the picture plane, is swung about its shoulder in the
# picture plane (about the lens axis), away from the face, in 4 deg steps until clear (at most ARM_MAX): the arms
# open wider, which keeps the take reading as arms flung out. Measured per drawing; only upper_arm_X keys change.
FACE_CLEAR = 0.50     # m in the picture plane, face centre to the arm's axis (head ~0.25 + arm ~0.2 + margin)
ARM_MAX = 64

def _clearance(pbs, side, F, face):
    def proj(p): q = p - face; return q - F * q.dot(F), q.dot(F)
    best = 1e9
    hand = pbs['hand_' + side]
    segs = [(pbs['upper_arm_' + side].head, pbs['upper_arm_' + side].tail), (pbs['forearm_' + side].head, pbs['forearm_' + side].tail),
            (hand.head, hand.head + (hand.tail - hand.head).normalized() * 0.45)]
    for a, b in segs:
        for k in range(11):
            p = a.lerp(b, k / 10); q, depth = proj(p)
            if depth > -0.1: best = min(best, q.length)      # in front of (or level with) the face
    return best

def clear_face(clip='fall_face', cam=FACE_CAM):
    arm = _arm(); act = bpy.data.actions.get(clip)
    if act is None: return
    ad = arm.animation_data; prev = ad.action; ad.action = act; sc = bpy.context.scene
    arm.data.pose_position = 'POSE'; F = cam.normalized(); log = {}
    keys = {}
    for f in (0, 3, 6, 9):
        sc.frame_set(f); bpy.context.view_layer.update(); pbs = arm.pose.bones
        face = pbs['eyes'].head.lerp(pbs['mouth'].head, 0.5)
        for side in ('R', 'L'):
            c0 = _clearance(pbs, side, F, face); ang = 0
            if c0 < FACE_CLEAR:
                ua = pbs['upper_arm_' + side]; M0 = ua.matrix.copy()
                # which way round the lens axis takes the elbow away from the face
                el = ua.tail - face; el = el - F * el.dot(F)
                sgn = 1 if F.cross(el.normalized()).dot(F) >= 0 else 1
                best = None
                for s_ in (1, -1):
                    for a in range(4, ARM_MAX + 1, 4):
                        R = Matrix.Rotation(math.radians(a * s_), 4, F); t = M0.translation.copy()
                        M = R @ M0; M.translation = t; ua.matrix = M; bpy.context.view_layer.update()
                        c = _clearance(pbs, side, F, face)
                        if c >= FACE_CLEAR:
                            if best is None or a < best[0]: best = (a, s_, c)
                            break
                    ua.matrix = M0; bpy.context.view_layer.update()
                if best is None:   # never fully clear: take the widest
                    best = (ARM_MAX, 1, None)
                a, s_, _ = best
                R = Matrix.Rotation(math.radians(a * s_), 4, F); t = M0.translation.copy()
                M = R @ M0; M.translation = t; ua.matrix = M; bpy.context.view_layer.update()
                ang = a * s_
            log[(f, side)] = (round(c0, 2), ang, round(_clearance(pbs, side, F, face), 2))
        keys[f] = {n: pbs[n].rotation_quaternion.copy() for n in ('upper_arm_R', 'upper_arm_L')}
    for n in ('upper_arm_R', 'upper_arm_L'):
        for i in range(4):
            fc = act.fcurves.find(f'pose.bones["{n}"].rotation_quaternion', index=i)
            for kp in fc.keyframe_points: kp.co[1] = keys[int(round(kp.co[0]))][n][i]
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
    ad.action = prev; arm.data.pose_position = 'REST'; sc.frame_set(0); bpy.context.view_layer.update()
    print('DESIGN face cleared (frame, side): (clearance m before, swing deg, after):', {k: v for k, v in log.items() if k[0] < 9})


# ------------------------------------------------------------------ readable expressions in the close shots
# At page size (a face 120-200 px tall) the face read as two glowing eyes and a beard. The expression bones
# (brow_L/R carrying the brow and frown ink, eyes scaling the glowing eyes, mouth scaling the dark mouth) are
# re-keyed per clip as graphic shapes, and the brow ink itself is made heavier. Bone frames: brows, eyes and mouth
# point up, so local Y is up, X is across the face, Z is out of the face (toward the viewer).
# The eye glow is a flat horizontal oval at rest, so a round eye needs about twice the height of its width.
#   clip: brow lift m (+ up), brow turn deg (+ inner ends up: alarm; - inner ends down: knit), eye scale (x, y, z),
#         mouth scale (x, y, z), mouth drop m (down the chin), mouth push m (out of the beard)
EXPRESS = {   # brows lift little (the helmet brim sits just above them); the angle carries the expression
    'fall_face':  (0.018, 32, (2.30, 5.00, 1.6), (2.4, 6.8, 1.8), 0.030, 0.050),   # the take: brows up and tilted, big round eyes, mouth wide open
    'look_take':  (0.016, 26, (2.00, 4.40, 1.5), (2.0, 5.0, 1.6), 0.030, 0.045),   # "oh no, it's him"
    'fall_brace': (-0.022, -28, (1.25, 0.55, 1.0), (2.4, 2.2, 1.5), 0.026, 0.045), # brows knit hard, eyes narrowed, a wide grimace
    'face_antic': (-0.024, -24, (1.30, 0.20, 1.0), (0.9, 0.6, 1.0), 0.0, 0.020),   # the squash before the take: squeezed slits
}
TAKE_D = {0: 1.0, 3: 1.12, 6: 0.94, 9: 0.94}   # drawing 1 is the widest; the boil never goes slack

def _put(act, bone, path, n, f, v):
    for i in range(n):
        fc = act.fcurves.find(f'pose.bones["{bone}"].{path}', index=i)
        if fc is None: return False
        for kp in fc.keyframe_points:
            if int(round(kp.co[0])) == f: kp.co[1] = v[i]; kp.interpolation = 'CONSTANT'
    return True

def express():
    arm = _arm(); done = []
    for clip, (lift, turn, eye, mouth, drop, push) in EXPRESS.items():
        act = bpy.data.actions.get(clip)
        if act is None: continue
        for f, t in TAKE_D.items():
            for n, sgn in (('brow_L', -1), ('brow_R', 1)):
                B = arm.data.bones[n].matrix_local.to_quaternion()
                q = B.inverted() @ Quaternion(Vector((0, -1, 0)), math.radians(turn * sgn * t)) @ B
                _put(act, n, 'location', 3, f, (0, lift * t, 0)); _put(act, n, 'rotation_quaternion', 4, f, tuple(q))
            _put(act, 'eyes', 'scale', 3, f, [1 + (e - 1) * t for e in eye])
            _put(act, 'mouth', 'scale', 3, f, [1 + (m - 1) * t for m in mouth])
            _put(act, 'mouth', 'location', 3, f, (0, -drop * t, push * t))
        done.append(clip)
    print('DESIGN expressions keyed', done)

def heavy_brows(length=1.32, thick=2.5):
    """The brow and frown ink (InkLines vertices on brow_L/R): each stroke is lengthened along the face and thickened
    about its own centre line, then put back on the skin at its old offset, so it reads as a brush mark at phone size."""
    ink = bpy.data.objects.get('InkLines'); body = bpy.data.objects.get('Body')
    if ink is None or body is None: return
    me = ink.data; gi_ = {g.index for g in ink.vertex_groups if g.name in ('brow_L', 'brow_R')}
    sel = [v.index for v in me.vertices if any(g.group in gi_ and g.weight > 0.5 for g in v.groups)]
    if not sel: return
    bm_ = body.data; M = body.matrix_world
    bvh = BVHTree.FromPolygons([M @ v.co for v in bm_.vertices], [list(p.vertices) for p in bm_.polygons])
    # strokes = connected islands
    adj = {i: set() for i in sel}; ss = set(sel)
    for e in me.edges:
        a, b = e.vertices
        if a in ss and b in ss: adj[a].add(b); adj[b].add(a)
    seen = set(); W = ink.matrix_world; Wi = W.inverted(); n = 0
    for s0 in sel:
        if s0 in seen: continue
        isl = []; st = [s0]; seen.add(s0)
        while st:
            x = st.pop(); isl.append(x)
            for y in adj[x]:
                if y not in seen: seen.add(y); st.append(y)
        P = [W @ me.vertices[i].co for i in isl]; c = sum(P, Vector()) / len(P)
        for i, p in zip(isl, P):
            loc, nrm, _, d0 = bvh.find_nearest(p)
            q = c + Vector(((p.x - c.x) * length, p.y - c.y, (p.z - c.z) * thick))
            l2, n2, _, _ = bvh.find_nearest(q)
            if l2 is not None and d0 is not None: q = l2 + n2 * max(d0, 0.004)
            me.vertices[i].co = Wi @ q; n += 1
    me.update()
    print('DESIGN heavy brows', n, 'ink verts')


# ------------------------------------------------------------------ boots: greaves and sandals
# The original greaves are a thin sheet wrapped round the trousers and the sandals a sole with two wire rings,
# so at a distance the lower leg reads as a paper bag on a plate. Both are rebuilt here, fitted to the leg by
# ray casts against Body + Trousers in rest (each side on its own bones, so nothing is mirrored), keeping the
# part names, materials, bone parents and COLOR_0 layout (r AO/crease, g tint 1, b 1, as the originals).
#   Greave: a bronze shell from over the kneecap to above the ankle, open at the back: a raised keel down the
#   shin, a domed knee boss, a flared lip at the top and a smaller flare at the ankle, beaded edges; the keel
#   flanks, the bead and the lip carry crease values so the toon ink draws them as design lines.
#   Sandal: a thick sole cut to the footprint (toes stay bare on it), and raised leather bands: two ankle
#   wraps, an X over the instep, a strap behind the toes and a heel strap; each band's foot is a crease.
from mathutils.bvhtree import BVHTree

def _ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def _leg_bvh():
    verts, polys = [], []
    for n in ('Body', 'Trousers'):
        ob = bpy.data.objects.get(n)
        if ob is None: continue
        me = ob.data; base = len(verts); M = ob.matrix_world
        verts += [M @ v.co for v in me.vertices]
        polys += [[base + i for i in p.vertices] for p in me.polygons]
    return BVHTree.FromPolygons(verts, polys)


def _outer(bvh, c, d, reach=0.9):
    """Distance from c along d to the outermost surface (cast inward from outside)."""
    hit = bvh.ray_cast(c + d * reach, -d, reach)
    if hit[0] is None: return None, None
    return reach - hit[3], hit[1]


def _replace_mesh(ob, bm, ao):
    """Swap ob's mesh data for bm (world rest coordinates), keeping material, name and COLOR_0 layout."""
    W = ob.matrix_world.inverted()
    for v in bm.verts: v.co = W @ v.co
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(42): e.smooth = False
    me = ob.data; mats = list(me.materials); old = me.name
    new = bpy.data.meshes.new(old + '_d'); bm.to_mesh(new); bm.free()
    for m in mats: new.materials.append(m)
    ca = new.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    lv = np.empty(len(new.loops), dtype=np.int64); new.loops.foreach_get('vertex_index', lv)
    a = np.asarray(ao)[lv]
    c = np.ones((len(lv), 4)); c[:, 0] = a
    ca.data.foreach_set('color', c.ravel())
    new.color_attributes.active_color = ca
    ob.data = new; bpy.data.meshes.remove(me); new.name = old
    return len(new.vertices)


def _greave(arm, bvh, side):
    b = arm.data.bones['shin_' + side]
    K, A = b.head_local.copy(), b.tail_local.copy(); L = (A - K).length; ax = (A - K).normalized()
    fr = Vector((0, -1, 0)); fr = (fr - ax * fr.dot(ax)).normalized()
    sd = ax.cross(fr).normalized()
    NT, NU = 30, 31
    def thmax(t): return math.radians(116 + 10 * math.sin(math.pi * min(1, max(0, t))))
    def t_top(th): return -0.105 + 0.15 * (1 - math.cos(th)) / (1 - math.cos(math.radians(120)))
    def t_bot(th): return 0.835 + 0.06 * math.cos(th) ** 2
    P = np.zeros((NT, NU, 3)); R = np.zeros((NT, NU)); TT = np.zeros((NT, NU)); TH = np.zeros((NT, NU))
    for j in range(NU):
        u = -1 + 2 * j / (NU - 1)
        for i in range(NT):
            th = u * thmax(0.4)
            t = t_top(th) + (t_bot(th) - t_top(th)) * i / (NT - 1)
            th = u * thmax(t)
            TT[i, j], TH[i, j] = t, th
            c = K + ax * t * L; d = math.cos(th) * fr + math.sin(th) * sd
            r, _ = _outer(bvh, c, d, 0.34)   # from just outside this leg, never across to the other
            R[i, j] = r if r is not None else np.nan
    # fill misses, then smooth the fitted radius so the shell is a designed surface, not a cast of the cloth
    for _ in range(3):
        m = np.isnan(R)
        if not m.any(): break
        Rp = np.pad(R, 1, mode='edge'); nb = np.nanmean(np.stack([Rp[:-2, 1:-1], Rp[2:, 1:-1], Rp[1:-1, :-2], Rp[1:-1, 2:]]), 0)
        R[m] = nb[m]
    for _ in range(6):
        Rp = np.pad(R, 1, mode='edge'); R = 0.5 * R + 0.125 * (Rp[:-2, 1:-1] + Rp[2:, 1:-1] + Rp[1:-1, :-2] + Rp[1:-1, 2:])
    outer = np.zeros((NT, NU)); ao = np.ones((NT, NU))
    for i in range(NT):
        for j in range(NU):
            t, th = TT[i, j], TH[i, j]; r = R[i, j]
            top = (t - t_top(th)) * L; bot = (t_bot(th) - t) * L; edge = (thmax(t) - abs(th)) * r
            keel = 0.021 * max(0.0, 1 - abs(th) / 0.30) ** 1.5 * _ss(0.04, 0.16, t) * (1 - 0.5 * _ss(0.6, 0.85, t))
            boss = 0.024 * math.exp(-((t + 0.02) / 0.06) ** 2 - (th / 0.65) ** 2)
            flare = 0.050 * max(0.0, 1 - top / 0.085) ** 2 + 0.026 * max(0.0, 1 - bot / 0.06) ** 2
            bead = 0.0075 * math.exp(-(min(edge, top + 0.02, bot + 0.02) / 0.011) ** 2)
            calf = 0.012 * math.sin(math.pi * min(1.0, max(0.0, (t - 0.05) / 0.6)))     # swell over the calf
            outer[i, j] = r + 0.017 + keel + boss + flare + bead + calf
            if keel > 0.004 and 0.27 < abs(th) < 0.36: ao[i, j] = 0.35            # keel flanks
            if 0.018 < min(edge, top, bot) < 0.03: ao[i, j] = min(ao[i, j], 0.38)  # inside the beaded rim
            if 0.085 < top < 0.11: ao[i, j] = min(ao[i, j], 0.40)                  # under the lip
    bm = bmesh.new(); vo, vi = {}, {}; aos = []
    for i in range(NT):
        for j in range(NU):
            t, th = TT[i, j], TH[i, j]; c = K + ax * t * L; d = math.cos(th) * fr + math.sin(th) * sd
            vo[i, j] = bm.verts.new(c + d * outer[i, j]); aos.append(ao[i, j])
    for i in range(NT):
        for j in range(NU):
            t, th = TT[i, j], TH[i, j]; c = K + ax * t * L; d = math.cos(th) * fr + math.sin(th) * sd
            vi[i, j] = bm.verts.new(c + d * (R[i, j] + 0.007)); aos.append(0.5)
    for i in range(NT - 1):
        for j in range(NU - 1):
            bm.faces.new((vo[i, j], vo[i + 1, j], vo[i + 1, j + 1], vo[i, j + 1]))
            bm.faces.new((vi[i, j], vi[i, j + 1], vi[i + 1, j + 1], vi[i + 1, j]))
    ring = [(0, j) for j in range(NU)] + [(i, NU - 1) for i in range(1, NT)] + [(NT - 1, j) for j in range(NU - 2, -1, -1)] + [(i, 0) for i in range(NT - 2, 0, -1)]
    for k in range(len(ring)):
        a_, b_ = ring[k], ring[(k + 1) % len(ring)]
        bm.faces.new((vo[a_], vo[b_], vi[b_], vi[a_]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])    # a closed shell: outward everywhere
    return bm, aos


def _hull(pts):
    pts = sorted(set(pts))
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0: hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


def _sandal(arm, bvh, side):
    body = bpy.data.objects['Body']; me = body.data
    gi_ = {g.index for g in body.vertex_groups if g.name in ('foot_' + side, 'toe_' + side)}
    foot = []
    for v in me.vertices:
        w = sum(g.weight for g in v.groups if g.group in gi_)
        if w > 0.5: foot.append(body.matrix_world @ v.co)
    fb = arm.data.bones['foot_' + side]
    ank = fb.head_local.copy()
    fwd = Vector(((fb.tail_local - fb.head_local).x, (fb.tail_local - fb.head_local).y, 0)).normalized()
    lat = fwd.cross(Vector((0, 0, 1))).normalized()
    low = [p for p in foot if p.z < 0.07]
    hull = _hull([(round(p.x, 5), round(p.y, 5)) for p in low])
    cen = Vector((sum(h[0] for h in hull) / len(hull), sum(h[1] for h in hull) / len(hull), 0))
    along = [(Vector((h[0], h[1], 0)) - cen).dot(fwd) for h in hull]
    amin, amax = min(along), max(along)
    # the sole: the footprint grown 2 cm (4 cm at the toes), resampled round its centre
    N = 44; out = []
    for k in range(N):
        ang = 2 * math.pi * k / N; d = math.cos(ang) * fwd + math.sin(ang) * lat
        best = 0.0
        for h in hull:
            q = Vector((h[0], h[1], 0)) - cen
            if q.length < 1e-6: continue
            if q.normalized().dot(d) > 0.985: best = max(best, q.dot(d))
        out.append((d, best))
    for _ in range(2):   # fill the gaps of a coarse hull
        out = [(d, r if r > 0 else max(out[k - 1][1], out[(k + 1) % N][1])) for k, (d, r) in enumerate(out)]
    rs = [r for d, r in out]
    rs = [(rs[k - 1] + 2 * rs[k] + rs[(k + 1) % N]) / 4 for k in range(N)]
    bm = bmesh.new(); aos = []
    Z = (0.0, -0.012, -0.034, -0.046)
    rings = []
    for zi, z in enumerate(Z):
        ring = []
        for k, (d, _) in enumerate(out):
            grow = 0.02 + 0.022 * max(0.0, d.dot(fwd)) ** 3 - (0.006 if zi == 0 else 0.0) - (0.004 if zi == 3 else 0.0)
            p = cen + d * (rs[k] + grow); ring.append(bm.verts.new((p.x, p.y, z))); aos.append(1.0 if zi == 0 else (0.42 if zi == 1 else 0.8))
        rings.append(ring)
    for a_, b_ in zip(rings, rings[1:]):
        for k in range(N): bm.faces.new((a_[k], a_[(k + 1) % N], b_[(k + 1) % N], b_[k]))
    ct = bm.verts.new((cen.x, cen.y, Z[0])); cb = bm.verts.new((cen.x, cen.y, Z[-1])); aos += [1.0, 0.8]
    for k in range(N):
        bm.faces.new((ct, rings[0][(k + 1) % N], rings[0][k]))
        bm.faces.new((cb, rings[-1][k], rings[-1][(k + 1) % N]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])    # the sole is closed
    # straps: planar loops round the foot, a raised band (width w, thickness h) on the outermost surface
    def P(frac, z): return cen + fwd * (amin + (amax - amin) * frac) + Vector((0, 0, z))
    def turn(v, deg): return (Matrix.Rotation(math.radians(deg), 3, 'Z') @ v).normalized()
    straps = [   # centre, plane normal, width, keep(test on the hit point)
        (Vector((ank.x, ank.y, 0.205)), Vector((0, 0, 1)), 0.040, lambda p: True),
        (Vector((ank.x, ank.y, 0.150)), (Vector((0, 0, 1)) + fwd * 0.35).normalized(), 0.034, lambda p: True),
        (P(0.52, 0.10), turn(fwd, 38), 0.032, lambda p: 0.004 < p.z < 0.19),
        (P(0.52, 0.10), turn(fwd, -38), 0.032, lambda p: 0.004 < p.z < 0.19),
        (P(0.80, 0.05), (fwd - Vector((0, 0, 0.25))).normalized(), 0.030, lambda p: p.z > 0.004),
        (P(0.30, 0.10), lat, 0.034, lambda p: (p - cen).dot(fwd) < amin + (amax - amin) * 0.22 and 0.004 < p.z < 0.21),
    ]
    for c, n, w, keep in straps:
        u = n.orthogonal().normalized(); v2 = n.cross(u).normalized()
        S = 48; pts = []
        for k in range(S):
            ang = 2 * math.pi * k / S; d = math.cos(ang) * u + math.sin(ang) * v2
            r, nrm = _outer(bvh, c, d, 0.6)
            if r is None: pts.append(None); continue
            p = c + d * r
            pts.append((p, d) if keep(p) else None)
        # runs of consecutive hits, wrapping
        idx = [k for k in range(S) if pts[k] is not None]
        if not idx: continue
        closed = len(idx) == S
        start = 0 if closed else next(k for k in range(S) if pts[k] is not None and pts[k - 1] is None)
        runs, cur = [], []
        for m in range(S):
            k = (start + m) % S
            if pts[k] is None:
                if cur: runs.append(cur); cur = []
            else: cur.append(pts[k])
        if cur: runs.append(cur)
        for run in runs:
            if len(run) < 3: continue
            secs = []
            for p, d in run:
                o = d * 0.004; hgt = d * 0.016
                q = [p + o - n * w / 2, p + o + n * w / 2, p + o + hgt + n * (w / 2 - 0.004), p + o + hgt - n * (w / 2 - 0.004)]
                secs.append([bm.verts.new(x) for x in q]); aos += [0.32, 0.32, 1.0, 1.0]
            pairs = list(zip(secs, secs[1:])) + ([(secs[-1], secs[0])] if closed else [])
            dirs = [d for p, d in run]
            for k, (A_, B_) in enumerate(pairs):
                d = dirs[k]
                for (e0, e1), want in (((0, 3), -n), ((3, 2), d), ((2, 1), n)):
                    f = bm.faces.new((A_[e0], B_[e0], B_[e1], A_[e1])); f.normal_update()
                    if f.normal.dot(want) < 0: f.normal_flip()
            if not closed:
                for sec, nb in ((secs[0], secs[1]), (secs[-1], secs[-2])):
                    f = bm.faces.new(sec); f.normal_update()
                    if f.normal.dot(sec[0].co - nb[0].co) < 0: f.normal_flip()
    bm.normal_update()
    return bm, aos


def _taper_trousers(arm):
    """The trouser leg balloons at the ankle (the bag). Draw it in toward the shin below the calf, never
    inside the skin, so the greave can taper to the ankle over it."""
    tr = bpy.data.objects.get('Trousers'); body = bpy.data.objects['Body']
    if tr is None: return 0
    me = body.data; M = body.matrix_world
    bvh = BVHTree.FromPolygons([M @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons])
    n = 0; Mt = tr.matrix_world; Mi = Mt.inverted()
    for side in ('L', 'R'):
        b = arm.data.bones['shin_' + side]; K, A = b.head_local, b.tail_local; L = (A - K).length; ax = (A - K).normalized()
        gi_ = {g.index for g in tr.vertex_groups if g.name in ('shin_' + side, 'foot_' + side)}
        for v in tr.data.vertices:
            w = sum(g.weight for g in v.groups if g.group in gi_)
            if w < 0.5: continue
            p = Mt @ v.co; t = (p - K).dot(ax) / L
            f = 1 - 0.24 * _ss(0.42, 0.92, t)
            if f >= 0.999: continue
            c = K + ax * (t * L); d = p - c; r = d.length
            if r < 1e-6: continue
            rb, _ = _outer(bvh, c, d.normalized(), 0.34)
            nr = max(r * f, (rb or 0) + 0.006)
            if nr < r: v.co = Mi @ (c + d.normalized() * nr); n += 1
    tr.data.update()
    return n


def design_boots():
    arm = _arm(); arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
    print('DESIGN trousers tapered', _taper_trousers(arm))
    bvh = _leg_bvh(); out = {}
    for side in ('L', 'R'):
        g = bpy.data.objects.get('Greave_' + side); s_ = bpy.data.objects.get('Sandal_' + side)
        if g:
            bm, ao = _greave(arm, bvh, side); out[g.name] = _replace_mesh(g, bm, ao)
        if s_:
            bm, ao = _sandal(arm, bvh, side); out[s_.name] = _replace_mesh(s_, bm, ao)
    return out


_GROUND0 = {}

def apply_design():
    _GROUND0.update(_ground(_arm(), GROUND_CLIPS))
    print('DESIGN boots', design_boots())
    # The source body has two thin fins modelled into the shoulders. Fold them
    # under the bells so they cannot stretch out from underneath a lifted arm.
    body = bpy.data.objects['Body']
    world = body.matrix_world
    local = world.inverted()
    for vertex in body.data.vertices:
        p = world @ vertex.co
        t = _ss(2.74, 2.88, p.z) * _ss(1.03, 1.34, abs(p.x))
        if t:
            center = Vector((math.copysign(1.04, p.x), .05, 2.62))
            vertex.co = local @ p.lerp(center, .77*t)
    body.data.update()
