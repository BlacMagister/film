"""Add editable motion to the Blender master. Run from studio.py after GLB export."""

import bpy, json, math, os, subprocess
import numpy as np
from mathutils import Matrix
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
subprocess.run(["node", "tools/bake.mjs"], check=True)
timeline = json.loads((ROOT / "build/camera.json").read_text())
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_end = len(timeline["frames"])
sound = scene.sequence_editor_create().sequences.new_sound(
    "Surat Langit", str(ROOT / "assets/surat-langit.m4a"), 1, 1
)
sound.sound.pack()
scene.sync_mode = "AUDIO_SYNC"
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
scene.render.resolution_percentage = 100
scene.render.engine = "CYCLES"
scene.cycles.samples = 1
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.render.filepath = "//build/blender/"
scene.world = bpy.data.worlds.new("Senja")
scene.world.color = (0.014, 0.025, 0.084)
for frame, label in timeline["shots"]:
    scene.timeline_markers.new(label, frame=frame + 1)
camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Kamera utama"))
scene.collection.objects.link(camera)
camera.data.sensor_fit = "VERTICAL"
camera.data.sensor_height = 32
camera.data.lens = 16 / math.tan(math.radians(16.5))
camera.data.clip_start = 1
camera.data.clip_end = 5200
scene.camera = camera


def folder(name):
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    return collection


girl = folder("01  /  Pengirim")
bird = folder("02  /  Surat")
flock = folder("03  /  Kawanan")
env = folder("04  /  Tanjung")


def regroup(obj, folder):
    for c in tuple(obj.users_collection):
        c.objects.unlink(obj)
    folder.objects.link(obj)


def linear(palette):
    return np.where(palette <= 0.04045, palette / 12.92, ((palette + 0.055) / 1.055) ** 2.4)


def get_array(mesh):
    tmp = np.empty(len(mesh.vertices) * 3, dtype="f")
    mesh.vertices.foreach_get("co", tmp)
    return tmp.reshape((-1, 3))


def recolor(mesh):
    values = mesh.color_attributes["Pigment"].data
    rgba = np.empty(len(values) * 4, dtype="f")
    values.foreach_get("color", rgba)
    rgba = rgba.reshape((-1, 4))
    rgba[:, :3] = linear(rgba[:, :3])
    values.foreach_set("color", rgba.ravel())


for ob in list(scene.objects):
    if ob.type != "MESH":
        continue
    regroup(ob, bird if ob.name in ["WingNear", "WingFar", "Keel"] else girl)
    recolor(ob.data)
for name in timeline["frames"][0]["pose"]:
    if "_" in name:
        src = bpy.data.objects[name.split("_")[0]]
        flock.objects.link(bpy.data.objects.new(name, src.data))

# Three.js uses Y-up world coordinates, Blender uses Z-up.
axis = Matrix.Rotation(math.pi / 2, 4, "X")
inv = axis.inverted()


def matrix(values):
    return Matrix([values[j : j + 4] for j in range(0, 16, 4)]).transposed()


buf = np.fromfile("build/cape.bin", dtype="<f4")
n = len(buf) // 7
coords = buf[: 3 * n].reshape((-1, 3))
colors = buf[3 * n : 6 * n].reshape((-1, 3))
sway = buf[6 * n :]
mesh = bpy.data.meshes.new("Cape")
mesh.from_pydata(coords.tolist(), [], np.arange(n).reshape((-1, 3)).tolist())
mesh.transform(axis)
shade = mesh.color_attributes.new("Pigment", "FLOAT_COLOR", "POINT")
lit = np.exp(-np.abs(coords[:, 0] - 96) * 0.009)[:, None]
rgb = linear(colors * (0.68 + 0.29 * lit) + lit * np.array([0.145, 0.065, 0.014]))
shade.data.foreach_set("color", np.column_stack((rgb, np.ones(n))).astype("f").ravel())
mesh.materials.append(bpy.data.materials["Pigment"])
mesh.update()
cape = bpy.data.objects.new("Cape", mesh)
env.objects.link(cape)

# Camera-bound backplate with packed image data.
mesh = bpy.data.meshes.new("Teluk")
mesh.from_pydata([(-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0)], [], [(0, 1, 2, 3)])
uv = mesh.uv_layers.new(name="UVMap")
uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
plane = bpy.data.objects.new("Teluk", mesh)
plane.parent = camera
env.objects.link(plane)
material = bpy.data.materials.new("Cakrawala")
material.use_nodes = True
nodes = material.node_tree.nodes
nodes.clear()
out = nodes.new("ShaderNodeOutputMaterial")
emit = nodes.new("ShaderNodeEmission")
image = nodes.new("ShaderNodeTexImage")
image.image = bpy.data.images.load(str(ROOT / "assets/bay.png"))
image.image.pack()
material.node_tree.links.new(image.outputs[0], emit.inputs["Color"])
material.node_tree.links.new(emit.outputs[0], out.inputs[0])
mesh.materials.append(material)

# Shape key pairs implement a travelling wave without storing per-frame meshes.
keys = []


def key(obj, name, off, weight):
    if not obj.data.shape_keys:
        obj.shape_key_add(name="Basis", from_mix=False)
    shape = obj.shape_key_add(name=name, from_mix=False)
    shape.slider_min = -3
    shape.slider_max = 3
    co = get_array(obj.data)
    for j, d in enumerate(off):
        co[:, j] += d
    shape.data.foreach_set("co", co.ravel())
    keys.append((shape, weight))


def wave(obj, name, idx, amplitude, angle, frequency):
    for j in [0, 1]:
        off = [0, 0, 0]
        off[idx] = amplitude * np.sin(angle + j * math.pi / 2)
        key(
            obj,
            name + str(j + 1),
            off,
            lambda t, w, s, f=frequency, k=j: w * math.cos(f * t - k * math.pi / 2),
        )


def smooth(u):
    x = np.clip(u, 0, 1)
    return x * x * (3 - 2 * x)


for name in ["Tresses", "Side", "Ribbon", "Pleats", "Fringe", "Smile", "Hand", "Cape"]:
    obj = bpy.data.objects[name]
    x, neg_z, y = get_array(obj.data).T
    z = -neg_z
    if name in ["Tresses", "Side", "Ribbon"]:
        d = np.maximum(0, -x - 7)
        a = -d * 0.126 + y * 0.024 + z * 0.056
        f = {"Tresses": 1, "Side": 0.44, "Ribbon": 0.86}[name]
        wave(obj, "Angin ", 2, 0.07 * f * d, a, 4.9)
        wave(obj, "Ombak ", 2, 0.036 * f * d, a * 0.53, 4.9 * 0.53)
        wave(obj, "Kibar ", 1, -0.068 * f * d, a * 0.76, 4.9 * 0.76)
        if name == "Tresses":
            key(obj, "Berat", [0, 0, -0.14 * d], lambda *args: 1)
    if name == "Pleats":
        a = smooth((97 - y) / 45)
        key(obj, "Angkat", [-a * 2.8, 0, 1.3 * a], lambda t, w, s: w)
        wave(obj, "Lipat ", 0, -a * 2.1, z * 0.13, 4)
        wave(obj, "Keliman ", 2, 1.3 * a, x * 0.15, 4)
    if name == "Fringe":
        wave(obj, "Poni ", 0, -0.33 * smooth((10 - y) / 10), x * 0.55, 3.7)
    if name == "Smile":
        key(
            obj,
            "Senyum",
            [0, 0, (1 - smooth((x - 5.9) / 2.9)) * (0.88 - 0.16 * (x - 5.9))],
            lambda t, w, s: s,
        )
    if name == "Hand":
        a = smooth((x - 44) / 10)
        key(obj, "Lepas", [0, 0, 0.83 * a], lambda t, w, s: smooth((t - 11.3) / 1.9))
        for i in range(2):
            key(
                obj,
                "Jari " + str(i + 1),
                [0, 0, 0.39 * a * np.sin(1.2 * z + i * math.pi / 2)],
                lambda t, w, s, i=i: math.cos(2 * t - i * math.pi / 2),
            )
    if name == "Cape":
        wave(obj, "Rumput ", 0, sway * 3.48, z * 0.12 + x * 0.035, 3.85)
        key(obj, "Sejuk", [-2.7 * sway, 0, 0], lambda t, w, s: w)

prev = {}


def animate(ob, mat, n):
    p, q, s = mat.decompose()
    if ob.name in prev and q.dot(prev[ob.name]) < 0:
        q.negate()
    prev[ob.name] = q
    ob.rotation_mode = "QUATERNION"
    ob.location = p
    ob.rotation_quaternion = q
    ob.scale = s
    for prop in ("location", "rotation_quaternion", "scale"):
        ob.keyframe_insert(prop, frame=n)


visibility = {}
for frame in timeline["frames"]:
    n = frame["n"]
    for name, transform in frame["pose"].items():
        ob = bpy.data.objects[name]
        hidden = transform is None
        if visibility.get(name) != hidden:
            ob.hide_render = ob.hide_viewport = hidden
            ob.keyframe_insert("hide_render", frame=n)
            ob.keyframe_insert("hide_viewport", frame=n)
            visibility[name] = hidden
        if not hidden and name != "Cape":
            animate(ob, axis @ matrix(transform) @ inv, n)
    for shape, fn in keys:
        shape.value = fn((n - 1) / 24, frame["wind"], frame["smile"])
        shape.keyframe_insert("value", frame=n)
    animate(camera, axis @ matrix(frame["camera"]), n)
    u, v, k, blur = frame["backdrop"]
    height = 4000 * 32 / camera.data.lens / k
    width = height * 16 / 9
    plane.location = ((0.5 - u) * width, (0.5 - v) * height, -4000)
    plane.scale = (width, height, 1)
    plane.keyframe_insert("location", frame=n)
    plane.keyframe_insert("scale", frame=n)
for action in bpy.data.actions:
    for curve in action.fcurves:
        if curve.data_path.startswith("hide_"):
            continue
        for k in curve.keyframe_points:
            k.interpolation = "LINEAR"
scene.frame_set(275)
for a in bpy.context.screen.areas:
    if a.type == "VIEW_3D":
        a.spaces.active.region_3d.view_perspective = "CAMERA"
        a.spaces.active.shading.light = "FLAT"
        a.spaces.active.shading.color_type = "VERTEX"
        a.spaces.active.overlay.show_overlays = False
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "Surat-Langit.blend"), compress=True)
