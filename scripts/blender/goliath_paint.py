"""Authored pigment/brush masks for Goliath, carried by the mesh instead of a screen filter.
COLOR_0 keeps the rig's AO/tint/lining contract. COLOR_1 stores three paint masks:
  r: cool underpainting, g: warm broken glaze, b: a dry-brush highlight/edge.
The real-time material chooses the inks and lights these strokes; no texture downloads.
Call apply_paint() in the REST pose before export, with export_all_vertex_colors=True.
"""
import bpy, math


def clamp(x): return max(0.0, min(1.0, x))
def smooth(a, b, x):
    t = clamp((x-a)/(b-a))
    return t*t*(3-2*t)


def stroke(x, z, points, width):
    """A tapered brush mark, with a broken edge rather than a perfect plastic capsule."""
    best = 0.0
    for a, b in zip(points, points[1:]):
        dx, dz = b[0]-a[0], b[1]-a[1]
        t = clamp(((x-a[0])*dx+(z-a[1])*dz)/max(1e-9,dx*dx+dz*dz))
        d = math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
        belly = .28+.72*math.sin(math.pi*(.08+.84*t))
        tooth = .9+.1*math.sin(x*193+z*137)*math.sin(z*241-x*87)
        best = max(best, 1-smooth(width*.45*belly*tooth,width*belly*tooth,d))
    return best


# Individual marks are drawn in the character's rest-space X/Z, in metres.
# They describe facial planes and muscles, not noise pasted over the whole body.
SKIN_MARKS = [
    ('warm', [(-.16,3.18),(-.12,3.155),(-.055,3.125)], .043, .70),
    ('warm', [(.16,3.18),(.12,3.155),(.058,3.13)], .035, .48),
    ('light',[(.003,3.255),(.008,3.20),(.018,3.17)], .013, .68),
    ('cool', [(-.19,3.285),(-.185,3.22),(-.15,3.165)], .034, .58),
    ('cool', [(.19,3.285),(.185,3.22),(.15,3.165)], .034, .58),
    ('warm', [(-.055,3.105),(.008,3.095),(.048,3.10)], .011, .50),
    ('cool', [(-.1,3.04),(0,3.005),(.10,3.04)], .028, .62),
    ('warm', [(-.58,2.75),(-.86,2.62),(-1.15,2.38)], .072, .48),
    ('warm', [(.59,2.75),(.86,2.60),(1.15,2.38)], .060, .38),
    ('light',[(-.82,2.54),(-1.03,2.34)], .021, .43),
    ('light',[(.82,2.54),(1.03,2.34)], .023, .34),
    ('cool', [(-1.40,2.14),(-1.49,2.11),(-1.57,2.10)], .035, .56),
    ('cool', [(1.40,2.14),(1.49,2.11),(1.57,2.10)], .030, .48),
]


def apply_paint():
    count = 0
    for ob in bpy.data.objects:
        if ob.type != 'MESH' or not ob.data.materials: continue
        material = ob.data.materials[0].name
        if material not in ('skin','bronze','scale','cloth_red','cloth_plum','trousers','leather'): continue
        me = ob.data
        active = me.color_attributes.active_color
        prior = me.color_attributes.get('Paint')
        if prior: me.color_attributes.remove(prior)
        paint = me.color_attributes.new('Paint','FLOAT_COLOR','POINT')
        for v in me.vertices:
            p = ob.matrix_world @ v.co
            x,y,z = p.x,p.y,p.z
            cool=warm=light=0.0
            if material == 'skin' and ob.name == 'Body':
                front = 1-smooth(-.13,.12,y)
                for ink,points,width,strength in SKIN_MARKS:
                    mark = stroke(x,z,points,width)*strength*front
                    if ink=='cool': cool=max(cool,mark)
                    elif ink=='warm': warm=max(warm,mark)
                    else: light=max(light,mark)
            elif material in ('cloth_red','cloth_plum','trousers'):
                # Long broken glazes fan with the garment. Their irregularity is low-frequency,
                # following the sculpted folds rather than turning cloth into television static.
                f = x*(13 if material=='cloth_red' else 21)+math.sin(z*2.1)*.6
                ridge=(.5+.5*math.sin(f+z*.8))**5
                valley=(.5+.5*math.sin(f+z*.8+math.pi))**6
                broken=.6+.4*smooth(-.7,.7,math.sin(z*19+x*7))
                cool=valley*.40;warm=ridge*.26*broken;light=ridge*.18*broken
            elif material in ('bronze','scale'):
                # Directional hammered strokes, subordinate to the big lit plane.
                f=math.sin(x*47+z*23+y*19)
                cool=(.5+.5*f)**9*.22
                warm=(.5+.5*math.sin(x*19-z*7+y*13))**4*.15
                light=(.5+.5*math.sin(x*73+z*31))**18*.10
            elif material=='leather':
                cool=(.5+.5*math.sin(z*22+x*7))**5*.18
            paint.data[v.index].color=(clamp(cool),clamp(warm),clamp(light),1)
        if active: me.color_attributes.active_color=active
        count += len(me.vertices)
    print('PAINT_MASKS', count, 'vertices; COLOR_0 preserved, COLOR_1 authored masks')
