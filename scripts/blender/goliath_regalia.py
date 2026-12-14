"""Graphic forms in armature rest space (metres, Z up). Built before the proportion pass."""
from math import cos, sin, pi

import bpy
import bmesh
from mathutils import Vector


class Surface:
    """Batch rest-space patches that share an ink into one skinned primitive."""
    def __init__(self, name, material):
        self.name, self.material = name, material
        self.points, self.faces, self.bindings = [], [], []

    def point(self, co, bone, tint=1, ao=1):
        self.points.append(co)
        self.bindings.append((bone, tint, ao))
        return len(self.points) - 1

    def strip(self, rows, reverse=False):
        for a, b in zip(rows, rows[1:]):
            for i in range(len(a)-1):
                face = (a[i], a[i+1], b[i+1], b[i])
                self.faces.append(face[::-1] if reverse else face)

    def patch(self, outline, bone, tint=1):
        # Convex in the XZ plane, front faces -Y.
        ids = [self.point(p, bone, tint) for p in outline]
        center = self.point(sum(map(Vector, outline), Vector()) / len(ids), bone, tint)
        for a, b in zip(ids, ids[1:] + ids[:1]):
            self.faces.append((center, a, b))

    def finish(self, arm):
        old = bpy.data.objects.get(self.name)
        if old:
            source = old.data
            bpy.data.objects.remove(old, do_unlink=True)
            if not source.users: bpy.data.meshes.remove(source)
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        ob = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(ob)
        mesh.materials.append(bpy.data.materials[self.material])
        for i, (bone, _, _) in enumerate(self.bindings):
            group = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
            group.add([i], 1, 'REPLACE')
        # Allocate after all deform groups: adding layers invalidates RNA pointers.
        color = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for i, (_, tint, ao) in enumerate(self.bindings):
            color.data[i].color = (ao, tint, 0, 1)
        mesh.color_attributes.active_color = color
        ob.parent = arm
        ob.modifiers.new('Armature', 'ARMATURE').object = arm


def expression_shapes(ink, whites, mouth, red):
    # One bone opens both lids. Keep the pupils inside a dark, almond-shaped socket.
    for side in (-1, 1):
        cx, cz = side * .112, 3.253
        def lid(surface, w, h, front, offset=0, rise=0, slope=.008):
            outline = []
            for i in range(24):
                t = i*pi/12
                x = cx + w*cos(t) + offset
                z = cz + rise + h*sin(t)*(1-.18*abs(cos(t))) + slope*side*cos(t)
                outline.append((x, -.307 + .25*(abs(x)-.11) - front, z))
            surface.patch(outline, 'eyes')
        lid(ink, .079, .045, 0)
        lid(whites, .067, .032, .004, rise=-.002)
        lid(ink, .023, .027, .008, -.011*side, .001, 0)
        lid(whites, .007, .007, .012, -.011*side-.008, .012, 0)

    # Wedge of upper teeth and a sliver of tongue within the open jaw.
    def lip(surface, pts, depth):
        surface.patch([(x, -.378 - depth + abs(x)*.16, 3.053+z) for x, z in pts], 'mouth')
    lip(mouth, [(-.111,.012),(-.086,-.03),(-.033,-.042),(.055,-.038),(.097,-.025),
                (.111,.006),(.081,.032),(.015,.042),(-.065,.036)], 0)
    lip(whites, [(-.091,.017),(-.06,.009),(.056,.006),(.09,.012),(.07,.024),(-.056,.029)], .005)
    lip(red, [(-.066,-.026),(-.021,-.036),(.047,-.03),(.06,-.023),(.009,-.013),(-.034,-.015)], .006)


def key_lids(acting):
    # Scaling the pair horizontally pushed the eyes out through the helmet.
    # Open them vertically, and move the mouth down as it opens.
    for act in bpy.data.actions:
        for f in acting.FRAMES:
            for bone in ('eyes', 'mouth'):
                raw = acting.get(act, bone, 'scale', 3, f)
                if bone == 'eyes':
                    height = min(1.65, max(.12, raw.y**.78 * .57))
                    scale = (1, height, 1)
                else:
                    height = min(1.85, max(.16, raw.y**.82 * .43))
                    scale = (min(1.17, .7+.19*raw.x), height, 1)
                    acting.put(act, bone, 'location', 3, f, (0, -.026*height, 0))
                acting.put(act, bone, 'scale', 3, f, scale)


def cuirass(plate, red, ink):
    # Keep just the scale skirt. Cut only between whole rows, never across a scale.
    scales = bpy.data.objects['Scales']
    bm = bmesh.new()
    bm.from_mesh(scales.data)
    for v in bm.verts:
        v.tag = False
    remove = []
    for start in bm.verts:
        if start.tag: continue
        island = [start]
        start.tag = True
        for v in island:
            for edge in v.link_edges:
                other = edge.other_vert(v)
                if not other.tag:
                    other.tag = True
                    island.append(other)
        center = sum((scales.matrix_world @ v.co).z for v in island) / len(island)
        if center > 2.19: remove.extend(island)
    bmesh.ops.delete(bm, geom=remove, context='VERTS')
    bm.to_mesh(scales.data)
    bm.free()

    # Three swept lames, lower edge rolled over a dark return. The sternum ridge
    # and paired wing incisions follow the same break as the gilded rim.
    def front(x, z):
        return -.59 + .095*abs(x) + .23*max(0, abs(x)-.63) + .24*max(0, z-2.57)
    def sweep(x):
        return .177*abs(x) - .09*abs(x)**5
    for base, height, tint in [(2.08,.18,.65), (2.21,.19,.83), (2.35,.34,1)]:
        rows = []
        for v, depth, edge in [(0,0,.12),(.017,.036,.92),(.04,.042,1),(.055,.009,.5),(height-.025,.005,.9),(height,-.018,.35)]:
            row = []
            for i in range(-12,13):
                x = i/12 * (.795 - .09*max(0, (base+v-2.52)/.18))
                z = base + v + sweep(x)
                y = front(x,z) - depth + .13*max(0,abs(x)-.48)**2
                row.append(plate.point((x,y,z),'chest',tint*edge))
            rows.append(row)
        plate.strip(rows)
    for side in (-1, 1):
        for j in range(2):
            rows = []
            for k in range(2):
                row = []
                for u in (0,.18,.53,1):
                    x = side*(.19+u*.51)
                    z = 2.465+sweep(x)+j*.089+k*.046*(1-u*.97)
                    row.append(ink.point((x,front(x,z)-.023,z),'chest'))
                rows.append(row)
            ink.strip(rows, side<0)
    # Enamel lozenge in a fluted sun boss.
    rings = []
    for radius, depth, tint in [(.228,.034,.31),(.198,.085,1),(.172,.09,.84),(.141,.09,.18)]:
        ring = []
        for k in range(16):
            t = k*pi/8
            r = radius*(.82 if k%2 else 1)
            ring.append(plate.point((r*cos(t),-.59-depth,2.507+r*sin(t)),'chest',tint))
        rings.append(ring+ring[:1])
    plate.strip(rings)
    red.patch([(.147,-.686,2.507),(0,-.69,2.662),(-.147,-.686,2.507),(0,-.69,2.352)],'chest')
    plate.patch([(.065,-.7,2.507),(0,-.716,2.605),(-.065,-.7,2.507),(0,-.716,2.409)],'chest')


def shoulder(arm, side):
    # Overlapping bell-shaped rails wrap the deltoid. The inside is cut away
    # at the armpit so the shoulder can lift without a disc sticking through it.
    name = 'upper_arm_'+side
    bone = arm.data.bones[name]
    center = bone.head_local
    axis = (bone.tail_local-center).normalized()
    front = Vector((0,-1,0))
    out = front.cross(axis).normalized() * (1 if side=='L' else -1)
    front = axis.cross(out).normalized() * (1 if side=='L' else -1)
    cap = Surface('Pauldron_'+side, 'bronze')
    rows = []
    for along, radius, tone in [(-.34,.03,.64),(-.28,.26,1),(-.18,.383,.93),(-.03,.435,.8),
                                (.09,.448,.71),(.108,.465,1),(.14,.463,.97),(.157,.421,.2),
                                (.168,.405,.36),(.239,.401,.64),(.26,.42,1),(.285,.418,.96),(.30,.365,.21)]:
        row = []
        for j in range(-12,13):
            angle = 2.06*j/12
            pos = center + axis*(along-.13*(abs(j)/12)**3) + (out*cos(angle)+front*sin(angle))*radius
            row.append(cap.point(pos, name, tone))
        rows.append(row)
    cap.strip(rows, side=='R')
    cap.finish(arm)


def plume(arm):
    # A fan of cut, wind-combed blades with a raised spine on each blade.
    crest = Surface('Crest', 'crest')
    for i in range(13):
        t = i/12
        angle = -.97+2.22*t
        length = .62+.17*sin(pi*t)+.085*sin(i*2.5)
        rows = []
        for v, width in [(0,.075),(.26,.122),(.61,.137),(.86,.082),(1,.004)]:
            r = .34+length*v
            y = -.014 + r*sin(angle) + .51*v*v
            z = 3.332 + r*cos(angle) - .24*t*v**3
            x = -.24*v*v + .065*sin(7*t)*v
            row = []
            for dx, dy, tint in [(-1,0,.63),(-.37,-1,.83),(.63,-.85,1),(1,0,.83),(.37,1,.5),(-.68,.85,.38)]:
                co = (x+width*dx, y+width*dy*cos(angle), z-width*dy*sin(angle))
                row.append(crest.point(co,'helmet',tint*(.68+.32*v)))
            rows.append(row+row[:1])
        crest.strip(rows)
    crest.finish(arm)


def build(arm):
    ink = Surface('InkDetails','ink')
    whites = Surface('Eyes','eye_glow')
    red = Surface('Inlay','cloth_red')
    mouth = Surface('Mouth','mouth')
    plate = Surface('Cuirass','bronze')
    expression_shapes(ink, whites, mouth, red)
    cuirass(plate, red, ink)
    for patch in (ink, whites, red, mouth, plate):
        patch.finish(arm)
    for side in ('L','R'):
        shoulder(arm,side)
    plume(arm)
