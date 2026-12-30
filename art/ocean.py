"""Bathymetric launches and moored weather station, 16 yaw angles.
blender -b -t 4 --python-exit-code 1 -P art/ocean.py
"""
import sys,os,math,bpy
from mathutils import Vector,Matrix
from math import cos,sin,pi,radians
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
from modelkit import finish,box,wire,loft,shade
scene=bpy.context.scene
sea=finish("Deep blue",(.01,.053,.12),.43)
cork=finish("Fenders",(.012,.017,.024),.03,.56)
ivory=finish("Enamel",(.931,.849,.593),.34)
glass=finish("Glazing",(.006,.093,.121),.63)
steel=finish("Chromium",(.367,.49,.601),.7)
light=finish("Lamp",(.97,.56,.146),.06,.11,3.21)
warm=finish("Port",(.93,.078,.016),0,.5,3.1)
cold=finish("Starboard",(.138,1,.846),0,.45,3.1)
copper=finish("Bright brass",(.72,.335,.05),.68)
colors=[finish("Marine green",(.016,.568,.431),.27,.281,.01),finish("Amber",(.999,.341,.042),.17,.27,.099)]
def can(pos,r,h,m,j=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=h,location=pos,rotation=j)
    shade(bpy.context.object,m,.018,True)
def tube(pos,r,t,m,j=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=pos,rotation=j,major_segments=24,minor_segments=8)
    shade(bpy.context.object,m,0,True)

def launch(col,n):
    profile=[(-3.5,.886,.871),(-3.31,1.14,.78),(-2.91,1.18,.739),
             (1.717,1.183,.782),(2.401,.992,.876),(3.18,.526,.968),(3.56,.058,1.049)]
    def hull(z,h,r,s,finish):
        loft('Hull',[(x,[(-y*r,w*z),(y*r,w*z),(y*s,w*h),(-y*s,w*h)]) for x,y,w in profile],finish,.022)
    hull(0,.35,.83,.95,sea)
    hull(.34,.81,.95,1,col)
    hull(.8,1.05,1,1.04,ivory)
    hull(.94,1,1.07,1.07,cork)
    hull(1.05,1.16,1.03,1.03,col)
    hull(1.15,1.19,.89,.86,steel)
    box('Salon',(-.25,0,1.431),(3.761,1.992,1.103),ivory,.141)
    box('Cabin',(.366,0,2.08),(2.083,1.885,.967),col,.061)
    box('Lip',(.311,0,2.54),(2.514,2.159,.147),ivory,.055)
    box('Deck',(.317,0,2.637),(2.45,2.114,.143),col,.056)
    for side in [-1,1]:
        for k in range(3):
            box('Window',(-.284+.668*k,.943*side,2.124),(.56,.061,.611),glass,.064)
            box('Gleam',(-.299+.668*k,.978*side,2.353),(.532,.026,.074),steel,.013)
        box('Forward', (1.404,side*.454,2.16),(.092,.802,.519),glass,.066,(0,-.163,0))
        box('Rear',(-.699,side*.46,2.121),(.083,.719,.515),light,.04)
        can((.83,1.009*side,2.701),.096,.131,warm if side<0 else cold)
        wire([(x,side*y,w*1.17+.493) for x,y,w in profile],ivory,.032)
        for x,y,w in profile:
            can((x,side*y,w*1.17+.234),.036,.516,steel)
        for x in (-2.68,-1.47,.41,1.54):
            tube((x,side*1.269,.652),.22,.086,cork,(pi/2,0,0))
            wire([(x-.03,side*1.19,1.24),(x,side*1.26,.897)],cork,.027)
        can((2.33,side*.83,1.46),.109,.163,light)
        box('Rear battery',(-2.538,.633*side,1.219),(.771,.463,.662),sea,.059)
        can((-3.509,side*.625,.774),.26,.721,cork)
        can((-3.509,side*.625,1.064),.268,.086,col)
        wire([(-2.76,1.101*side,1.029),(-2.76,1.101*side,2.91),(-2.76,0,2.91)],steel,.04)
    for j in range(n+1):
        box('Identifier',(.24+j*.38-n*.19,0,2.743),(.19,1.486,.048),ivory,.007,(0,0,.22))
    can((-.59,-.01,3.11),.054,.903,ivory)
    box('Radar',(-.59,0,3.52),(.191,1.191,.13),sea,.024)
    can((-.59,0,3.762),.114,.296,light)
    can((2.652,0,1.467),.149,.751,cork)
    box('Camera',(2.661,0,1.83),(.416,.369,.326),ivory,.051)
    can((2.911,0,1.82),.141,.221,glass,(0,pi/2,0))
    can((-2.76,0,3.246),.21,.72,col)
    can((-2.76,0,3.712),.238,.214,light)
def buoy(col):
    can((0,0,.32),1.72,.792,cork)
    can((0,0,.645),1.659,.989,col)
    tube((0,0,.237),1.681,.119,steel)
    tube((0,0,.9),1.702,.096,ivory)
    can((0,0,1.153),1.477,.243,sea)
    can((0,0,1.397),.831,.438,ivory)
    for i in range(4):
        x,y=cos(i*pi/2+.54),sin(i*pi/2+.54)
        wire([(x*.78,y*.78,1.39),(x*.358,y*.358,3.8)],col,.075)
        panel=Matrix.Rotation(i*pi/2+.54,4,'Z')
        for j in [-1,0,1]:
            v=panel@Vector((.84,.279*j,2.294))
            box('Solar',v,(.062,.255,.788),steel if j else glass,.012,(0,-.425,i*pi/2+.54))
    can((0,0,3.811),.571,.23,copper)
    can((0,0,4.144),.294,.514,light)
    can((0,0,4.478),.421,.131,sea)
    for i in range(8):
        can((1.37*cos(i*pi*.25),1.37*sin(i*pi*.25),1.49),.033,.644,ivory)
    tube((0,0,1.81),1.37,.035,ivory)
elev=radians(38)
front=Vector((0,-cos(elev),sin(elev)))
up=Vector((0,sin(elev),cos(elev)))
for sheet in range(3):
    old=set(scene.objects)
    if sheet<2:launch(colors[sheet],sheet)
    else:buoy(colors[1])
    bpy.context.view_layer.update()
    shape=[(ob,ob.matrix_world.copy()) for ob in scene.objects if ob not in old]
    for i in range(16 if sheet<2 else 1):
        position=Vector(((i%8-3.5)*9,0,0))+up*(9*(2-i//8-sheet*2)-1.2)
        mat=Matrix.Translation(position)@Matrix.Rotation(-i*pi/8,4,'Z')
        for ob,org in shape:
            obj=ob if not i else ob.copy()
            obj.matrix_world=mat@org
            if i:scene.collection.objects.link(obj)
world=bpy.data.worlds.new('Harbor')
scene.world=world
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.26,.52,1)
for xyz,power,tint in [((-3,-2,5),3,(.88,.905,1)),((3,-3,1),1.71,(.67,.82,1)),((4,2,4),3.21,(1,.59,.22)),((-1,1,3),2.72,(1,.42,.12))]:
    light=bpy.data.lights.new("Harbor",type='SUN')
    light.energy=power
    light.color=tint
    light.angle=.31
    ob=bpy.data.objects.new('Lamp',light)
    scene.collection.objects.link(ob)
    ob.rotation_euler=(-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.objects.new('Ortho',bpy.data.cameras.new("Postcard"))
scene.collection.objects.link(cam)
scene.camera=cam
cam.location=front*28
cam.rotation_euler=(-front).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=72
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x,scene.render.resolution_y=2304,1440
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
scene.render.filepath=os.path.abspath('assets/survey.webp')
bpy.ops.render.render(write_still=True)
