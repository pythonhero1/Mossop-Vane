"""The room on the home page, photographed twice from the same spot: by day, and at night with the lamps on. python room.py <folder> [draft]"""
import sys, os; from goods import *
def group(f, loc, turn=0, s=1., **k):
    had = set(bpy.context.scene.objects); f(**k); e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in set(bpy.context.scene.objects) - had - {e}:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, math.radians(turn)); e.scale = (s,) * 3; return e
def room(night):
    reset(); wall = mat('wall', '#fcc42a', .82); W = 9.0  # the back wall is at y = 9
    # back wall with a window on the left, a side wall, floorboards and a skirting board
    x0, x1, z0, z1 = -20.5, -10.5, 6.5, 17.5
    X, Z = (-60, x0, x1, 60), (-1, z0, z1, 60); d = bpy.data.meshes.new('wall'); d.from_pydata([(x, W, z) for z in Z for x in X], [], [(j * 4 + i, j * 4 + i + 1, j * 4 + i + 5, j * 4 + i + 4) for j in range(3) for i in range(3) if (i, j) != (1, 1)]); o = bpy.data.objects.new('wall', d); bpy.context.collection.objects.link(o); d.materials.append(wall)
    box((x0 - .02, W + 1, 12), (.04, 2, 11), wall, 0); box((x1 + .02, W + 1, 12), (.04, 2, 11), wall, 0); box((-15.5, W + 1, z1 + .02), (10, 2, .04), wall, 0)
    for i in range(46): box((-36 + i * 1.6, -8, -.1), (1.57, 40, .2), mat('board', ('#e9b99a', '#e3ae8d', '#eec4a8')[i * 7 % 3], .42, coat=.25, bump=(7, .15)), .02)
    box((0, W - .1, .7), (90, .3, 1.4), paint('Butter'), .06)
    fr = paint('Chalk'); [box((x, W + .3, (z0 + z1) / 2), (w, .74, z1 - z0 + .8), fr, .06) for x, w in ((x0, .5), (x1, .5), ((x0 + x1) / 2, .3))]; [box(((x0 + x1) / 2, W + .3, z), (x1 - x0 + .5, .8, w), fr, .06) for z, w in ((z0, .5), (z1, .5), (13.2, .3))]; box(((x0 + x1) / 2, W - .7, z0 - .1), (x1 - x0 + 2, 2.2, .4), fr, .1)
    # a tomato arch painted on the wall, behind the mirror
    n = 60; R = 5.4; cx = 11.2; q = [(cx - R, 0)] + [(cx - R * math.cos(a), 14 + R * math.sin(a)) for a in np.linspace(0, math.pi, n)] + [(cx + R, 0)]; raw('arch', [(x, W - .02, z) for x, z in q], [tuple(range(len(q)))], mat('arch', '#f08aa0', .8))
    group(rug, (1.5, -2.2, 0), c='Tomato', R=10.5); group(chair, (-3.6, 1.2, .1), 24, 1.08, c='Cobalt'); group(cushion, (-3.3, 1.0, 4.1), 24, .74, c='Tomato')
    group(table, (4.6, -1.6, .2), 0, 1.12, c='Butter'); group(halden, (4.95, -1.4, 4.2), 0, 1.0, c='Tomato', on=night); group(mug, (3.75, -2.9, 4.2), 40, .8, c='Chalk')
    box((11.2, 6.6, 3.0), (11.6, 3.4, 5.2), mat('cabinet', HEX['Cobalt'], .32, coat=.6), .12); [box((8.35 + i * 5.7, 4.86, 3.0), (5.3, .14, 4.5), mat('door', '#2747dd', .32, coat=.6), .07) for i in (0, 1)]; [ball((x, 4.7, 3.4), .2, steel()) for x in (10.4, 11.95)]; [cyl((x, y, .2), .22, .9, oak()) for x in (6.2, 16.2) for y in (5.6, 7.8)]
    group(mirror, (11.2, 8.5, 7.3), 0, .98, c='Tomato'); group(vase, (15.0, 6.5, 5.6), 0, 1.05, c='Chalk'); group(pip, (8.5, 5.9, 5.6), 0, .92, c='Tomato', on=night); group(bobble, (13.0, 5.9, 5.6), 20, .8, c='Butter')
    r = np.random.RandomState(4)
    for i in range(9): a = i * .7; x, y = 15.0 + .3 * math.cos(a), 6.5 + .3 * math.sin(a); tx, ty, h = 15.0 + 1.5 * math.cos(a), 6.5 + .8 * math.sin(a), 10.6 + r.uniform(-.6, 1.5); tube([(x, y, 7.6), ((x + tx) / 2, (y + ty) / 2, 9.7), (tx, ty, h)], .045, mat('stem', '#2b7a4b', .5)); ball((tx, ty, h), .52, mat('flower', ('#e23a22', '#ff9db0', '#1c3ccf')[i % 3], .6, sheen=.3), (1, 1, .82)); ball((tx, ty - .36, h + .12), .2, mat('eye', '#f7c232', .7))
    group(beam, (-10.0, 5.9, 0), 0, 1.16, c='Chalk', on=night); group(planter, (-15.4, 5.2, 0), 0, 1.75, c='Cobalt'); group(clock, (-1.2, 8.5, 12.4), 0, 1.15, c='Cobalt'); group(pendant, (4.9, -.6, 13.0), 0, 1.15, c='Cobalt', on=night, cord=30)
    group(throw, (18.6, 1.6, .1), -28, 1.0, c='Chalk'); group(tins, (0, 0, -50), c='Cobalt')
    camera((.6, -36, 9.2), (.6, 4, 9.2), 33, shift=(0, .055)); box((0, -70, 10), (200, .2, 90), mat('behind', '#1b2a80' if night else '#ffe3d6', .9, emit=.35 if night else .75), 0).visible_shadow = False; bpy.context.scene.camera.data.clip_end = 1000
    if night:
        ambient('#2c3bb4', .5); area((-14.5, 24, 17), (-6, -4, 3), 12, 5200, '#5a78ff'); area((6, -30, 24), (2, 0, 5), 18, 2600, '#5a6cf0')
        raw('sky', [(-60, 40, -10), (40, 40, -10), (40, 40, 60), (-60, 40, 60)], [(0, 1, 2, 3)], mat('sky', '#16226e', 1, emit=1.0)); ball((-21.5, 39, 25), 1.6, mat('moon', '#fff6d8', 1, emit=5))
    else:
        ambient('#f2f6ff', .5); sun((52, 0, 38 - 78), 3.7, '#fff0d2', 1.2); area((2, -34, 26), (2, 0, 4), 22, 6800, '#ffffff'); area((30, -14, 18), (4, 2, 6), 14, 2600, '#fff1e4')
        raw('sky', [(-90, 60, -10), (60, 60, -10), (60, 60, 90), (-90, 60, 90)], [(0, 1, 2, 3)], mat('sky', '#a9d2ff', 1, emit=1.5)); bpy.data.objects['sky'].visible_shadow = False
if __name__ == '__main__':
    out, draft = sys.argv[1], len(sys.argv) > 2; os.makedirs(out, exist_ok=True)
    for name in ('day', 'night'): room(name == 'night'); k = .3 if draft else 1; render(f'{out}/room-{name}.png', int(2400 * k), int(1500 * k), 20 if draft else 64)
