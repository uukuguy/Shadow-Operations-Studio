"""Two-shot for the theatre. The same three-quarter camera is used by
the stage and by the evidence viewer. Blender 4.3, run from project root:
blender -b -t 4 --python-exit-code 1 -P art/interpreter.py -- 0 1
"""
from math import pi,cos,sin
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V,shift,spin,at
from boulevard import ease
from witness import Extra
portraits={0:1.04,1:2.90}
portrait_angle=8
def output(test):return 'playtest/v6/booth%d.png' if test else 'assets/booth%d.webp'
def cell(sheet):return (276,332)
def frames(sheet,test):
    return [Stage(sheet,i/47) for i in ([0,4,9,12,15,19,23,27,30,34,39,47] if test else range(48))]

class Stage(Extra):
    def __init__(self,sheet,t):
        super().__init__(sheet,'idle',t,0)
        f=self.f
        self.detail=True
        self.kind=11 if sheet else 0
        self.look=ease((t-.015)/.24)
        down=ease((t-.35)/.42)
        if sheet:
            self.nod=.13-.19*self.look+.19*sin(pi*down)-.043*down
            self.twist=-.16-.18*self.look+.195*down
            self.gaze=.02-.336*self.look+.19*down
            self.lean=.051-.024*self.look+.031*down
            self.blink=abs(t-.39)<.023 or abs(t-.83)<.024
        else:
            reset=ease((t-.72)/.26)
            self.nod=.071-.081*self.look+.42*down-.21*reset
            self.gaze=.025+.31*self.look-.45*down+.21*reset+.13*sin(4*pi*t)*self.look
            self.lean=.039+.052*down
            self.blink=abs(t-.267)<.021 or abs(t-.70)<.032
            self.twist=.067+.17*self.look-.069*down
        self.offset=V((0,-.013*self.look,-.032*down+.006*f))
    def props(self,m,T):
        if self.kind==0:
            r=ease((self.t-.143)/.178)
            release=ease((self.t-.34)/.27)
            self.hands[1]=(T@V((.181,-.027,.636)),r*(1-release))
            self.hands[-1]=(T@V((-.142,-.302,.127)),release*.74)
            return
        b=m.box
        # Save the scarf silhouette and enamel pin. No documents in her
        # hands here. The receiver is gripped by its cups, not its crown.
        m.add(T,[(.447,.15,.161),(.494,.192,.159),(.554,.134,.146)],'167e86')
        b(T@spin(.11,0,-.035),(.083,-.19,.283),.084,.039,.348,'14767b')
        m.blob(T,(-.087,-.169,.469),.033,.022,.036,'ffe2a6')
        t=self.t
        take=ease((t-.018)/.206)
        # Spread the cups, lift the band above the hair and tip it
        # forward. Keep the wrists outside the temples on the way down.
        lift=ease((t-.229)/.18)
        clear=ease((t-.312)/.222)
        drop=ease((t-.474)/.42)
        peak=lift*(1-drop)
        spread=ease((t-.18)/.081)*(1-drop)
        Q=T@shift((-.054*drop,-.012-.357*clear-.047*drop,.687+.098*peak-.445*drop))
        Q=Q@spin(-.08*lift-.74*drop,.139*drop,(-self.twist*.9+self.gaze)*(1-clear))
        width=.197+.037*spread
        points=[Q@V((width*cos(pi*k/24),0,.224*sin(pi*k/24))) for k in range(25)]
        for a,bp in zip(points,points[1:]):m.sleeve(a,bp,.026,.026,'251e28')
        for i in (-1,1):
            b(T@spin(0,.39*i,0),(-i*.059,-.146,.392),.068,.04,.324,'daa876')
            ear=Q@shift((i*width,0,-.022))
            m.blob(ear,(0,0,0),.049,.102,.117,'181923')
            m.blob(ear,(i*.033,0,0),.023,.079,.094,'bc8b4e')
            m.blob(ear,(i*.047,0,0),.021,.064,.072,'244455')
            m.blob(ear,(i*.055,0,0),.016,.028,.038,'f1c889')
            grip=ear@V((i*.063,-.035,-.021))
            self.hands[i]=(grip,1 if i==1 else take)
            if i>0 or take>.98:
                for j in range(3):
                    a=ear@V((i*.063,-.044+j*.037,.007))
                    m.sleeve(a,a+V((-.01*i,0,.078)),.017,.013,'f2b991')
    def details(self,m,F):
        if self.kind:super().details(m,F)
        for i in (-1,1):
            # Eyes break contact briefly before the reply.
            if self.blink:
                m.blob(F,(i*.053,-.133,-.024),.028,.012,.017,'ebb185' if self.kind else 'd79371')
                m.box(F,(i*.052,-.145,-.027),.039,.011,.004,'512e2b')
            else:
                m.blob(F,(i*.053,-.137,-.024),.029,.009,.011,'e3dbc5')
                m.blob(F,(i*.053-.006*(1 if self.kind else -1),-.145,-.024),.011,.005,.011,'1b1618')
            m.box(F@spin(0,(.055+.15*self.look)*i,0),(i*.057,-.134,.014),.077,.019,.014,'2d1f21')
        speak=.011*max(0,sin(self.t*16*pi)) if (self.t%.5<.22)==bool(self.kind) else 0
        m.blob(F,(0,-.129,-.099),.033,.008,.004+speak,'74362c')

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for k in [int(a) for a in args if a.isdigit()] or [0,1]:
        e.make_sheet(k,'test' in args,summit=sys.modules[__name__])
