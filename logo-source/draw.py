import json,math,random,re,sys
D=sys.argv[1];rnd=random.Random(int(sys.argv[2]));U=rnd.uniform
g=json.load(open(D+'/glyphs.json'))
RED,DARK,LITE,INK,BG='var(--red,#dc1f3a)','#8c1026','#ff6b80','var(--ink,#f2f2f2)','var(--bg,#0a0a0a)'
GAP=78
def shift(i): return 0 if i<5 else GAP if i==5 else GAP*2
C=(2410+2832)/2+GAP;WIDE=4197+GAP*2
P=lambda pts:'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in pts)+'Z'
class Stroke:
    """One loaded brush stroke, with everything a real one leaves: split ends, dry streaks, thick edges, wet light."""
    def __init__(s,pts,w,ragged=30,taper=(.86,.7),n=30):
        s.w=w;s.n=n;s.taper=taper;q=pts;s.p=[]
        for i in range(n+1):
            t=i/n
            s.p.append(tuple((1-t)**2*q[0][k]+2*t*(1-t)*q[1][k]+t*t*q[2][k] for k in(0,1)))
        L=[];R=[];a=b=0
        for i in range(n+1):
            a=a*.6+U(-4,4);b=b*.6+U(-4,4);x,y,nx,ny,h=s.at(i/n);L.append((x+nx*(h+a),y+ny*(h+a)));R.append((x-nx*(h+b),y-ny*(h+b)))
        s.shape=P(L+s.end(L[-1],R[-1],1,ragged)+R[::-1]+s.end(R[0],L[0],0,ragged*.7))
    def at(s,t):
        f=min(max(t,0),1)*s.n;i=min(int(f),s.n-1);f-=i;a,b=s.p[i],s.p[i+1];dx,dy=b[0]-a[0],b[1]-a[1];d=math.hypot(dx,dy) or 1
        h=s.w/2*(s.taper[0]+(1-s.taper[0])*min(t*5,1))*(1-(1-s.taper[1])*max(0,(t-.5)/.5))
        return a[0]+dx*f,a[1]+dy*f,-dy/d,dx/d,h
    def end(s,a,b,last,rag):
        i=s.n if last else 0;j=i-1 if last else 1;dx,dy=s.p[i][0]-s.p[j][0],s.p[i][1]-s.p[j][1];d=math.hypot(dx,dy);m=11
        return [(a[0]+(b[0]-a[0])*k/m+dx/d*o,a[1]+(b[1]-a[1])*k/m+dy/d*o) for k in range(1,m) for o in[U(.1,1)*rag*(1.7 if k%2 else .15)]]
    def streak(s,t0,t1,off,w):
        m=9;A=[];B=[];wob=0
        for k in range(m+1):
            f=k/m;t=t0+(t1-t0)*f;x,y,nx,ny,h=s.at(t);wob=wob*.7+U(-.02,.02);o=(off+wob)*h;q=w/2*math.sin(math.pi*min(max(f,.03),.97))**.6
            A.append((x+nx*(o+q),y+ny*(o+q)));B.append((x+nx*(o-q),y+ny*(o-q)))
        return P(A+B[::-1])
    def dry(s,k=13): return ''.join(s.streak(U(.62,.84),U(.93,1.04),U(-.92,.92),U(4,10)) for _ in range(k))+''.join(s.streak(-.0,U(.05,.12),U(-.8,.8),U(4,8)) for _ in range(3))
    def dark(s,side): return s.streak(.02,.98,side*.86,s.w*.13)+''.join(s.streak(U(.05,.45),U(.6,.95),U(-.35,.7)*side,U(4,8)) for _ in range(3))
    def lite(s,side): return s.streak(U(.06,.1),U(.3,.4),-side*.55,s.w*.075)+s.streak(.44,.52,-side*.56,s.w*.06)+s.streak(U(.6,.66),U(.78,.84),-side*.5,s.w*.05)
def drip(x,y,l,w=26):
    return f'M{x-w*1.5:.0f} {y}Q{x-w*.5:.0f} {y+l*.12:.0f} {x-w*.42:.0f} {y+l*.55:.0f}Q{x-w*1.02:.0f} {y+l*.8:.0f} {x-w*.72:.0f} {y+l*.94:.0f}Q{x:.0f} {y+l*1.1:.0f} {x+w*.72:.0f} {y+l*.94:.0f}Q{x+w*1.02:.0f} {y+l*.8:.0f} {x+w*.42:.0f} {y+l*.55:.0f}Q{x+w*.5:.0f} {y+l*.12:.0f} {x+w*1.5:.0f} {y}Z'
def bead(x,y,l,w): return f'M{x-w*.38:.0f} {y+l*.72:.0f}q{-w*.2:.0f} {l*.1:.0f} {w*.06:.0f} {l*.18:.0f}q{w*.12:.0f} {-l*.09:.0f} {-w*.06:.0f} {-l*.18:.0f}Z'
def splat(cx,cy,ang,spread,k,far,big):
    o=''
    for _ in range(k):
        a=ang+rnd.gauss(0,spread);d=far*(.25+.75*rnd.random()**.8);r=big*(1-d/far*.7)*(.25+.75*rnd.random()**2.2)+2.5;x,y=cx+math.cos(a)*d,cy+math.sin(a)*d;st=1+1.6*rnd.random()*d/far
        o+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{r*st:.0f}" ry="{r:.0f}" transform="rotate({math.degrees(a):.0f} {x:.0f} {y:.0f})"/>'
    return o
def chip(x,y,r): 
    k=rnd.randint(5,7);return P([(x+math.cos(i/k*6.283)*r*U(.4,1.1),y+math.sin(i/k*6.283)*r*U(.4,1.1)) for i in range(k)])
def crack(x,y,a,l,w=9):
    pts=[(x,y)];o='';n=max(int(l/42),3)
    for i in range(n):
        a+=U(-.55,.55);x+=math.cos(a)*l/n;y+=math.sin(a)*l/n;pts.append((x,y))
        if i and l>150 and rnd.random()<.4:o+=crack(x,y,a+rnd.choice([-1,1])*U(.6,1.1),l*U(.25,.42),w*.6)
    A=[];B=[]
    for i,(x,y) in enumerate(pts):
        q=w/2*(1-i/len(pts))+.8;A.append((x+q,y));B.append((x-q,y+q*.5))
    return P(A+B[::-1])+o
# ---- letters ----
def outer(q): 
    S=q["d"].split('M')[1:];size=lambda t:(lambda v:max(v)-min(v))([float(x) for x in re.findall(r'-?[0-9.]+',t)]);return 'M'+max(S,key=size)
def eye(q,inn):
    c=(q["x1"]+q["x2"])/2;y=-420;r=156;R=146
    a0=(-.62,-.785) if inn>0 else (-.985,-.17);a1=(.985,-.17) if inn>0 else (.62,-.785);p0=(c+a0[0]*r,y+a0[1]*r);p1=(c+a1[0]*r,y+a1[1]*r)
    hole=f'M{p0[0]:.0f} {p0[1]:.0f}L{p1[0]:.0f} {p1[1]:.0f}A{r} {r} 0 1 1 {p0[0]:.0f} {p0[1]:.0f}Z'
    th=''
    for k in range(34):
        a=k/34*6.283+U(-.06,.06);r0,r1=R*U(.34,.5),R*U(.72,.93);b=U(.018,.04);th+=P([(c+math.cos(a-b)*r1,y+math.sin(a-b)*r1),(c+math.cos(a)*r0,y+math.sin(a)*r0),(c+math.cos(a+b)*r1,y+math.sin(a+b)*r1)])
    ball=f'<g class="gaze"><circle fill="{RED}" cx="{c:.0f}" cy="{y}" r="{R}"/><circle fill="none" stroke="{DARK}" stroke-width="26" cx="{c:.0f}" cy="{y}" r="{R-12}"/><path fill="{DARK}" d="{th}"/><path fill="{LITE}" d="M{c-R*.1:.0f} {y+R*.8:.0f}A{R*.8:.0f} {R*.8:.0f} 0 0 0 {c+R*.78:.0f} {y+R*.12:.0f}A{R*.9:.0f} {R*.9:.0f} 0 0 1 {c-R*.1:.0f} {y+R*.8:.0f}Z"/><path fill="{BG}" d="M{c:.0f} {y-R}Q{c+R*.46:.0f} {y} {c:.0f} {y+R*.94:.0f}Q{c-R*.46:.0f} {y} {c:.0f} {y-R}Z"/><circle fill="{INK}" cx="{c-R*.48:.0f}" cy="{y-R*.02:.0f}" r="{R*.17:.0f}"/><circle fill="{INK}" cx="{c+R*.4:.0f}" cy="{y+R*.46:.0f}" r="{R*.07:.0f}"/></g>'
    # The lid's own shadow, then two creases pressed into the letter above it.
    nx,ny=(p1[0]-p0[0]),(p1[1]-p0[1])
    lid=P([p0,p1,(p1[0]-nx*.06,p1[1]-ny*.06+30),(p0[0]+nx*.1,p0[1]+ny*.1+26)])
    cr=''.join(P([(p0[0]+nx*f0-(8 if inn>0 else -8),p0[1]+ny*f0-d),(p0[0]+nx*.5,p0[1]+ny*.5-d-13),(p0[0]+nx*f1,p0[1]+ny*f1-d),(p0[0]+nx*.5,p0[1]+ny*.5-d-13+th_)]) for f0,f1,d,th_ in[(.02,.97,34,15),(.2,.86,74,10)])
    bags=f'M{c-r*.7:.0f} {y+r*.98:.0f}Q{c:.0f} {y+r*1.5:.0f} {c+r*.7:.0f} {y+r*.98:.0f}Q{c:.0f} {y+r*1.38:.0f} {c-r*.7:.0f} {y+r*.98:.0f}Z'
    tx=c+inn*62;tear=drip(tx,y+r*.84,250 if inn>0 else 165,21)
    return ball,f'<path fill-rule="evenodd" d="{outer(q)}{hole}"/>',f'<path fill="{BG}" d="{lid}"/>',f'<path fill="{BG}" d="{cr}{bags}"/>',tear,f'<circle class="shut" opacity="0" cx="{c:.0f}" cy="{y}" r="{r+4}"/>'
E={2:eye(g[2],1),3:eye(g[3],-1)}
L=''.join(E[i][1] if i in E else f'<path transform="translate({shift(i)})" d="{q["d"]}"/>' for i,q in enumerate(g) if i!=5)
wear=''
for i,q in enumerate(g):
    if i==5: continue
    for _ in range(4 if i in E else 7):
        side=rnd.randrange(4);x0,x1=q["x1"]+shift(i),q["x2"]+shift(i);x,y={0:(U(x0,x1),-859),1:(U(x0,x1),-2),2:(x0,U(-830,-200)),3:(x1,U(-830,-200))}[side];wear+=chip(x,y,U(9,26))
    for _ in range(3): wear+=chip(U(x0,x1),U(-820,-190),U(3,8))
wear+=crack(120,-870,1.35,330)+crack(700,-250,-1.9,230,8)+crack(2235,-864,1.9,300)+crack(3030+GAP*2,5,-1.35,260)+crack(3560+GAP*2,-862,1.2,280)
def claw(x,y,l,w,b): 
    p=[(x,y),(x-l*.17+b,y+l*.5),(x-l*.42,y+l)];n=14;A=[];B=[]
    for i in range(n+1):
        t=i/n;px,py=[(1-t)**2*p[0][k]+2*t*(1-t)*p[1][k]+t*t*p[2][k] for k in(0,1)];q=w/2*math.sin(math.pi*min(max(t,.02),.98))**.7*U(.8,1.15);A.append((px+q,py));B.append((px-q,py))
    return P(A+B[::-1])
hx=4120+GAP*2;claws=claw(hx-92,-900,300,17,14)+claw(hx-18,-925,430,24,18)+claw(hx+58,-880,330,17,14)
# Blood standing in the bottom of the letters.
top=[];x=-20
while x<WIDE+40: top.append((x,-128+34*math.sin(x/310)+18*math.sin(x/97+1)+U(-7,7)));x+=46
pool='M-20 40L'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in top)+f'L{WIDE+40} 40Z';shine='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in top)+'L'+'L'.join(f'{x:.0f} {y+13:.0f}' for x,y in top[::-1])+'Z'
feet=[(118,150,20),(250,70,13),(598,235,22),(800,95,15),(1100,75,13),(1150,165,19),(1602,200,21),(1660,80,13),(1985,85,14),(2085,150,18),(2935+GAP*2,115,17),(3268+GAP*2,205,20),(3490+GAP*2,265,22),(3578+GAP*2,85,13),(3862+GAP*2,120,16),(4118+GAP*2,215,20)]
run=''.join(drip(x,-14,l,w) for x,l,w in feet);beads=''.join(bead(x,-14,l,w*1.5) for x,l,w in feet if l>100)
# ---- red pen ----
x1=Stroke([(C-250,-912),(C-24,-425),(C+262,98)],168,40);x2=Stroke([(C+258,-900),(C+34,-450),(C-268,84)],158,40)
M=C+8;UP=74;ms=[Stroke([(M-306,-1062-UP),(M-282,-1330-UP),(M-240,-1606-UP)],158,26,(.95,.93)),Stroke([(M-262,-1618-UP),(M-126,-1425-UP),(M+10,-1200-UP)],142,16,(.97,.9)),Stroke([(M-14,-1196-UP),(M+134,-1440-UP),(M+274,-1676-UP)],138,16,(.93,.93)),Stroke([(M+262,-1668-UP),(M+304,-1400-UP),(M+332,-1110-UP)],162,30,(.97,.9))]
def pen(cls,S,drips,mid,side):
    d=''.join(f'<path d="{s.shape}"/>' for s in S)
    return f'<g class="{cls}"><mask id="{mid}" maskUnits="userSpaceOnUse" x="1900" y="-1900" width="1500" height="2500"><rect x="1900" y="-1900" width="1500" height="2500" fill="#fff"/><path d="{"".join(s.dry(9 if len(S)==1 else 4) for s in S)}"/></mask><g mask="url(#{mid})">{d}<path fill="{DARK}" d="{"".join(s.dark(side) for s in S)}"/><path fill="{LITE}" d="{"".join(s.lite(side) for s in S)}"/></g>'+''.join(f'<path d="{drip(*q)}"/><path fill="{LITE}" d="{bead(q[0],q[1],q[2],q[3]*1.5)}"/>' for q in drips)+'</g>'
q=g[5]
art=f'''<defs><mask id="bm-wear" maskUnits="userSpaceOnUse" x="-60" y="-1000" width="4600" height="1100"><rect x="-60" y="-1000" width="4600" height="1100" fill="#fff"/><path d="{wear}{claws}"/></mask><clipPath id="bm-type">{L}</clipPath></defs>
<g fill="{INK}">{E[2][0]}{E[3][0]}{E[2][2]}{E[3][2]}<g mask="url(#bm-wear)">{L}<g clip-path="url(#bm-type)"><g class="pool"><path fill="{RED}" d="{pool}"/><path fill="{LITE}" d="{shine}"/></g></g></g>
<path opacity=".34" transform="translate({GAP})" d="{q["d"]}"/>{E[2][3]}{E[3][3]}{E[2][5]}{E[3][5]}</g>
<g fill="{RED}"><g class="run"><path d="{run}"/><path fill="{LITE}" d="{beads}"/></g><g class="run"><path d="{E[2][4]}{E[3][4]}"/></g>
{pen("s1",[x1],[(C+240,62,250,29),(C+168,-20,150,17)],"bm-x1",1)}
{pen("s2",[x2],[(C-232,40,165,24)],"bm-x2",-1)}
{pen("s3",ms,[(M-312,-1092-UP,125,26),(M+342,-1140-UP,205,28),(M+294,-1135-UP,95,14),(M+6,-1185-UP,95,14)],"bm-m",1)}
<g class="s4">{splat(C+262,98,.95,.5,13,330,24)}{splat(C-268,84,2.2,.45,9,250,20)}{splat(M+274,-1676-UP,-.45,.5,14,400,26)}{splat(M-240,-1606-UP,-2.75,.45,10,340,22)}{splat(M+332,-1300,.1,.5,8,330,18)}</g></g>'''
open(sys.argv[3],'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -2010 {WIDE+60} 2400" role="img" aria-label="Bloodmath: the word bloodbath with its second B crossed out and an M painted above it">\n{art}\n</svg>\n')
# ---- the small mark: the same drawing without its fine work ----
def plain(q,inn): return re.sub(r'<path fill="#8c1026"[^>]*/>|<circle fill="none"[^>]*/>|<path fill="#ff6b80"[^>]*/>','',eye(q,inn)[0]),
e2,e3=E[2],E[3];simple=lambda b:re.sub(r'<path fill="#(8c1026|ff6b80)"[^>]*/>|<circle fill="none"[^>]*/>','',b).replace(' class="gaze"','')
sm=f'<g fill="{INK}">{simple(e2[0])}{simple(e3[0])}{L}<path opacity=".34" transform="translate({GAP})" d="{q["d"]}"/></g><g fill="{RED}"><path d="{x1.shape}"/><path d="{x2.shape}"/>'+''.join(f'<path d="{s.shape}"/>' for s in ms)+f'<path d="{drip(C+240,62,230,30)}"/></g>'
open(sys.argv[4],'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -1830 {WIDE+30} 2150" role="img" aria-label="Bloodmath">\n{sm}\n</svg>\n')
