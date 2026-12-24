"""Photographs the products. python shots.py <all or name,name> <folder> [draft|old]   Files are called <product>-<colour>.png"""
import sys, os; from goods import *
# Each colour is shot on the backdrop that makes it stand out.
PAPER = dict(Cobalt='#ffc93a', Tomato='#ffb9c6', Butter='#2a4be0', Chalk='#ee4a30', Oak='#a9c4ff', Clear='#ff8d76')
def bounds():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in bpy.context.scene.objects:
        if o.type in ('MESH', 'CURVE') and o.name != 'cord': e = o.evaluated_get(dg); m = e.to_mesh(); P += [e.matrix_world @ q.co for q in list(m.vertices)[::3]]; e.to_mesh_clear()
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])
def shoot(name, c, path, mode):
    f, _, (turn, up, room) = GOODS[name]; reset(); w, h = 1000, 1250; old = mode == 'old'; f(c, cord=.6) if name == 'pendant' else f(c)
    lo, hi = bounds(); mid = (lo + hi) / 2; size = hi - lo; a, b = math.radians(turn), math.radians(up); d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    wide = abs(math.cos(a)) * size.x + abs(math.sin(a)) * size.y; tall = size.z * math.cos(b) + (size.y * abs(math.cos(a)) + size.x * abs(math.sin(a))) * abs(math.sin(b)); lens = 85; frame = max(wide / .80, tall / 1.0) * room / .86; dist = frame * lens / 36 * (w / h if 0 else 1) + size.length / 4
    wall = name in ('mirror', 'clock', 'pendant'); s = size.length; back = hi.y + (s * .10 if name in ('mirror', 'clock') else s * .75)
    if name == 'pendant': tube([(0, 0, 2.2), (0, 0, 60)], .035, matte('Ink'))
    col = '#d9d6d0' if old else PAPER[c]
    if wall: box((0, back + .5, 0), (400, 1, 400), mat('wall', col, .8), 0)
    else: sweep(col, y=back + s * .9, z=lo.z, rough=.7, r=s * .7, wide=s * 40, front=-s * 30)
    k = s * s
    if name == 'mirror': [box((x, -60, z), (w_, .1, 90), mat('card', q, .9, emit=.9), 0, (0, 14, 0)) for x, z, w_, q in ((-30, 0, 46, '#bcd3ff'), (16, 0, 46, '#eef4ff'))]
    if old: ambient('#fff3da', .55); area(mid + Vector((s * .2, -s * 2.4, s * .6)), mid, s * .25, 34 * k, '#ffedcf')
    else:
        ambient('#ffffff', .42); area(mid + Vector((-s * 1.6, -s * 1.5, s * 2.1)), mid, s * .55, 62 * k, '#fff6ea'); area(mid + Vector((s * 2.2, -s * 1.2, s * .8)), mid, s * 2.2, 26 * k, '#eef2ff'); area(mid + Vector((s * .9, s * .55, s * 1.9)), mid, s * .8, 20 * k)
    camera(mid + d * dist, mid - Vector((0, 0, size.z * .02)), lens); sc = bpy.context.scene; sc.camera.data.sensor_fit = 'VERTICAL'; sc.camera.data.sensor_height = 36; sc.camera.data.clip_end = 5000
    z = .3 if mode == 'draft' else .6 if old else 1; render(path, int(w * z), int((w if old else h) * z), {'draft': 14, 'old': 18}.get(mode, 44))
if __name__ == '__main__':
    names, out, mode = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else ''
    os.makedirs(out, exist_ok=True)
    for n in GOODS if names == 'all' else names.split(','):
        for c in GOODS[n][1].split()[:1 if mode == 'old' else None]:
            p = f'{out}/{n}-{c.lower()}.png'
            if not os.path.exists(p): shoot(n, c, p, mode)
