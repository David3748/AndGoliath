# Blender 4.5: HandOpen_R, an open right hand for fall_reach (the NYC lens shot), built from authored
# metaball forms in hand_R's rest frame, converted to a mesh, skinned to `bone` (goliath_performance.py
# passes hand_open_R, a twin of hand_R that is scaled away in every clip but fall_reach; a forearm ramp at
# the wrist), material "skin". The original Hand_R (a fist sculpted round the spear) stays for every other
# clip and is scaled away in fall_reach, so the swap needs no frontend code.
#
# Frame (hand_R rest, metres): +Y wrist -> knuckles, +Z the thumb side, -X the palm (fingers curl to -X),
# +X the back of the hand. Every number below is a design choice, not a measurement of anything.
#
# Forms: wrist capsule into the cuff; palm slab; thenar (thumb heel) and hypothenar pads; four fingers of
# three segments each with length variation (middle longest, pinky shortest, pinky base set back),
# tapering radii, a fan about the palm normal and a relaxed curl that grows toward the pinky, gaps carved by
# negative metaballs above the webbing; knuckle bumps
# on the back; an opposing two-segment thumb standing off the index. Metaballs blend these into a palm heel
# and webbing between the finger roots. Palm creases (heart, head and life lines) and the finger joint creases
# on the palm side are written into COLOR_0.r (the "AO" the site's toon shader inks below ~0.4).
import bpy, bmesh, math
from mathutils import Vector, Quaternion, Matrix

FINGERS = {  # base (y, z), segment lengths, base radius, tip radius, fan deg, curl deg per joint, gnarl (side deg per joint)
    'index':  ((0.352, 0.100), (0.148, 0.094, 0.078), 0.054, 0.037, 19, (-4, 6, 9), (2, -3, 2)),
    'middle': ((0.362, 0.012), (0.156, 0.102, 0.084), 0.057, 0.041, 2, (5, 15, 9), (-1, 2, -3)),
    'ring':   ((0.346, -0.078), (0.139, 0.090, 0.073), 0.053, 0.037, -8, (16, 31, 15), (-2, 3, -2)),
    'pinky':  ((0.316, -0.152), (0.104, 0.072, 0.062), 0.045, 0.032, -27, (20, 36, 19), (3, -4, 4)),
}
THUMB = dict(base=Vector((-0.035, 0.070, 0.112)), segs=(0.15, 0.108, 0.090), r=(0.084, 0.068, 0.056),
             # metacarpal out toward the thumb side and the palm, phalanges turning up along the hand, with a
             # clear break at each joint (a thumb, not a curve)
             dirs=(Vector((-0.40, 0.36, 0.84)), Vector((-0.34, 0.86, 0.38)), Vector((-0.30, 0.95, 0.02))))

K = 1.0   # element radius -> surface radius, calibrated in build()

def _ball(mb, co, r, kind='BALL', half=0.0, rot=None, stiff=2.0):
    e = mb.elements.new(type=kind)
    e.co = co; e.radius = r / K; e.stiffness = stiff
    if kind == 'CAPSULE': e.size_x = half
    if kind == 'ELLIPSOID': e.size_x, e.size_y, e.size_z = half
    if rot is not None: e.rotation = rot
    return e

def _capsule(mb, a, b, ra, rb, stiff=2.0):
    # a tapered segment as a short chain of capsules (metaball capsules don't taper)
    n = 3
    for i in range(n):
        p = a.lerp(b, (i + 0.5) / n); r = ra + (rb - ra) * (i + 0.5) / n
        d = (b - a); L = d.length / n
        q = Vector((1, 0, 0)).rotation_difference(d.normalized())
        _ball(mb, p, r, 'CAPSULE', half=max(L * 0.5 - r * 0.25, 0.001), rot=q, stiff=stiff)

def _finger_points(base, segs, fan, curl, gnarl=(0, 0, 0)):
    # joints of one finger: start along +Y fanned about the palm normal (X), each joint curling toward -X,
    # with a few degrees of sideways kink per joint (old breaks, a fighter's hands)
    d = Quaternion(Vector((1, 0, 0)), math.radians(fan)) @ Vector((0, 1, 0))
    side = Vector((1, 0, 0)).cross(d).normalized()
    pts = [base.copy()]
    for L, c, g in zip(segs, curl, gnarl):
        d = (Quaternion(side, math.radians(c)) @ d).normalized()   # positive about side bends toward -X
        d = (Quaternion(d.cross(side).normalized(), math.radians(g)) @ d).normalized()
        pts.append(pts[-1] + d * L)
    return pts

def _side(pts):
    d = (pts[1] - pts[0]).normalized(); return Vector((1, 0, 0)).cross(d).normalized()

def _frame(d, side, back):
    # an element rotation taking its local x, y, z to the finger's side, length and back directions
    return Matrix((side, d, back)).transposed().to_quaternion()

def _calibrate():
    mb = bpy.data.metaballs.new('cal'); mb.resolution = 0.01; mb.render_resolution = 0.01; mb.threshold = 0.6
    e = mb.elements.new(type='BALL'); e.co = (0, 0, 0); e.radius = 0.1; e.stiffness = 2.0
    ob = bpy.data.objects.new('cal', mb); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
    r = max(v.co.length for v in me.vertices)
    ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    return r / 0.1

def _ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def _carve(bm, nails, knuckles, tendons):
    """Crisp detail the metaball field blurs away, as displacement along the normal on the dense mesh
    (before decimation): raised nail plates with a step at the cuticle and sides, the metacarpal heads
    standing up on the back of the hand, and the extensor tendons fanning from the wrist to them."""
    bm.normal_update()
    moves = []
    for v in bm.verts:
        p, n = v.co, v.normal; dz = 0.0
        for nc, d, side, back, rn in nails:
            q = p - nc
            if n.dot(back) < 0.25 or q.length > 2.2 * rn: continue
            a = q.dot(d); s_ = q.dot(side)
            # the plate: an ellipse, squared off toward the free edge at the tip
            e = math.hypot(s_ / (rn * 0.98), a / (rn * (1.25 if a > 0 else 0.92)))
            dz += 0.0075 * (1 - _ss(0.88, 1.0, e)) * _ss(0.25, 0.55, n.dot(back))
        if n.x > 0.15:
            for kb in knuckles:
                r = (p - kb).length
                dz += 0.014 * math.exp(-(r / 0.030) ** 2) * _ss(0.15, 0.5, n.x)
            for w0, kb in tendons:
                ab = kb - w0; t = max(0.0, min(1.0, (p - w0).dot(ab) / ab.length_squared))
                r = (p - (w0 + ab * t)).length
                dz += 0.0075 * math.exp(-(r / 0.011) ** 2) * _ss(0.0, 0.25, t) * (1 - _ss(0.85, 1.0, t)) * _ss(0.15, 0.5, n.x)
        if dz: moves.append((v, n * dz))
    for v, m in moves: v.co += m

def build(arm, name='HandOpen_R', res=0.0085, bone='hand_R', ramp=False):
    global K
    K = _calibrate()
    mb = bpy.data.metaballs.new(name + '_mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    # wrist, and a squarish palm (a rounded box, wider than it is thick) rather than an egg
    _capsule(mb, Vector((0.0, -0.11, 0.0)), Vector((0.0, 0.03, 0.0)), 0.080, 0.090, stiff=2.0)
    # palm: two flattened ellipsoids side by side give a squarer outline than one egg
    _ball(mb, Vector((0.004, 0.20, 0.045)), 0.125, 'ELLIPSOID', half=(0.50, 1.32, 0.86), stiff=2.4)
    _ball(mb, Vector((0.004, 0.20, -0.070)), 0.120, 'ELLIPSOID', half=(0.50, 1.25, 0.80), stiff=2.4)
    _ball(mb, Vector((-0.050, 0.105, 0.092)), 0.088, stiff=1.7)          # thenar: the thumb's heavy heel
    _ball(mb, Vector((-0.036, 0.075, 0.040)), 0.060, stiff=1.3)          # thenar into the wrist
    _ball(mb, Vector((-0.046, 0.160, -0.112)), 0.066, stiff=1.6)         # hypothenar
    _ball(mb, Vector((-0.046, 0.302, -0.025)), 0.070, 'ELLIPSOID', half=(0.55, 0.62, 1.75), stiff=1.4)   # pad ridge under the knuckles
    tips = {}; NAILS = []; KNUCKLES = []; TENDONS = []; JOINTS = []
    for nm, ((y, z), segs, r0, r1, fan, curl, gn) in FINGERS.items():
        pts = _finger_points(Vector((0.0, y, z)), segs, fan, curl, gn)
        radii = [r0, r0 * 0.9 + r1 * 0.1, r0 * 0.45 + r1 * 0.55, r1]
        side = _side(pts)
        for i in range(3):
            # each phalanx a long ellipsoid, wider than deep, pinched between its joints so the joints read
            a_, b_ = pts[i], pts[i + 1]; d = (b_ - a_).normalized(); back = d.cross(side).normalized()
            rr = (radii[i] + radii[i + 1]) * 0.5 * 0.95; hl = (b_ - a_).length * 0.5
            _ball(mb, (a_ + b_) * 0.5, rr, 'ELLIPSOID', half=(1.10, (hl + rr * 0.35) / rr, 0.86), rot=_frame(d, side, back), stiff=2.2)
            _capsule(mb, a_, b_, radii[i] * 0.62, radii[i + 1] * 0.62, stiff=2.0)     # a core so the pinch never breaks
        for i in range(4):
            d = (pts[min(i + 1, 3)] - pts[max(i - 1, 0)]).normalized(); back = d.cross(side).normalized()
            if i in (1, 2):   # middle and end joints: a bony knuckle on the back, a crease line on the palm
                _ball(mb, pts[i] + back * radii[i] * 0.42, radii[i] * (0.80 if i == 1 else 0.70), 'ELLIPSOID', half=(1.15, 0.9, 0.8), rot=_frame(d, side, back), stiff=2.4)
            if i < 3:         # the fleshy pad of each phalanx on the palm side, biggest at the tip
                m = pts[i].lerp(pts[i + 1], 0.55 if i < 2 else 0.62)
                pr = radii[i + 1] * (0.80 if i < 2 else 0.92)
                _ball(mb, m - back * radii[i + 1] * 0.22, pr, stiff=2.0)
        d = (pts[3] - pts[2]).normalized(); back = d.cross(side).normalized()
        # a squarer fingertip: wider than deep, set a touch toward the pad
        _ball(mb, pts[3] + d * 0.002 - back * 0.006, r1, 'ELLIPSOID', half=(1.10, 1.02, 0.80), rot=_frame(d, side, back), stiff=2.6)
        # the nail plate: a thin raised shell on the back of the last phalanx
        NAILS.append((pts[2].lerp(pts[3], 0.72), d, side, back, r1 * 0.66))
        # the big knuckle (metacarpal head) on the back of the hand, and its tendon to the wrist
        kb = pts[0] + Vector((0.050, -0.012, 0.0))
        _ball(mb, kb, r0 * 0.78, stiff=1.6)
        w0 = Vector((0.058, 0.04, z * 0.35))
        KNUCKLES.append(kb); TENDONS.append((w0, kb))
        for i in (1, 2): JOINTS.append((pts[i], (pts[i + 1] - pts[i - 1]).normalized().cross(side).normalized(), radii[i]))
        tips[nm] = pts
    # gaps: negative wedges between neighbouring fingers, from just above the webbing out past the tips,
    # so the fingers read as five forms instead of one mitten
    order = ['index', 'middle', 'ring', 'pinky']
    for a, b in zip(order, order[1:]):
        A, B = tips[a], tips[b]
        for i in range(1, 4):
            t0 = 0.22 if i == 1 else 0.0
            p0 = (A[i - 1].lerp(A[i], t0) + B[i - 1].lerp(B[i], t0)) * 0.5
            p1 = (A[i] + B[i]) * 0.5 + ((A[i] - A[i - 1]).normalized() * 0.03 if i == 3 else Vector())
            d = p1 - p0
            q = Vector((1, 0, 0)).rotation_difference(d.normalized())
            e = _ball(mb, (p0 + p1) * 0.5, 0.017 + 0.004 * i, 'CAPSULE', half=d.length * 0.5, rot=q, stiff=2.0)
            e.use_negative = True
    # thumb: a thick metacarpal out of the thenar, a knuckle, a pad and a nail
    p = THUMB['base'].copy(); tp = [p.copy()]
    for L, d in zip(THUMB['segs'], THUMB['dirs']):
        p = p + d.normalized() * L; tp.append(p.copy())
    r = THUMB['r']
    _capsule(mb, tp[0], tp[1], r[0], r[1], stiff=2.0)
    for i, (ra, rb) in enumerate(((r[1], r[2]), (r[2], r[2] * 0.9))):
        a_, b_ = tp[i + 1], tp[i + 2]; d = (b_ - a_).normalized()
        sd = d.cross(Vector((1, 0, 0))).normalized(); bk = d.cross(sd).normalized()
        rr = (ra + rb) * 0.5 * 0.97; hl = (b_ - a_).length * 0.5
        _ball(mb, (a_ + b_) * 0.5, rr, 'ELLIPSOID', half=(1.08, (hl + rr * 0.35) / rr, 0.88), rot=_frame(d, sd, bk), stiff=2.2)
        _capsule(mb, a_, b_, ra * 0.62, rb * 0.62, stiff=2.0)
    d = (tp[3] - tp[2]).normalized(); tside = d.cross(Vector((1, 0, 0))).normalized(); tback = d.cross(tside).normalized()
    if tback.x < 0: tback = -tback
    # the thumb's nail faces away from the palm, roughly the hand's back-and-out direction
    tnail = (tback * 0.55 + Vector((0, 0, 1)) * 0.45).normalized(); tside = tnail.cross(d).normalized()
    _ball(mb, tp[2] + tnail * r[1] * 0.35, r[1] * 0.92, stiff=2.2)                                 # thumb knuckle
    _ball(mb, tp[3] + d * 0.004 - tnail * 0.008, r[2] * 0.92, 'ELLIPSOID', half=(0.95, 1.1, 0.86), rot=_frame(d, tside, tnail), stiff=2.6)
    _ball(mb, tp[2].lerp(tp[3], 0.55) - tnail * r[2] * 0.25, r[2] * 0.86, stiff=2.0)               # thumb pad
    NAILS.append((tp[2].lerp(tp[3], 0.74), d, tside, tnail, r[2] * 0.68))
    JOINTS.append((tp[2], tnail, r[1]))
    tips['thumb'] = tp

    ob = bpy.data.objects.new(name + '_mb', mb); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    me.name = name
    # tidy: merge, triangulate-free decimate to a game budget, smooth
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    _carve(bm, NAILS, KNUCKLES, TENDONS)
    bm.to_mesh(me); bm.free()
    hand = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(hand)
    n0 = len(me.vertices)
    dec = hand.modifiers.new('dec', 'DECIMATE'); dec.ratio = min(1.0, 4600 / max(1, len(me.polygons)))
    me2 = bpy.data.meshes.new_from_object(hand.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    hand.modifiers.clear(); hand.data = me2; bpy.data.meshes.remove(me); me = me2; me.name = name
    me.shade_smooth()

    # palm creases and palm-side joint creases -> COLOR_0.r
    def seg_dist(p, a, b):
        ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared)); return (p - (a + ab * t)).length
    def polyline(pts): return [Vector((-1.0, y, z)) for y, z in pts]
    LINES = [  # (points in (y, z) on the palm, width)
        (polyline([(0.300, -0.150), (0.292, -0.070), (0.300, 0.000), (0.318, 0.055)]), 0.010),   # heart line
        (polyline([(0.245, 0.120), (0.225, 0.040), (0.215, -0.040), (0.222, -0.110)]), 0.009),   # head line
        (polyline([(0.262, 0.118), (0.200, 0.075), (0.120, 0.050), (0.040, 0.045)]), 0.010),     # life line round the thumb heel
    ]
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    fingers = [(tips[n][1], tips[n][2]) for n in FINGERS] + [(tips[n][2], tips[n][3]) for n in FINGERS] + [(tips['thumb'][2], None)]
    for v in me.vertices:
        co = v.co; ao = 1.0
        if v.normal.x < -0.35:          # palm side only
            q = Vector((-1.0, co.y, co.z))
            for pts, w in LINES:
                d = min(seg_dist(q, pts[i], pts[i + 1]) for i in range(len(pts) - 1))
                if d < w: ao = min(ao, 0.18 + 0.82 * (d / w) ** 2)
            for joint, nxt in fingers:   # a crease across the finger at each joint
                d = (co - joint)
                if abs(d.y * 0.6 + d.z * 0.1) < 0.006 and d.length < 0.07: ao = min(ao, 0.3)
        for nc, d, side, back, rn in NAILS:   # the nail plate's edge (cuticle and sides) as a crease
            q = co - nc
            if v.normal.dot(back) < 0.2 or q.length > 2.2 * rn: continue
            aa = q.dot(d); e = math.hypot(q.dot(side) / (rn * 0.98), aa / (rn * (1.25 if aa > 0 else 0.92)))
            if 0.84 < e < 1.10 and aa < rn * 0.9: ao = min(ao, 0.30)
        for jp, jb, jr in JOINTS:              # knuckle wrinkles on the back of each finger joint
            q = co - jp
            if v.normal.dot(jb) > 0.35 and q.length < jr * 1.3:
                h = q.dot(jb); along = abs(q.length ** 2 - h * h) ** 0.5
                if abs(math.sin(q.length * 260.0)) < 0.25 and h > 0: ao = min(ao, 0.45)
        ca.data[v.index].color = (ao, 1.0, 0.0, 1.0)
    me.color_attributes.active_color = ca

    # into the armature: hand_R rest frame -> armature space, skinned to hand_R with a ramp into forearm_R
    hb = arm.data.bones['hand_R']; M = hb.matrix_local
    vg_h = hand.vertex_groups.new(name=bone); vg_f = hand.vertex_groups.new(name='forearm_R')
    # one bone only: the swap scales it away, and a forearm share would leave a sliver behind (the bracer
    # hides the hard wrist). ramp=True restores the forearm blend for a hand that is always shown.
    for v in me.vertices:
        y = v.co.y
        wf = max(0.0, min(1.0, (-0.02 - y) / 0.12)) if ramp else 0.0
        if wf > 0: vg_f.add([v.index], wf, 'REPLACE')
        if wf < 1: vg_h.add([v.index], 1 - wf, 'REPLACE')
    me.transform(M)
    skin = next((m for m in bpy.data.materials if m.name == 'skin'), None)
    if skin: me.materials.append(skin)
    hand.parent = arm
    mod = hand.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    print(f'HAND {name}: metaball scale {K:.3f}, {n0} -> {len(me.vertices)} verts, {len(me.polygons)} faces')
    return hand


def rig_fan(arm):
    """Bind the extended digits separately: curl during the wind-up, snap out from index to pinky."""
    palm = arm.data.bones['hand_R'].matrix_local.copy()
    rays = {}
    for name, ((y, z), lengths, _, _, fan, curl, gnarl) in FINGERS.items():
        rays[name] = _finger_points(Vector((0, y, z)), lengths, fan, curl, gnarl)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for side in ('R', 'L'):
        for name, pts in rays.items():
            digit = arm.data.edit_bones.new(f'fan_{name}_{side}')
            digit.head = palm @ pts[0]
            digit.tail = palm @ pts[-1]
            if side == 'L':
                digit.head.x *= -1
                digit.tail.x *= -1
            digit.parent = arm.data.edit_bones['hand_open_'+side]
    bpy.ops.object.mode_set(mode='OBJECT')
    inv = palm.inverted()
    for side in ('R', 'L'):
        hand = bpy.data.objects['HandOpen_'+side]
        base = hand.vertex_groups['hand_open_'+side]
        groups = {name: hand.vertex_groups.new(name=f'fan_{name}_{side}') for name in rays}
        for vertex in hand.data.vertices:
            p = vertex.co.copy()
            if side == 'L': p.x *= -1
            local = inv @ p
            if local.y < .29 or local.z > .24 and local.y < .42: continue
            def distance(name):
                pts = rays[name]
                best = 1
                for a,b in zip(pts,pts[1:]):
                    axis = b-a
                    t = max(0,min(1,(local-a).dot(axis)/axis.length_squared))
                    best = min(best, (local-a-axis*t).length_squared)
                return best
            name = min(rays, key=distance)
            weight = _ss(-.025,.09,local.y-rays[name][0].y)
            if weight:
                base.add([vertex.index],1-weight,'REPLACE')
                groups[name].add([vertex.index],weight,'REPLACE')

    flex = {'reach_antic': (16,24,31,43), 'reach_break': (9,23,32,42),
            'fall_reach': (-3,-4,-6,-10), 'reach_over': (6,14,22,32),
            'fall_wonder': (-6,6,13,16), 'fall_brace': (-2,-7,-13,-15)}
    for side in ('R','L'):
        for i,(name,pts) in enumerate(rays.items()):
            bone = arm.data.bones[f'fan_{name}_{side}']
            axis = palm.to_3x3() @ _side(pts)
            if side == 'L':
                # Axial vectors take the determinant sign under reflection.
                axis = Vector((axis.x,-axis.y,-axis.z))
            axis = bone.matrix_local.to_3x3().inverted() @ axis
            for act in bpy.data.actions:
                angle = flex.get(act.name, (0,0,0,0))[i]
                if side == 'L' and act.name in ('reach_break','fall_reach','reach_over'):
                    angle = 12+i*3
                for index in range(4):
                    fc = act.fcurves.new(f'pose.bones["{bone.name}"].rotation_quaternion',
                                         index=index, action_group=bone.name)
                    for frame, strength in ((0,1),(3,.84),(6,1.05),(9,1.05)):
                        q = Quaternion(axis, math.radians(angle*strength))
                        key = fc.keyframe_points.insert(frame, q[index])
                        key.interpolation = 'CONSTANT'
