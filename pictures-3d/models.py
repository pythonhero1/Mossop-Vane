"""Saves products as 3D models for the shop: python models.py <folder>. Only the first colour of each; small enough to load on a phone."""
import sys, os; from goods import *
WANT = {'bolster-chair': ('chair', 'Cobalt'), 'halden-table-lamp': ('halden', 'Tomato'), 'whistle-kettle': ('kettle', 'Butter'), 'ripple-vase': ('vase', 'Cobalt'), 'stack-side-table': ('table', 'Butter')}
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for handle, (key, colour) in WANT.items():
    reset(); [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o.type in ('LIGHT', 'CAMERA')]; GOODS[key][0](colour)
    dg = bpy.context.evaluated_depsgraph_get(); n = sum(len(o.evaluated_get(dg).to_mesh().polygons) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE'))
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and n > 60000: m = o.modifiers.new('less', 'DECIMATE'); m.ratio = max(.12, 60000 / n)
        o.scale = [v * .1 for v in o.scale] if o.parent is None else o.scale; o.location = o.location * .1 if o.parent is None else o.location
    for m in bpy.data.materials:  # glTF has no procedural bumps
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b and 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = 0
        if b and max(abs(a - c) for a, c in zip(b.inputs['Base Color'].default_value[:3], rgb(HEX[colour])[:3])) < .02: m.name = 'Colour'  # the shop recolours this one
        if b: [m.node_tree.links.remove(l) for l in list(b.inputs['Normal'].links)]
    f = f'{out}/{handle}.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_draco_mesh_compression_enable=False); print(handle, n, os.path.getsize(f) // 1024, 'KB')
