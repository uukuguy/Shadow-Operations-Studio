"""Professor Shen's salt-stained field log, brass binoculars and rain hood.
blender -b -t 4 --python-exit-code 1 -P art/oceanographer.py
"""
import os,sys
from math import sin,cos,pi
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ensemble as e
from ensemble import V,shift,spin
from witness import Extra,frames as original,cell

e.wardrobe += [('efa52a','895a23','ffc555','263244','524a4b','1d1e27')]
portraits={}
def output(test):return 'playtest/v6/chemist%d.png' if test else 'assets/scientist%d.webp'
def frames(sheet,test):
    poses=original(1,test)
    for p in poses:
        p.__class__=Scientist
        p.kind=12
    return poses
class Scientist(Extra):
    def props(self,m,T):
        b=m.box
        f=self.f
        # A folded waterproof hood. The drawstrings follow her shoulders.
        m.blob(T,(0,.119,.451),.241,.156,.132,'c97a0e')
        m.add(T,[(-.167,.283,.211),(-.095,.252,.182),(.116,.209,.178),(.389,.211,.17),(.454,.224,.17)],'e19919')
        m.add(T,[(.427,.228,.18),(.477,.267,.188),(.57,.212,.173)],'e6a12a')
        b(T,(0,-.186,.144),.025,.029,.589,'834816')
        for i in (-1,1):
            b(T@spin(0,.12*i,0),(i*.114,-.163,.016),.153,.045,.129,'c78421')
            b(T,(i*.128,-.196,.058),.139,.029,.032,'f4bc4a')
            m.sleeve(T@V((i*.149,-.114,.507)),T@V((i*.081,-.214,.237)),.016,.016,'22262d')
            m.add(T@shift((i*.064,-.231,.276)),[(-.181,.062,.063),(-.145,.064,.064),(-.075,.053,.052),(-.012,.051,.056),(.014,.031,.034)],'232332')
            m.add(T@shift((i*.064,-.231,.276)),[(-.161,.068,.066),(-.137,.068,.066)],'546069')
        # The left page stays folded in while walking. Right hand lifts
        # a yellow marker on the line for 21.39 at the peak of the gesture.
        u=self.u
        Q=T@shift((-.234+.21*u,-.268-.266*u,.043+.412*u+.043*f*(1-u)))@spin(-.569+.37*u,.485*(1-u),-.16)
        for i in (-1,1):
            G=Q@spin(0,0,i*(1.252-u*1.055))
            b(G,(i*.125,0,0),.256,.028,.374,'123d59')
            b(G,(i*.126,-.023,0),.238,.019,.347,'f3e2b5')
            b(G,(i*.126,-.038,.133),.198,.013,.028,'207b73')
            for j in range(8):b(G,(i*.124,-.038,.092-j*.031),.19,.011,.011,'b12127' if j==3 else '786b5e')
            b(G,(i*.198,.002,.17),.041,.032,.067,'a33d1c')
            self.hands[i]=(G@V((i*.196,-.017,-.113+.092*u*(i>0))),1 if i<0 else u)
        m.add(Q,[(-.191,.018,.029),(.191,.018,.029)],'856541')
    def details(self,m,F):
        m.blob(F,(0,.056,-.022),.161,.153,.189,'4b464b')
        for i in (-1,1):
            for j in range(4):
                m.blob(F@spin(.24*j,.08*i,-.26*i),(i*(.123+.005*j),.028,-.092+j*.052),.05,.113,.129,['51494c','777279','a7a5a4','b3b3b1'][j])
            m.blob(F,(i*.074,-.067,.142),.09,.067,.062,'7a7675')
            m.blob(F@spin(0,-i*.63,.14*i),(i*.039,-.047,.167),.046,.097,.077,'bab9b4')
if __name__=='__main__':e.make_sheet(0,'test' in sys.argv,summit=sys.modules[__name__])
