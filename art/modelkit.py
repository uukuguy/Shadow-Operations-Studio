"""Small hard-surface modelling tools shared by the harbor vehicles."""
import bpy
scene=bpy.context.scene

def finish(name, color, metal=0, rough=.3, emit=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    for key, value in [("Base Color", (*color, 1)), ("Metallic", metal),
                       ("Roughness", rough), ("Coat Weight", .44 * metal),
                       ("Emission Color", (*color, 1)), ("Emission Strength", emit)]:
        shader.inputs[key].default_value = value
    return m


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
