# Blender: Workbench contact sheet tiles of every Goliath clip and drawing (no Cycles, small frames).
# blender --background --threads 1 --factory-startup --python scripts/blender/goliath_contact.py -- IN.glb OUTDIR [TAG] [--face]
# Writes OUTDIR/TAG_<clip>_d<drawing>_<view>.png (front + 3/4 for drawing 0, front for 1 and 2); with --face, rest-pose head close-ups.
# --persp: also a 75-degree lens close-up from in front of the clip (the NYC shot), tile <view> = 'lens'.
# --shot yaw,pitch,bank,fov[,frac]: also a lens view orbiting the figure like the page's camera (radians,
#   degrees for fov), tile view 'shot'; --phone: also a 90 px tall flat silhouette of that shot ('phone').
# HandOpen_R (if the file has it) is shown instead of Hand_R in fall_reach only, as the site does.
# --sil: flat black silhouettes on white (reads the pose's shape alone); --clips a,b: only those clips.
# --allq: the 3/4 view ('q') for every drawing, not just drawing 0.
import bpy, sys, math, os
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
src, outdir = argv[0], argv[1]
tag = argv[2] if len(argv) > 2 and not argv[2].startswith('--') else 'x'
face = '--face' in argv
sil = '--sil' in argv
persp = '--persp' in argv
shot = [float(x) for x in argv[argv.index('--shot') + 1].split(',')] if '--shot' in argv else None
phone = '--phone' in argv
focus = argv[argv.index('--focus') + 1].split(',') if '--focus' in argv else None   # bone,size: --shot centred on a bone
headshot = '--head' in argv   # also an ortho close-up of the head from the front for drawing 0 ('head')
only = argv[argv.index('--clips') + 1].split(',') if '--clips' in argv else None
allq = '--allq' in argv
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
if sil:
    sh.light = 'FLAT'; sh.color_type = 'SINGLE'; sh.single_color = (0.03, 0.03, 0.05); sh.show_object_outline = False
sh.show_cavity = False; sh.show_specular_highlight = False
sc.display.render_aa = '8'
sc.render.film_transparent = False
sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.92, 0.9, 0.86) if sil else (0.55, 0.52, 0.7)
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

def shoot_lens(path, fov=75, frac=0.62):
    # perspective from the front (-Y), close enough that the figure fills ~frac of the frame height
    lo, hi = bounds(); c = (lo + hi) / 2
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(fov)
    h = max(hi.z - lo.z, hi.x - lo.x)
    dist = (h / frac) / (2 * math.tan(math.radians(fov) / 2))
    cam.location = Vector((c.x, c.y - dist, c.z))
    cam.rotation_euler = Vector((0, 1, 0)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = (300, 300)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    cam.data.type = 'ORTHO'

def shoot_orbit(path, yaw, pitch, bank, fov, frac=0.55, res=(300, 300), flat=False):
    # the page's framing, roughly: orbit yaw about Z and pitch about the horizontal, roll by bank
    lo, hi = bounds(); c = (lo + hi) / 2
    if focus and not flat:
        pb = arm.pose.bones[focus[0]]; c = arm.matrix_world @ ((pb.head + pb.tail) / 2)
        lo, hi = c - Vector((0.5, 0.5, 0.5)) * float(focus[1]), c + Vector((0.5, 0.5, 0.5)) * float(focus[1])
    d = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(pitch, 3, 'X') @ Vector((0, -1, 0))
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(fov)
    h = max(hi.z - lo.z, hi.x - lo.x)
    cam.location = c + d * ((h / frac) / (2 * math.tan(math.radians(fov) / 2)))
    q = (-d).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), bank)
    cam.rotation_euler = q.to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res
    keep = (sh.light, sh.color_type, sh.show_object_outline, sc.world.color[:])
    if flat:
        sh.light = 'FLAT'; sh.color_type = 'SINGLE'; sh.single_color = (0.03, 0.03, 0.05); sh.show_object_outline = False; sc.world.color = (0.92, 0.9, 0.86)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    sh.light, sh.color_type, sh.show_object_outline = keep[:3]; sc.world.color = keep[3]
    cam.data.type = 'ORTHO'

def shoot(path, yaw, res=(220, 300), center=None, scale=None):
    lo, hi = bounds()
    c = center if center is not None else (lo + hi) / 2
    d = Matrix.Rotation(math.radians(yaw), 3, 'Z') @ Vector((0, -1, 0))
    cam.location = c + d * 20
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()   # camera's own up is its local Y
    cam.data.ortho_scale = scale or max((hi - lo).length * 0.82, 1)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

if 'HandOpen_R' in bpy.data.objects: bpy.data.objects['HandOpen_R'].hide_render = True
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
    names = [c for c in CLIPS + sorted(a.name for a in bpy.data.actions if a.name not in CLIPS) if c in bpy.data.actions]
    for clip in (only or names):
        arm.animation_data.action = bpy.data.actions[clip]
        if 'HandOpen_R' in bpy.data.objects:
            bpy.data.objects['HandOpen_R'].hide_render = clip != 'fall_reach'
            bpy.data.objects['Hand_R'].hide_render = clip == 'fall_reach'
        for d in range(3):
            sc.frame_set(d * 3)
            shoot(f'{outdir}/{tag}_{clip}_d{d}_front.png', 0)
            if headshot and d == 0:
                hb = arm.pose.bones['head']; hc = arm.matrix_world @ ((hb.head + hb.tail) / 2)
                shoot(f'{outdir}/{tag}_{clip}_d{d}_head.png', 0, (300, 300), center=hc, scale=1.5)
            if shot:
                shoot_orbit(f'{outdir}/{tag}_{clip}_d{d}_shot.png', *shot)
                if phone and d == 0: shoot_orbit(f'{outdir}/{tag}_{clip}_d{d}_phone.png', *shot[:4], frac=0.45, res=(66, 90), flat=True)
            if persp:
                shoot_lens(f'{outdir}/{tag}_{clip}_d{d}_lens.png')
                if d == 0: shoot_lens(f'{outdir}/{tag}_{clip}_d{d}_close.png', frac=1.25)
            if d == 0 or allq:
                shoot(f'{outdir}/{tag}_{clip}_d{d}_q.png', 40)
            if d == 0:
                shoot(f'{outdir}/{tag}_{clip}_d{d}_side.png', 90)
print('CONTACT_DONE')
