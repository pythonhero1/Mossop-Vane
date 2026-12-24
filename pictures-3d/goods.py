"""Every product in the shop, modelled in decimetres (1 = 10 cm) and standing on z = 0. Each function takes a colour name."""
from studio import *
HEX = dict(Cobalt='#1c3ccf', Tomato='#e23a22', Butter='#f7c232', Chalk='#f0ece2', Oak='#c08a52', Clear='#eef6f6', Ink='#151a3c')
OTHER = dict(Cobalt='Tomato', Tomato='Chalk', Butter='Cobalt', Chalk='Tomato', Oak='Cobalt', Clear='Cobalt')
glaze = lambda c, r=.16: mat('glaze ' + c, HEX[c], r, coat=1.)
matte = lambda c, r=.55: mat('matte ' + c, HEX[c], r)
paint = lambda c: mat('paint ' + c, HEX[c], .3, coat=.6)
cloth = lambda c: mat('cloth ' + c, HEX[c], .85, sheen=.35, bump=(60, .55))
oak = lambda: mat('oak', '#b67c46', .48, bump=(26, .16))
steel = lambda: mat('steel', '#dfe3ea', .12, 1.)
opal = lambda on: mat('opal', '#fff4df', .3, coat=.6, emit=6. if on else 0.)
def raw(n, v, f, m, sub=0): d = bpy.data.meshes.new(n); d.from_pydata(v, [], f); d.validate(); o = bpy.data.objects.new(n, d); bpy.context.collection.objects.link(o); return smooth(put(o, m), sub=sub)
def flute(prof, m, n=16, amp=.06, twist=0., seg=384, sharp=1.):  # a turned shape with ribs running up it
    k = len(prof); v = []; f = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z, w in prof: q = abs(math.cos(n * a / 2 + twist * z)) ** sharp; s = r * (1 + amp * w * (2 * q - 1)); v.append((s * math.cos(a), s * math.sin(a), z))
    for i in range(seg):
        for j in range(k - 1): h = (i + 1) % seg; f.append((i * k + j, h * k + j, h * k + j + 1, i * k + j + 1))
    return raw('fluted', v, f, m)
def curve(pts, n=40):  # a smooth line through a few points, for profiles
    p = np.array(pts, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) + 1e-9)]; T = np.linspace(0, t[-1], n); out = []
    m = np.gradient(p, t, axis=0)
    for x in T: i = min(np.searchsorted(t, x, 'right') - 1, len(t) - 2); h = t[i + 1] - t[i]; u = (x - t[i]) / h; out.append(tuple((2*u**3-3*u*u+1)*p[i] + (u**3-2*u*u+u)*h*m[i] + (-2*u**3+3*u*u)*p[i+1] + (u**3-u*u)*h*m[i+1]))
    return out
def capsule(loc, r, length, m, rot=(0, 90, 0), puff=.0):  # a plump bolster
    p = [(max(0, r * math.sin(a)), -length / 2 + r - r * math.cos(a)) for a in np.linspace(0, math.pi / 2, 14)]; mid = [(r * (1 + puff * math.sin(math.pi * t)), -length / 2 + r + (length - 2 * r) * t) for t in np.linspace(0, 1, 16)[1:-1]]
    return lathe(p + mid + [(a, -b) for a, b in p[::-1]], m, loc, rot, 96)
def bulb(loc, power, col='#ffb765', size=.3): l = bpy.data.lights.new('bulb', 'POINT'); l.energy = power; l.color = rgb(col)[:3]; l.shadow_soft_size = size; o = bpy.data.objects.new('bulb', l); bpy.context.collection.objects.link(o); o.location = loc; return o

def halden(c, on=False):
    lathe([(0, 0), (1.0, 0), (1.05, .05), (1.02, .14), (.62, .5), (.40, 1.1), (.34, 1.8), (.36, 2.3), (0, 2.3)], paint(c)); m = paint(c)
    out = [(1.62 * math.cos(a), 2.2 + 1.18 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 24)]; lathe([(1.57, 2.2)] + out[:-1] + [(0, 3.38)], m)
    lathe([(1.57 * math.cos(a), 2.2 + 1.12 * math.sin(a)) for a in np.linspace(0, math.pi / 2 - .01, 20)], mat('inside', '#fff7ea', .6, emit=2.2 if on else 0)); ball((0, 0, 2.55), .3, opal(on)); cyl((0, 0, 3.42), .09, .12, steel(), .02)
    if on: bulb((0, 0, 2.2), 420)
def pip(c, on=False):
    lathe([(0, 0), (.62, 0), (.68, .06), (.68, .42), (.6, .5), (.16, .52), (.11, .6), (.11, 1.6), (0, 1.6)], paint(c)); lathe([(.84 * math.cos(a), 2.03 + .5 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 30)], opal(on)); torus((0, 0, 1.52), .30, .05, steel())
    if on: bulb((0, 0, 2.0), 240)
def pendant(c, on=False, cord=9):
    out = curve([(1.76, 0), (1.70, .45), (1.38, 1.0), (.86, 1.42), (.36, 1.72), (.22, 2.0)], 30); flute([(r, z, min(1, r)) for r, z in out] + [(0, 2.02, 0)], paint(c), 28, .035); flute([(r - .04, z, min(1, r)) for r, z in out[:-4]] + [(0, 1.6, 0)], mat('inside', '#fff7ea', .6, emit=1.6 if on else 0), 28, .035)
    ball((0, 0, .72), .42, opal(on)); cyl((0, 0, 2.15), .16, .3, steel(), .03); tube([(0, 0, 2.2), (0, 0, 2.2 + cord)], .035, matte('Ink'))
    if on: bulb((0, 0, .1), 2400)
def beam(c, on=False):
    cyl((0, 0, .12), 1.45, .24, paint(c), .08); cyl((0, 0, 6.6), .11, 13, paint(c), .01)
    for z, r in ((13.6, 1.25), (11.2, .62), (9.7, .38)): ball((0, 0, z), r, opal(on)); torus((0, 0, z - r * .985), r * .2, .06, steel())
    if on: bulb((1.4, -1.4, 13.2), 1700, size=1.1)
def vase(c, s=1.):
    P = curve([(.55, .02), (.78, .12), (1.12, .8), (1.2, 1.5), (.95, 2.3), (.62, 2.75), (.60, 3.0), (.78, 3.3)], 44); W = [1 if .15 < z < 3 else .55 for _, z in P]
    o = flute([(0, .02, 0)] + [(r, z, w) for (r, z), w in zip(P, W)] + [(r - .07, z - .02, w) for (r, z), w in list(zip(P, W))[::-1][:16]], glaze(c), 18, .055, .55); o.scale = (s,) * 3
def bobble(c):
    for x, y, zs, k in ((-.5, 0, (.42, .34, .3, .3, .26), 2.6), (.62, -.35, (.42, .3, .26), 1.9)):
        z = .12; cyl((x, y, .06), .5, .12, glaze(c), .04)
        for r in zs: ball((x, y, z + r * .82), r, glaze(c), (1, 1, .9)); z += r * 1.55
        lathe([(0, z), (.16, z), (.24, z + .12), (.26, z + .2), (.17, z + .2), (.15, z + .1), (0, z + .1)], glaze(c), (x, y, 0)); cyl((x, y, z + .1 + k / 2), .11, k, mat('wax', HEX[OTHER[c]], .5, sss=.3), .02); tube([(x, y, z + .1 + k), (x + .01, y, z + .22 + k)], .012, matte('Ink'))
def cup(c, x=0, y=0, r=.42, h=.95, turn=0., inside=None):
    g = glaze(c); a = lathe([(0, 0), (r * .82, 0), (r * .92, .05), (r, .2), (r, h - .03), (r - .03, h), (r - .06, h - .03), (r - .07, .2), (r * .7, .1), (0, .1)], g, (x, y, 0)); t = tube([(r - .04, 0, h * .80), (r + .32, 0, h * .78), (r + .36, 0, h * .42), (r - .04, 0, h * .26)], .075, g); t.location = (x, y, 0); t.rotation_euler = (0, 0, turn); return a
def mug(c): cup(c, -.42, 0, turn=math.pi * .96); cup(c, .62, .55, turn=.25)
def plates(c):
    for i in range(4): lathe([(0, .02), (.85, 0), (.95, .03), (1.36, .14), (1.40, .17), (1.36, .20), (.93, .09), (0, .08)], glaze(c), (.015 * (i % 2), .02 * (i % 3), i * .155)); torus((.015 * (i % 2), .02 * (i % 3), i * .155 + .172), 1.385, .022, glaze(OTHER[c]))
def bowl(c):
    lathe([(0, 0), (.6, 0), (.62, .08), (.62, .14), (1.2, .55), (1.62, 1.1), (1.72, 1.3), (1.69, 1.33), (1.62, 1.30), (1.12, .62), (.5, .26), (0, .22)], glaze(c))
    for x, y, r, k in ((-.4, .2, .42, 'Butter'), (.45, .35, .4, 'Butter'), (.08, -.42, .41, 'Butter')): ball((x, y, .74), r, mat('lemon', '#f4cf2c' if c != 'Butter' else '#e8542c', .42, sss=.12, bump=(38, .25)), (1.18, .96, .96)).rotation_euler = (.3, .4, x * 5)
def carafe(c):
    g = mat('glass', '#ffffff' if c == 'Clear' else '#5b7bff', .0, trans=1., ior=1.42); P = [(.62, .0), (.66, .06), (.70, .6), (.66, 1.4), (.36, 2.0), (.31, 2.35), (.37, 2.7)]
    q = curve(P, 34); flute([(0, .0, 0)] + [(r, z, 1 if z < 1.75 else .25) for r, z in q] + [(r - .045, max(z, .07), 1 if z < 1.75 else .25) for r, z in q[::-1]] + [(0, .07, 0)], g, 24, .022); lathe([(0, .09), (.62, .09), (.64, .6), (.615, 1.3), (0, 1.3)], mat('water', '#e6f4ff' if c == 'Clear' else '#9db4ff', 0., trans=1., ior=1.33))
    for x, y in ((1.2, -.25), (-1.1, -.55)): flute([(0, 0, 0), (.30, 0, 0), (.36, .02, .6)] + [(.365 + .055 * t, .04 + .95 * t, 1) for t in np.linspace(0, 1, 12)] + [(.418, 1.01, 1), (.405, 1.02, 1), (.392, 1.01, 1)] + [(.335 + .055 * t, .12 + .87 * t, 1) for t in np.linspace(1, 0, 12)] + [(.30, .09, .4), (0, .09, 0)], g, 24, .022).location = (x, y, 0)
def mills(c):
    for x, y, m, s in ((-.42, 0, paint(c), 1.18), (.5, -.2, oak(), .92)): o = lathe([(0, 0), (.40, 0), (.42, .05), (.40, .3), (.24, .7), (.36, 1.15), (.38, 1.3), (.26, 1.5), (.18, 1.58), (.18, 1.64), (.36, 1.8), (.42, 2.08), (.32, 2.36), (.10, 2.48), (0, 2.5)], m, (x, y, 0)); o.scale = (s,) * 3; ball((x, y, 2.56 * s), .09, steel())
def kettle(c):
    g = glaze(c, .1); lathe([(0, 0), (1.05, 0), (1.14, .06), (1.16, .3), (1.06, .95), (.78, 1.42), (.55, 1.55), (0, 1.55)], g); lathe([(0, 1.52), (.56, 1.52), (.57, 1.58), (.4, 1.72), (0, 1.78)], g); torus((0, 0, 1.55), .56, .025, steel()); ball((0, 0, 1.92), .15, oak()); cyl((0, 0, 1.8), .05, .12, steel(), .01)
    tube([(.85, 0, .75), (1.32, 0, .95), (1.55, 0, 1.38), (1.82, 0, 1.52)], .17, g, (1.5, 1.05, .8, .72)); tube([(-.72, 0, 1.35), (-.78, 0, 2.05), (-.45, 0, 2.55), (0, 0, 2.7), (.45, 0, 2.55), (.78, 0, 2.05), (.72, 0, 1.35)], .055, steel()); tube([(-.5, 0, 2.51), (0, 0, 2.7), (.5, 0, 2.51)], .115, oak())
def mirror(c, tilt=0):
    n = 240; q = [(2.75 * math.sin(a) * (1 + .055 * math.cos(9 * a)), 4.1 + 3.9 * math.cos(a) * (1 + .055 * math.cos(9 * a))) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    raw('glass', [(x, -.05, z) for x, z in q], [tuple(range(n))], mat('mirror', '#f4f7fb', .015, 1.)); c_ = tube([(x, 0, z) for x, z in q[::3]], .27, paint(c), cyclic=True, res=6); raw('back', [(x, .16, z) for x, z in q], [tuple(range(n))[::-1]], matte(c))
def table(c):
    p = paint(c)
    for z, r, h in ((.55, 1.15, 1.1), (1.62, .78, 1.04), (2.69, 1.15, 1.1)): lathe([(0, z - h / 2)] + [(r - h / 2 + h / 2 * abs(math.cos(a)) ** .75, z + h / 2 * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 26)] + [(0, z + h / 2)], p)
    cyl((0, 0, 3.42), 2.05, .3, p, .14)
def chair(c):
    f = cloth(c); s = steel(); w = 6.2
    for y, z in ((-2.35, 3.15), (-.95, 2.85), (.45, 2.75)): capsule((0, y, z), .92, w, f, puff=.04)
    for y, z in ((1.75, 3.75), (2.2, 5.25), (2.55, 6.75)): capsule((0, y, z), .92, w, f, puff=.04)
    for x in (-3.45, 3.45): tube([(x, 2.9, 4.6), (x, 2.75, .9), (x, 2.2, .14), (x, -2.4, .14), (x, -3.0, .9), (x, -3.0, 4.2), (x, -2.4, 4.75), (x, 2.3, 4.75), (x, 2.9, 4.3)], .14, s, res=10); capsule((x, -.2, 4.8), .34, 4.2, f, (90, 0, 0)); [tube([(x, y, z), (x * .8, y, z)], .12, s) for y, z in ((-2.6, 1.9), (2.8, 2.6))]
    for y, z in ((-2.6, 1.9), (2.8, 2.6)): tube([(-3.45, y, z), (3.45, y, z)], .12, s)
def pillow(m, piping, w=2.4, h=2.4, d=.85, loc=(0, 0, 0), rot=(0, 0, 0)):
    n = 60; v = []; f = []; g = np.linspace(-1, 1, n); e = lambda u, k: u * (1 - .10 * (1 - abs(k) ** 2.) * abs(u) ** 6)
    for s in (1, -1):
        for a in g:
            for b in g: t = max(0, (1 - a ** 4) * (1 - b ** 4)) ** .5; v.append((e(a, b) * w, s * -d * t * (1 + .05 * math.sin(5 * a + 3 * b)), e(b, a) * h + h))
    for k in (0, 1):
        for i in range(n - 1):
            for j in range(n - 1): q = k * n * n + i * n + j; F = (q, q + n, q + n + 1, q + 1); f.append(F if k else F[::-1])
    o = raw('pillow', v, f, m, 1); r = [(e(a, -1) * w, 0, e(-1, a) * h + h) for a in g] + [(e(1, b) * w, 0, e(b, 1) * h + h) for b in g[1:]] + [(e(a, 1) * w, 0, e(1, a) * h + h) for a in g[::-1][1:]] + [(e(-1, b) * w, 0, e(b, -1) * h + h) for b in g[::-1][1:-1]]
    t = tube(r[::2], .065, piping, cyclic=True, res=6)
    for x in (o, t): x.location = loc; x.rotation_euler = [math.radians(q) for q in rot]
def cushion(c): pillow(cloth(c), cloth(OTHER[c]), rot=(-12, 0, 8))
def throw(c):
    f, k = cloth(c), cloth(OTHER[c]); random = np.random.RandomState(3)
    for i, (w, d) in enumerate(((3.6, 2.5), (3.56, 2.46), (3.62, 2.52), (3.55, 2.45))): z = .24 + i * .42; box((0, 0, z), (w, d, .42), f, .2)
    box((.9, -.02, 1.16), (.52, 2.62, 1.78), k, .2); [tube([(-1.7 + i * .15, -1.2, 1.62), (-1.7 + i * .15, -1.36, 1.5), (-1.7 + i * .15 + random.uniform(-.02, .02), -1.37, 1.12)], .036, f) for i in range(24) if not .5 < -1.7 + i * .15 < 1.3]
def rug(c, R=8.):
    k = [c, OTHER[c], c, 'Chalk' if 'Chalk' not in (c, OTHER[c]) else 'Butter', c]
    for i, q in enumerate(k): r = R * (1 - i * .2); lathe([(0, 0), (r - .1, 0), (r, .08), (r - .04, .17 + i * .012), (r - .2, .2 + i * .012), (0, .2 + i * .012)], cloth(q))
def clock(c):
    p = paint(c); lathe([(0, 0), (1.75, 0), (1.9, .1), (1.9, .34), (1.8, .42), (1.66, .4), (1.62, .3), (0, .3)], p, (0, .1, 2.2), (90, 0, 0)); ink = paint(OTHER[c]); lathe([(0, 0), (1.62, 0), (1.62, .01), (0, .01)], matte('Chalk' if c != 'Chalk' else 'Butter'), (0, -.22, 2.2), (90, 0, 0))
    for i in range(12): a = i * math.pi / 6; ball((1.36 * math.sin(a), -.26, 2.2 + 1.36 * math.cos(a)), .13 if i % 3 == 0 else .06, p)
    for a, l, w in ((-52, .85, .15), (62, 1.22, .10)): q = math.radians(a); tube([(-.2 * math.sin(q), -.31, 2.2 - .2 * math.cos(q)), (l * math.sin(q), -.31, 2.2 + l * math.cos(q))], w / 2, matte('Ink'))
    ball((0, -.33, 2.2), .13, p)
def tray(c, s=1.):
    w = oak(); box((0, 0, .1), (4.2, 2.8, .16), w, .07)
    for y in (-1.4, 1.4): box((0, y, .26), (4.3, .16, .46), w, .07)
    for x in (-2.12, 2.12): box((x, 0, .26), (.16, 2.9, .46), w, .07); tube([(x, -.6, .42), (x, -.5, .82), (x, 0, .92), (x, .5, .82), (x, .6, .42)], .085, paint('Cobalt'))
def tins(c):
    for x, y, r, h, k in ((-.75, .1, .78, 1.9, 'Cobalt'), (.72, .3, .66, 1.35, 'Tomato'), (.35, -.95, .54, .9, 'Butter')): cyl((x, y, h / 2), r, h, paint(k), .05); cyl((x, y, h + .12), r + .03, .24, paint(k), .06); ball((x, y, h + .34), .13, oak()); torus((x, y, h), r + .015, .018, steel())
def leaf(L, W, bend, m, loc, rot, n=9):
    v = []; f = []
    for i in range(n): t = i / (n - 1); w = W * math.sin(math.pi * min(1, t * .93 + .06)) ** .8; y = L * math.sin(bend * t) / bend; z = L * (1 - math.cos(bend * t)) / bend; v += [(-w, y, -z + .18 * w), (0, y, -z), (w, y, -z + .18 * w)]
    for i in range(n - 1): f += [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4)]
    o = raw('leaf', v, f, m, 1); o.location = loc; o.rotation_euler = rot; return o
def planter(c):
    p = matte(c); [cyl((.78 * math.cos(a), .78 * math.sin(a), .35), .16, .7, oak(), .03) for a in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4)]; lathe([(0, .55), (1.0, .55), (1.18, .7), (1.28, 1.3), (1.28, 2.15), (1.24, 2.2), (1.16, 2.15), (1.14, 1.9), (0, 1.9)], p); lathe([(0, 1.92), (1.15, 1.92)], mat('soil', '#2c1a12', .95, bump=(16, 1.)))
    g = mat('leaf', '#1f6b43', .38, coat=.35); r = np.random.RandomState(5)
    for i in range(17): a = i * 2.4; up = .35 + .95 * (i / 16); L = 1.5 + .9 * up; leaf(L * 1.1, .42, .75, g, (.12 * math.cos(a), .12 * math.sin(a), 1.95 + .5 * up), (math.radians(28 + 44 * up), 0, a - math.pi / 2)); tube([(0, 0, 1.9), (.12 * math.cos(a), .12 * math.sin(a), 1.97 + .5 * up)], .04, g)
def candle(c):
    g = glaze(c, .3); lathe([(0, 0), (.78, 0), (.86, .06), (.88, .3), (.88, 1.25), (.85, 1.3), (.80, 1.27), (.79, .9), (0, .9)], g); lathe([(0, 1.1), (.80, 1.1)], mat('wax', '#fff6e4', .4, sss=.4)); lathe([(0, 1.09), (.2, 1.09), (0, 1.11)], mat('melt', '#ffe9bf', .05, coat=1))
    tube([(0, 0, 1.1), (.02, 0, 1.32)], .022, matte('Ink')); lathe([(0, 1.26), (.075, 1.34), (.085, 1.45), (.045, 1.62), (0, 1.78)], mat('flame', '#ffb545', .5, emit=14)); bulb((0, 0, 1.55), 6, size=.08); lathe([(0, 0), (.9, 0), (.94, .06), (.94, .16), (.88, .2), (0, .2)], oak(), (1.45, -.75, 0))
# name: (function, colours, view). A view is: turn of the camera, its height angle, and room to leave around the product.
GOODS = dict(halden=(halden, 'Cobalt Tomato Butter', (0, 9, 1.12)), pip=(pip, 'Cobalt Tomato Chalk', (0, 11, 1.2)), pendant=(pendant, 'Cobalt Tomato Butter', (0, -4, 1.15)), beam=(beam, 'Cobalt Chalk', (0, 4, 1.08)), vase=(vase, 'Cobalt Butter Chalk', (0, 10, 1.12)), bobble=(bobble, 'Cobalt Tomato Butter Chalk', (0, 8, 1.1)), mug=(mug, 'Cobalt Tomato Butter Chalk', (0, 24, 1.15)), plates=(plates, 'Cobalt Tomato Chalk', (0, 26, 1.1)), bowl=(bowl, 'Cobalt Chalk Butter', (0, 28, 1.1)), carafe=(carafe, 'Clear Cobalt', (0, 12, 1.05)), mills=(mills, 'Cobalt Tomato', (0, 10, 1.15)), kettle=(kettle, 'Butter Cobalt Tomato', (8, 14, 1.08)), mirror=(mirror, 'Cobalt Tomato Butter', (18, 3, 1.05)), table=(table, 'Tomato Butter Cobalt', (0, 17, 1.12)), chair=(chair, 'Cobalt Tomato Butter', (32, 12, 1.08)), cushion=(cushion, 'Cobalt Tomato Butter Chalk', (-14, 8, 1.08)), throw=(throw, 'Cobalt Butter Chalk', (24, 24, 1.05)), rug=(rug, 'Tomato Cobalt', (0, 42, 1.0)), clock=(clock, 'Tomato Cobalt Chalk', (-14, 5, 1.12)), tray=(tray, 'Oak', (26, 30, 1.0)), tins=(tins, 'Cobalt', (0, 15, 1.08)), planter=(planter, 'Chalk Cobalt Tomato', (0, 10, 1.02)), candle=(candle, 'Cobalt Tomato Butter', (0, 18, 1.08)))
