"""New performance plates for 请君入镜. From the game root, run
blender --background --python art/summit.py -- 0 1 2 3 4 5 6 7 8
Seven eight-way plates plus two profile strips for hand-held close-ups.
"""
import os
import sys
from math import sin, cos, pi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V, at, shift, spin

e.wardrobe += [
    ('c58a48','f2d7ae','a82119','273343','281a18','392824'),
    ('087763','fbe9ca','ffe1a2','263944','231e23','351f22'),
    ('294785','b9dcfb','c2ebff','222638','271923','1e212d'),
    ('994429','e5baa1','f4b057','403336','655653','3d291b'),
    # Delegates and press staff. Each has a different prop and idle loop.
    ('603e5a','eed5bc','fad481','49354d','27151a','402639'),
    ('404758','9aaec4','fff2e6','2a3442','332927','221c20'),
    ('243440','dfdbc5','88a2ac','20212a','847163','312529'),
    ('b1becb','52647b','8bd0dc','183554','67462e','372b36'),
    ('776451','ccdbdf','caa881','373238','312222','261d23'),
    ('34637a','eadbd5','c29ea6','2b3644','191518','212032'),
    ('212b3b','7f91a9','3567a9','232b36','24191c','302625')
]
def cell(sheet):
    if sheet>=7:return (252,269)
    if sheet==0:return (136,146)
    return (84,108) if sheet==5 else (114,146)
def ease(t):
    q=max(0,min(1,t))
    return q*q*(3-2*q)
def pose(part,t,kind,walk=0):
    return Motion(part,t,kind,walk)
def frames(sheet,test):
    def series(what,n,kind):return [pose(what,i/(n-1),kind) for i in range(n)]
    def walk(what,kind):return [pose(what,i/12,kind,i+1) for i in range(12)]
    if sheet>=7:
        if sheet==7:
            data=(series('present',36,8)+series('release',16,8)+series('guide',14,8)
                +series('point',14,8)+series('flinch',8,8)+series('watch',8,8))
            proof=[0,9,18,26,33,35,36,43,51,58,65,76]
        else:
            data=[]
            for k in [9,10,11]:
                data+=series('wait',4,k)+series('reach',16,k)+series('accept',12,k)
            proof=[8,15,19,20,22,25,29,31,32,50,54,85]
        assert len(data)==96
        for item in data:item.detail=True
        return [data[i] for i in proof] if test else data
    if sheet==0:
        data=walk('carry',8)+series('look',9,8)+series('present',10,8)+series('release',8,8)+series('guide',8,8)+series('point',6,8)+series('flinch',6,8)+series('watch',7,8)
        proof=[1,4,12,16,20,21,25,28,30,35,39,46,50,55,63]
    elif sheet<4:
        kind=8+sheet
        data=walk('passer',kind)+series('wait',4,kind)+series('reach',8,kind)+series('accept',8,kind)+walk('file',kind)+series('read',4,kind)
        proof=[1,5,13,19,23,24,27,31,34,40,47]
    elif sheet==5:
        data=[]
        for k in range(12,19):
            data+=walk('staff',k)+series('rest',6,k)
        proof=[j*18+i for j in range(7) for i in (3,15)]
    elif sheet==6:
        data=walk('left',8)+walk('right',8)+series('notice',9,8)+series('pivot',9,8)
        proof=[1,4,13,16,24,28,31,33,37,41]
    else:
        data=[]
        for n,part in enumerate(['badge','listen','tablet']):
            data+=series(part,6,n)+walk(part,n)
        proof=[1,5,8,16,20,23,31,37,41,49]
    assert len(data)%3==0
    return [data[i] for i in proof] if test else data

class Motion:
    def __init__(self,part,t,kind,walk=0):
        self.kind,self.t,self.part,self.pose=kind,t,part,walk
        self.offset=V((0,0,0))
        self.gaze=self.lean=self.twist=self.nod=0
        self.hand={}
        self.detail=False
        self.f=sin(t*2*pi)
        self.move=1 if walk else ease(t)
        if part=='look':
            self.gaze=-(2*t-1)*.89
            self.twist=-.34*(2*t-1)
            self.nod=.08*cos(pi*2*t)
            self.offset.x=.043*(2*t-1)
        if part in ('left','right'):
            side=1 if part=='left' else -1
            self.gaze=.58*side
            self.twist=.14*side
        if part=='notice':
            self.gaze=.23*sin(pi*t*2)
            self.nod=-.21*sin(pi*t)
            self.offset.y=.061*sin(pi*t)
            self.lean=-.125*sin(pi*t)
        if part=='pivot':
            self.gaze=-.33*cos(pi*t)
            self.twist=-.21*cos(pi*t)
            self.nod=.16*sin(pi*t)
            self.offset.x=.06*cos(pi*t)
            self.offset.z=-.04*sin(pi*t)
        if part=='staff':
            self.gaze=.31*sin(k:=kind*2.13)
            self.nod=.07+.06*cos(k)
            if kind==18:self.lean=.21
        if part=='rest':
            self.gaze=.51*self.f
            self.twist=.12*self.f
            self.nod=(.16 if kind in (13,14,17) else .05)*(1-cos(t*pi*2))
        if part in ('present','release'):
            self.move=ease(t) if part=='present' else 1-ease(t)
            self.nod=.53*sin(pi*t) if part=='present' else .19*(1-t)
            self.twist=-.29*self.move
            self.lean=.185*self.move
            self.offset.y=-.057*self.move
        if part=='flinch':
            self.gaze=-1.03*sin(pi*t*.76)
            self.twist=-.39*t
            self.offset.z=-.07*sin(t*pi)
            self.offset.y=.096*sin(t*pi)
            self.lean=-.18*sin(t*pi)
        if part in ('guide','point'):
            self.lean=.12
            self.nod=.52*ease(t*1.7) if part=='guide' else .49*(1-self.move)
            self.gaze=.45*t if part=='point' else .11*cos(t*pi)
            self.twist=.18
        if part in ('reach','accept'):
            self.move=ease(t) if part=='reach' else 1-ease(t)
            self.twist=.21*self.move
            self.lean=.135*self.move
            self.nod=.28*(1-t if part=='accept' else t)
            self.offset.y=-.055*self.move
        if part in ('read','wait','watch'):
            self.gaze=.34*self.f
            self.nod=.45 if part=='read' else .34*sin(pi*t) if part=='watch' else .11
            self.twist=.09*self.f
            self.offset.x=.022*cos(t*pi*2)
        if part=='listen':
            self.gaze=.26*self.f
            self.nod=.14*self.move
        if part=='tablet':self.nod=.42*self.move
    def grip(self,side,rest):
        if side not in self.hand:return rest
        target,blend=self.hand[side]
        return at(rest,target,blend)
    def props(self,m,T):
        p,t,u=self.part,self.t,self.move
        k=self.kind
        b=m.box
        def take(side,frame,pt,w=1):self.hand[side]=(frame@V(pt),w)
        def sheet(S,blue=False):
            b(S,(0,0,0),.245,.295,.017,'e3eff8' if blue else 'fff4d9')
            b(S,(0,-.09,.013),.239,.059,.01,'2f629a' if blue else 'bf2832')
            for i in range(3):b(S,(0,-.032+.036*i,.011),.176,.009,.006,'68687a')
            b(S,(.065,.076,.014),.062,.053,.008,'a71522')
        # A single shared paper transform at the exact change of ownership.
        # Reverse the local coordinates, preserving the world-space ink side.
        gap=21*2.39*114/(62*146)
        page=shift((.074,-gap,1.205))@spin(-.28,0,.09)
        incoming=shift((-.074,-gap,1.205))@spin(.28,0,.09)
        def pinch(F,x,y,w):
            if not self.detail:return
            for j in range(3):
                m.blob(F,(x+j*.018,y-.011*w,-.015),.012,.043,.012,'e6ac83')
            m.blob(F,(x+.024,y-.025*w,.022),.018,.031,.014,'f1b58c')
        if k>=8:
            for side in (-1,1):
                m.sleeve(T@V((side*.122,-.095,.509)),T@V((0,-.175,.259)),.012,.009,'0e376d')
                b(T@spin(0,side*.18,0),(side*.031,-.156,.406),.065,.022,.246,'f0ecdf')
            b(T,(0,-.181,.206),.106,.015,.139,'f3f2eb')
            b(T,(0,-.191,.253),.099,.012,.035,'235392')
        if k==8:
            # Left arm braces the folio throughout. The paper travels with
            # the right wrist from the closed cover to the guest's left hand.
            lift=0 if p in ('look','carry','watch','notice','pivot','left','right') else 1
            # Tuck the folio flat under the unfolded programme. On the
            # profile view both covers must be legible from the south.
            tucked=1 if p in ('guide','point') else ease(t) if p=='flinch' else 0
            F=T@shift((-.17+.05*tucked,-.281-.071*lift,.242+.046*lift-.137*tucked))@spin(-1.12+.64*lift+.44*tucked,0,-.32+.32*tucked)
            b(F,(0,0,0),.286,.376,.057,'791d23')
            b(F,(0,0,.029),.263,.347,.012,'f2dfbc')
            cover=F@shift((-.142,0,.038))@spin(0,-lift*.65,0)
            b(cover,(.142,0,0),.284,.383,.019,'c42a2b')
            b(cover,(.142,-.138,.013),.233,.023,.012,'edbd72')
            take(-1,F,(-.105,.053,-.026))
            if p in ('present','release'):
                P=T@shift((-.048+.22*u,-.355-.309*u,.31+.036*sin(t*pi)+.034*u))@spin(-.68+.56*u,0,-.24+.29*u)
                if self.detail:
                    P=P.lerp(page,ease(u))
                if p=='present':sheet(P)
                take(1,P,(.065,.123,-.006))
                if p=='present' or u>.82:pinch(P,.042,.121,1)
            elif p in ('guide','point'):
                a=1 if p=='point' else u
                # The unfolded plan tips up as he points to the exit.
                Q=T@shift((-.10,-.425-.034*a,.294+.061*a))@spin(-.33,-.94,-.11)
                b(Q,(0,0,0),.315,.374,.032,'075bb5')
                b(Q,(0,-.105,.022),.295,.065,.009,'48c5ff')
                b(Q,(-.117,0,.023),.021,.351,.009,'e4f2ff')
                b(Q,(.009,.06,.021),.101,.095,.01,'f2cc67')
                flap=Q@shift((0,-.18,.03))@spin(-a*2.51,0,0)
                b(flap,(0,.146,0),.307,.291,.021,'136bc9')
                for i in range(3):
                    b(flap,(.04,.061+.065*i,.013),.155,.027,.01,'9be5ff')
                    b(flap,(.04,.061+.065*i,-.013),.155,.027,.01,'9be5ff')
                take(1,Q,(.11,-.078,.012))
                if p=='point':
                    take(1,T,(.133+.206*u,-.4-.113*u,.27+.32*u))
                    m.sleeve(T@V((.34,-.51,.59)),T@V((.38,-.638,.625)),.021,.019,'f5bc92') if t>.87 else None
            elif p=='notice':
                take(1,T,(.13,-.17,.685),ease(sin(pi*t)*1.4))
            elif p=='watch':
                take(1,T,(-.018,-.357,.297),sin(t*pi))
                b(F,(-.108,.07,-.069),.11,.054,.036,'dfc390')
            elif p=='flinch': take(1,T,(.05,-.341,.353))
        elif k>=12:
            moving=p=='staff'
            if k==12:
                # Shoulder bag, with the hand steadied over the strap.
                Q=T@shift((.221,.027,-.02))@spin(.13*self.f,0,0)
                b(Q,(0,0,0),.116,.337,.268,'8c4d2a')
                b(Q,(.061,0,.027),.018,.297,.137,'a05e35')
                for sign in (-1,1):m.sleeve(T@V((.17,0,.498)),Q@V((0,.118*sign,.122)),.018,.018,'673a31')
                take(1,T,(.224,-.091,.238))
            elif k==13:
                # Screen down while walking. Tips it to his ear at rest.
                lift=.32 if moving else .5+.5*sin(t*pi)
                Q=T@shift((.141,-.348+.29*lift,.146+.51*lift))@spin(-.4,1.53*lift,0)
                b(Q,(0,0,0),.098,.17,.021,'11131e')
                b(Q,(0,0,.015),.087,.152,.006,'6bb5da+')
                take(1,Q,(.04,.018,.002))
            elif k==14:
                Q=T@shift((-.298,-.037-.11*self.f,-.208))
                b(Q,(0,0,0),.13,.47,.292,'35272a')
                b(Q,(-.071,0,.044),.012,.47,.034,'865239')
                b(Q,(0,0,.159),.04,.15,.051,'59372f')
                take(-1,Q,(0,0,.196))
            elif k==15:
                Q=T@shift((-.081,-.376,.24))@spin(-.62,0,.08)
                b(Q,(0,0,0),.272,.33,.028,'364774')
                b(Q,(0,0,.021),.221,.28,.016,'eddfce')
                take(-1,Q,(-.115,0,0))
                take(1,Q,(.062,.055+.018*self.f,.083))
                m.sleeve(Q@V((.047,.045,.02)),Q@V((.093,.119,.177)),.013,.013,'2c2847')
            elif k==16:
                Q=T@shift((.03,-.369,.257))
                m.add(Q,[(-.146,.044,.044),(.102,.044,.044),(.141,.033,.033)],'76a6c1',12)
                b(Q,(0,0,.153),.053,.053,.034,'8eb3dc')
                take(1,Q,(.037,0,.017))
            elif k==17:
                b(T,(0,.142,.207),.365,.162,.379,'424a63')
                b(T,(0,.23,.131),.291,.06,.156,'637a98')
                for side in (-1,1):
                    b(T,(side*.142,-.102,.327),.064,.052,.362,'34445b')
                    take(side,T,(side*.161,-.153,.277))
            else:
                for side in (-1,1):
                    take(side,T,(side*.197,-.494,.13))
                    b(T,(side*.123,-.108,.334),.039,.031,.351,'477ec2')
        elif k>=9:
            if k==9:
                # green coat and a white coffee cup
                mug=T@shift((.227,-.352,.198-.022*self.f))
                m.add(mug,[(-.07,.051,.051),(.061,.073,.073),(.072,.077,.077)],'fffdfa',14)
                m.add(mug,[(.073,.062,.062),(.074,.062,.062)],'73412d')
                take(1,mug,(.04,.04,0))
            if k==11:
                C=T@shift((.174,-.257,.133))@spin(-.52,0,-.11)
                b(C,(0,0,0),.254,.143,.156,'161822')
                b(C,(0,.077,0),.161,.012,.115,'4b617f')
                m.add(C@spin(pi/2,0,0),[(.039,.074,.074),(.13,.085,.085),(.181,.089,.089)],'19202f',16)
                take(1,C,(.122,0,.003))
            if p=='reach':
                take(-1,T,(-.13,-.594,.34),u)
                if self.detail:
                    self.hand[-1]=(incoming@V((-.051,.091,-.011)),u)
                    if u>.95:pinch(incoming,-.078,.088,1)
                    if k==10:take(1,T,(.2,-.046,.626),1-ease(t*2.7))
            elif p in ('accept','read','file'):
                v=u if p=='accept' else 0
                S=T@shift((-.097,-.341-v*.295,.234+.117*v))@spin(-.72+.56*v,0,.18)
                if self.detail:S=S.lerp(incoming,ease(v))
                sheet(S@spin(0,0,pi) if self.detail else S)
                take(-1,S,(-.051,.091,-.011))
                pinch(S,-.078,.088,1)
            elif p=='wait' and k==10: take(1,T,(.2,-.046,.626))
        elif p=='badge':
            B=T@shift((.146,-.218-.221*u,.165+.393*u))@spin(-1.41,0,-.08)
            b(B,(0,0,0),.173,.223,.025,'11334b')
            b(B,(0,0,.02),.151,.194,.018,'d4faf5+')
            b(B,(0,.064,.032),.153,.048,.006,'10b998')
            b(B,(.026,-.017,.032),.072,.073,.008,'235492')
            take(1,B,(.062,.06,0))
        elif p=='listen':
            take(1,T,(.166,-.034,.685),u)
            notebook=T@shift((-.2,-.32,.199))@spin(-.62,0,0)
            b(notebook,(0,0,0),.176,.228,.035,'8d3346')
            b(notebook,(0,0,.026),.164,.194,.013,'ffe5cd')
            take(-1,notebook,(-.036,.081,.005))
        elif p=='tablet':
            Q=T@shift((.018,-.392,.263+.031*u))@spin(-.58,0,0)
            b(Q,(0,0,0),.368,.238,.042,'243447')
            b(Q,(0,0,.019),.341,.207,.019,'55cdff+')
            for i in range(4):b(Q,(-.097+.064*i,.005,.036),.037,.14-.024*i,.012,'0b689e')
            take(-1,Q,(-.157,.071,0))
            take(1,Q,(.151-.124*u,0,.043+.077*abs(self.f)))
    def details(self,m,head):
        if self.kind in (14,17):
            for side in (-1,1):
                m.box(head,(side*.062,-.139,-.016),.113,.018,.081,'493628')
                m.box(head,(side*.062,-.151,-.016),.088,.009,.047,'748492')
        if self.kind==18:
            m.blob(head,(0,0,.122),.168,.167,.097,'344762')
            m.blob(head,(0,-.138,.079),.149,.149,.018,'202942')
        if self.kind==12:m.blob(head,(0,.156,.166),.105,.111,.093,'392730')
        if self.kind==15:m.blob(head,(.054,.067,.033),.149,.154,.174,'75503a')
        if self.kind==10:
            for s in (-1,1):
                m.blob(head,(s*.143,.005,-.013),.047,.087,.092,'152938')
                m.blob(head,(s*.171,-.01,-.012),.024,.065,.064,'cedcec')
            m.box(head,(0,0,.188),.259,.052,.026,'dfe3dd')
            m.sleeve(head@V((.163,0,-.014)),head@V((.071,-.184,-.097)),.008,.014,'1b2f3c')
        if self.kind==9:
            m.blob(head,(0,.143,.127),.109,.102,.096,'301c27')
            m.box(head,(-.079,.157,.116),.186,.047,.027,'fae6cf')

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for sheet in [int(x) for x in args if x.isdigit()] or range(9):
        e.make_sheet(sheet, 'test' in args, summit=sys.modules[__name__])
