# Blender: print what the glTF importer makes of goliath.glb (hierarchy, armature, bone heads, mesh bounds, actions).
# blender --background --threads 1 --factory-startup --python scripts/blender/inspect_goliath.py -- public/models/goliath.glb
import bpy, sys
argv = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
for o in bpy.data.objects:
    print('OBJ', o.name, o.type, 'parent=', o.parent.name if o.parent else None, 'loc', tuple(round(v, 3) for v in o.location), 'rotq', tuple(round(v, 3) for v in o.rotation_quaternion), 'mods', [m.type for m in o.modifiers], 'mat', [s.material.name for s in o.material_slots if s.material])
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for b in arm.data.bones:
    h = arm.matrix_world @ b.head_local; t = arm.matrix_world @ b.tail_local
    print('BONE', b.name, 'parent=', b.parent.name if b.parent else None, 'head', tuple(round(v, 3) for v in h), 'tail', tuple(round(v, 3) for v in t))
for o in bpy.data.objects:
    if o.type == 'MESH':
        import mathutils
        cs = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
        print('BOUNDS', o.name, len(o.data.vertices), [round(min(c[i] for c in cs), 3) for i in range(3)], [round(max(c[i] for c in cs), 3) for i in range(3)], 'colors', [a.name for a in o.data.color_attributes])
for a in bpy.data.actions:
    print('ACTION', a.name, tuple(a.frame_range), len(a.fcurves), set(k.interpolation for fc in a.fcurves for k in fc.keyframe_points))
print('fps', bpy.context.scene.render.fps)
