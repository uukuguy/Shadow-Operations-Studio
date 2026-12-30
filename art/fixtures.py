"""Standing desks, broadcast cameras and a pushcart for the press gallery.
Run from the game root with blender -b --python art/fixtures.py.
The atlas cells have the same elevation, ground line and lighting as the cast.
"""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from ensemble import Model, V, spin, shift, ident, materials
from math import pi, sin, cos

gold='c29857'
oak='513020'
ivory='eedcca'
navy='13283f'
steel='94a2ac'
ink='222530'
def cart():
    m=Model()
    b=m.box
    b(ident,(0,0,.717),2.26,.92,1.065,navy)
    for z in [.2,.274,.864,1.11,1.21]:
        b(ident,(0,0,z),2.315,.97,.054,steel)
    for x in [-1,1]:
        for y in [-1,1]:
            b(ident,(x*1.092,y*.44,.721),.087,.084,1.063,steel)
            wheel=shift((x*.865,y*.341,.122))@spin(pi/2,0,0)
            m.add(wheel,[(-.06,.12,.12),(.06,.12,.12)],'181c24',18)
            m.add(wheel,[(-.066,.066,.066),(.066,.066,.066)],steel,12)
            b(ident,(x*.731,y*.48,.85),.214,.062,.265,steel)
            b(ident,(x*.73,y*.507,.842),.158,.048,.164,ink)
            b(ident,(x*.73,y*.538,.832),.117,.025,.062,steel)
    for x in [-.44,.44]:
        b(ident,(x,-.467,.73),.062,.054,.96,'415770')
    b(ident,(0,-.488,.627),.588,.027,.278,'f6e0bd')
    b(ident,(0,-.518,.615),.496,.013,.037,navy)
    for y in [-.326,.326]:
        m.sleeve((-1.09,y,.864),(-1.32,y,1.147),.029,.029,steel)
    m.sleeve((-1.32,-.326,1.147),(-1.32,.326,1.147),.043,.043,ink)
    for i in range(2):
        for j in range(3):
            b(ident,(.875+i*.078,-.474,.47+.063*j),.05,.026,.038,'ffaa46+' if j!=2 else ink)
    b(ident,(-.339,0,1.344),1.17,.714,.23,'232d38')
    b(ident,(-.339,0,1.426),1.199,.718,.028,steel)
    b(ident,(.569,0,1.314),.55,.622,.182,'644e3d')
    for i in range(2):
        b(ident,(-.443+i*.211,0,1.51),.026,.042,.113,'383137')
    b(ident,(-.338,0,1.556),.234,.044,.041,ink)
    return m
def desk(role):
    m=Model()
    b=m.box
    w=[0,2.34,2.11,1.85][role]
    t=spin(0,0,-.038 if role==1 else 0)
    b(t,(0,0,.064),w,.837,.082,ink)
    b(t,(0,0,.147),w,.83,.054,gold)
    b(t,(0,0,.58),w-.078,.779,.865,oak)
    for i in range(15):
        x=(i-7)*w/16
        b(t,(x,-.391,.589),.062,.027,.779,'815038')
    b(t,(0,-.425,.591),w*.683,.062,.526,gold)
    b(t,(0,-.457,.591),w*.66,.021,.498,navy)
    for i in range(3):
        b(t,(0,-.479,.527+.049*i),w*(.322 if i!=1 else .454),.016,.019,gold)
    b(t,(0,0,.995),w+.118,.96,.058,gold)
    b(t,(0,0,1.042),w+.156,.998,.068,'653c2c')
    b(t,(0,0,1.086),w+.107,.938,.024,'905741')
    for j in range(2):
        p=t@shift(((j-.5)*.616,.004,1.10))@spin(0,0,(j-.53)*.1)
        b(p,(0,0,0),.593,.692,.029,navy if role!=3 else '4c2830')
        b(p,(0,0,.019),.523,.63,.045,ivory)
        for i in range(6):
            b(p,(0,.184-.057*i,.043),.318 if i else .395,.028,.004,'5b656a' if i else '973a2c')
        m.add(p@shift((.111,-.203,.047)),[(0,.049,.049),(.011,.049,.049)],'a13b2a')
    b(t@spin(0,0,.15),(-.734,0,1.13),.032,.446,.028,ink)
    p=t@shift((w*.379,-.024,1.114))
    m.add(p,[(0,.095,.095),(.044,.094,.094),(.092,.035,.035),(.158,.067,.067),(.188,.057,.057)],'912d1f',14)
    if role==2:
        for s in [-1,1]:
            m.sleeve((s*.905,.292,1.107),(s*.78,.042,1.48),.018,.021,ink)
            m.sleeve((s*.78,.042,1.48),(s*.69,-.056,1.495),.038,.043,'252730')
    else:
        p=t@shift((-.748,.247 if role==1 else -.29,1.201))@spin(-.31,0,0)
        b(p,(0,0,0),.451,.041,.189,navy)
        b(p,(0,-.026,0),.359,.012,.036,gold)
    return m
def camera(index):
    m=Model()
    b=m.box
    a=math.radians([20,69,47,3][index])
    T=spin(0,0,a)
    def pt(x,y,z):return T@V((x,y,z))
    for i in range(3):
        p=i*2*pi/3
        x,y=.63*cos(p),.63*sin(p)
        m.sleeve((x,y,.024),(x*.27,y*.27,1.32),.022,.044,ink)
        m.sleeve((x*.56,y*.56,.703),(x*.28,y*.28,1.30),.046,.048,'3e444c')
        m.sleeve((x*.71,y*.71,.47),(0,0,.368),.017,.021,steel)
        m.blob(ident,(x,y,.036),.059,.059,.038,'171c21')
    m.add(ident,[(1.29,.204,.204),(1.41,.201,.201)],ink,24)
    Q=T@shift((0,0,1.617))
    b(Q,(0,0,0),.451,.749,.421,'1a2731')
    b(Q,(0,-.38,0),.371,.177,.352,ink)
    b(Q,(0,-.475,.161),.18,.026,.054,'ea231a+' if index else '40464b')
    b(Q,(0,0,.297),.178,.442,.048,'1d2328')
    b(Q,(0,.156,.256),.079,.08,.104,steel)
    b(Q,(.248,-.071,.06),.069,.488,.234,'3e4853')
    for i in range(4):b(Q,(.289,-.21+i*.071,.105),.015,.037,.033,steel)
    for i in range(3):b(Q,(-.24,-.18+i*.1,-.018),.046,.078,.068,'596574')
    lens=Q@spin(-pi/2,0,0)
    m.add(lens,[(.316,.19,.19),(.435,.145,.145),(.697,.196,.196),(.744,.212,.212)],'111a22',36)
    m.add(lens,[(.699,.216,.216),(.725,.216,.216)],steel,36)
    m.add(lens,[(.741,.183,.183),(.75,.183,.183)],'385270',36)
    m.sleeve(pt(0,-.25,1.368),pt(.154,-.774,1.146),.021,.028,ink)
    return m

def render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials.clear()
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Press gallery')
    scene.world.use_nodes=True
    env=scene.world.node_tree.nodes['Background']
    env.inputs[0].default_value=(.62,.73,.89,1)
    env.inputs[1].default_value=.55
    el=math.radians(31)
    up=V((0,sin(el),cos(el)))
    front=V((0,-cos(el),sin(el)))
    for k,model in enumerate([cart()]+[desk(i) for i in (1,2,3)]+[camera(i) for i in range(4)]):
        ob=bpy.data.objects.new('Props',model.mesh('Item%d'%k))
        scene.collection.objects.link(ob)
        ob.location=V(((k%4-1.5)*4.375,0,0))+up*(.24-k//4)*3.5
        ob.visible_shadow=False
    for pos,en,col in [((-3,-4,6),2.8,(1,.84,.72)),((4,-3,1),1.03,(.59,.75,1)),((0,5,3),3.8,(.9,.9,1)),((4,2,4),1.92,(1,.64,.32))]:
        sun=bpy.data.lights.new('Source',type='SUN')
        sun.energy=en
        sun.color=col
        o=bpy.data.objects.new('Source',sun)
        scene.collection.objects.link(o)
        o.rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new("Ortho")
    cam.type='ORTHO'
    cam.ortho_scale=17.5
    scene.camera=bpy.data.objects.new('Camera',cam)
    scene.collection.objects.link(scene.camera)
    scene.camera.location=front*25
    scene.camera.rotation_euler=(-front).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.samples=18
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.resolution_x=2240
    scene.render.resolution_y=896
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=94
    scene.render.filepath=os.path.abspath('assets/fixtures.webp')
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':render()
