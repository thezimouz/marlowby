"""Renders the Marlowby box items with Blender (Cycles), transparent PNGs.
Run: /tmp/bl/bin/python items.py OUTDIR [names...]"""
import bpy, sys, math, random, os
from mathutils import Vector
OUT = sys.argv[1]; ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48
    try: sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.film_transparent = True
    sc.render.resolution_x = 640; sc.render.resolution_y = 800; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Filmic"
    try: sc.view_settings.look = "Filmic - Medium High Contrast"
    except Exception:
        try: sc.view_settings.look = "Medium High Contrast"
        except Exception: pass
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.95, 0.9, 0.82, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.3
    # key light, fill, rim
    for loc, en, sz in [((3, -4, 6), 550, 3), ((-5, -2, 3), 250, 4), ((0, 5, 4), 500, 2)]:
        bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object
        L.data.energy = en; L.data.size = sz
        L.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        L.data.color = (1, 0.95, 0.88)
    # camera tilted down like the website view
    bpy.ops.object.camera_add(location=(0, -9.5, 4.6)); cam = bpy.context.object
    cam.data.lens = 85; sc.camera = cam
    return sc, cam

def aim(cam, target, h):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 85 * 2.3 / h

def mat(name, color, rough=0.5, metal=0.0, trans=0.0, ior=1.45, emit=None, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    for k in ("Transmission Weight", "Transmission"):
        if k in b.inputs: b.inputs[k].default_value = trans
    b.inputs["IOR"].default_value = ior
    if emit:
        for k in ("Emission Color", "Emission"):
            if k in b.inputs: b.inputs[k].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 6
    if sss and "Subsurface Weight" in b.inputs: b.inputs["Subsurface Weight"].default_value = sss
    return m

def noise_mat(name, c1, c2, scale=40, rough=0.6):
    """Color with a speckle (glazed ceramic, kraft paper)."""
    m = mat(name, c1, rough); nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexNoise"); tex.inputs["Scale"].default_value = scale
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.45; ramp.color_ramp.elements[0].color = (*c1, 1)
    ramp.color_ramp.elements[1].position = 0.75; ramp.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m

def cyl(r, h, z=0, m=None, verts=64, bevel=0.0, name="c", x=0, y=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z + h / 2), vertices=verts)
    o = bpy.context.object; o.name = name
    if bevel:
        mod = o.modifiers.new("b", "BEVEL"); mod.width = bevel; mod.segments = 4; mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    if m: o.data.materials.append(m)
    return o

def box(sx, sy, sz, z=0, m=None, bevel=0.02, x=0, y=0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2), rotation=rot)
    o = bpy.context.object; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL"); mod.width = bevel; mod.segments = 4
    bpy.ops.object.shade_smooth()
    if m: o.data.materials.append(m)
    return o

def render(name, target, h):
    sc = bpy.context.scene
    aim(sc.camera, target, h)
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("rendered", name)

GOLD = (0.83, 0.62, 0.25); NAVY = (0.02, 0.035, 0.09); CREAM = (0.95, 0.91, 0.82); KRAFT = (0.62, 0.45, 0.28)

def honey():
    sc, cam = reset()
    glass = mat("glass", (1, 1, 1), 0.02, trans=1.0, ior=1.5)
    honey = mat("honey", (0.95, 0.5, 0.05), 0.1, trans=0.85, ior=1.48)
    cyl(0.62, 1.35, 0, glass, bevel=0.06, name="jar")
    cyl(0.56, 1.15, 0.05, honey, name="honey")
    cyl(0.6, 0.28, 1.35, mat("lid", GOLD, 0.25, metal=1.0), bevel=0.04, name="lid")
    cyl(0.635, 0.5, 0.35, mat("label", CREAM, 0.7), name="label")
    cyl(0.64, 0.08, 0.6, mat("band", NAVY, 0.5), name="band")
    render("honey", (0, 0, 0.85), 2.0)

def coffee():
    sc, cam = reset()
    kraft = noise_mat("kraft", (0.42, 0.26, 0.13), (0.33, 0.2, 0.1), 120, 0.85)
    bag = box(1.15, 0.6, 1.9, 0, kraft, 0.08)
    sm = bag.modifiers.new("s", "SIMPLE_DEFORM"); sm.deform_method = "TAPER"; sm.factor = -0.25; sm.deform_axis = "Z"
    box(1.18, 0.5, 0.18, 1.88, kraft, 0.03)                      # folded top
    box(0.78, 0.02, 0.8, 0.45, mat("lab", NAVY, 0.6), 0.01, y=-0.31)   # label
    box(0.6, 0.025, 0.08, 0.95, mat("gl", GOLD, 0.3, metal=1), 0.005, y=-0.32)
    render("coffee", (0, 0, 1.0), 2.4)

def mug():
    sc, cam = reset()
    glaze = noise_mat("glaze", (0.03, 0.06, 0.15), (0.75, 0.7, 0.6), 60, 0.25)
    m = cyl(0.62, 1.15, 0, glaze, bevel=0.05, name="mug")
    inner = cyl(0.54, 1.1, 0.12, mat("in", CREAM, 0.3), name="inner")
    mod = m.modifiers.new("bo", "BOOLEAN"); mod.object = inner; mod.operation = "DIFFERENCE"
    inner.hide_render = True
    cyl(0.545, 0.02, 0.12, mat("bot", CREAM, 0.3))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.32, minor_radius=0.075, location=(0.66, 0, 0.6), rotation=(math.pi / 2, 0, 0))
    h = bpy.context.object; h.data.materials.append(glaze); bpy.ops.object.shade_smooth()
    cyl(0.63, 0.06, 0.0, mat("foot", (0.75, 0.62, 0.45), 0.8))
    render("mug", (0.1, 0, 0.6), 1.8)

def candle():
    sc, cam = reset()
    amber = mat("amber", (0.55, 0.28, 0.08), 0.05, trans=0.9, ior=1.5)
    cyl(0.55, 1.05, 0, amber, bevel=0.04, name="glass")
    cyl(0.5, 0.95, 0.03, mat("wax", (0.97, 0.93, 0.85), 0.4, sss=0.4), name="wax")
    cyl(0.02, 0.16, 0.98, mat("wick", (0.1, 0.08, 0.06), 0.9))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(0, 0, 1.24)); f = bpy.context.object
    f.scale = (1, 1, 2.2); f.data.materials.append(mat("flame", (1, 0.7, 0.3), emit=(1, 0.6, 0.2)))
    cyl(0.565, 0.45, 0.3, mat("lab", CREAM, 0.7))
    cyl(0.57, 0.05, 0.62, mat("g", GOLD, 0.3, metal=1))
    render("candle", (0, 0, 0.7), 1.8)

def sauce():
    sc, cam = reset()
    glass = mat("glass", (1, 1, 1), 0.02, trans=1.0, ior=1.5)
    red = mat("red", (0.7, 0.05, 0.03), 0.1, trans=0.6)
    cyl(0.33, 1.4, 0, glass, bevel=0.06); cyl(0.3, 1.3, 0.03, red)
    bpy.ops.mesh.primitive_cone_add(radius1=0.33, radius2=0.12, depth=0.5, location=(0, 0, 1.65), vertices=64)
    c = bpy.context.object; c.data.materials.append(glass); bpy.ops.object.shade_smooth()
    cyl(0.12, 0.5, 1.8, glass); cyl(0.105, 0.48, 1.75, red)
    cyl(0.14, 0.3, 2.25, mat("cap", GOLD, 0.25, metal=1), bevel=0.02)
    cyl(0.335, 0.6, 0.35, mat("lab", CREAM, 0.7)); cyl(0.34, 0.1, 0.45, mat("n", NAVY, 0.5))
    render("sauce", (0, 0, 1.25), 2.9)

def chocolate():
    sc, cam = reset()
    foil = mat("foil", GOLD, 0.2, metal=1.0)
    paper = noise_mat("wrap", (0.45, 0.06, 0.08), (0.38, 0.04, 0.06), 30, 0.6)
    b = box(1.5, 0.7, 0.18, 0, foil, 0.02, rot=(math.radians(-62), 0, 0))
    w = box(1.0, 0.74, 0.2, 0, paper, 0.01, rot=(math.radians(-62), 0, 0))
    for o in (b, w): o.location.z += 0.4
    box(0.5, 0.01, 0.12, 0, mat("seal", GOLD, 0.3, metal=1), 0.0, y=-0.43, rot=(math.radians(-62), 0, 0)).location.z += 0.55
    render("chocolate", (0, 0, 0.55), 1.6)

def scroll():
    sc, cam = reset()
    paper = noise_mat("map", (0.93, 0.87, 0.72), (0.82, 0.72, 0.55), 18, 0.8)
    r = cyl(0.22, 1.7, 0, paper, name="roll"); r.rotation_euler = (0, math.radians(70), math.radians(20)); r.location = (0, 0, 0.5)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.235, minor_radius=0.03, location=(0, 0, 0.5), rotation=(0, math.radians(70 + 90), math.radians(20)))
    t = bpy.context.object; t.data.materials.append(mat("twine", (0.55, 0.12, 0.1), 0.8))
    render("scroll", (0, 0, 0.5), 1.7)

def vase():
    sc, cam = reset()
    clay = noise_mat("clay", (0.55, 0.2, 0.08), (0.4, 0.13, 0.05), 90, 0.55)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.55, location=(0, 0, 0.55), segments=64, ring_count=32)
    v = bpy.context.object; v.scale = (1, 1, 1.15); v.data.materials.append(clay); bpy.ops.object.shade_smooth()
    cyl(0.2, 0.5, 1.05, clay, bevel=0.03); cyl(0.27, 0.08, 1.52, clay, bevel=0.03)
    cyl(0.56, 0.08, 0.55, mat("stripe", CREAM, 0.4))
    render("vase", (0, 0, 0.8), 2.0)

def postcard():
    sc, cam = reset()
    card = box(1.3, 0.03, 0.9, 0, mat("card", CREAM, 0.7), 0.005, rot=(math.radians(-15), 0, math.radians(8)))
    card.location.z += 0.05
    box(1.1, 0.01, 0.55, 0, mat("pic", (0.08, 0.25, 0.45), 0.6), 0.0, y=-0.03, rot=(math.radians(-15), 0, math.radians(8))).location.z += 0.33
    box(0.2, 0.012, 0.25, 0, mat("st", (0.75, 0.15, 0.12), 0.6), 0.0, x=0.45, y=-0.05, rot=(math.radians(-15), 0, math.radians(8))).location.z += 0.6
    render("postcard", (0, 0, 0.5), 1.4)

def crinkle():
    """Shredded crinkle paper filler, seen from above (used to fill the open box)."""
    sc, cam = reset()
    sc.render.resolution_x = 1024; sc.render.resolution_y = 1024; sc.cycles.samples = 32
    random.seed(4)
    cols = [mat("k1", (0.66, 0.48, 0.3), 0.7), mat("k2", (0.58, 0.41, 0.25), 0.7), mat("k3", GOLD, 0.25, metal=1.0), mat("k4", (0.92, 0.86, 0.74), 0.6), mat("k5", NAVY, 0.6)]
    weights = [0.32, 0.3, 0.14, 0.16, 0.08]
    for i in range(1700):
        bpy.ops.curve.primitive_bezier_curve_add(location=(random.uniform(-2.2, 2.2), random.uniform(-2.2, 2.2), random.uniform(0, 0.35)))
        c = bpy.context.object
        for p in c.data.splines[0].bezier_points:
            p.co.z += random.uniform(-0.15, 0.15)
            p.handle_left.z += random.uniform(-0.5, 0.5); p.handle_right.z += random.uniform(-0.5, 0.5)
            p.handle_left.y += random.uniform(-0.4, 0.4); p.handle_right.y += random.uniform(-0.4, 0.4)
        c.scale = (random.uniform(0.25, 0.45),) * 3
        c.rotation_euler = (random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4), random.uniform(0, math.pi))
        c.data.bevel_depth = 0.035; c.data.bevel_resolution = 1; c.data.resolution_u = 6
        c.scale = (random.uniform(0.35, 0.6), random.uniform(0.35, 0.6), 0.6)
        c.data.materials.append(random.choices(cols, weights)[0])
    cam.location = (0, 0, 10); cam.rotation_euler = (0, 0, 0); cam.data.type = "ORTHO"; cam.data.ortho_scale = 4.2
    sc.render.film_transparent = False
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.11, 0.06, 1)
    sc.render.filepath = os.path.join(OUT, "crinkle.png"); bpy.ops.render.render(write_still=True); print("rendered crinkle")

ALL = {"honey": honey, "coffee": coffee, "mug": mug, "candle": candle, "sauce": sauce, "chocolate": chocolate,
       "scroll": scroll, "vase": vase, "postcard": postcard, "crinkle": crinkle}
for n, f in ALL.items():
    if not ONLY or n in ONLY: f()
