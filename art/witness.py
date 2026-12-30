"""Promenade, ferry and later action poses. Blender 4.3+
blender -b -t 4 --python art/witness.py -- 0 1 2 3
Append test to render only contact sheets. The prop matrix also drives
the hand target and two-link arms in ensemble.py.
"""
import sys,os
from math import cos,sin,pi
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V,shift,spin,at
from boulevard import Beat,ease
# Ward has an oxblood coat and a brass-lipped camera. Lin wears an
# ivory jacket, teal scarf, silk ribbon and a round jade brooch.
e.wardrobe += [('772937','481c2e','ffc96a','2f3141','8d492a','2c1820'),
               ('f8e4bb','168182','7ff6de','164c61','211726','35232c')]
portraits={}
def output(test):return 'playtest/v6/posebridge%d.png' if test else 'assets/bridge%d.webp'
def cell(sheet):return (116,152)
def frames(sheet,test):
    if sheet<2:
        clips=[('walk',12),('idle',6),('show',10),('lower',8),('motion',9),('listen',6)]
    else:
        clips=[('up',10),('hold',5),('down',9)]
    gallery=[Extra(sheet,part,i/(n if part in ('walk','idle','hold') else n-1),
                   i+1 if part=='walk' else 0) for part,n in clips for i in range(n)]
    if test:
        sel=[0,6,14,20,27,30,39,48] if sheet<2 else [0,3,6,9,11,14,18,23]
        return [gallery[i] for i in sel]
    return gallery

class Extra:
    def __init__(self,sheet,part,t,pose):
        self.sheet,self.t,self.part,self.pose=sheet,t,part,pose
        self.kind=[10,11,9,8][sheet]
        self.hands={}
        self.f=f=sin(pi*2*t)
        self.offset=V((0,0,0))
        self.lean=self.twist=self.nod=self.gaze=0
        self.u=self.h=0
        self.detail=False
        if part=='walk':
            self.gaze=f*.14
            self.nod=.032*cos(4*pi*t)
        if part=='idle':
            self.nod=.092+.043*f
            self.gaze=.17*f
            self.offset.z=.007*f
            self.twist=.063*f
        if part in ('show','up','down','lower','hold'):
            ramp=t if part in ('show','up') else 1 if part=='hold' else 1-t
            self.u=u=ease(ramp)
            self.h=sin(pi*ramp)
            self.nod=u*(.14 if sheet==1 else .081)+self.h*.26
            self.gaze=self.h*(.36 if sheet!=1 else -.42)
            self.twist=self.h*.19+u*(-.22 if sheet==1 else .04)
            self.lean=.127*u+.071*self.h
            self.offset.y=-.051*u
            self.offset.z=-.026*self.h
            if part=='hold':
                self.nod+=.032*f
                self.gaze+=.081*f
                self.offset.z+=.008*f
        if part=='motion':
            self.u=1
            self.lean=.142
            self.nod=.195+.31*sin(t*pi)
            self.twist=-.27*f
            self.gaze=-.48*f
            self.offset.x=.041*f
        if part=='listen':
            self.gaze=-.43+.52*ease(t)
            self.nod=-.055+.29*sin(t*pi)
            self.twist=-.21+.18*ease(t)
            self.offset.y=-.041*sin(t*pi)
    def grip(self,side,rest):
        if side not in self.hands:return rest
        target,weight=self.hands[side]
        return at(rest,target,weight)
    def props(self,m,T):
        def take(side,Q,xyz,w=1):self.hands[side]=(Q@V(xyz),w)
        u=self.u
        b=m.box
        if self.sheet>=2:
            # Same actors, street wardrobe and press bag as on the tram.
            old=Beat(self.sheet==2,'read',0,0,False)
            old.lift=1
            old.f=self.f*.2
            old.no_prop=True
            old.props(m,T)
        elif self.sheet==1:
            for i in (-1,1):
                skirt=T@shift((i*.073,0,.081))@spin(.051+i*.15*self.f,0,.02)
                m.add(skirt,[(-.471,.15,.222),(-.284,.143,.17),(-.055,.14,.15),(.02,.103,.14)],'f9e4b8',14)
                b(T@spin(0,.39*i,0),(-i*.059,-.146,.392),.068,.04,.324,'daa876')
            # wind-swept silk scarf and the pin on its knot
            m.add(T,[(.447,.15,.161),(.494,.192,.159),(.554,.134,.146)],'167e86')
            m.blob(T,(-.087,-.169,.469),.033,.022,.036,'ffe2a6')
            b(T@spin(.11,0,-.035),(.083,-.19,.283),.084,.039,.348,'14767b')
            b(T,(0,-.17,.065),.081,.029,.047,'af6a45')
            b(T,(0,-.183,.063),.04,.022,.018,'ffe391')
        else:
            for i in (-1,1):
                b(T@spin(0,.3*i,0),(-i*.086,-.15,.392),.093,.045,.31,'b85e47')
                b(T,(i*.146,-.133,.118),.112,.039,.045,'44263a')
            b(T,(.134,-.149,.359),.093,.023,.064,'e6cab1')
        if self.sheet==1:
            # The certificate's plane is tilted towards the lens but the
            # wrists stay on its bottom corners all the way through.
            Q=T@shift((-.176+.19*u,-.24-.282*u,.059+.41*u))@spin(-.44+.38*u,.4*(1-u),.09-.05*u)
            b(Q,(0,0,0),.514,.036,.311,'274b67')
            b(Q,(0,-.025,.013),.472,.021,.273,'fff6da')
            b(Q,(0,-.039,.105),.435,.019,.036,'22616f')
            b(Q,(.092,-.039,-.041),.121,.022,.113,'b03c35')
            for k in range(3):b(Q,(-.085,-.039,.044-k*.052),.186,.02,.012,'82594c')
            take(-1,Q,(-.221,0,-.088))
            take(1,Q,(.222,-.01,-.083),u)
        elif self.sheet==2:
            Q=T@shift((-.119+.121*u,-.29-.23*u,.161+.425*u))@spin(-.58+.6*u,.52*(1-u),-.022)
            # Center binding and two leaves spread to almost a metre.
            for i in (-1,1):
                F=Q@spin(0,0,i*(1.48-1.29*u))
                b(F,(.242*i,0,0),.483,.017,.552,'f1e9c8')
                for z in (-1,1):
                    b(F,(.241*i,.011*z,.219),.451,.009,.089,'a63128')
                    b(F,(.242*i,.011*z,.151),.448,.009,.023,'2a4147')
                    b(F,(.112*i,.011*z,.026),.181,.009,.178,'657479')
                    for j in range(8):
                        b(F,(.333*i,.011*z,.094-j*.046),.216,.009,.017,'5d5555')
                        if j>3:b(F,(.112*i,.011*z,.094-j*.046),.181,.009,.015,'837568')
                take(i,F,(.384*i,-.017,-.105),1 if i<0 else .53+.47*u)
        else:
            # Bellows camera, hand strap and twin glass elements.
            Q=T@shift((.034,-.25-.098*u,.14+.52*u))@spin(-.54*(1-u),.12*(1-u),0)
            for i in (-1,1):
                m.sleeve(T@V((i*.134,-.034,.51)),Q@V((i*.146,.031,.033)),.014,.014,'674531')
                take(i,Q,(.161*i,-.049 if i<0 else .01,-.032 if i<0 else .004),.46+.54*u if i<0 else 1)
            b(Q,(0,0,0),.35,.157,.199,'141c29')
            b(Q,(0,-.011,.081),.359,.171,.065,'ac8450' if not self.sheet else '9ba2ac')
            b(Q,(-.071,.005,.121),.143,.13,.06,'34343d')
            for i in range(3):b(Q,(.106,.013,.124+i*.009),.056,.068,.019,'ffc357')
            F=Q@spin(pi/2,0,0)
            m.add(F,[(.06,.109,.109),(.19,.116,.116),(.25,.083,.083)],'161820',18)
            m.add(F,[(.195,.11,.11),(.212,.108,.108)],'c6a769',18)
            m.add(F,[(.25,.071,.071),(.267,.076,.076)],'226282',18)
            m.blob(F,(.023,-.031,.268),.017,.02,.006,'bceeee+')
    def details(self,m,F):
        if self.sheet>=2:
            Beat(self.sheet==2,'read',0,0,True).details(m,F)
        elif self.sheet==1:
            # Short chestnut bob with an enamel clip on one temple.
            m.blob(F,(0,.061,-.01),.153,.141,.204,'231827')
            for i in (-1,1):
                m.blob(F,(.126*i,.003,-.085),.043,.107,.151,'2a1821')
                m.blob(F,(.141*i,-.016,-.137),.037,.055,.082,'3d262b')
            m.blob(F,(-.067,-.092,.063),.107,.056,.064,'321d26')
            m.box(F,(-.149,-.042,.011),.022,.047,.028,'fcdb8a')
        else:
            m.blob(F,(-.027,-.03,.123),.151,.133,.073,'93522e')
            m.blob(F,(.084,-.085,.094),.084,.085,.044,'bb7042')
            m.blob(F,(0,-.032,-.105),.117,.115,.058,'6c4128')
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for sheet in [int(a) for a in args if a.isdigit()] or range(4):
        e.make_sheet(sheet,'test' in args,summit=sys.modules[__name__])
