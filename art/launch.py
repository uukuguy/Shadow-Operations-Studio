"""Two-way passenger launch under quay lights. Eight views on one atlas.
blender -b -t 4 --python-exit-code 1 -P art/launch.py
"""
import bpy,math,os,sys
from mathutils import Vector,Matrix
from math import sin,cos,pi,radians
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
from modelkit import finish,box,mesh,wire,loft,shade
scene=bpy.context.scene
navy=finish("Dipped keel",(.023,.091,.131),.36)
green=finish("Sea copper",(.018,.182,.194),.26)
gold=finish("Brass trim",(.702,.346,.078),.84)
red=finish("Red enamel",(.62,.056,.01),.25)
black=finish("Rubber",(.005,.013,.019),.11,.65)
bone=finish("Spruce white",(.83,.718,.461),.18)
wood=finish("Teak",(.456,.211,.076),.13)
steel=finish("Steel",(.35,.46,.516),.85)
glass=finish("Tinted",(.016,.09,.146),.69)
light=finish("Tungsten",(.95,.51,.144),.03,.18,3.2)
port=finish("Port",(1,.031,.012),0,.5,4)
star=finish("Starboard",(.187,1,.693),0,.5,4)
def barrel(name,pos,r,h,col,bevel=.02,angle=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=h,location=pos,rotation=angle)
    ob=bpy.context.object
    ob.name=name
    shade(ob,col,bevel,True)
def donut(pos,r,thick,m,angle=(pi/2,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=thick,location=pos,rotation=angle,major_segments=30,minor_segments=10)
    shade(bpy.context.object,m,0,True)
# Hull sheer, rubbing strip and open teak decks
lines=[(-3.85,.83,.85),(-3.59,1.18,.82),(-3.18,1.33,.80),(-2.5,1.39,.77),(1.2,1.39,.78),(2.1,1.30,.81),(3.1,.98,.95),(3.79,.41,1.04),(4.10,.04,1.097)]
def hull(n,a,b,s,w,m,round):
    loft(n,[(x,[(-y*s,z*a),(y*s,z*a),(y*w,z*b),(-y*w,z*b)]) for x,y,z in lines],m,round)
hull("Waterline",.0,.23,.80,.96,red,.022)
hull("Twin chine",.21,.93,.955,1,navy,.027)
hull("Rail",.92,1.12,1.02,1.02,bone,.03)
hull("Gunwale",1.11,1.17,1.043,1.044,green,.018)
hull("Deck",1.17,1.19,.91,.915,wood,.018)
for side in (-1,1):
    wire([(x,y*1.027*side,z*.79) for x,y,z in lines],gold,.043)
    wire([(x,.984*y*side,z*1.17+.49) for x,y,z in lines],bone,.039)
    wire([(x,.984*y*side,z*1.17+.25) for x,y,z in lines],steel,.019)
    for x,y,z in lines:
        barrel("Taffrail",(x,.984*y*side,z*1.17+.249),.034,.548,gold)
    for x in (-2.76,-.96,.89,2.37):
        y=(1.39 if x<2 else 1.235)*side
        wire([(x-.064,y,.657),(x,y,1.35)],black,.024)
        donut((x,y*1.08,.647),.245,.086,black)
        barrel("Lamp",(x,y,1.39),.054,.141,light)
    for j in range(5):
        box("Benches",(-3.37+j*.162,.62*side,1.226),(.158,.77,.111),wood)
    box("Aft seating",(-3.3,.61*side,1.37),(.124,.851,.382),green)
# Main salon with glass panels and carved roof
box("Cabin",(-.39,0,1.608),(4.21,1.98,1.278),green,.133)
box("Sill",(-.18,0,1.37),(4.72,2.14,.17),bone,.066)
for side in (-1,1):
    for i in range(6):
        x=-2.10+.614*i
        box("Frame",(x,1.014*side,1.839),(.576,.071,.765),gold,.046)
        box("Porthole",(x,1.054*side,1.854),(.513,.069,.67),light if (i+side)%4 else glass,.058)
        box("Mullion",(x+.048,1.104*side,1.854),(.029,.05,.704),green)
        box("Seal",(x,1.109*side,2.051),(.558,.031,.046),green)
    box("Pilot",(1.381,side*.836,1.927),(1.169,.231,1.035),bone,.05)
    box("Cockpit side",(1.421,side*.95,2.08),(1.07,.06,.597),glass,.047)
    box("Pilot glass",(1.927,side*.408,2.083),(.072,.786,.614),glass,.032,(0,-.24,-side*.028))
    barrel("Side navigation",(1.479,1.046*side,2.624),.101,.141,port if side<0 else star)
    barrel("Warm lamp",(2.06,side*.772,1.76),.104,.183,light,.034,(0,pi/2,0))
    donut((-.86,1.16*side,1.65),.247,.054,red)
    for x in (-1.086,-.641):box("Life belt",(x,1.16*side,1.65),(.096,.139,.146),bone,.023)
box("Brass lip",(-.373,0,2.278),(4.787,2.349,.13),gold,.059)
box("Sea green canopy",(-.373,0,2.38),(4.779,2.286,.127),green,.057)
for i in range(8):box("Ribs",(-2.554+i*.484,0,2.446),(.062,2.141,.04),steel,.012)
box("Pilot roof",(1.47,0,2.522),(1.557,2.139,.186),bone,.085)
for x in (-1.96,-.084):
    box("Skylight",(x,0,2.49),(.74,1.282,.15),bone,.049)
    for y in (-.401,0,.401):box("Tint",(x,y,2.582),(.62,.323,.044),glass,.041)
barrel("Chimney",(-1.035,0,2.786),.34,.76,green)
barrel("Band",(-1.035,0,2.91),.357,.192,bone)
barrel("Brim",(-1.035,0,3.171),.393,.171,black)
barrel("Mast",(.788,0,2.897),.071,1.187,bone)
barrel("Lamp",(.788,0,3.544),.122,.215,light)
barrel("Cap",(.788,0,3.681),.142,.063,gold)
barrel("Anchor", (3.05,0,1.162),.14,.316,gold)
box("Bow mail case",(2.49,0,1.36),(.585,.73,.64),green,.104)
box("Mail flap",(2.79,0,1.37),(.03,.487,.123),gold)
# Bake transforms into local matrices once. The cameras are orthographic,
# so the same model may travel both ways without a mirrored name or light.
fleet=[(ob,ob.matrix_world.copy()) for ob in list(scene.objects)]
el=radians(37)
towards=Vector((0,-cos(el),sin(el)))
up=Vector((0,sin(el),cos(el)))
for i in range(8):
    mat=Matrix.Translation(Vector(((i%4-1.5)*10,0,0))+up*((.5-i//4)*8.6-1.18))@Matrix.Rotation(-i*pi/4,4,'Z')
    for ob,org in fleet:
        obj=ob if not i else ob.copy()
        obj.matrix_world=mat@org
        obj.visible_shadow=True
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
cam.location=towards*28
cam.rotation_euler=(-towards).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=40
scene.render.engine='CYCLES'
scene.cycles.samples=18
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x,scene.render.resolution_y=1600,688
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
scene.render.filepath=os.path.abspath('assets/launch.webp')
bpy.ops.render.render(write_still=True)
