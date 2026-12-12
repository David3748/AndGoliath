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

FINGERS = {  # base (y, z), segment lengths, base radius, tip radius, fan deg, curl deg per joint
    'index':  ((0.350, 0.096), (0.140, 0.092, 0.076), 0.052, 0.038, 15, (4, 9, 7)),
    'middle': ((0.358, 0.010), (0.150, 0.100, 0.080), 0.054, 0.039, 3, (7, 13, 9)),
    'ring':   ((0.344, -0.078), (0.140, 0.094, 0.075), 0.051, 0.037, -11, (11, 17, 11)),
    'pinky':  ((0.318, -0.156), (0.106, 0.074, 0.062), 0.044, 0.031, -25, (16, 22, 14)),
}
THUMB = dict(base=Vector((-0.035, 0.075, 0.115)), segs=(0.15, 0.115, 0.095), r=(0.072, 0.060, 0.048),
             # metacarpal out toward the thumb side and the palm, phalanges turning up along the hand
             dirs=(Vector((-0.42, 0.42, 0.80)), Vector((-0.30, 0.78, 0.55)), Vector((-0.22, 0.92, 0.32))))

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

def _finger_points(base, segs, fan, curl):
    # joints of one finger: start along +Y fanned about the palm normal (X), each joint curling toward -X
    d = Quaternion(Vector((1, 0, 0)), math.radians(fan)) @ Vector((0, 1, 0))
    side = Vector((1, 0, 0)).cross(d).normalized()
    pts = [base.copy()]
    for L, c in zip(segs, curl):
        d = (Quaternion(side, math.radians(c)) @ d).normalized()   # positive about side bends toward -X
        pts.append(pts[-1] + d * L)
    return pts

def _calibrate():
    mb = bpy.data.metaballs.new('cal'); mb.resolution = 0.01; mb.render_resolution = 0.01; mb.threshold = 0.6
    e = mb.elements.new(type='BALL'); e.co = (0, 0, 0); e.radius = 0.1; e.stiffness = 2.0
    ob = bpy.data.objects.new('cal', mb); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
    r = max(v.co.length for v in me.vertices)
    ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    return r / 0.1

def build(arm, name='HandOpen_R', res=0.011, bone='hand_R', ramp=False):
    global K
    K = _calibrate()
    mb = bpy.data.metaballs.new(name + '_mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    # wrist and palm
    _capsule(mb, Vector((0.0, -0.11, 0.0)), Vector((0.0, 0.03, 0.0)), 0.080, 0.090, stiff=2.0)
    _ball(mb, Vector((0.005, 0.19, -0.015)), 0.15, 'ELLIPSOID', half=(0.46, 1.22, 1.16), stiff=2.2)
    _ball(mb, Vector((-0.045, 0.11, 0.085)), 0.075, stiff=1.6)            # thenar (thumb heel)
    _ball(mb, Vector((-0.040, 0.15, -0.105)), 0.060, stiff=1.5)           # hypothenar
    _ball(mb, Vector((-0.030, 0.30, -0.02)), 0.075, 'ELLIPSOID', half=(0.6, 0.7, 1.6), stiff=1.2)   # pads under the knuckles
    tips = {}
    for nm, ((y, z), segs, r0, r1, fan, curl) in FINGERS.items():
        pts = _finger_points(Vector((0.0, y, z)), segs, fan, curl)
        radii = [r0, r0 * 0.9 + r1 * 0.1, r0 * 0.45 + r1 * 0.55, r1]
        for i in range(3):
            _capsule(mb, pts[i], pts[i + 1], radii[i], radii[i + 1], stiff=2.4)
        _ball(mb, pts[-1] + (pts[-1] - pts[-2]).normalized() * 0.006, r1 * 0.98, stiff=2.4)   # rounded tip
        _ball(mb, pts[0] + Vector((0.030, -0.01, 0.0)), r0 * 0.55, stiff=1.2)                 # knuckle on the back
        _ball(mb, pts[1] + Vector((0.018, 0.0, 0.0)), radii[1] * 0.5, stiff=1.0)              # middle-joint knuckle
        tips[nm] = pts
    # gaps: negative wedges between neighbouring fingers, from just above the webbing out past the tips,
    # so the fingers read as five forms instead of one mitten
    order = ['index', 'middle', 'ring', 'pinky']
    for a, b in zip(order, order[1:]):
        A, B = tips[a], tips[b]
        for i in range(1, 4):
            t0 = 0.30 if i == 1 else 0.0
            p0 = (A[i - 1].lerp(A[i], t0) + B[i - 1].lerp(B[i], t0)) * 0.5
            p1 = (A[i] + B[i]) * 0.5 + ((A[i] - A[i - 1]).normalized() * 0.03 if i == 3 else Vector())
            d = p1 - p0
            q = Vector((1, 0, 0)).rotation_difference(d.normalized())
            e = _ball(mb, (p0 + p1) * 0.5, 0.016 + 0.004 * i, 'CAPSULE', half=d.length * 0.5, rot=q, stiff=2.0)
            e.use_negative = True
    # thumb
    p = THUMB['base'].copy(); tp = [p.copy()]
    for L, d in zip(THUMB['segs'], THUMB['dirs']):
        p = p + d.normalized() * L; tp.append(p.copy())
    r = THUMB['r']
    _capsule(mb, tp[0], tp[1], r[0], r[1], stiff=2.0)
    _capsule(mb, tp[1], tp[2], r[1], r[2] * 1.05, stiff=2.4)
    _capsule(mb, tp[2], tp[3], r[2] * 1.05, r[2] * 0.92, stiff=2.4)
    _ball(mb, tp[3] + (tp[3] - tp[2]).normalized() * 0.006, r[2] * 0.9, stiff=2.4)
    tips['thumb'] = tp

    ob = bpy.data.objects.new(name + '_mb', mb); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob); bpy.data.metaballs.remove(mb)
    me.name = name
    # tidy: merge, triangulate-free decimate to a game budget, smooth
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    hand = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(hand)
    n0 = len(me.vertices)
    dec = hand.modifiers.new('dec', 'DECIMATE'); dec.ratio = min(1.0, 3600 / max(1, len(me.polygons)))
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
