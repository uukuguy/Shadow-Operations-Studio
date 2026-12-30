"""Street performances for chapter 05. Blender 4.3 from project root
blender -b -t 4 --python art/boulevard.py -- 0 1 2 3
Add "test" after -- for contact sheets under playtest/v6.
The same motion curves feed the wide and paired witness cameras.
"""
from math import pi, sin, cos
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V, shift, spin, at
# Compact raincoat, petrol scarf, steel rim glasses. Ochre trench, press hat.
e.wardrobe += [('9099a2','214563','d3e8ff','293241','221d24','362d29'),
               ('c78326','67391f','e5a946','333137','211925','442917')]
portraits={2:1.08,3:2.86}
portrait_angle=13
def output(test):return 'playtest/v6/actors%d.png' if test else 'assets/duet%d.webp'
def cell(sheet):return (244,276) if sheet>=2 else (119,146)
def ease(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def frames(sheet,test):
    close=sheet>=2
    clips=[('walk',12),('lift',12),('answer',12),('doubt',9),('fold',9),
           ('glance',9),('give',6),('read',6)]
    if close:clips=[('lift',18),('answer',24),('doubt',16),('fold',14),
                    ('glance',10),('give',8),('read',6)]
    gallery=[Beat(sheet%2,part,i/(n if part=='walk' else n-1),i+1 if part=='walk' else 0,close)
             for part,n in clips for i in range(n)]
    if test:
        pick=[0,7,15,22,27,31,39,50,58,67,78,87] if close else [3,6,13,22,27,29,32,39,48,52,58,66]
        return [gallery[i] for i in pick]
    assert len(gallery)==(96 if close else 75)
    return gallery

class Beat:
    def __init__(self,yellow,part,t,walk,detail):
        self.kind=8+yellow
        self.part,self.pose,self.t,self.detail=part,walk,t,detail
        self.hands={}
        self.f=sin(2*pi*t)
        self.offset=V((0,0,0))
        self.lean=self.twist=self.nod=self.gaze=0
        # Eyes precede the shoulder turn. A failed recognition leaves the
        # centre of mass pitched forward, the hands shielding the eyes.
        self.lift=1
        self.fold=self.reach=self.shade=self.signal=0
        wave=sin(pi*t)
        if part=='walk':
            self.fold=1
            self.gaze=-.15*cos(2*pi*t)
            self.nod=.045*cos(4*pi*t)
        if part=='read':
            self.lift=0
            self.nod=.48+.065*self.f
            self.gaze=.23*self.f
            self.offset.z=.01*cos(t*2*pi)
            self.twist=.04*self.f
        if part=='lift':
            self.lift=ease((t-.14)/.86)
            self.nod=.47-.57*ease(t*1.42)+.10*ease((t-.72)*3.57)
            self.gaze=(.35 if yellow else -.19)*wave
            self.twist=.19*wave
            self.offset.x=-.036*wave
            self.lean=-.105*wave
        if part=='answer':
            # Watcher snaps two fingers upright, holds, drops wrist, then
            # draws it back. Messenger dips his chin and bends at the waist.
            if yellow:
                self.signal=ease(t/.30)*(1-ease((t-.68)/.32))
                self.twist=.103*self.signal
                self.gaze=.11*wave
                self.offset.y=-.064*wave
                self.lean=.064*wave
                self.nod=-.055*wave
            else:
                nod=ease((t-.07)/.37)*(1-ease((t-.47)/.45))
                self.nod=.59*nod-.08*wave
                self.lean=.177*wave*wave
                self.offset.z=-.062*wave*wave
                self.twist=-.087*wave
                self.clutch=.042*wave
        if part=='doubt':
            self.shade=ease(t*3)*(1-ease((t-.68)*3.12))
            self.nod=.095*wave
            self.lean=.18*wave
            self.gaze=-.52*self.f
            self.twist=-.153*self.f
            self.offset.x=-.069*self.f
            self.offset.z=-.046*wave
        if part=='fold':
            self.fold=ease(t)
            self.nod=.44*wave
            self.twist=.22*wave
            self.gaze=-.21*wave
            self.offset.z=-.029*wave
        if part=='glance':
            self.fold=1
            self.twist=.44*wave
            self.gaze=1.04*wave
            self.nod=.103*self.f
            self.offset.x=.055*wave
        if part=='give':
            self.reach=ease(t)
            self.fold=1-self.reach
            self.lean=.23*self.reach
            self.gaze=-.31*wave
            self.nod=.32*self.reach
            self.twist=.126*self.reach
            self.offset.y=-.06*self.reach
    def grip(self,side,rest):
        if side not in self.hands:return rest
        dest,w=self.hands[side]
        return at(rest,dest,w)
    def props(self,m,T):
        def take(side,F,p,w=1):self.hands[side]=(F@V(p),w)
        b=m.box
        add=m.add
        gold=self.kind==9
        f=self.f if self.pose else 0
        col=e.wardrobe[self.kind][0]
        trim='895024' if gold else '546575'
        lining='f5bb4c' if gold else 'b4c1ca'
        # Two-panel hem and brass buttons. Coat parts over the leading knee.
        for side in (-1,1):
            Q=T@shift((.085*side,0,.12))@spin(-.15+.38*f*side, .064*side,-.09*f*side)
            add(Q,[(-.471 if gold else -.348,.153,.215),
                   (-.253,.139,.172),(-.095,.118,.134),(.012,.1,.121)],col,16)
            b(T@spin(0,.31*side,0),(-.062*side,-.139,.366),.062,.043,.276,lining)
            b(T,(.154*side,-.083,.122),.079,.034,.031,trim)
            for j in range(3):
                m.blob(T,(.086*side,-.143,.358-j*.083),.013,.015,.013,'5f463b' if gold else '233247')
        add(T,[(.026,.187,.154),(.073,.181,.152)],trim,16)
        b(T,(0,-.154,.047),.074,.016,.057,'c9954f')
        if gold:
            # Shoulder strap ending at a worn leather satchel.
            bag=T@shift((.255,.104,-.08))@spin(.22*f,0,-.1)
            for s in (-1,1):
                m.sleeve(T@V((.163,.013,.506)),bag@V((.008,.122*s,.115)),.02,.02,'563820')
            b(bag,(0,0,0),.132,.334,.26,'563120')
            b(bag,(.054,.008,.034),.048,.314,.14,'854726')
            b(bag,(.083,0,-.017),.018,.043,.044,'f2b658')
        if getattr(self, "no_prop", False):return
        raised=1-self.lift
        fold=self.fold
        up=self.reach
        free=max(self.signal,self.shade)
        # Paper and both wrists share a basis in the torso's local frame.
        Q=T@shift((-.03-.10*free-.173*fold,-.364-.062*raised+.123*fold-.22*up,
                         .207+.169*raised-.124*fold+.088*up+getattr(self,'clutch',0)))@spin(
                         -.64-.265*raised-.32*fold+.51*up,.91*fold,-.09-.19*free+.19*fold)
        if gold:
            # Newsprint on both sides. Fold the right leaf over the spine,
            # leave a thin red masthead showing above the folded column.
            for side in (-1,1):
                flap=Q@spin(0,-side*(.14+1.40*fold+.04*raised),0)
                b(flap,(.135*side,0,0),.272,.38,.014,'e8e3cc')
                for front in (1,-1):
                    b(flap,(.135*side,-.144,.011*front),.245,.041,.007,'842629')
                    b(flap,(.135*side,-.103,.011*front),.243,.017,.006,'293440')
                    b(flap,(.074*side,-.028,.011*front),.097,.102,.009,'566c7a')
                    for j in range(7 if self.detail else 5):
                        b(flap,(.191*side,-.062+j*.036,.011*front),.118,.012,.006,'626364')
                        if j>=3:b(flap,(.073*side,-.064+j*.036,.011*front),.085,.011,.006,'767065')
                take(side,flap,(.227*side,.082,-.018),1 if side<0 else (1-ease(fold*1.32))*(1-free))
        else:
            b(Q,(0,0,0),.359,.29,.045,'773a28')
            b(Q,(.023,-.009,.024),.358,.276,.027,'fff3ce')
            for side in (-1,1):
                b(Q,(.034,-.109,.038*side),.301,.034,.015,'9f2541')
                b(Q,(.013,0,.04*side),.027,.298,.016,'b72023')
            b(Q,(.074,.029,.042),.099,.076,.017,'19606b')
            for i in range(4):b(Q,(-.075,-.052+.045*i,.043),.124,.01,.006,'7d7c73')
            take(-1,Q,(-.144,.038,0))
            take(1,Q,(.161,.071,-.015),(1-fold)*(1-free))
        if self.signal:
            # Distinct, readable negative space between index and middle
            # finger. A thumb braces the ring finger against the palm.
            w=self.signal
            hand=T@shift((.34+.157*w,-.377+.134*w,.236+.51*w))@spin(.074,.19*w,-.14)
            take(1,hand,(0,0,0),w)
            if w>.79:
                b(hand,(0,0,.025),.111,.057,.099,'edab80')
                for j in (-1,1):
                    finger=hand@spin(.09,j*.18,0)
                    m.sleeve(finger@V((.021*j,0,.027)),finger@V((.019*j,0,.181)),.018,.015,'f2b489')
                m.blob(hand,(-.043,-.031,.025),.025,.025,.045,'eb9f71')
        if self.shade:
            take(1,T,(.146,-.202 if gold else -.152,.773 if gold else .707),self.shade)
    def details(self,m,F):
        if self.kind==9:
            m.add(F,[(.081,.223,.239),(.097,.227,.244),(.108,.174,.18),(.193,.16,.173),(.214,.118,.154)],'b16b26',24)
            m.add(F,[(.111,.178,.195),(.149,.169,.19)],'3a2230',24)
            m.box(F,(-.168,-.046,.133),.021,.06,.028,'ffd77c')
            m.blob(F,(0,-.127,-.079),.064,.031,.021,'422920')
        else:
            for side in (-1,1):
                m.blob(F,(side*.123,.004,.032),.025,.097,.053,'73747c')
                m.blob(F,(side*.055,-.136,-.013),.06,.018,.041,'202536')
                m.blob(F,(side*.055,-.15,-.013),.049,.008,.031,'7c8897')
        if self.detail:
            for side in (-1,1):
                m.box(F@spin(0,.12*side,0),(side*.051,-.135,.027),.071,.017,.012,'382225')
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for sheet in [int(k) for k in args if k.isdigit()] or range(4):
        e.make_sheet(sheet,'test' in args,summit=sys.modules[__name__])
