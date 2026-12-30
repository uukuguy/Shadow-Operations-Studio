"""Original orthographic cast for Shadow Operations.
Run with Blender 4.3+ in background mode from the project root.
All dimensions in meters. Each frame has its origin at ground contact.
"""
import bpy
import math
import os
import sys
from math import cos, sin, pi, sqrt, atan2
from mathutils import Vector, Matrix, Euler

V = Vector
TAU = 2*pi
ident = Matrix.Identity(4)
Z = V((0,0,1))
def shift(p): return Matrix.Translation(V(p))
def spin(x=0,y=0,z=0): return Euler((x,y,z)).to_matrix().to_4x4()
def along(a,b):
    return shift(a) @ (V(b)-V(a)).to_track_quat('Z','Y').to_matrix().to_4x4()
def at(a,b,t): return V(a).lerp(V(b), t)

materials={}
def mat(hexcolor):
    if hexcolor in materials: return materials[hexcolor]
    m = bpy.data.materials.new(hexcolor)
    m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF']
    rgb=tuple((int(hexcolor[i:i+2],16)/255)**2.2 for i in (0,2,4))
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=.62
    p.inputs['Specular IOR Level'].default_value=.22
    if hexcolor.endswith('+'):
        p.inputs['Emission Color'].default_value=(*rgb,1)
        p.inputs['Emission Strength'].default_value=.85
    materials[hexcolor]=m
    return m

class Model:
    def __init__(self):
        self.vertices=[]
        self.faces=[]
        self.indices=[]
        self.tags=[]
    def add(self,origin,loops,col,n=12,polygon=1.0,arc=0):
        # A rounded cross section, or a bevelled rectangle with normals at corners.
        start=len(self.vertices)
        if col not in self.tags:self.tags.append(col)
        idx=self.tags.index(col)
        def face(f):
            self.faces.append(tuple(f))
            self.indices.append(idx)
        def f(k):return math.copysign(abs(k)**polygon,k)
        for j,vals in enumerate(loops):
            z,rx,ry,*rest=vals
            offx,offy=rest or (0,0)
            for i in range(n):
                a=TAU*(i+.5)/n
                self.vertices.append(tuple(origin@V((offx+rx*f(cos(a)),offy+ry*f(sin(a)),z+arc*cos(a)))))
            if j:
                for i in range(n):
                    l=start+(j-1)*n+i
                    r=start+(j-1)*n+(i+1)%n
                    face([l,r,r+n,l+n])
        face(start+i for i in range(n-1,-1,-1))
        face(start+(len(loops)-1)*n+i for i in range(n))
    def blob(self,M,p,w,d,h,color,n=12,q=6):
        self.add(M@shift(p),[(h*sin(a),w*cos(a),d*cos(a)) for a in [-1.53+3.06*j/q for j in range(q+1)]],color,n)
    def box(self,M,p,w,d,h,color):
        self.add(M@shift(p),[(-h*.5,w*.39,d*.39),(-h*.36,w*.5,d*.5),(h*.36,w*.5,d*.5),(h*.5,w*.39,d*.39)],color,8,.19)
    def sleeve(self,a,b,w0,w1,color,crease=False):
        length=(V(a)-V(b)).length
        r=(w0+w1)*.5
        rings=[(-.008,w0*.77,w0*.79),(.035,w0,w0)]
        if crease:
            rings.extend([(length*.53,r*.97,r*.99),(length*.62,r*.92,r*.94,.004,-.007),(length*.70,r*1.04,r*1.07)])
        rings.extend([(length-.009,w1,w1),(length+.009,w1*.84,w1*.87)])
        self.add(along(a,b),rings,color,10)
    def mesh(self,name):
        m=bpy.data.meshes.new(name)
        m.from_pydata(self.vertices,[],self.faces)
        for tag in self.tags:m.materials.append(mat(tag))
        m.polygons.foreach_set("material_index",self.indices)
        m.polygons.foreach_set("use_smooth",[True]*len(self.indices))
        m.update()
        return m

def knee(a,b,bend,length):
    d=b-a
    axis=d.normalized()
    perpendicular=(bend-bend.dot(axis)*axis).normalized()
    return a+d*.5+perpendicular*sqrt(max(.001,length*length-d.length_squared*.25))

# Jacket, seams, shoulder patch, trousers, hair, shoes.
wardrobe=[
    ('264357','456e79','44ffdd+','222e3e','19181a','10151c'),
    ('5a344d','956078','ff94c9+','2c2336','251929','221929'),
    ('675037','917858','ffb441+','353335','242125','191f24'),
    ('293b59','4e6073','ff5141+','232c3d','191d27','141621'),
    ('8d7667','ae9983','f5f2db','433835','a3a1a2','503630'),
    ('843e35','cd875d','ffc292','313e5b','2e201c','382623'),
    ('405a53','b99a76','c5bb9a','2c3544','311f23','302629'),
    ('1c526e','528395','f9d296','1b3047','34252a','271f27'),
]

def figure(kind,pose,scene_pose=None):
    coat,lining,trim,pants,hair,boots=wardrobe[kind]
    agent=kind<3
    guard=kind==3
    slim=kind in (1,5,7,9,12,15,17)
    tech=kind==2
    elder=kind==4
    service=kind==7
    skin='df9974' if kind in (0,2,3,6,8,10) else 'f2bb95'
    m=Model()
    blob,box,sleeve,loft=m.blob,m.box,m.sleeve,m.add
    # Pose slots: relaxed, stride, lower stride, hide, inspect, discuss.
    walk=1<=pose<=20
    crouch=13<=pose<=21
    inspect=22<=pose<=25
    speak=26<=pose<=29
    run=30<=pose<42
    idle=42<=pose<48
    offer=48<=pose<54
    case=54<=pose<60
    photo=60<=pose<66
    piano=66<=pose<72 or 86<=pose<90
    sign=72<=pose<78
    radio=78<=pose<82
    meter=82<=pose<86
    frame=(pose-30)%6 if pose<78 else (pose-78)%4
    t=frame/5 if pose<78 else frame/3
    cycle=frame*pi/3+kind*.69
    phase=TAU*((pose-30)/12 if run else (pose-1)/12 if pose<=12 else (pose-13)/8)
    f=sin(phase) if walk or run else 0
    gesture=sin((pose-22)*pi/2)
    stride=.34 if not crouch else .23
    pelvis_z=.93+.064*(not walk and not crouch)-.192*crouch-.071*inspect
    pelvis_z+=(.018*cos(phase*2) if walk else .004*gesture*speak)
    center=V((-.012 if not walk else 0,.045*crouch,pelvis_z))
    lean=.36*crouch+.125*walk+.22*inspect
    twist=-f*.165
    nod=gaze=roll=0
    if run:
        # At midstance the centre of mass is lowest. The knees fold
        # during recovery, with a short airborne phase at full stride.
        center=V((.014*f,.092,.891-.063*cos(phase*2)))
        lean=.297+.028*cos(phase*2+.5)
        twist=-f*.32
        roll=-cos(phase)*.052
        nod=-.11
    if idle:
        center.x=.039*sin(cycle)
        center.z+=.011*cos(cycle)
        lean=.04+.024*cos(cycle)
        twist=.088*sin(cycle)
        roll=.03*sin(cycle)
        gaze=.32*sin(cycle+.7)
        nod=.039*cos(cycle)
    if case:
        low=[0,.45,.88,1,1,1][frame]
        center=V((-.03*low,.06*low,.957-.447*low))
        lean=.13+.43*low
        nod=.44*low
        twist=-.14*low
    if photo:
        center.z=.946-.021*sin(t*pi)
        lean=.08+.058*t
        twist=-.12+.11*t
        nod=.43*(1-t)
    if piano:
        seat=1 if pose<86 else [.05,.35,.68,.9][pose-86]
        center=V((.042*sin(cycle)*seat,.128*seat,.976-.39*seat))
        lean=.144+.079*sin(cycle)+.3*sin(seat*pi)
        twist=.11*cos(cycle)
        nod=.303+.075*cos(cycle*2)
        roll=.04*sin(cycle)
        gaze=.25*cos(cycle)
        # The bench and keybed are already painted into the lobby. Only
        # articulate the player here. The compositor uses their seat anchor.
    if sign:
        lean=.138+.041*sin(t*pi)
        twist=-.16
        nod=.48-.21*(frame==5)
    if offer:
        twist=-.22*t
        lean=.155*t
        nod=.09*sin(t*pi)
        center.y=-.045*t
    if radio:
        gaze=.19*t
        roll=.112*t
        nod=.206*t
    if meter:
        nod=.292
        twist=.11*sin(frame*pi/2)
        lean=.15
    if scene_pose:
        center+=scene_pose.offset
        lean+=scene_pose.lean
        twist+=scene_pose.twist
        nod+=scene_pose.nod
        gaze+=scene_pose.gaze
    torso=shift(center)@spin(lean,roll,twist)
    for side in (-1,1):
        # Heel contacts the floor as the opposite knee leads. The trailing
        # toe rolls before lift-off, with thigh and shin joined by IK.
        stance=side*(.085 if slim else .105)
        hip=center+V((stance,side*f*.038,0))
        lift=max(0,side*cos(phase)) if walk else 0
        forward=side*stride*f if walk else side*(.12 if crouch else .054)
        ankle=V((stance*(1.15+.32*crouch),-forward,.095+lift*.138))
        toe=.43*lift
        if run:
            recover=max(0,side*cos(phase))
            push=max(0,-side*f)
            toe=1.06*recover+.42*push-.23*max(0,side*f)
            ankle.y=-side*f*.482+.18*recover
            ankle.z=.103+.304*recover+.144*push+.067*f*f
        if piano:
            ankle.y=-.244*seat-side*.043
            ankle.x*=1.27
            toe=-.08*(1+cos(cycle))*int(side>0)
        if case:
            ankle.y=low*(.41 if side>0 else -.301)
            ankle.x*=1.37
            if side>0:
                ankle.z+=.102*low
                toe=1.265*low
        k=knee(hip,ankle,V((side*.18,-1,0)),.457)
        if case and side>0:
            k=k.lerp(V((.137,-.023,.108)),low**3)
        foot=shift(ankle)@spin(toe,0,.095*side)
        box(foot,(0,-.055,-.060),.14,.287,.061,boots)
        box(foot,(0,-.068,-.084),.147,.293,.037,'11121b')
        blob(foot,(0,-.066,-.028),.071,.134,.061,boots)
        blob(foot,(0,-.118,-.03),.071,.086,.042,'33313a')
        sleeve(hip,k,.121 if not slim else .103,.087 if slim else .096,pants,True)
        sleeve(k,ankle,.082,.061,pants,True)
        sleeve(ankle,at(ankle,k,.31),.071,.083,boots)
        blob(ident,k,.085,.09,.097,pants)
        if agent:
            knee_m=along(k,hip)
            box(knee_m,(0,.077 if (knee_m@V((0,1,0))-k).y<0 else -.077,.008),.112,.066,.125,'293342')
            box(ident,at(hip,k,.47)+V((.084*side,0,0)),.065,.152,.144,coat)
            box(ident,at(hip,k,.47)+V((.086*side,0,.05)),.071,.153,.03,lining)
    breadth=.186 if slim else (.241 if tech else .215)
    loft(torso,[(-.097,.154,.099),(-.035,.179,.125),(.07,breadth*.7,.12),(.26,breadth*.85,.139),(.39,breadth,.155),(.484,breadth*1.02,.128),(.539,.094,.107)],coat,16)
    if kind in (4,5,6,8,9,12,16):
        loft(torso,[(-.23,.207,.16),(-.185,.214,.153),(.09,.18,.141),(.16,.168,.128)],coat,16)
    loft(torso,[(.002,.17,.124),(.017,.18,.129),(.075,.18,.13),(.083,.169,.121)],'20202a')
    box(torso,(0,-.132,.046),.085,.032,.049,'9f9486')
    box(torso,(0,-.144,.285),.014,.018,.415,lining)
    loft(torso,[(.49,.09,.095),(.642,.067,.075)],skin)
    loft(torso,[(.464,.14,.136),(.535,.125,.119),(.571,.135,.129)],lining,14)
    if agent:
        # Compact backpack, utility pouches and reflective tape.
        box(torso,(0,.137,.274),.302,.146 if tech else .092,.378,pants)
        box(torso,(0,.185,.286),.279,.116 if tech else .061,.302,coat)
        box(torso,(0,.248 if tech else .217,.358),.22,.018,.038,trim)
        for flank in (-1,1):
            box(torso,(.129*flank,-.097,.34),.048,.061,.333,pants)
            box(torso,(.129*flank,-.129,.402),.045,.019,.041,lining)
            box(torso,(.09*flank,-.12,.144),.146,.074,.131,pants)
            box(torso,(.09*flank,-.158,.176),.148,.023,.03,lining)
        box(torso,(-.077,-.163,.333),.09,.015,.046,trim)
    elif guard or service:
        box(torso,(.073,-.15,.36),.1,.018,.046,'f6d198')
        box(torso,(0,-.153,.379),.038,.018,.185,pants)
        for flank in (-1,1):
            box(torso,(.158*flank,0,.505),.12,.071,.039,'cfb37f')
    else:
        scarf=lining if kind>=8 else 'bfa98c' if elder else 'ebac67' if slim else '873834'
        loft(torso,[(.452,.147,.139),(.51,.157,.15),(.564,.132,.132)],scarf)
        box(torso,(.083,-.141,.367),.093,.049,.247,scarf)

    if scene_pose:scene_pose.props(m,torso)
    # Props and grips refer to the same transforms so they stay in the
    # hands through all eight camera angles, including foreshortened views.
    if offer:
        doc=torso@shift((.142-.075*t,-.297-.299*t,.202+.162*t))@spin(-.46+.37*t,0,.24)
        box(doc,(0,0,0),.227,.253,.024,'bc8646')
        box(doc,(0,0,.013),.212,.224,.009,'f5eddb')
        box(doc,(0,-.044,.019),.213,.045,.01,trim)
        box(doc,(.058,.049,.023),.05,.05,.008,'c74537')
    if case:
        base=shift((0,-.5,.091))
        box(base,(0,0,0),.519,.373,.169,'151c27')
        box(base,(0,0,.072),.521,.371,.014,'b69569')
        for i in (-1,1):box(base,(i*.16,.188,.055),.058,.016,.039,'d5ae64')
        lid=base@shift((0,-.178,.088))@spin([0,0,0,.51,1.15,1.48][frame],0,0)
        box(lid,(0,.175,.028),.512,.356,.059,'38495a')
        box(lid,(0,.18,.055),.24,.108,.024,lining)
        box(lid,(0,.176,0),.44,.273,.01,'1daaba+')
        for i in range(-2,3):box(lid,(0,.176+i*.04,-.007),.355-.042*i,.014,.011,'8eead7+')
        box(base,(0,.029,.094),.406,.22,.012,'dddacf')
        box(base,(.094,.06,.105),.132,.065,.01,trim)
    if photo:
        lift=[0,.24,.56,.89,1,1][frame]
        camera=torso@shift((.02,-.39+.135*lift,.21+.459*lift))@spin(-.34*(1-lift),0,0)
        box(camera,(0,0,0),.323,.132,.185,'191f27')
        box(camera,(.044,.021,.098),.136,.102,.051,'445268')
        box(camera,(0,.069,0),.21,.02,.118,'4ac6d9+')
        axis=camera@spin(pi/2,0,0)
        loft(axis,[(.014,.083,.083),(.086,.094,.094),(.17,.077,.077),(.201,.094,.094),(.235,.094,.094)],'111820',16)
        loft(axis,[(.159,.089,.089),(.176,.089,.089)],'c98f5f',16)
        blob(axis,(0,0,.232),.077,.077,.016,'39bde1+')
        blob(axis,(0,0,.244),.055,.055,.009,'183860')
        blob(axis,(.026,.031,.25),.014,.014,.007,'e5ffff+')
    if sign:
        board=torso@shift((-.025,-.467,.238))@spin(-.475,0,-.013)
        box(board,(0,0,0),.354,.401,.027,'ab723f')
        box(board,(0,-.005,.016),.316,.36,.013,'fff5e4')
        box(board,(0,-.167,.023),.161,.052,.02,'607386')
        for i in range(4):box(board,(0,-.099+i*.039,.027),.225,.01,.005,'818e99')
        pen=board@shift((-.068+.172*t,.087+.02*sin(5*t*pi),.026+.046*(frame==5)))@spin(-.405,.6,.21)
        sleeve(pen@V((0,0,0)),pen@V((0,0,.17)),.009,.015,'132546')
        for i in range(frame):box(board,(-.05+i*.035,.085+.01*sin(i*3),.026),.038,.014,.008,'0c4266')
    if meter:
        rig=torso@shift((0,-.47,.304+.019*sin(frame*pi/2)))@spin(-.41,0,0)
        box(rig,(0,0,0),.335,.243,.112,'1a2438')
        box(rig,(0,0,.056),.282,.21,.019,'42d2ec+')
        box(rig,(0,-.102,.061),.13,.04,.018,'eeface+')
        sleeve(rig@V((-.122,-.097,.025)),rig@V((-.122,-.212,.277)),.014,.014,'28343e')
        for i in range(5):box(rig,(i*.048-.096,.03,.079),.022,.012+abs(.086*cos(i*1.96+frame*pi/2)),.008,'166685')
    for side in (-1,1):
        shoulder=torso@V((side*breadth,0,.446))
        extension=-f*side
        hand=shoulder+V((side*.049,-.095-extension*.31,-.549+.112*abs(extension)))
        if guard and not walk:
            hand=torso@V((side*.14,-.206,.121))
        if crouch: hand+=V((side*.031,-.154,.171))
        if inspect: hand=torso@V((side*.11,-.485,.245+side*.06*gesture))
        if speak and side>0: hand=torso@V((side*.246,-.409,.316+.096*gesture))
        if run:
            hand=shoulder+V((side*(.043-.078*extension),-.17-.299*extension,-.219+.228*extension))
        if idle: hand+=V((.016*side*sin(cycle),.039*side*cos(cycle),.02*sin(cycle)))
        if offer:
            if side>0:hand=doc@V((.095,.066,0))
            else:hand=torso@V((-.13,-.225,.225))
        if case:
            target=lid@V((.147*side,.322,.031))
            if side>0 and frame>=4:target=base@V((.065,.034,.125))
            hand=at(hand,target,low)
        if photo:hand=camera@V((.144,.0,.012) if side>0 else (-.059,-.131,-.072))
        if piano:
            hand=V((side*.189+.106*cos(cycle),-.51+.029*side*sin(cycle),.863+.045*max(0,side*sin(cycle))+.204*(1-seat)))
            for n in range(-2,3):
                finger=hand+V((n*.017,-.062,-.018))
                blob(ident,finger,.013,.051,.025,boots)
        if sign:hand=board@V((-.166,0,.009)) if side<0 else pen@V((0,0,.082))
        if radio and side>0:hand=at(hand,torso@V((.183,-.033,.667)),t)
        if meter: hand=rig@V((.17*side,.018,0))
        if scene_pose:hand=scene_pose.grip(side,hand)
        elbow=knee(shoulder,hand,V((side*.58,.57,-1)),.296)
        blob(ident,shoulder,.101 if slim else .118,.111,.106,coat)
        sleeve(shoulder,elbow,.099 if slim else .115,.079,coat,True)
        sleeve(elbow,hand,.082,.057,coat,True)
        if agent or guard:
            sleeve(at(shoulder,elbow,.29),at(shoulder,elbow,.39),.109 if slim else .118,.103 if slim else .114,trim)
            sleeve(at(elbow,hand,.68),at(elbow,hand,.87),.075,.07,pants)
        else:
            sleeve(at(elbow,hand,.8),at(elbow,hand,.98),.065,.061,lining)
        blob(ident,hand,.061,.061,.078,boots if agent else skin)
        if inspect and side<0:
            plate=torso@shift((0,-.465,.233-.055*gesture))@spin(.25,0,.08)
            box(plate,(0,0,0),.211,.195,.04,'171f23')
            box(plate,(0,0,.024),.17,.163,.01,'8fdde4+')
    # Jaw, hair, expression, caps and headset. The head turns independently
    # of shoulder rotation so the eyes keep tracking a point at street level.
    head=torso@shift((0,-.02,.695))@spin(-lean*.57+.23*inspect+nod,0,-twist*.9+.24*gesture*speak+gaze)
    loft(head,[(-.16,.053,.062,0,-.05),(-.114,.097,.108,0,-.02),(-.025,.124,.137),(.044,.127,.14),(.106,.109,.115),(.149,.057,.069)],skin,16)
    blob(head,(0,.044,.03),.137,.128,.141,hair)
    blob(head,(0,.002,.106),.138,.146,.091,hair)
    for sign in (-1,1):
        blob(head,(sign*.121,-.006,-.039),.021,.028,.041,skin)
        blob(head,(sign*.115,-.028,.061),.023,.06,.068,hair)
        box(head,(sign*.052,-.128,.005),.066,.019,.016,hair)
        blob(head,(sign*.053,-.129,-.023),.017,.012,.009,'25222a',8,4)
        if tech or elder or kind==8:
            box(head,(sign*.055,-.137,-.017),.095,.025,.052,'191921')
            box(head,(sign*.055,-.151,-.017),.073,.009,.029,'5a615b')
            box(head,(sign*.109,-.075,-.012),.02,.141,.017,'191922')
    blob(head,(0,-.134,-.055),.021,.036,.032,skin)
    box(head,(0,-.131,-.098),.063,.01,.012,'743d32')
    if guard or service:
        loft(head,[(.037,.136,.147),(.091,.152,.161),(.125,.166,.173),(.155,.104,.135)],coat,18)
        blob(head,(0,-.116,.061),.146,.13,.02,boots)
        loft(head,[(.072,.153,.16),(.088,.159,.161)],lining)
        box(head,(0,-.169,.111),.053,.017,.06,'f4c576')
    elif tech:
        blob(head,(0,0,.106),.143,.152,.125,'34343c')
        loft(head,[(.009,.145,.15),(.039,.158,.169),(.106,.154,.157)],'474349')
        box(head,(-.066,-.153,.064),.066,.035,.057,trim)
        blob(head,(0,-.038,-.122),.088,.089,.055,'492b23')
    elif slim:
        blob(head,(.035,0,.117),.132,.155,.085,hair)
        blob(head,(-.068,-.068,.089),.082,.104,.079,hair)
        blob(head,(0,.169,.084),.082,.07,.073,trim)
        tail=V((.079*f+.041*sin(cycle)*idle,.252+.112*run,-.164-.035*f+.069*run+.054*run*sin(phase*2)))
        sleeve(head@V((0,.198,.092)),head@tail,.079,.041,hair,True)
    else:
        for j in range(5):
            blob(head@spin(.23,-.11,0),(-.096+.046*j,-.049,.124+(.017 if j<4 else 0)),.052,.127,.06,hair)
    if agent:
        blob(head,(.132,0,-.014),.031,.058,.065,'1d222c')
        blob(head,(.159,0,-.014),.014,.036,.037,trim)
    if scene_pose:scene_pose.details(m,head)
    return m

def make_sheet(kind, test=False, action=False, summit=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.use_nodes=True
    env=scene.world.node_tree.nodes['Background']
    env.inputs[0].default_value=(.62,.73,.89,1)
    env.inputs[1].default_value=.64
    materials.clear()
    gallery=[31,35,43,53,56,59,61,65,88,69,74,81,83] if action else [0,24]
    rows=len(gallery) if test else 20 if action else (15 if kind<3 else 9)
    cols=8 if test else 24 if action else 16
    closeup=summit is not None and kind in getattr(summit,'portraits',(7,8))
    if summit:
        gallery=summit.frames(kind,test)
        rows=len(gallery) if test else len(gallery)//3
        cols=8 if test else 24
        if closeup:
            cols=4 if test else 12
            rows=len(gallery)//cols
    # Every instance sits on the same plane in camera space. Footprints can
    # never shadow the next cell and the in-game renderer supplies ground shadows.
    elevation=math.radians(getattr(summit,'portrait_angle',27) if closeup else 27)
    up=V((0,sin(elevation),cos(elevation)))
    towards=V((0,-cos(elevation),sin(elevation)))
    cell_w, cell_h=(126,161) if action else (144,184)
    if summit:cell_w,cell_h=summit.cell(kind)
    height=2.39
    width=height*cell_w/cell_h
    heading=pi/2
    for i in range(rows*cols if closeup else rows*cols//8):
        pose=gallery[i] if test else i+30 if action else i if kind<3 or i<13 else (i-13)%4+26
        if summit:
            motion=gallery[i]
            pose=motion.pose
            mesh=figure(motion.kind,pose,motion).mesh("Press%02d"%i)
        else:
            mesh=figure(kind,pose).mesh("Pose%02d"%pose)
        face = getattr(summit,'portraits',{}).get(kind,0 if kind==7 else 4)
        for a in ([face] if closeup else range(8)):
            k=i if closeup else i*8+a
            ob=bpy.data.objects.new('Player',mesh)
            scene.collection.objects.link(ob)
            x=(k%cols+.5-cols*.5)*width
            y=(rows*.5-k//cols-0.83)*height
            # Orient the playing hands along the painted keyboard.
            offset=.51 if 66<=pose<72 or pose>=86 else 0
            ob.matrix_world=shift(V((x,0,0))+up*y)@spin(0,0,heading-(a+offset)*pi/4)
            ob.visible_shadow=False
    for light_pos,energy,color in [
        ((-3,-4,6),2.55,(1.0,.84,.73)),
        ((3,-3,1),1.1,(.59,.75,1.0)),
        ((-1,4,2),3.9,(.5,.81,1.0)),
        ((4,2,4),2.1,(1.0,.64,.32))]:
        light=bpy.data.lights.new('Softbox',type='SUN')
        light.energy=energy
        light.color=color
        light.angle=.2
        o=bpy.data.objects.new('Key',light)
        scene.collection.objects.link(o)
        o.rotation_euler=(-V(light_pos)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new("Ortho")
    cam=bpy.data.objects.new('Camera',data)
    scene.collection.objects.link(cam)
    scene.camera=cam
    cam.location=towards*25
    cam.rotation_euler=(-towards).to_track_quat('-Z','Y').to_euler()
    data.type='ORTHO'
    data.ortho_scale=max(height*rows,width*cols)
    scene.render.engine='CYCLES'
    scene.cycles.samples=5 if test else 16 if closeup else 12
    scene.cycles.max_bounces=1
    scene.cycles.use_denoising=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.resolution_x=cell_w*cols
    scene.render.resolution_y=cell_h*rows
    scene.render.resolution_percentage=100 if not test or closeup else 160
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG' if test else 'WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=96 if closeup else 92
    target=('playtest/v4/gallery%d.png' if test else 'assets/action%d.webp') if action else ('playtest/pose%d.png' if test else 'assets/cast%d.webp')
    if summit:target='playtest/v5/proof%d.png' if test else 'assets/press%d.webp'
    if hasattr(summit,'output'):target=summit.output(test)
    scene.render.filepath=os.path.abspath(target%kind)
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    flags=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    action='action' in flags
    for kind in [int(k) for k in flags if k.isnumeric()] or range(3 if action else 8):
        make_sheet(kind,'test' in flags,action)
