"""Authored pigment/brush masks for Goliath, carried by the mesh instead of a screen filter.
COLOR_0 keeps the rig's AO/tint/lining contract. COLOR_1 stores three paint masks:
  r: cool underpainting, g: warm broken glaze, b: a dry-brush highlight/edge.
The real-time material chooses the inks and lights these strokes; no texture downloads.
Call apply_paint() in the REST pose before export (and before goliath_design.apply_proportions), with
export_all_vertex_colors=True. Everything is in the ORIGINAL rest space: metres, +x screen right, -y the front, +z up.

How the masks are designed (a painter's block-in, not noise):
  * One light, from screen left / above / the camera side (KEY). It only places the *shapes*: a cool shadow plane on
    the far side of every form, a warm glaze on the lit side, a crisp dry-brush line on convex edges and one hard
    glint stripe per plane. The page's own lighting still decides how they read, shot by shot.
  * Anatomy is authored from the rig's bones (arms, legs, torso, hands), so each muscle group gets a designed
    shape: a lit ridge, a cool crease and a warm belly, instead of a texture sliding across the skin.
  * Cloth is drawn as pleats and folds in the garment's own coordinates (the cloak as long sweeping folds, the kilt
    as flat pleat planes, the trousers as leg folds); armour is drawn as plates (lames, rims, rivet bands, a ridge
    line down each greave and the helmet).
  * Every shape is low frequency (no sin(x*190) grain, nothing finer than the mesh spacing), constant in rest, and
    carried by the skin weights, so nothing crawls or flickers when the figure moves or the camera pulls back.
  * Surface terms (creases, convex bevels) are measured on a position-welded copy of the mesh, so a hard edge can't
    leave a seam between its two vertex copies.
"""
import bpy, math
from mathutils import Vector


def clamp(x): return max(0.0, min(1.0, x))
def smooth(a, b, x):
    t = clamp((x-a)/(b-a))
    return t*t*(3-2*t)
def pulse(x, c, w): return math.exp(-((x-c)/w)**2)
def band(x, c, w, soft=.35):
    """A crisp stripe centred on c, half-width w, with a short painted edge."""
    return 1-smooth(w*(1-soft), w*(1+soft), abs(x-c))


def stroke(x, z, points, width):
    """A tapered brush mark, with a broken edge rather than a perfect plastic capsule."""
    best = 0.0
    for a, b in zip(points, points[1:]):
        dx, dz = b[0]-a[0], b[1]-a[1]
        t = clamp(((x-a[0])*dx+(z-a[1])*dz)/max(1e-9, dx*dx+dz*dz))
        d = math.hypot(x-a[0]-t*dx, z-a[1]-t*dz)
        belly = .28+.72*math.sin(math.pi*(.08+.84*t))
        tooth = .9+.1*math.sin(x*193+z*137)*math.sin(z*241-x*87)
        best = max(best, 1-smooth(width*.45*belly*tooth, width*belly*tooth, d))
    return best


# The one light: screen left, a little toward the camera (-y is the front), above.
KEY = Vector((-.62, -.40, .68)).normalized()


# ---------------------------------------------------------------- the face and neck (absolute metres)
# Individual marks are drawn in the character's rest-space X/Z. They describe facial planes, not noise.
SKIN_MARKS = [
    ('warm', [(-.16, 3.18), (-.12, 3.155), (-.055, 3.125)], .043, .70),
    ('warm', [(.16, 3.18), (.12, 3.155), (.058, 3.13)], .035, .48),
    ('light', [(.003, 3.255), (.008, 3.20), (.018, 3.17)], .013, .68),
    ('cool', [(-.19, 3.285), (-.185, 3.22), (-.15, 3.165)], .034, .58),
    ('cool', [(.19, 3.285), (.185, 3.22), (.15, 3.165)], .034, .58),
    ('warm', [(-.055, 3.105), (.008, 3.095), (.048, 3.10)], .011, .50),
    ('cool', [(-.1, 3.04), (0, 3.005), (.10, 3.04)], .028, .62),
    ('warm', [(-.58, 2.75), (-.86, 2.62), (-1.15, 2.38)], .072, .48),
    ('warm', [(.59, 2.75), (.86, 2.60), (1.15, 2.38)], .060, .38),
    ('light', [(-.82, 2.54), (-1.03, 2.34)], .021, .43),
    ('light', [(.82, 2.54), (1.03, 2.34)], .023, .34),
    ('cool', [(-1.40, 2.14), (-1.49, 2.11), (-1.57, 2.10)], .035, .56),
    ('cool', [(1.40, 2.14), (1.49, 2.11), (1.57, 2.10)], .030, .48),
    # the cheekbone catches the key; the jaw throws its shadow down the throat
    ('light', [(-.17, 3.17), (-.13, 3.13), (-.09, 3.11)], .014, .55),
    ('cool', [(-.13, 2.99), (0, 2.955), (.13, 2.99)], .042, .70),
    ('cool', [(.13, 2.96), (.15, 2.88), (.24, 2.80)], .030, .66),
    ('cool', [(-.13, 2.96), (-.15, 2.88), (-.24, 2.80)], .028, .46),
    ('light', [(-.08, 2.97), (-.10, 2.89), (-.16, 2.82)], .012, .52),
]

# The torso is drawn in the torso's own units: x in shoulder half-widths (W), z as a fraction f of the way from
# the pelvis (0) to the base of the neck (1). Right-hand (+x) entries mirror; the shaded side is drawn heavier.
#   (ink, [(x/W, f), ...], width in metres, strength, 'F'ront / 'B'ack / 'A'll, mirrored)
TORSO_MARKS = [
    ('cool', [(.74, .60), (.52, .52), (.26, .49), (.0, .50)], .045, .70, 'F', True),   # the shelf under the pec
    ('light', [(.70, .74), (.48, .70), (.24, .66), (.05, .64)], .022, .55, 'F', True),  # its top plane
    ('warm', [(.52, .64), (.30, .58)], .060, .40, 'F', True),
    ('cool', [(.0, .82), (.0, .52)], .020, .55, 'F', False),                            # sternum groove
    ('light', [(.08, .93), (.35, .95), (.68, .93)], .012, .55, 'F', True),              # clavicle
    ('cool', [(.10, .89), (.36, .90), (.66, .88)], .028, .50, 'F', True),
    ('cool', [(.0, .46), (.0, .14)], .014, .50, 'F', False),                            # linea alba
    ('cool', [(.08, .40), (.28, .39), (.42, .37)], .016, .50, 'F', True),               # the ab blocks
    ('cool', [(.08, .31), (.28, .30), (.42, .28)], .016, .50, 'F', True),
    ('cool', [(.08, .22), (.28, .21), (.42, .19)], .016, .46, 'F', True),
    ('light', [(.10, .44), (.26, .435)], .012, .38, 'F', True),
    ('cool', [(.72, .55), (.68, .38), (.62, .20)], .030, .50, 'F', True),               # serratus / oblique
    ('cool', [(.62, .16), (.38, .08), (.12, .04)], .030, .55, 'F', True),               # iliac crest
    ('cool', [(.80, .62), (.76, .40), (.70, .12)], .075, .45, 'A', True),               # the flank plane
    ('cool', [(.0, .97), (.0, .10)], .022, .50, 'B', False),                            # spine groove
    ('light', [(.55, .88), (.42, .80), (.32, .72)], .035, .45, 'B', True),              # scapula
    ('cool', [(.36, .90), (.30, .76), (.22, .66)], .030, .50, 'B', True),
    ('cool', [(.74, .62), (.62, .36), (.30, .10)], .055, .50, 'B', True),               # latissimus
    ('warm', [(.38, .55), (.38, .30)], .080, .35, 'B', True),
    ('light', [(.30, .97), (.52, .95), (.78, .90)], .020, .50, 'A', True),              # trapezius ridge
]

# How the rig's limbs are painted. Radius gates the segment's skin; ends say where the pit/joint lies.
#   name: (radius, joint crease at t=1 or 0, pair of quad/shin style flags)
LIMBS = {
    'upper_arm': dict(R=.24, joint=1.0, kind='arm'),
    'forearm':   dict(R=.20, joint=0.0, kind='arm'),
    'thigh':     dict(R=.34, joint=1.0, kind='thigh'),
    'shin':      dict(R=.24, joint=0.0, kind='shin'),
}


# ---------------------------------------------------------------- the rig's landmarks
def read_rig():
    """Bone segments in rest (armature space = world at rest), plus the torso's landmarks."""
    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    seg = {}
    if arm:
        for b in arm.data.bones:
            seg[b.name] = (arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local)
    zH = seg['hips'][0].z if 'hips' in seg else 1.72
    zN = seg['neck'][0].z if 'neck' in seg else 2.80
    if zN < zH+.6: zN = zH+1.08
    W = abs(seg['upper_arm_L'][0].x) if 'upper_arm_L' in seg else .59
    W = W if .3 < W < .9 else .59
    limbs = []
    for base, cfg in LIMBS.items():
        for side in 'LR':
            s = seg.get(f'{base}_{side}')
            if not s: continue
            a, b = s
            ax = b-a; L = ax.length
            if L < 1e-4: continue
            ax /= L
            fr = Vector((0, -1, 0)) - ax*Vector((0, -1, 0)).dot(ax)
            fr = fr.normalized() if fr.length > 1e-4 else Vector((0, -1, 0))
            limbs.append(dict(cfg, name=base, side=side, a=a, ax=ax, L=L, front=fr, lat=fr.cross(ax)))
    return dict(seg=seg, zH=zH, zN=zN, W=W, limbs=limbs)


def limb_hit(rig, p, only=None):
    """The nearest limb segment this point belongs to: (limb, t along it, distance, radial direction, angle, gate)."""
    best = None
    for l in rig['limbs']:
        if only and l['name'] != only[0] and l['name'] not in only: continue
        r0 = p-l['a']
        t = r0.dot(l['ax'])/l['L']
        if t < -.05 or t > 1.06: continue
        r = r0-l['ax']*(t*l['L'])
        d = r.length
        if d > l['R']*1.15 or d < 1e-5: continue
        if best is None or d < best[2]:
            rh = r/d
            best = (l, t, d, rh, math.atan2(rh.dot(l['lat']), rh.dot(l['front'])))
    if not best: return None
    l, t, d, rh, ang = best
    gate = 1-smooth(l['R']*.8, l['R']*1.15, d)
    return l, t, d, rh, ang, gate


def limb_paint(hit):
    """Muscle groups as designed planes: lit ridge, cool crease, warm belly, a dry-brush line where the key rakes."""
    l, t, d, rh, ang, gate = hit
    tt = clamp(t); aa = abs(ang)
    lit = rh.dot(KEY)
    bell = math.sin(math.pi*tt)**.6
    cool = max(smooth(-.05, -.5, lit)*.50*(.4+.6*bell),                      # the plane away from the light
               pulse(aa, 1.35, .16)*.55*smooth(.05, .25, tt)*smooth(1.0, .8, tt),   # anterior/posterior seam
               pulse(tt, l['joint'], .09)*.60)                               # elbow / knee pit
    warm = smooth(.10, .70, lit)*bell*.45
    light = max(pulse(ang, 0, .40)*bell*smooth(-.1, .6, lit)*.62,           # the front ridge
                band(lit, .72, .12)*bell*.42)                                 # the line where the key rakes the form
    k = l['kind']
    if k == 'arm':
        if l['name'] == 'upper_arm':
            light = max(light, smooth(.30, 0, tt)*smooth(.2, .8, lit)*.60)    # deltoid cap
            cool = max(cool, pulse(aa, 2.5, .35)*bell*.45)                    # triceps underside
        else:
            warm = max(warm, pulse(tt, .25, .22)*.40)                         # the forearm's swell
    elif k == 'thigh':
        cool = max(cool, pulse(aa, .75, .14)*smooth(.1, .3, tt)*smooth(.95, .75, tt)*.46)   # quad sweeps
    else:
        light = max(light, pulse(ang, 0, .18)*smooth(.06, .2, tt)*.70)       # tibial crest
        cool = max(cool, pulse(math.pi-aa, 0, .22)*smooth(.7, .1, tt)*.42)   # calf cleft
    return cool*gate, warm*gate, light*gate


# ---------------------------------------------------------------- one mesh, measured once
class Piece:
    """World-space positions, welded normals, AO and edge curvature, plus normalised coordinates."""
    def __init__(self, ob):
        me = ob.data
        M = ob.matrix_world
        Nm = M.to_3x3().inverted_safe().transposed()
        n = len(me.vertices)
        self.p = [M @ v.co for v in me.vertices]
        key = [(round(q.x*500), round(q.y*500), round(q.z*500)) for q in self.p]   # 2 mm weld
        sums = {}
        for i, v in enumerate(me.vertices):
            k = key[i]
            if k in sums: sums[k] += Nm @ v.normal
            else: sums[k] = Nm @ v.normal
        self.n = []
        for i in range(n):
            s = sums[key[i]]
            self.n.append(s.normalized() if s.length > 1e-6 else Vector((0, 0, 1)))
        acc, cnt = {}, {}
        for e in me.edges:
            a, b = e.vertices
            d = self.p[b]-self.p[a]
            l = d.length
            if l < 1e-5: continue
            for i, c in ((a, -2*d.dot(self.n[a])/(l*l)), (b, 2*d.dot(self.n[b])/(l*l))):
                k = key[i]
                acc[k] = acc.get(k, 0.0)+max(-60.0, min(60.0, c)); cnt[k] = cnt.get(k, 0)+1
        self.curv = [acc[k]/cnt[k] if k in cnt else 0.0 for k in key]    # + convex, - concave, in 1/m
        self.ao = self._ao(me, n)
        xs = [q.x for q in self.p]; ys = [q.y for q in self.p]; zs = [q.z for q in self.p]
        self.lo = Vector((min(xs), min(ys), min(zs))); self.hi = Vector((max(xs), max(ys), max(zs)))
        self.c = (self.lo+self.hi)*.5
        self.h = Vector((max(1e-4, (self.hi.x-self.lo.x)*.5), max(1e-4, (self.hi.y-self.lo.y)*.5), max(1e-4, self.hi.z-self.lo.z)))

    @staticmethod
    def _ao(me, n):
        src = next((a for a in me.color_attributes if a.name != 'Paint'), None)
        out = [1.0]*n
        if not src: return out
        if src.domain == 'POINT':
            for i in range(n): out[i] = src.data[i].color[0]
        else:
            sm, ct = [0.0]*n, [0]*n
            for l in me.loops:
                sm[l.vertex_index] += src.data[l.index].color[0]; ct[l.vertex_index] += 1
            out = [sm[i]/ct[i] if ct[i] else 1.0 for i in range(n)]
        return out

    def u(self, i): return (self.p[i].x-self.c.x)/self.h.x                      # -1..1 across the part
    def v(self, i): return (self.p[i].z-self.lo.z)/self.h.z                      # 0 at the foot of the part, 1 at its top


def form(P, i, kind):
    """The shared block-in: creases and shadow planes cool, lit planes warm, convex edges brushed, one glint stripe."""
    n = P.n[i]
    ndl = n.dot(KEY)
    crease = 1-smooth(.30, .85, P.ao[i])
    conv = smooth(5, 20, P.curv[i]); conc = smooth(5, 22, -P.curv[i])
    lit = smooth(.15, .75, ndl)
    shade = smooth(0, -.5, ndl)
    under = smooth(-.2, -.75, n.z)
    if kind == 'skin':
        return (max(crease*.50, shade*.28, conc*.40), lit*(1-crease)*.22, conv*lit*.42)
    if kind == 'metal':
        glint = band(ndl, .83, .045)*.62
        return (max(crease*.75, shade*.48, under*.34, conc*.50), lit*(1-crease)*.50, max(conv*lit*.92, glint))
    if kind == 'leather':
        return (max(crease*.70, shade*.42, conc*.42), lit*(1-crease)*.38, conv*lit*.55)
    return (max(crease*.60, shade*.38, conc*.35), lit*(1-crease)*.40, conv*lit*.34)     # cloth


def combine(*vals):
    return tuple(clamp(max(v[k] for v in vals)) for k in range(3))


# ---------------------------------------------------------------- skin
class SkinMarks:
    def __init__(self, rig):
        self.rig = rig
        W, zH, zN = rig['W'], rig['zH'], rig['zN']
        self.marks = []
        for ink, pts, w, s in SKIN_MARKS:
            self.marks.append((ink, pts, w, s, 'face', False))
        for ink, pts, w, s, region, mirror in TORSO_MARKS:
            a = [(x*W, zH+f*(zN-zH)) for x, f in pts]
            self.marks.append((ink, a, w, s, region, True))
            if mirror: self.marks.append((ink, [(-x, z) for x, z in a], w, s, region, True))
        self.boxes = [(min(p[0] for p in m[1])-m[2]*1.4, max(p[0] for p in m[1])+m[2]*1.4,
                       min(p[1] for p in m[1])-m[2]*1.4, max(p[1] for p in m[1])+m[2]*1.4) for m in self.marks]

    def at(self, p, n):
        x, y, z = p.x, p.y, p.z
        face = 1-smooth(-.13, .12, y)
        fwd = smooth(-.05, .45, -n.y); back = smooth(-.05, .45, n.y)
        torso = 1-smooth(.80, 1.0, abs(x)/self.rig['W'])
        lit = .5-.5*max(-1.0, min(1.0, x/.9))                                    # 1 on the lit (-x) side
        out = [0.0, 0.0, 0.0]
        for m, bb in zip(self.marks, self.boxes):
            if x < bb[0] or x > bb[1] or z < bb[2] or z > bb[3]: continue
            ink, pts, w, s, region, torso_mark = m
            if region == 'face': g = face
            else:
                g = fwd if region == 'F' else back if region == 'B' else max(fwd, back)
                g *= torso
            if g < .01: continue
            v = stroke(x, z, pts, w)*s*g
            if torso_mark:
                v *= (.78+.44*(1-lit)) if ink == 'cool' else (.78+.44*lit)
            k = 0 if ink == 'cool' else 1 if ink == 'warm' else 2
            out[k] = max(out[k], v)
        return out


def skin_paint(ob, P, i, rig, marks):
    f = form(P, i, 'skin')
    if ob.name == 'Body':
        m = marks.at(P.p[i], P.n[i])
        hit = limb_hit(rig, P.p[i])
        lp = limb_paint(hit) if hit else (0, 0, 0)
        return combine(f, m, lp)
    return combine(f, hand_paint(ob, P, i, rig, f))


def hand_paint(ob, P, i, rig, f):
    """Wrist cool, knuckle line, blushed fingertips; fingers separate through their concave creases."""
    side = 'L' if ob.name.endswith('L') else 'R'
    seg = rig['seg'].get(f'hand_{side}') or rig['seg'].get(f'hand_open_{side}')
    ax = (seg[1]-seg[0]).normalized() if seg and (seg[1]-seg[0]).length > 1e-4 else Vector((1 if side == 'L' else -1, 0, -.5)).normalized()
    if not hasattr(P, 'hand_s'):
        P.hand_s = [q.dot(ax) for q in P.p]; P.hand_lo = min(P.hand_s); P.hand_hi = max(P.hand_s)
    v = (P.hand_s[i]-P.hand_lo)/max(1e-4, P.hand_hi-P.hand_lo)
    lit = smooth(.0, .6, P.n[i].dot(KEY))
    return (max((1-smooth(.0, .16, v))*.55, f[0]),
            smooth(.62, .95, v)*.55,
            max(band(v, .40, .05)*.60*lit, f[2]))


# ---------------------------------------------------------------- cloth
def cloak_paint(ob, P, i):
    u, v = P.u(i), P.v(i)
    if ob.name == 'CapeRoll':
        # the collar roll: lit crown, cool underside, closed ends
        top = smooth(.3, .8, P.n[i].z)
        return combine(form(P, i, 'cloth'), (max((1-smooth(.0, .35, P.n[i].z+.3))*.60, smooth(.82, 1.0, abs(u))*.60),
                                            top*.40, band(P.n[i].z, .72, .12)*.55))
    # long sweeping folds, drawn as shapes: wide cool valleys, warm ridges, one thin lit crest on each ridge
    p = u*2.7+.35*math.sin(v*3.1+u*1.7)
    w = .5+.5*math.sin(2*math.pi*p)                                              # 1 on a ridge, 0 in a valley
    valley = smooth(.55, .15, w)
    crest = smooth(.88, .97, w)
    sh = smooth(.1, .9, 1-v)
    lit = .5-.5*max(-1.0, min(1.0, u))                                           # -x is the lit side
    cool = max(valley*.72*(.55+.45*(1-v)), smooth(.22, .0, v)*.50)
    warm = (1-valley)*.50*smooth(.1, .5, v)*(.6+.4*lit)
    sweep = band(((u*1.1+v*1.8)*.8) % 1.0, .5, .07)                              # wind streaks across the drape
    light = max(crest*.62*smooth(.2, .7, v)*(.5+.5*lit), sweep*.30*smooth(.2, .6, v), band(v, .035, .02)*.5)
    return combine(form(P, i, 'cloth'), (cool*(.7+.3*sh), warm, light))


def kilt_paint(ob, P, i):
    q = P.p[i]
    th = math.atan2(q.y-P.c.y, q.x-P.c.x)
    v = P.v(i)
    f = (th/(2*math.pi)*14) % 1.0                                                # fourteen flat pleats
    plane = smooth(.46, .54, f)                                                  # second half of each pleat turns from the light
    fold = band(f, .0 if f < .5 else 1.0, .07)
    cool = max(plane*.62*(.6+.4*smooth(.0, 1., 1-v)), smooth(.9, 1.0, v)*.60)    # waistband shadow
    warm = (1-plane)*.40
    stripe = band(v, .42, .05)                                                   # one tartan-style cross band
    light = max(fold*.40, stripe*.55)
    return combine(form(P, i, 'cloth'), (max(cool, stripe*.0), max(warm, stripe*.45), light))


def trouser_paint(ob, P, i):
    q = P.p[i]
    side = -1.0 if q.x < 0 else 1.0
    if not hasattr(P, 'cx'):
        P.cx = {1.0: 0.0, -1.0: 0.0}
        for sd in (1.0, -1.0):
            xs = [c.x for c in P.p if c.x*sd > 0]
            P.cx[sd] = sum(xs)/len(xs) if xs else sd*.2
    th = math.atan2(q.y, q.x-P.cx[side])
    v = P.v(i)
    f = (th/(2*math.pi)*5) % 1.0
    plane = smooth(.45, .55, f)
    cool = max(plane*.58, smooth(.14, .0, v)*.45)                                # shaded folds, a cuff
    warm = (1-plane)*.38*smooth(.1, .5, v)
    light = max(band(f, .25, .08)*.34, band(v, .52, .035)*.40)                   # lit fold crest, the knee break
    return combine(form(P, i, 'cloth'), (cool, warm, light))


def leather_paint(ob, P, i):
    v = P.v(i)
    f = form(P, i, 'leather')
    if ob.name.startswith('Pteruges'):
        return combine(f, (smooth(.35, .0, v)*.55, smooth(.45, .9, v)*.35, band(v, .96, .03)*.50))   # tips cool, root lit, edge-lined
    if ob.name.startswith('Sandal'):
        return combine(f, (smooth(.25, .0, v)*.55, smooth(.4, .9, v)*.30, band(v, .55, .04)*.40))
    return combine(f, (smooth(.4, .0, v)*.40, smooth(.5, .95, v)*.30, band(v, .93, .035)*.45))


# ---------------------------------------------------------------- bronze and armour
def metal_paint(ob, P, i, rig):
    n = ob.name
    f = form(P, i, 'metal')
    u, v = P.u(i), P.v(i)
    lit = smooth(.0, .6, P.n[i].dot(KEY))
    if n == 'Helmet':
        front = smooth(-.1, .5, -P.n[i].y)
        return combine(f, (max(smooth(.18, .0, v)*.55, smooth(.8, 1.0, abs(u))*(1-smooth(.5, .7, v))*.45),    # neck guard, cheek plates
                           smooth(.5, .9, v)*.25,
                           max(band(v, .40, .04)*front*.62,                     # the brow
                               pulse(u, 0, .09)*smooth(.55, .8, v)*.70)))        # the comb
    if n.startswith('Cuirass'):
        # sculpted gilded plates: a lit sternum ridge, cool seams under the pec plates and the lower rim,
        # a warm gold glaze on the lit side and one broad sweep of glint across the chest
        sweep = band(((P.p[i].x*.9-P.p[i].z*.7)*1.3) % 1.0, .5, .10)
        return combine(f, (max(band(v, .06, .07)*.70, band(abs(u), .06, .05)*(smooth(.2, .5, v))*.35, smooth(.30, .0, v)*.30),
                           lit*.55*(1-.4*smooth(.5, .0, u)),
                           max(pulse(u, 0, .06)*smooth(.15, .5, v)*.65, band(v, .94, .035)*.55*lit, sweep*.45*lit)))
    if n.startswith('Pauldron'):
        # dome plus rim: cool underside and lower lip, a lit crown, one soft lame line (the form term draws the rest)
        return combine(f, (max(band(v, .05, .08)*.70, smooth(.35, .0, v)*.35), smooth(.5, .95, v)*.35,
                           max(band(v, .17, .035)*.55*lit, band(v, .52, .03)*.35*lit)))
    if n.startswith('Bracer') or n.startswith('Greave'):
        base = 'forearm' if n.startswith('Bracer') else 'shin'
        side = n[-1]
        l = next((l for l in rig['limbs'] if l['name'] == base and l['side'] == side), None)
        if not l: return f
        r0 = P.p[i]-l['a']
        t = r0.dot(l['ax'])/l['L']
        r = r0-l['ax']*(t*l['L'])
        ang = math.atan2(r.dot(l['lat']), r.dot(l['front'])) if r.length > 1e-5 else 0.0
        end = max(smooth(.12, .0, t), smooth(.88, 1.0, t))
        cool = max(end*.55, smooth(.8, 1.4, abs(ang))*.50)                       # flared ends, shaded flanks
        light = max(band(t, .17, .035)*.50, band(t, .83, .035)*.50,              # rivet bands
                    pulse(ang, 0, .22)*smooth(.12, .3, t)*.70)                   # the crest down the front
        warm = smooth(.5, 1.0, 1-abs(ang)/math.pi)*.30
        return combine(f, (cool, warm, light))
    if n == 'Belt':
        return combine(f, (band(v, .08, .09)*.60, band(v, .5, .12)*.30, band(v, .90, .05)*.70))
    if n == 'KiltHem':
        k = (math.atan2(P.p[i].y-P.c.y, P.p[i].x-P.c.x)/(2*math.pi)*20) % 1.0   # twenty blocks of trim
        return combine(f, (smooth(.5, .56, k)*.55, .0, (1-smooth(.5, .56, k))*.55*lit))
    if n.startswith('SpearBronze'):
        g = (v*3.0) % 1.0
        return combine(f, (smooth(.1, .0, g)*.55, .0, band(g, .22, .05)*.60))
    return f


def scale_paint(ob, P, i):
    """One armoured mass: a value gradient down the chest, a few broad painted sweeps, scale rims as restrained dry brush."""
    f = form(P, i, 'metal')
    q = P.p[i]
    v = P.v(i)
    lit = smooth(.0, .6, P.n[i].dot(KEY))
    sweep = band(((q.x*.9-q.z*.7)*1.6) % 1.0, .5, .09)
    return combine((f[0], f[1], min(f[2], .45)),
                   (smooth(.35, .0, v)*.45, smooth(.55, .95, v)*.40, sweep*.38*lit))


def blade_paint(P, i):
    """Two bevel planes meeting on a lit fuller line."""
    u, v = P.u(i), P.v(i)
    f = form(P, i, 'metal')
    return combine(f, (smooth(.0, .8, u)*.50*smooth(.05, .3, v), .0, max(pulse(u, 0, .07)*.70, band(abs(u), .85, .05)*.60)))


def crest_paint(P, i):
    f = form(P, i, 'cloth')
    u, v = P.u(i), P.v(i)
    return combine(f, (smooth(.5, .0, v)*.45, smooth(.5, 1.0, v)*.40, pulse(u, 0, .12)*.45))


# ---------------------------------------------------------------- driver
PAINTED = ('skin', 'bronze', 'scale', 'cloth_red', 'cloth_plum', 'trousers', 'leather', 'iron', 'crest')


def paint_for(material, ob, P, i, rig, marks):
    if material == 'skin': return skin_paint(ob, P, i, rig, marks)
    if material == 'cloth_red': return cloak_paint(ob, P, i)
    if material == 'cloth_plum': return kilt_paint(ob, P, i)
    if material == 'trousers': return trouser_paint(ob, P, i)
    if material == 'leather': return leather_paint(ob, P, i)
    if material == 'bronze': return metal_paint(ob, P, i, rig)
    if material == 'scale': return scale_paint(ob, P, i)
    if material == 'iron': return blade_paint(P, i)
    return crest_paint(P, i)


def apply_paint():
    rig = read_rig()
    marks = SkinMarks(rig)
    count = 0
    for ob in bpy.data.objects:
        if ob.type != 'MESH' or not ob.data.materials: continue
        material = ob.data.materials[0].name
        if material not in PAINTED: continue
        me = ob.data
        active = me.color_attributes.active_color
        prior = me.color_attributes.get('Paint')
        if prior: me.color_attributes.remove(prior)
        P = Piece(ob)                     # measured before the Paint layer exists, so AO comes from COLOR_0
        paint = me.color_attributes.new('Paint', 'FLOAT_COLOR', 'POINT')
        for v in me.vertices:
            cool, warm, light = paint_for(material, ob, P, v.index, rig, marks)
            paint.data[v.index].color = (clamp(cool), clamp(warm), clamp(light), 1)
        if active: me.color_attributes.active_color = active
        count += len(me.vertices)
    print('PAINT_MASKS', count, 'vertices; COLOR_0 preserved, COLOR_1 authored masks')
