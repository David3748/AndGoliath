"""Graphic forms in armature rest space (metres, Z up). Built before the proportion pass."""
from math import cos, sin, pi

import bpy
from mathutils import Quaternion, Vector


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


def expression_shapes(ink, whites):
    # A low, raked lid with a short hook at the temple. The inner corner stays
    # tucked into the nose, even in the widest drawing of the double take.
    socket = [(.039,-.012), (.087,-.026), (.129,-.017), (.171,.027),
              (.134,.031), (.090,.019), (.055,.003)]
    light = [(.054,-.010), (.089,-.017), (.125,-.007), (.148,.016),
             (.113,.014), (.075,.003)]
    for side in (-1, 1):
        for surface, outline, depth in ((ink, socket, 0), (whites, light, .005)):
            contour = [(side*x, -.302 + .24*(x-.10) - depth, 3.259+z) for x,z in outline]
            surface.patch(contour if side>0 else contour[::-1], 'eyes')


def key_lids(acting):
    # Keep the original dark mouth and broad, knitted brow. Only the first
    # shock and the recognition get much daylight between the lids.
    for act in bpy.data.actions:
        for f in acting.FRAMES:
            eye = acting.get(act, 'eyes', 'scale', 3, f)
            height = min(1.34, max(.12, eye.y**.55 * .66))
            acting.put(act, 'eyes', 'scale', 3, f, (1, height, 1))
            jaw = acting.get(act, 'mouth', 'scale', 3, f)
            opening = min(2.05, max(.32, jaw.y**.69 * .72))
            acting.put(act, 'mouth', 'scale', 3, f, (min(1.23, jaw.x), opening, 1))
            acting.put(act, 'mouth', 'location', 3, f, (0, -.012*opening, .006))
            for side in ('L','R'):
                bone = 'brow_'+side
                lift = acting.get(act, bone, 'location', 3, f)
                lift.y = min(.012, lift.y) - .009
                acting.put(act, bone, 'location', 3, f, lift)
                rotation = acting.get(act, bone, 'rotation_quaternion', 4, f)
                acting.put(act, bone, 'rotation_quaternion', 4, f, rotation.slerp(Quaternion(), .69))


def cuirass(plate):
    # The scale coat shows all the way up to the collar. Two narrow overlapping
    # lames wrap the ribs, rolling back into the mail at each end. Their curved
    # hems, bevels and dark returns follow the same line across the pectorals.
    for base, width, tone in ((2.36,.119,.69), (2.45,.146,.93)):
        rows = []
        for v, lip, tint in [(0,-.012,.27),(.09,.014,.76),(.21,.02,1),
                             (.31,.006,.58),(.86,.004,.9),(1,-.01,.36)]:
            row = []
            for i in range(-18,19):
                t = i/18
                x = .82*sin(t*1.32)
                curve = .143*sin(abs(t)*pi*.82)**1.5
                z = base+curve+v*width*(1-.38*t*t)
                depth = .556+.025*sin(abs(t)*pi)-.208*t**6
                y = -depth-lip + max(0,z-2.645)*.69
                row.append(plate.point((x,y,z),'chest',tone*tint))
            rows.append(row)
        plate.strip(rows)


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
    plate = Surface('Cuirass','bronze')
    expression_shapes(ink, whites)
    cuirass(plate)
    for patch in (ink, whites, plate):
        patch.finish(arm)
    for side in ('L','R'):
        shoulder(arm,side)
    plume(arm)
