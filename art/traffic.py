"""Original city sedan, viewed along the street's projected lanes.
Run from the game directory with Blender 4.3, e.g.
blender -b --python-exit-code 1 -P art/traffic.py
"""
import bpy
from math import cos, sin, pi, radians
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def finish(name, color, metal=0, rough=.3, emit=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    for key, value in [("Base Color", (*color, 1)), ("Metallic", metal),
                       ("Roughness", rough), ("Coat Weight", .44 * metal),
                       ("Emission Color", (*color, 1)), ("Emission Strength", emit)]:
        shader.inputs[key].default_value = value
    return m


body = finish("Steel blue lacquer", (.105, .151, .215), .81, .27)
edge = finish("Sill trim", (.012, .015, .019), .47, .28)
black = finish("Rubber", (.006, .007, .011), .02, .61)
chrome = finish("Brushed aluminium", (.43, .48, .55), .91, .21)
glass = finish("Laminated glass", (.012, .029, .058), .7, .145)
red = finish("Rear running light", (1, .014, .004), .1, .3, 4.2)
amber = finish("Reflector", (1, .26, .021), .06, .31, 1)
white = finish("Front LED", (.57, .9, 1), .04, .18, 7)
plate = finish("Plate", (.025, .079, .21), .05, .34)


def shade(obj, material, width=0, smooth=False):
    if material:
        obj.data.materials.append(material)
    if smooth:
        for f in obj.data.polygons:
            f.use_smooth = True
    if width:
        bevel = obj.modifiers.new("Rolled edges", "BEVEL")
        bevel.width, bevel.segments = width, 3
        bevel.harden_normals = True
        obj.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
    return obj


def box(name, pos, dims, material, bevel=.01, spin=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler = spin
    return shade(obj, material, bevel)


def mesh(name, verts, faces, material, bevel=0):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    geo.update()
    obj = bpy.data.objects.new(name, geo)
    scene.collection.objects.link(obj)
    return shade(obj, material, bevel)


def wire(points, material, radius=.006):
    curve = bpy.data.curves.new("Detail", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    line = curve.splines.new("POLY")
    line.points.add(len(points)-1)
    for pt, pos in zip(line.points, points):
        pt.co = (*pos, 1)
    obj = bpy.data.objects.new("Detail", curve)
    scene.collection.objects.link(obj)
    curve.materials.append(material)


def loft(name, sections, material, bevel):
    # Sections from rear to front, counterclockwise in the y/z plane.
    verts, faces = [], []
    sides = len(sections[0][1])
    for i, (x, ys) in enumerate(sections):
        verts.extend((x, y, z) for y, z in ys)
        if i:
            a = (i-1) * sides
            for j in range(sides):
                b, c = a+j, a+(j+1) % sides
                faces.append((b, c, c+sides, b+sides))
    faces += [tuple(reversed(range(sides))), tuple(range(len(verts)-sides, len(verts)))]
    return mesh(name, verts, faces, material, bevel)


panels = []
for x, w, z in [(-2.34, .72, .87), (-2.21, .87, .995), (-1.85, .947, 1.04),
                (-1.35, .963, 1.038), (.32, .95, .975), (1.51, .965, .899),
                (2.06, .906, .804), (2.28, .80, .723), (2.34, .64, .653)]:
    panels.append((x, [(-w*.83, .205), (w*.83, .205), (w*.972, .35),
                       (w, .73*z), (w*.948, .90*z), (w*.84, z), (w*.47, z+.018),
                       (-w*.47, z+.018), (-w*.84, z), (-w*.948, .90*z),
                       (-w, .73*z), (-w*.972, .35)]))
loft("Body", panels, body, .045)
box("Floor", (0, 0, .246), (4.38, 1.62, .18), edge, .08)

# Swept windshield, tapered roof and a large backlight.
back = [(-1.87, .80, 1.014), (-1.53, .778, 1.238), (-1.04, .717, 1.467),
        (-.75, .723, 1.504), (.16, .714, 1.49), (.39, .721, 1.449),
        (1.05, .787, 1.016), (1.18, .783, .936)]
sections = []
for x, w, z in back:
    sections.append((x, [(-.86, .89), (.86, .89), (w, z-.043), (w-.09, z),
                         (0, z+.027), (-w+.09, z), (-w, z-.043)]))
loft("Cabin", sections, glass, .024)
box("Roof", (-.351, 0, 1.512), (1.477, 1.375, .055), body, .025, (0, .007, 0))
box("Skylight", (-.18, 0, 1.548), (.79, 1.235, .013), glass, .006, (0, .007, 0))
box("Rear spoiler", (-2.232, 0, 1.008), (.13, 1.535, .038), body, .017)
box("Rear glass brake light", (-1.162, 0, 1.455), (.028, .74, .019), red, .008)
for i in range(7):
    x = -1.76 + .078*i
    z = 1.014 + (x+1.87)*.62
    wire([(x, -.633, z-.014), (x, 0, z+.027), (x, .633, z-.014)], edge, .0035)
# Tapered glass trim and exterior detailing.
for side in (-1, 1):
    def points(coords):
        return [(x, side*y, z) for x, y, z in coords]
    wire(points([(-1.79, .84, 1.018), (-1.041, .714, 1.435), (-.75, .721, 1.486),
                 (.166, .716, 1.476), (.377, .723, 1.425), (1.152, .835, .938)]), body, .047)
    wire(points([(-1.57, .83, 1.036), (-.954, .738, 1.418), (.256, .737, 1.415),
                 (1.03, .835, .971), (-.26, .864, .986), (-1.57, .83, 1.036)]), chrome, .0115)
    wire(points([(-.224, .853, .986), (-.255, .724, 1.456)]), edge, .040)
    wire(points([(-1.364, .842, 1.04), (-.913, .715, 1.452)]), body, .050)
    for j, x in enumerate([-.277, 1.092, -1.36]):
        wire(points([(x, .827, .989-.053*x), (x-.01, .954, .725),
                     (x-.032, .94, .47), (x+.012, .904, .303)]), edge, .008)
    for x in [-1.107, -.044]:
        box("Handle", (x, .939*side, .839-.029*x), (.207, .044, .042), chrome, .018)
    wire(points([(-1.9, .946, .804), (-.53, .961, .772), (1.947, .941, .664)]), chrome, .007)
    box("Sill", (0, .935*side, .259), (2.469, .087, .111), edge, .027)
    box("Sill strip", (0, .984*side, .291), (2.42, .013, .024), chrome, .005)
    wire(points([(.79, .80, 1), (.736, 1.023, 1.077)]), edge, .032)
    box("Mirror", (.736, 1.023*side, 1.081), (.165, .188, .116), body, .052)
    box("Mirror strip", (.801, 1.07*side, 1.084), (.04, .104, .016), amber, .006)
    wire(points([(1.093, .737, .968), (1.659, .692, .91), (2.174, .615, .781)]), edge, .009)
    # Lights wrap around the flank so that they remain visible at a shallow angle.
    wire(points([(-2.36, .22, .795), (-2.335, .692, .802),
                 (-2.196, .849, .838), (-1.94, .922, .856)]), edge, .078)
    wire(points([(-2.383, .25, .815), (-2.374, .699, .819),
                 (-2.189, .903, .855), (-1.938, .977, .867)]), red, .025)
    wire(points([(-2.374, .59, .752), (-2.368, .692, .753),
                 (-2.19, .906, .786), (-2.037, .955, .792)]), red, .019)
    wire(points([(1.933, .894, .719), (2.172, .819, .67), (2.321, .621, .654)]), white, .029)
    box("Exhaust", (-2.314, .608*side, .283), (.156, .202, .084), chrome, .022)
    box("Exhaust liner", (-2.395, .608*side, .283), (.018, .153, .062), black)
    box("Bumper light", (-2.329, side*.643, .451), (.055, .242, .037), red)
    for xx in (-1.465, 1.455):
        def hub(name, radius, depth, yy, material, bev):
            bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth,
                location=(xx, side*yy, .358), rotation=(pi/2, 0, 0))
            shade(bpy.context.object, material, bev)
            bpy.context.object.name = name
        hub("Wheel arch", .411, .14, .915, edge, .025)
        hub("Tyre", .356, .207, .909, black, .03)
        hub("Rim", .245, .025, 1.016, chrome, .01)
        hub("Disc", .218, .024, 1.021, edge, .01)
        for j in range(8):
            a = j*pi/4
            box("Spoke", (xx+.125*sin(a), 1.04*side, .358+.125*cos(a)), (.037, .016, .189),
                chrome, .007, (0, a+.084, 0))
        hub("Cap", .07, .039, 1.031, chrome, .013)
box("Plate surround", (-2.36, 0, .562), (.04, .543, .17), black, .014)
box("Plate", (-2.385, 0, .562), (.018, .456, .134), plate)
for i in range(6):
    box("Type", (-2.395, -.159 + i*.06, .562), (.006, .022, .059), chrome, 0)
box("Bumper", (-2.32, 0, .353), (.153, 1.601, .102), edge, .042)
box("Brightwork", (-2.396, 0, .396), (.009, 1.399, .018), chrome, 0)
box("License lamp", (-2.373, 0, .662), (.023, .18, .012), white, .004)


world = bpy.data.worlds.new("Night")
scene.world = world
world.use_nodes = True
world.node_tree.nodes.get("Background").inputs["Color"].default_value = (.113, .145, .25, 1)
target = Vector((0, 0, .74))
for xyz, power, size, height, tint in [
    ((-3.8, -3.8, 4), 230, 5, 4, (.73, .82, 1)),
    ((2.4, 2.2, 6), 520, 4.8, .8, (.7, .855, 1)),
    ((-2, 3.1, 1.7), 190, .56, 4.6, (1, .087, .054)),
    ((1, -4, 2.3), 165, 1.7, 3, (1, .46, .18)),
    ((4, -1, 2), 145, 1.3, 4, (.15, .58, 1)),
    ((-4.5, 1, 2.5), 118, 2, 1.8, (1, .51, .292))]:
    lamp = bpy.data.lights.new("Shopfront", type='AREA')
    lamp.energy, lamp.color, lamp.shape = power, tint, 'RECTANGLE'
    lamp.size = size
    lamp.size_y = height
    o = bpy.data.objects.new("Lamp", lamp)
    scene.collection.objects.link(o)
    o.location = xyz
    o.rotation_euler = (target-o.location).to_track_quat('-Z', 'Y').to_euler()
data = bpy.data.cameras.new("Street")
cam = bpy.data.objects.new("Camera", data)
scene.collection.objects.link(cam)
scene.camera = cam
el, az = radians(32.2), radians(38.55)
toward = Vector((-sin(az)*cos(el), -cos(az)*cos(el), sin(el)))
cam.location = target + toward*21
cam.rotation_euler = (-toward).to_track_quat('-Z', 'Y').to_euler()
data.type = 'ORTHO'
data.ortho_scale = 6
scene.render.engine = 'CYCLES'
scene.cycles.samples = 56
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.resolution_x, scene.render.resolution_y = 448, 308
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 96
scene.render.filepath = bpy.path.abspath('//assets/sedan.webp')
bpy.ops.render.render(write_still=True)
