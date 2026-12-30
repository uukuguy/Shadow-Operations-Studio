"""Xu Qing at night. Yellow umbrella furled, newsroom pass on a lanyard.
blender -b -t 4 --python-exit-code 1 -P art/writer.py
"""
from math import sin,cos,pi
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V,shift,spin
from witness import Extra,frames as original,cell
e.wardrobe+=[('b38450','633d2d','ffe996','312b30','1c1b26','26181f')]
portraits={}
def output(test):return 'playtest/v6/writertest%d.png' if test else 'assets/writer%d.webp'
def frames(sheet,test):
    poses=original(1,test)
    for a in poses:
        a.__class__=Journalist
        a.kind=12
    return poses

class Journalist(Extra):
    def props(self,m,T):
        b=m.box
        for i in (-1,1):
            skirt=T@shift((i*.061,.029,.036))@spin(.042+i*.151*self.f,0,.014)
            m.add(skirt,[(-.351,.155,.191),(-.278,.153,.17),(-.054,.153,.16),(.02,.126,.16)],'aa8356',14)
            b(T@spin(0,.49*i,0),(-i*.124,-.146,.406),.09,.041,.296,'dbac77')
            m.sleeve(T@V((i*.117,-.131,.54)),T@V((0,-.178,.263)),.012,.012,'3b4967')
        b(T,(0,-.179,.211),.128,.037,.144,'23243b')
        b(T,(0,-.207,.206),.105,.025,.108,'efddc1')
        b(T,(0,-.226,.235),.093,.015,.046,'942e37')
        b(T,(0,-.155,.048),.335,.066,.064,'55302c')
        b(T,(0,-.199,.048),.082,.019,.052,'c69c44')
        # Ferrule arcs away from the walking legs, umbrella follows wrist.
        u=self.u
        P=T@shift((-.298,-.192+.124*self.f,.032+.16*u))@spin(.042+.208*self.f,-.279*u+.162,0)
        self.hands[-1]=(P@V((0,0,.028)),1)
        m.add(P,[(-.879,.012,.012),(-.05,.022,.022),(.113,.024,.024)],'533422')
        m.add(P,[(-.815,.038,.038),(-.357,.065,.065),(-.268,.056,.056),(-.122,.103,.103)],'ffc21f',12)
        for i in range(8):
            a=2*pi*i/8
            m.sleeve(P@V((.041*cos(a),.041*sin(a),-.779)),P@V((.098*cos(a),.098*sin(a),-.121)),.008,.016,'ffdb5d')
        m.add(P,[(-.302,.063,.063),(-.259,.066,.066)],'127bbc')
        for i in range(9):
            p=i*pi/8
            m.blob(P,(0,.058-.058*cos(p),.113+.058*sin(p)),.021,.024,.024,'824828')
        m.add(P,[(.077,.026,.026),(.088,.027,.027)],'31b9d3')
        # Show the original tape box, or her folded ticket.
        F=T@shift((.253-u*.13,-.172-u*.327,.039+.395*u-.134*self.f))
        F=F@spin(-.849*(1-u)-.09,.2,-.35*(1-u))
        b(F,(0,0,0),.222,.055,.136,'e9dbc3')
        b(F,(0,-.026,.044),.191,.021,.032,'456884')
        for x in (-1,1):m.blob(F,(x*.04,-.033,-.012),.023,.018,.023,'65484a')
        self.hands[1]=(F@V((.079,.013,-.053)),1)
    def details(self,m,F):
        m.blob(F,(0,.058,.018),.166,.15,.193,'1c1821')
        for i in (-1,1):
            m.blob(F,(.134*i,.019,-.054),.041,.133,.142,'1e1722')
            m.blob(F,(.149*i,-.032,-.125),.033,.076,.104,'241d24')
        m.blob(F,(.063,-.096,.084),.091,.051,.064,'1c1821')
        m.blob(F,(-.094,-.094,.072),.076,.044,.098,'201d29')
if __name__=='__main__':e.make_sheet(0,'test' in sys.argv,summit=sys.modules[__name__])
