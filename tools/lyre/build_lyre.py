import math
import sys

import bpy

STRING_SPACING = 1.5
STRING_COUNT = 5
CROSSBAR_HEIGHT = 12.6
BRIDGE_HEIGHT = -10.2
TAIL_HEIGHT = -13
ARM_PATH = [
    (3.6, -11.2, 1.15),
    (7.2, -7.4, 1.0),
    (8.6, -1.6, 0.8),
    (7.1, 5.0, 0.62),
    (6.0, 10.0, 0.58),
    (6.5, 13.4, 0.62),
    (8.1, 15.6, 0.36),
]


def from_scene(x, y, z):
    return (x, -z, y)


def material(name, color, metallic, roughness):
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    shader = result.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return result


def shade_smooth(obj):
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def add_tube(name, points, surface):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 14
    curve.bevel_depth = 1
    curve.bevel_resolution = 6
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for target, (x, y, z, radius) in zip(spline.bezier_points, points):
        target.co = from_scene(x, y, z)
        target.radius = radius
        target.handle_left_type = target.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(surface)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    shade_smooth(obj)
    obj.select_set(False)
    return obj


def power(value, exponent):
    return math.copysign(abs(value) ** exponent, value)


def add_soundbox(surface):
    rings, sides = 28, 72
    vertices = []
    for ring in range(rings + 1):
        depth_angle = math.pi * (ring / rings - 0.5)
        for side in range(sides):
            angle = 2 * math.pi * side / sides
            reach = power(math.cos(depth_angle), 0.42)
            x = 7.3 * reach * power(math.cos(angle), 0.82)
            y = -12.6 + 4.7 * reach * power(math.sin(angle), 0.82)
            z = 1.0 * power(math.sin(depth_angle), 0.7) - 0.55
            vertices.append(from_scene(x, y, z))
    faces = []
    for ring in range(rings):
        for side in range(sides):
            following = (side + 1) % sides
            faces.append((ring * sides + side, ring * sides + following, (ring + 1) * sides + following, (ring + 1) * sides + side))
    mesh = bpy.data.meshes.new("Soundbox")
    mesh.from_pydata(vertices, [], faces)
    mesh.validate()
    obj = bpy.data.objects.new("Soundbox", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(surface)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    shade_smooth(obj)
    obj.select_set(False)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body = material("Body", (0.2, 0.2, 0.2), 1.0, 0.3)
    chrome = material("Chrome", (0.8, 0.8, 0.8), 1.0, 0.18)

    add_soundbox(body)
    for side in (-1, 1):
        add_tube("Arm", [(side * x, y, -1.0, radius) for x, y, radius in ARM_PATH], body)
    add_tube("Crossbar", [(-8.6, CROSSBAR_HEIGHT, 0.1, 0.48), (0, CROSSBAR_HEIGHT, 0.1, 0.42), (8.6, CROSSBAR_HEIGHT, 0.1, 0.48)], chrome)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.72, location=from_scene(side * 8.7, CROSSBAR_HEIGHT, 0.1))
        bpy.context.object.data.materials.append(chrome)
        shade_smooth(bpy.context.object)
    add_tube("Bridge", [(-3.9, BRIDGE_HEIGHT, 0.5, 0.26), (0, BRIDGE_HEIGHT + 0.25, 0.55, 0.32), (3.9, BRIDGE_HEIGHT, 0.5, 0.26)], chrome)
    add_tube("Tailpiece", [(-3.7, TAIL_HEIGHT, 0.75, 0.42), (0, TAIL_HEIGHT - 0.2, 0.75, 0.5), (3.7, TAIL_HEIGHT, 0.75, 0.42)], chrome)
    for index in range(STRING_COUNT):
        x = (index - (STRING_COUNT - 1) / 2) * STRING_SPACING
        add_tube("Peg", [(x, CROSSBAR_HEIGHT, 0.35, 0.36), (x, CROSSBAR_HEIGHT + 0.9, 0.35, 0.22), (x, CROSSBAR_HEIGHT + 1.5, 0.35, 0.4)], chrome)

    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True, export_yup=True, export_texcoords=False)


build(sys.argv[sys.argv.index("--") + 1])
