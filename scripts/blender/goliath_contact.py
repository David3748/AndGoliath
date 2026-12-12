# Blender: Workbench contact sheet tiles of every Goliath clip and drawing (no Cycles, small frames).
# blender --background --threads 1 --factory-startup --python scripts/blender/goliath_contact.py -- IN.glb OUTDIR [TAG] [--face]
# Writes OUTDIR/TAG_<clip>_d<drawing>_<view>.png (front + 3/4 for drawing 0, front for 1 and 2); with --face, rest-pose head close-ups.
import bpy, sys, math, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
src, outdir = argv[0], argv[1]
tag = argv[2] if len(argv) > 2 and not argv[2].startswith('--') else 'x'
face = '--face' in argv
os.makedirs(outdir, exist_ok=True)
CLIPS = ['stand', 'hit', 'tip', 'fall_a', 'fall_b', 'fall_c', 'landed']

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for t in arm.animation_data.nla_tracks: t.mute = True
for m in bpy.data.materials:
    bsdf = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf: m.diffuse_color = tuple(bsdf.inputs['Base Color'].default_value)
    if m.name == 'ink': m.diffuse_color = (0, 0, 0, 1)

sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'
sh.show_object_outline = True; sh.object_outline_color = (0.02, 0.02, 0.05)
sh.show_cavity = False; sh.show_specular_highlight = False
sc.display.render_aa = '8'
sc.render.film_transparent = False
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.55, 0.52, 0.7)
sh.background_type = 'WORLD'
sc.render.image_settings.file_format = 'PNG'

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'

def bounds():
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.name.startswith('Spear'): continue
        e = o.evaluated_get(dg)
        for c in e.bound_box:
            w = e.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return lo, hi

def shoot(path, yaw, res=(220, 300), center=None, scale=None):
    lo, hi = bounds()
    c = center if center is not None else (lo + hi) / 2
    d = Matrix.Rotation(math.radians(yaw), 3, 'Z') @ Vector((0, -1, 0))
    cam.location = c + d * 20
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Z').to_euler()
    cam.data.ortho_scale = scale or max((hi - lo).length * 0.82, 1)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

if face:
    arm.data.pose_position = 'REST'
    for o in bpy.data.objects:
        if o.name in ('Helmet', 'Crest'): o.hide_render = True
    hb = arm.data.bones['head']
    c = arm.matrix_world @ ((hb.head_local + hb.tail_local) / 2)
    for yaw in (0, 35, 90):
        shoot(f'{outdir}/{tag}_face_{yaw}.png', yaw, (420, 420), center=c, scale=0.9)
    shoot(f'{outdir}/{tag}_rest_0.png', 0, (300, 420))
    shoot(f'{outdir}/{tag}_rest_180.png', 180, (300, 420))
    shoot(f'{outdir}/{tag}_rest_90.png', 90, (300, 420))
else:
    arm.data.pose_position = 'POSE'
    for clip in CLIPS:
        arm.animation_data.action = bpy.data.actions[clip]
        for d in range(3):
            sc.frame_set(d * 3)
            shoot(f'{outdir}/{tag}_{clip}_d{d}_front.png', 0)
            if d == 0:
                shoot(f'{outdir}/{tag}_{clip}_d{d}_q.png', 40)
                shoot(f'{outdir}/{tag}_{clip}_d{d}_side.png', 90)
print('CONTACT_DONE')
