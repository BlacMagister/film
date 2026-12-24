"""Surat Langit. Build the painted meshes in Blender, export the articulated cast.
Coordinates in cm, y up, z toward the audience. Run with npm run model.
"""

import bpy, random
from math import sin, cos, pi, sqrt
from mathutils import Vector as V
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 0.01
scene.view_settings.view_transform = "Standard"
random.seed(12)
data = {}


def group(name):
    global verts, polys, colors
    verts, polys, colors = data.setdefault(name, ([], [], []))


@lru_cache(None)
def rgb(h):
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def col(s):
    return rgb(s) if isinstance(s, str) else s


def mix(a, b, f):
    f = min(1, max(0, f))
    return tuple(x + (y - x) * f for x, y in zip(col(a), col(b)))


def vert(p, c):
    i = len(verts)
    verts.append((p[0], -p[2], p[1]))
    colors.append(col(c))
    return i


def face(points, c):
    polys.append(tuple(vert(p, c) for p in points))


def grid(rows, cyclic=False):
    for a, b in zip(rows, rows[1:]):
        for i in range(0 if cyclic else 1, len(a)):
            polys.append((a[i - 1], a[i], b[i], b[i - 1]))


def interp(knots, t):
    a = max(0, min(len(knots) - 1.00001, t))
    i = int(a)
    u = a - i
    return tuple(
        b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * b - 3 * c + d - a)))
        for a, b, c, d in zip(
            knots[max(0, i - 1)], knots[i], knots[i + 1], knots[min(len(knots) - 1, i + 2)]
        )
    )


def smooth(points, n=6):
    if n <= 1:
        return points
    return [interp(points, j / n) for j in range(n * (len(points) - 1) + 1)]


def oval(x, y, z, rx, ry, c, rot=0, n=32):
    rows = []
    for r in [0.0001, 0.20, 0.4, 0.6, 0.8, 1] if callable(z) else [0.0001, 1]:
        line = []
        for i in range(n):
            a = 2 * pi * i / n
            dx = rx * r * cos(a)
            dy = ry * r * sin(a)
            X = x + dx * cos(rot) - dy * sin(rot)
            Y = y + dx * sin(rot) + dy * cos(rot)
            line.append(vert((X, Y, z(X, Y) if callable(z) else z), c(r, a) if callable(c) else c))
        rows.append(line)
    grid(rows, True)


def stroke(points, c, w=0.08, n=6, axis=(0, 0, 1)):
    p = smooth(points, n)
    rows = []
    for i, v in enumerate(p):
        dv = V(p[min(i + 1, len(p) - 1)][:3]) - V(p[max(0, i - 1)][:3])
        d = V(axis).cross(dv).normalized() * (v[3] if len(v) > 3 else w) / 2
        rows.append([vert(V(v[:3]) + d * j, c) for j in [-1, 1]])
    grid(rows)


def tube(p, r, c, light=None, shade=None, N=14, n=4):
    path = smooth([(*v, r) if len(v) == 3 else v for v in p], n)
    rows = []
    for i, v in enumerate(path):
        d = (V(path[min(i + 1, len(path) - 1)][:3]) - V(path[max(i - 1, 0)][:3])).normalized()
        b = V((0, 0, 1)) if abs(d.z) < 0.9 else V((0, 1, 0))
        a = b.cross(d).normalized()
        b = d.cross(a)
        line = []
        for j in range(N):
            q = a * cos(2 * pi * j / N) + b * sin(2 * pi * j / N)
            l = q.x * 0.65 + q.y * 0.72 + q.z * 0.23
            k = (light or c) if l > 0.66 else (shade or c) if l < 0.01 else c
            line.append(vert(V(v[:3]) + q * v[3], k))
        rows.append(line)
    grid(rows, True)
    polys.extend([tuple(reversed(rows[0])), tuple(rows[-1])])


def loft(profile, c, N=60, n=4, adjust=None):
    # profile = (height, centre x, radius x, radius z[, centre z])
    rows = []
    for v in smooth(profile, n):
        y, x, a, b = v[:4]
        z = v[4] if len(v) > 4 else 0
        line = []
        for i in range(N):
            t = i * 2 * pi / N
            f = cos(t)
            s = sin(t)
            p = (x + a * f, y, z + b * s)
            if adjust:
                p = adjust(*p, t)
            k = c(f, s, y, t) if callable(c) else c
            line.append(vert(p, k))
        rows.append(line)
    grid(rows, True)
    polys.extend([tuple(reversed(rows[0])), tuple(rows[-1])])


def marble(x, y, z, a, b, d, c, highlight=None, shadow=None, N=24):
    loft(
        [(y + b * sin(t), x, a * cos(t), d * cos(t), z) for t in [i * pi / 14 for i in range(-7, 8)]],
        lambda f, s, Y, t: (
            mix(c, highlight or c, (Y - y) / b) if Y > y else mix(c, shadow or c, (y - Y) / b)
        ),
        N,
        1,
    )


def star(x, y, z, r, c):
    for k in range(4):

        def pt(j, a):
            t = (k * 2 + j) * pi / 4
            return (x + r * a * cos(t) * 0.76, y + r * a * sin(t), z)

        face([pt(-1, 0.22), pt(0, 1), pt(1, 0.22), (x, y, z)], c)


ink = "22172e"
skin = "ffceb2"
light = "fff2ca"
shade = "e68d83"
shadow = "a04a56"
navy = "192239"
navy2 = "2b4161"
navy3 = "466588"
pearl = "ffefd7"
white = "fffff4"
gold = "ffb044"
rubine = "b51f42"
scarlet = "fb3a3f"
# Head-local geometry. The profile extends around the bridge of the nose.
group("Face")
prof = [
    (-11.7, 5.5, 0.16, 0.28),
    (-11.25, 4.45, 2.46, 3.3),
    (-10.2, 3.14, 4.68, 5.6),
    (-8.8, 1.48, 6.94, 7.45),
    (-7.6, 0.33, 8.55, 8.24),
    (-6.95, 0, 8.75, 8.6),
    (-6.38, -0.03, 9, 8.79),
    (-5.98, 0, 8.8, 8.92),
    (-4.65, -0.08, 9.37, 9.25),
    (-3.88, 0.14, 9.99, 9.43),
    (-3.4, 0.19, 10.12, 9.5),
    (-2.68, -0.35, 9.68, 9.6),
    (-1.24, -0.88, 9.14, 9.73),
    (0.3, -0.97, 9.1, 9.8),
    (2.5, -0.88, 9.55, 9.88),
    (5, -1, 9.68, 9.67),
    (8, -1.1, 8.7, 8.66),
    (11, -1.33, 6.04, 6.4),
    (13, -1.65, 0.12, 0.13),
]
hp = smooth(prof, 6)


def fz(x, y):
    for a, b in zip(hp, hp[1:]):
        if a[0] <= y <= b[0]:
            _, u, r, w = [v + (q - v) * (y - a[0]) / (b[0] - a[0]) for v, q in zip(a, b)]
            return w * sqrt(max(0.001, 1 - ((x - u) / r) ** 2))
    return 2


def flesh(f, s, y, t):
    base = mix("ffd3b5", "ffb19d", max(0, (y - 1) * 0.22))
    if f < -0.23 or y > 5:
        base = "e78780"
    if f > 0.58:
        base = mix(base, light, (f - 0.58) * 2.1)
    if f > 0.97:
        base = "fff9d9"
    return base


loft(hp, flesh, 120, 1)
# Fine ink cut on the silhouette and lip shadow.
stroke([(x + r, y, 0.055, 0.113 if y < 5 else 0.02) for y, x, r, w in hp], shadow, n=1)


def line2(p, c, z=0.25, w=0.1):
    pts = smooth(p, 7)
    stroke([(x, y, fz(x, y) + z, h) for x, y, h in pts], c, n=1)


def disk(x, y, a, b, c, z=0.25, r=0):
    oval(x, y, lambda X, Y: fz(X, Y) + z, a, b, c, r, 56)


disk(
    3.48,
    -3.93,
    3.05,
    1.21,
    lambda r, a: mix("ff9d88", mix("ffd3b5", light, max(0, (cos(a) - 0.48) * 0.67)), r),
    0.10,
    0.08,
)
for j in range(7):
    x = 2.05 + 0.41 * j
    line2(
        [(x, -4.13, 0.015), (x + 0.23, -3.54 + 0.1 * sin(j), 0.068), (x + 0.3, -3.4, 0.005)],
        "ee827d",
        0.23,
    )
line2([(8.77, -4.17, 0.01), (9.1, -4.29, 0.075), (9.46, -4.3, 0.012)], "b75d61")
line2([(7.4, -7.5, 0.01), (8, -7.5, 0.1), (8.3, -7.48, 0.01)], "fffbdf")
# ear, concha, drop earring
marble(-3.68, -2.04, 9.32, 1.78, 2.62, 0.96, skin, light, shade)
oval(-3.83, -1.95, 10.29, 1.27, 1.93, "cf736b", 0.2)
stroke(
    [
        (-4.62, -2.11, 10.33, 0.01),
        (-4.21, -0.77, 10.33, 0.36),
        (-3.29, -1.26, 10.33, 0.33),
        (-3.23, -2.32, 10.33, 0.05),
    ],
    "ffbf9b",
)
oval(-3.36, -2.77, 10.38, 0.51, 0.7, "ffb28b")
marble(-3.92, -4.13, 10.3, 0.48, 0.48, 0.34, gold, white, "ce5940")
group("Drop")
stroke([(-3.92, -4.13, 10.33), (-3.92, -6.8, 10.39)], gold, 0.115)
for s in [-1, 1]:
    stroke(
        [(-3.92, -5.44, 10.4), (-3.92 + s * 1.1, -7.22, 10.4), (-3.92, -9.1, 10.4)], "ffca67", 0.18, 1
    )
marble(-3.92, -7.23, 10.46, 0.46, 0.89, 0.33, "21babc", "ebffff", "144a68")
star(-4.01, -6.93, 10.82, 0.36, white)
group("Smile")
line2(
    [(5.91, -6.6, 0.004), (6.94, -6.32, 0.125), (8, -6.28, 0.109), (8.81, -6.34, 0.028)], "8a3c4e", 0.36
)
line2([(7.52, -6.63, 0.02), (8.19, -6.53, 0.23), (8.68, -6.44, 0.03)], "ff927e", 0.31)
group("Brow")
line2(
    [
        (1.25, 2.7, 0.001),
        (2.95, 3.32, 0.19),
        (4.52, 3.49, 0.29),
        (6.39, 3.12, 0.17),
        (6.83, 3.19, 0.02),
    ],
    "52253d",
)
group("Eye")


# Curved sclera and lash lines.
def eyeline(u):
    return (
        1.62 + 5.19 * u,
        -0.75 + 1.91 * sin(pi * u * 0.91) ** 0.67 - 0.34 * u,
        -0.75 - 1.52 * sin(pi * u) ** 0.71 - 0.08 * u,
    )


rows = []
for i in range(65):
    x, hi, lo = eyeline(i / 64)
    row = []
    for j in range(9):
        y = lo + (hi - lo) * j / 8
        row.append(vert((x, y, fz(x, y) + 0.25), mix("fffdf6", "aa90a2", max(0, (j - 5) / 3))))
    rows.append(row)
grid(rows)
# Iris is clipped to the lash contour.
for layer, (cx, cy, a, b, c1, c2) in enumerate(
    [
        (5, -0.61, 1.47, 1.91, "130e26", "301834"),
        (5, -0.63, 1.31, 1.73, "14152e", "18c1ca"),
        (5, -0.6, 0.71, 1.29, "120d25", "182442"),
    ]
):
    rows = []
    for j in range(60):
        x = cx + a * (j / 29.5 - 1)
        dy = b * sqrt(max(0, 1 - ((x - cx) / a) ** 2))
        _, hi, lo = eyeline((x - 1.62) / 5.19)
        line = []
        for i in range(9):
            y = max(lo, min(hi, cy + dy * (i / 4 - 1)))
            line.append(vert((x, y, fz(x, y) + 0.44 + layer * 0.09), mix(c1, c2, (-y + 0.18) / 2.23)))
        rows.append(line)
    grid(rows)
for j in range(12):
    t = 3.45 + j * 0.214
    disk(5 + 1.04 * cos(t), -0.55 + 1.28 * sin(t), 0.045, 0.16, "7cffea", 0.67, t - 1.57)
disk(4.15, 0.21, 0.43, 0.395, white, 0.77)
disk(4.42, -0.21, 0.11, 0.13, white, 0.79)
disk(5.74, -1.39, 0.29, 0.19, "aaffff", 0.82, 0.65)
disk(5.98, -0.25, 0.145, 0.163, "fffdc8", 0.81)
disk(4.79, -1.55, 0.11, 0.12, "85ffe3", 0.81)
line2([(1.36, -0.31, 0.01), (3.36, 1.31, 0.1), (5.34, 1.62, 0.091), (6.3, 1.15, 0.005)], "b95f67", 0.57)
line2(
    [
        (0.91, 0.1, 0.008),
        (1.8, -0.44, 0.46),
        (3.05, 0.59, 0.58),
        (4.49, 1.02, 0.52),
        (5.82, 0.76, 0.36),
        (6.62, 0.18, 0.2),
        (6.81, -0.81, 0.01),
    ],
    "1d1226",
    0.91,
)
line2([(1.16, 0.61, 0.001), (2.02, 0.03, 0.36), (2.69, 0.29, 0.13)], ink, 0.95)
line2([(1.97, 1.09, 0.002), (2.64, 0.34, 0.35), (3.51, 0.8, 0.17)], ink, 0.95)
line2(
    [(2.18, -1.41, 0.01), (2.95, -1.95, 0.144), (4.28, -2.29, 0.09), (5.34, -2.17, 0.012)],
    "632d3b",
    0.79,
)
line2([(2.35, -2.16, 0.005), (2.95, -1.96, 0.13)], ink, 0.86)
group("Shut")
line2(
    [
        (1.05, -0.45, 0.002),
        (2.03, -1.19, 0.32),
        (3.69, -1.65, 0.43),
        (5.61, -1.48, 0.24),
        (6.69, -1.03, 0.01),
    ],
    ink,
    0.7,
)
line2([(1.42, -1.63, 0.003), (2.36, -1.3, 0.21)], ink, 0.71)


# Wind-swept hair. Each lock has a curved cross-section, edge ink and a cut highlight.
def lock(path, base="17182f", hi="333259", shine="545380", edge=ink, depth=0.56, glint=True):
    curve = smooth(path, 9)
    rows = []
    line = []
    stripe = []
    for i, (x, y, z, w) in enumerate(curve):
        h = i / (len(curve) - 1)
        d = V(curve[min(i + 1, len(curve) - 1)][:3]) - V(curve[max(i - 1, 0)][:3])
        side = V((-d.y, d.x, 0)).normalized()

        def pos(f, lift=0):
            return V((x, y, z)) + side * w * f + V((0, 0, min(w, depth) * (1 - f * f) + lift))

        row = []
        for f, k in [
            (-1, edge),
            (-0.92, base),
            (-0.64, base),
            (-0.32, base),
            (0.28, mix(base, hi, 0.42)),
            (0.64, hi),
            (0.93, hi),
            (1, edge),
        ]:
            row.append(vert(pos(f), k))
        rows.append(row)
        line.append((*pos(0.88, 0.055), max(0.004, min(w * 0.07, 0.09) * sin(pi * h) ** 0.5)))
        if glint and w > 0.7 and 3.0 < y < 9.5:
            s = 0.61 + 0.09 * sin(i * 2.3)
            q = max(0.001, 0.17 * (1 - abs(y - 6) / 3.5))
            stripe.append([vert(pos(s - v, 0.08), shine) for v in (q, -q)])
    grid(rows)
    grid(stripe)
    if glint:
        stroke(line, shine, n=1)


group("Cap")
loft(
    [
        (-5, -6, 5.5, 8),
        (-1, -5.3, 7.3, 10),
        (4, -1.85, 11.4, 11.22),
        (8, -1.72, 11.09, 10.85),
        (11, -2, 9.32, 8.64),
        (13.5, -2, 6, 5.9),
        (14.66, -2, 0.25, 0.23),
    ],
    lambda f, s, y, t: (
        mix("171429", "38345c", max(0, (y - 3) / 11))
        if f < 0.69
        else mix("3e3357", "fa8153", max(0, (f - 0.69) * 2.9))
    ),
    80,
    5,
)
for j in range(7):
    r = 11.06 + 0.093 * j
    z = j * 0.93
    lock(
        [
            (-10 + 1.12 * j, 8 + 0.5 * j, z, 0.22),
            (-12 + 0.5 * j, 3, z + 1, 3),
            (-14, -7, j * 0.6, 4.7),
            (-24, -18 + j * 2, 0.33 * j, 5.1),
            (-34, -18 + 2.4 * j, 0.6 * j, 2.4),
            (-38 + j * 0.9, -22 + j * 1.8, j * 0.76, 0.001),
        ],
        glint=False,
    )
group("Tresses")
for j in range(20):
    f = j / 19
    b = -38 + f * 32
    end = -54 + sin(j * 2) * 13 - 5 * cos(j * 3) - 6 * f
    z = -6 + 14 * f
    lock(
        [
            (-7, 9, z, 0.1),
            (-11.45, 2, z, 2.45),
            (-14, -8 + 6 * f, z, 3.3),
            (-23, -19 + 16 * f, z, 3.8),
            (-30, b + 7, z, 3.7),
            (end + 9, b + sin(j) * 5, z - 1, 1.6),
            (end, b + 6 * cos(j * 0.7), z, 0.02),
        ],
        "12122a" if j % 2 else "1a1c36",
        "333360",
        "686493" if j != 19 else "ed8055",
        glint=j % 3 != 0,
    )
for j in range(12):
    k = j / 11
    stroke(
        [
            (-8, 6, 9, 0.01),
            (-11, -2, 9.5, 0.15),
            (-19, -12 + 9 * k, 9, 0.16),
            (-33, -26 + 19 * k, 10, 0.2 + random.random() * 0.22),
            (-48, -35 + 30 * k + sin(j) * 5, 8, 0.125),
            (-65, -36 + 35 * k, 4, 0.002),
        ],
        "2d1b34" if j < 10 else "ffc06d",
    )
group("Side")
for j in range(5):
    lock(
        [
            (-3 + j * 0.94, 12, 5, 0.03),
            (-7 + j * 0.68, 7, 9.43, 2.6),
            (-11 + j * 0.91, 1, 10.4, 2.08),
            (-14 + j * 1.04, -8, 10.62, 2.6),
            (-24 + j * 1.56, -18 - j, 10.8, 2.63),
            (-51 + j * 4, -21 - j * 4, 10.57, 0.01),
        ],
        "1e1c37",
        "373860",
        "64648b",
    )
# Long temple strands
lock(
    [
        (3, 11.5, 6.7, 0.01),
        (-0.42, 7, 10.46, 2.23),
        (-1.68, 0.4, 10.39, 1.26),
        (-2.01, -5, 10.58, 0.91),
        (-4.02, -11, 11, 0.52),
        (-10, -16, 11, 0.01),
    ],
    "211a34",
    "41416b",
    "8580a8",
)
lock(
    [
        (4, 11, 7.2, 0.01),
        (0.6, 7.7, 10.4, 1.49),
        (-0.77, 2.5, 11, 1.22),
        (-0.1, -3.9, 10.86, 0.75),
        (-1, -9, 10.8, 0.34),
        (-4.2, -13, 11, 0.002),
    ]
)
stroke(
    [
        (-0.55, 7, 11.6, 0.01),
        (0.41, 2, 11.55, 0.12),
        (0.67, -3, 11, 0.11),
        (0.13, -7, 11, 0.08),
        (-1.8, -11, 11, 0.001),
    ],
    ink,
)
group("Fringe")
# Broken fringe tapering toward the eyebrow
lock(
    [
        (-6, 12, 6, 0.04),
        (-1, 13.3, 6.55, 1.6),
        (5, 11.51, 5.93, 2.35),
        (9.77, 7.5, 4, 1.32),
        (11.31, 3.12, 2, 0.45),
        (11.24, 1.13, 2, 0.01),
    ],
    "2a1933",
    "76405a",
    "ffbb6b",
)
lock(
    [
        (-3, 13.4, 6, 0.01),
        (2, 11.87, 8.2, 2.28),
        (6.82, 7.41, 7, 2.14),
        (9.11, 3.26, 5, 0.91),
        (11.22, 0.39, 3, 0.01),
    ],
    "251831",
    "58324c",
    "ffab63",
)
lock(
    [
        (-0.7, 13, 7, 0.01),
        (4, 10.11, 8.5, 2.02),
        (5.53, 6.27, 8.87, 1.48),
        (6.9, 3.41, 8, 0.74),
        (8.64, 1.48, 5, 0.02),
    ],
    "1d192f",
    "413252",
    "a66b78",
)
lock(
    [
        (-1, 13, 7, 0.01),
        (2.48, 9.68, 10, 2.09),
        (3.51, 5.3, 10, 1.2),
        (3.98, 2.53, 9, 0.31),
        (4.54, 1.77, 9, 0.01),
    ],
    "201a35",
    "373258",
    "776c8f",
)
lock(
    [
        (-3, 12.9, 7, 0.01),
        (0.25, 9.5, 10, 2.5),
        (1, 6, 11, 1.85),
        (0.85, 1.12, 11, 0.94),
        (-0.63, -2.8, 11.3, 0.01),
    ]
)
for j in range(5):
    stroke(
        [
            (-6 + j, 13.7, 7, 0.005),
            (1.6 + j, 12.81, 8.5, 0.11),
            (5.7 + j, 8.24, 9, 0.1),
            (6.84 + j, 4.2, 8, 0.15),
            (10.3 + j * 0.61, -0.19 + j * 0.67, 6, 0.006),
        ],
        "ffd189" if j == 4 else "352039",
    )
stroke(
    [
        (-10.8, 9.5, 4, 0.03),
        (-5.3, 14.44, 3, 0.15),
        (1.1, 14.67, 3, 0.25),
        (7.7, 11.63, 2, 0.17),
        (11, 7, 3, 0.04),
    ],
    "ffd786",
)
stroke(
    [(-7.8, 10.77, 6, 0.02), (-2.05, 15.78, 1, 0.117), (1, 16.71, 2, 0.12), (3.11, 16.36, 2, 0.005)],
    ink,
)
# Five-petalled vermilion hair clip and fine gilt pins
group("Pin")
for y in [2.96, 3.92]:
    stroke([(-8, y - 2, 11.86), (-1.39, y, 11.86)], gold, 0.225)
    stroke([(-8, y - 1.94, 11.91), (-1.39, y + 0.06, 11.91)], "fff7b0", 0.063)
for i in range(5):
    t = pi * 2 * i / 5 + 0.29
    oval(
        -5.56 + 1.24 * cos(t),
        2.68 + 1.24 * sin(t),
        12.1,
        1.19,
        0.78,
        lambda r, a: mix("cc2452", "ff8156", r),
        t,
    )
    stroke(
        [(-5.56, 2.68, 12.22, 0.17), (-5.56 + 1.8 * cos(t), 2.68 + 1.8 * sin(t), 12.22, 0.01)], "ffe078"
    )
marble(-5.56, 2.68, 12.23, 0.68, 0.68, 0.24, gold, "ffffaa", scarlet)
star(-5.43, 2.92, 12.5, 0.51, white)


# School blazer, box pleats and loafers
def dress(f, s, y, t):
    return "ffe4c3" if f > 0.82 else "c7bace" if f < -0.32 else "fff4e4" if f > 0.4 else "e6dce2"


def blue(f, s, y, t):
    return "605675" if f > 0.67 else navy if f < 0.01 else navy2


group("Coat")
loft(
    [(124, 0, 6.6, 8), (134, 0.6, 5.1, 5.6), (143, 1.1, 5.39, 5.8), (148, 0, 6, 6)],
    lambda f, s, y, t: shade if f < 0.44 or y > 140 else skin,
)
loft(
    [
        (90, -1, 11.56, 15.44),
        (95, -1, 10.89, 14.87),
        (101, -1, 10, 14.03),
        (108, 0, 10.44, 14.64),
        (115, 1.2, 11.91, 15.89),
        (122, 0.16, 11.2, 16.17),
        (128, -0.11, 9.1, 18.07),
        (132, 0, 7, 10),
    ],
    dress,
)
for i in range(4):
    stroke([(-10, 95 + i * 2, 7, 0.03), (-3, 94 + i, 15.6, 1.1), (7, 105 + i * 3, 13, 0.02)], "c8b6c8")
loft([(126, 0.91, 10.48, 18.99), (129, -1, 11, 19.61), (134, 0, 7.6, 9.3)], blue)
for s in [-1, 1]:
    face(
        [(-11, 130, s * 16.76), (1, 131, s * 19.63), (12.89, 117, s * 1.33), (-13.84, 112, s * 15)],
        navy2,
    )
    face(
        [(-11, 130, s * 16.76), (-13.84, 112, s * 15), (-13.94, 112, -s * 15), (-11, 130, -s * 16.76)],
        navy,
    )
    for j in (0, 1.33):
        stroke(
            [
                (-12.92 + j, 113.42 + j, s * 15.26),
                (-12.62 + j, 122.41 + j, s * 16.47),
                (-11 + j, 128 + j, s * 16.94),
                (-4, 129 + j, s * 17.21),
            ],
            pearl,
            0.41,
        )
# red neckerchief and bow
loft(
    [(130, 0, 7.2, 9.7), (131, -0.4, 9, 10.08), (134, 0, 8.22, 9.38), (136, 0, 7.46, 7.92)],
    lambda f, s, y, t: gold if y > 135 else scarlet if f > 0.28 else rubine if f > -0.1 else "741b41",
)
for s in (-1, 1):
    tube([(7, 132, 3 * s, 2), (11, 126, 6 * s, 3.1), (14, 120, s, 2.2)], 1, rubine, scarlet, "721539")
    lock(
        [(14, 120, s, 1.24), (16, 111, 3 * s, 2.48), (12, 101, 4 * s, 0.27)], rubine, scarlet, "ff8155"
    )
marble(14, 120, 1, 2.39, 2.59, 2.78, rubine, scarlet, "581c3f")
marble(14.6, 120, 3.08, 1.42, 1.61, 0.71, gold, light, "c67046")
group("Ribbon")
for j in range(2):
    p = [
        (-5, 132, 6, 0.83),
        (-15, 128, 13, 2.82 - j),
        (-27, 124 - j * 4, 15, 2.31),
        (-40, 122 - j * 7, 13, 2.2 - j * 0.39),
        (-54 + j * 5, 113 - j * 8, 12, 2.18),
        (-66 + j * 4, 116 - j * 9, 9, 1.98),
        (-77 + j * 7, 113 - j * 9, 5, 0.02),
    ]
    lock(p, "94143d", "e92c42", "ff8942", edge="601434")
    stroke([(x, y + 0.66 * w, z + 0.66, 0.197 if w > 0.1 else 0.01) for x, y, z, w in p], "ffba63")
group("Pleats")


def fold(x, y, z, t):
    w = 1 + (0.057 * sin(t * 18) + 0.013 * sin(t * 36)) * min(1, max(0, (93 - y) / 12))
    return (x * w, y + max(0, 1 - (y - 55) / 30) * (2 * sin(t * 5) + 3 - 4 * cos(t)), z * w)


def skirt(f, s, y, t):
    return mix(
        "13172f" if cos(t * 18) < -0.17 else "2a3252",
        "765571" if cos(t * 18) > 0.25 else "39304a",
        max(0, 0.26 + f * 0.81),
    )


loft(
    [
        (53, -6.7, 25, 30),
        (56, -6.4, 24.33, 29.3),
        (64, -5.43, 21.78, 26.85),
        (81, -2.31, 16.07, 20),
        (93, -1, 12.19, 16.65),
        (97, -1, 11.4, 15.61),
    ],
    skirt,
    216,
    4,
    fold,
)
for j in (0, 2.13):
    loft(
        [
            (54 + j, -6.53 + 0.13 * j, 25.33 - 0.29 * j, 30.42 - 0.29 * j),
            (54.45 + j, -6.47 + 0.13 * j, 25.22 - 0.29 * j, 30.31 - 0.29 * j),
        ],
        "b8999c",
        216,
        1,
        fold,
    )
loft([(90, -1, 13.55, 18.16), (94, -1, 13.02, 17.49), (97, -1, 12.14, 16.5)], navy, 64, 2)
loft([(95.41, -1, 12.94, 17.42), (95.83, -1, 12.83, 17.3)], "c37c68", 64, 1)
group("Legs")
for s in (-1, 1):
    x = s * -4
    z = s * 7
    loft(
        [
            (4, x, 3.49, 3.16, z),
            (17, x, 3.53, 3.44, z),
            (31, x + 0.86, 5.05, 4.87, z),
            (44, x + 2, 5.3, 5.93, z),
            (58, x, 7.27, 7, z),
            (82, 0, 8.99, 8.59, z),
        ],
        lambda f, S, y, t: mix("3a253e", "956062", max(f, 0)) if y < 56 else ink,
        34,
    )
    loft(
        [
            (0, x + 3.5, 10, 4.3, z),
            (1.62, x + 3.5, 10.08, 4.74, z),
            (4.08, x + 3.73, 9.82, 4.83, z),
            (7, x + 0.47, 6.7, 4.22, z),
            (8.39, x - 0.58, 5.56, 4.14, z),
        ],
        lambda f, S, y, t: ink if y < 2 else mix("301c2f", "af6755", max(0, f) * 0.8),
    )
    for j in range(2):
        loft([(11 + j * 2, x, 3.74, 3.67, z), (11.42 + j * 2, x, 3.74, 3.67, z)], "deaa89", 32, 1)
# far sleeve and resting hand
group("FarArm")
tube(
    [(-1, 127, -14, 6.13), (-6, 113, -16, 7.28), (-7, 106, -16, 7.93)], 1, "b79eb4", "eed2bc", "907996"
)
tube([(-7, 106, -16, 8), (-7, 101, -16, 7.8)], 1, navy, navy2, ink)
tube(
    [
        (-7, 102, -16, 4.56),
        (-9, 93, -16, 4.22),
        (-11, 75, -16, 2.49),
        (-12, 64, -15, 3.59),
        (-12, 57, -15, 1.33),
    ],
    1,
    "d28575",
    skin,
    shadow,
)
# upper arm and forearm pivot independently
group("Sleeve")
tube(
    [(-1, 129, 14, 4.65), (1.83, 125, 16, 7.04), (5.87, 115, 16, 7.78), (9.7, 108, 16, 8.45)],
    1,
    "e4d7df",
    "fff4d8",
    "b59fb9",
    42,
)
tube([(9.64, 108, 16, 8.61), (11.71, 104, 16, 8.34)], 1, navy2, "74506c", navy, 44)
for h in [105.18, 106.74]:
    x = 11.7 - (h - 104) * 0.52
    tube([(x, h, 16, 8.62), (x + 0.18, h - 0.36, 16, 8.61)], 1, pearl, white, "cc97aa", 44, 1)
tube([(10.5, 105.44, 16, 4.7), (12.91, 101, 16, 4.64)], 1, shade, skin, "bb5761", 28)
stroke([(-4, 116, 21, 0.01), (3, 115, 24, 1.45), (8, 116, 24, 0.01)], "b29fbd")
stroke([(3, 127, 23, 0.01), (3.6, 121, 24, 0.62), (9, 114, 23, 0.001)], "ffeecf")
# Embroidered blossom insignia.
oval(5.7, 115.15, 24.02, 3.06, 3.14, "8a7184")
oval(5.7, 115.15, 24.05, 2.91, 3, pearl)
oval(5.7, 115.15, 24.09, 2.56, 2.65, navy2)
for j in range(5):
    t = 2 * pi * j / 5 + 0.33
    oval(5.7 + 1.14 * cos(t), 115.15 + 1.14 * sin(t), 24.12, 0.97, 0.59, "ffaf74", t)
star(5.7, 115.15, 24.17, 0.91, pearl)
group("Arm")
marble(13, 101, 16, 4.72, 4.51, 4.51, skin, light, shade)
tube(
    [(13, 101, 16, 4.46), (19, 103.14, 15, 4.51), (27, 107.53, 13.55, 3.49), (36, 112.5, 12, 2.51)],
    1,
    skin,
    light,
    shade,
    36,
)
for j in range(3):
    x = 31 + j * 1.02
    y = 109.8 + j * 0.56
    tube(
        [(x, y, 12.86 - j * 0.16, 3.29 - j * 0.12), (x + 0.32, y + 0.14, 12.82 - j * 0.16, 3.3 - j * 0.12)],
        1,
        rubine if j != 1 else gold,
        "fff195",
        "782341",
        32,
        1,
    )
marble(33, 110.37, 15.87, 0.84, 0.84, 0.61, gold, white, "922d31")
group("Hand")
tube(
    [
        (35.03, 112, 12, 2.45),
        (38, 113.21, 12, 2.63),
        (41.3, 113.86, 12, 2.34),
        (43.4, 113.89, 12, 2.08),
        (44.8, 113.81, 12, 1.49),
        (45.74, 113.81, 12, 0.57),
    ],
    1,
    skin,
    light,
    shade,
    36,
)
for j in range(4):
    z = 9.39 + j * 1.81
    y = 114.49 - j * 0.49
    x = 53.4 - abs(j - 1) * 1.36
    tube(
        [
            (38.1, 113.31, 12 + (z - 12) * 0.34, 1.25),
            (40.9, 113.77 + (y - 113.77) * 0.64, 12 + (z - 12) * 0.56, 1.44),
            (43, y, z, 1.34),
            (47, y + 0.43, z, 0.97),
            (x - 2.2, y + 1.02, z, 0.79),
            (x - 0.21, y + 2.07, z, 0.64),
            (x + 0.12, y + 2.28, z, 0.51),
            (x + 0.33, y + 2.4, z, 0.19),
        ],
        1,
        skin,
        light,
        shade,
        32,
    )
    stroke(
        [
            (43.99, y + 0.72, z + 1.46, 0.003),
            (46.6, y + 0.94, z + 1.04, 0.07),
            (x - 2.14, y + 1.58, z + 0.78, 0.08),
            (x + 0.17, y + 2.91, z + 0.39, 0.005),
        ],
        "cb776e",
    )
    oval(x - 0.21, y + 1.99, z + 0.649, 0.565, 0.26, "f6ac9e", 0.59)
    stroke([(x - 0.48, y + 1.84, z + 0.66, 0.008), (x + 0.11, y + 2.23, z + 0.66, 0.058)], "fff5d5")
    stroke(
        [
            (46.73, y - 0.34, z + 0.86, 0.002),
            (47.23, y - 0.55, z + 0.69, 0.082),
            (48.11, y - 0.41, z + 0.62, 0.006),
        ],
        "c87670",
    )
tube(
    [
        (38.6, 113.32, 10, 1.83),
        (39.17, 115.58, 8.61, 1.33),
        (41.19, 118.36, 7.64, 1.17),
        (43.58, 119.75, 7.32, 0.78),
        (43.96, 119.79, 7.31, 0.22),
    ],
    1,
    shade,
    skin,
    shadow,
    24,
)
# Folded washi. The keel sits on the origin. Wings fold around the X hinges.
group("Keel")
for s in [-1, 1]:
    A = (-5.9, 2.6, 0)
    B = (4.41, 2.36, 0)
    C = (0.38, 3.16, s * 2.62)
    D = (-0.72, 6.3, 0)
    E = (-0.39, 0.1, 0)
    face([A, C, D], "ffc983")
    face([D, C, B], "fff9d8")
    face([E, C, B], "ea8848")
    face([A, C, E], "ac4552")
    # tail fan, long neck, folded beak
    T = (-13, 8.33, 0)
    face([(-3, 1.48, s * 0.64), T, (-2.24, 4.25, 0)], "fff1b8")
    face([(-3, 1.48, s * 0.64), T, (-4.51, 1.92, 0)], "ffbe65")
    H = (8.38, 10.77, 0)
    L = (8.62, 8.83, s * 0.66)
    face([(1.59, 2.58, 0), H, L, (4.46, 2.41, 0)], "ffce79")
    face([(4.41, 2.33, 0), L, H, (6.03, 3.73, 0)], "fff3b1")
    face([H, L, (12.13, 7.57, 0)], "fffde1")
    face([L, (8.15, 8.22, 0), (12.13, 7.57, 0)], "f58a43")
    stroke([(-12.67, 8.16, 0, 0.02), (-2.21, 4.29, 0, 0.11)], white, n=1)
    group("Wing" + ("Near" if s > 0 else "Far"))
    tip = (-5.74, 4.71, 16.2 * s)
    P = (-3.83, 2.5, s * 1.8)
    Q = (4.08, 2.67, s * 1.62)
    R = (0.12, 2.81, s * 2.83)
    face([P, tip, R], "ffbb68")
    face([R, tip, Q], "fffed5")
    face([P, R, Q], "f68534")
    for f in (0.69, 0.74):

        def at(p, t):
            return tuple(V(p).lerp(V(tip), t) + V((0, 0.04, 0)))

        for a, b in [(P, R), (R, Q)]:
            face([at(a, f), at(b, f), at(b, f + 0.02), at(a, f + 0.02)], "ec693a")
    # A vermilion seal repeats the flower on the courier's hairpin.
    U = V(Q) - V(R)
    W = V(tip) - V(R)
    normal = W.cross(U).normalized() * s
    center = V(R) + 0.281 * U + 0.39 * W + normal * 0.03
    X = U.normalized()
    Y = normal.cross(X)

    def point(a, r, h=0):
        return center + r * (X * cos(a) + Y * sin(a)) + normal * h

    for j in range(40):
        a = 2 * pi * j / 40
        face([center, point(a, 0.98), point(a + pi / 20, 0.98)], "c93732")
        face(
            [
                point(a, 0.8, 0.01),
                point(a, 0.86, 0.01),
                point(a + pi / 20, 0.86, 0.01),
                point(a + pi / 20, 0.8, 0.01),
            ],
            "ffc465",
        )
    for j in range(5):
        a = 2 * pi * j / 5
        face(
            [
                point(a, 0.04, 0.02),
                point(a - 0.4, 0.48, 0.02),
                point(a, 0.71, 0.02),
                point(a + 0.4, 0.48, 0.02),
            ],
            "ffef98",
        )
    group("Keel")
# Write one painted mesh per joint, so the Three.js scene keeps the draw count low.
mat = bpy.data.materials.new("Pigment")
mat.use_nodes = True
nodes = mat.node_tree.nodes
nodes.clear()
output = nodes.new("ShaderNodeOutputMaterial")
color = nodes.new("ShaderNodeVertexColor")
color.layer_name = "Pigment"
emit = nodes.new("ShaderNodeEmission")
mat.node_tree.links.new(color.outputs[0], emit.inputs[0])
mat.node_tree.links.new(emit.outputs[0], output.inputs[0])
for name, (v, p, c) in data.items():
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(v, [], p)
    attr = mesh.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    mesh.color_attributes.active_color = attr
    attr.data.foreach_set("color", [q for k in c for q in (*k, 1)])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    mesh.update()
out = str(ROOT / "assets/cast.glb")
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    export_materials="NONE",
    export_normals=False,
    export_vertex_color="ACTIVE",
    export_all_vertex_colors=True,
    export_yup=True,
)
# Bake the same performance and cameras for editing in Blender.
import runpy

runpy.run_path(str(ROOT / "tools/animate.py"))
