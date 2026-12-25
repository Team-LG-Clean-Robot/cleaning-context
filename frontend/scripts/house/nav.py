"""위에서 본 그림으로 로봇이 다닐 수 있는 칸을 구하고, 방마다 쓸고 다닐 길과 방 사이 길을 만든다."""
import json, sys, heapq, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.stdout.reconfigure(encoding="utf-8")
M=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(sys.argv[2])
im=np.asarray(Image.open(M/"mask_top.png").convert("RGBA")).astype(np.float32)/255
CX,CY,SP=5.6,4.0,12.0; H,W=im.shape[:2]; PX=W/SP           # 칸 = 2.5cm
free=(im[...,0]>0.5)&(im[...,3]>0.5)
R=0.265                                                      # 로봇 반지름 + 여유
dist=nd.distance_transform_edt(free)/PX; ok=dist>R
xy=lambda i,j:(CX+(i+0.5-W/2)/PX, CY-(j+0.5-H/2)/PX)
ij=lambda x,y:(int(round((x-CX)*PX+W/2-0.5)), int(round((CY-y)*PX+H/2-0.5)))
ROOMS={"kitchen":[(2.95,4.75),(7.11,4.75),(7.11,7.87),(2.95,7.87)],
 "living":[(0.2,0.2),(4.4,0.2),(4.4,3.3),(7.11,3.3),(7.11,4.75),(2.95,4.75),(2.95,5.89),(0.2,5.89)],
 "entrance":[(4.52,0.2),(6.4,0.2),(6.4,1.68),(7.11,1.68),(7.11,3.3),(4.52,3.3)],
 "bedroom":[(7.25,2.73),(11.02,2.73),(11.02,7.87),(7.25,7.87)],
 "bathroom":[(7.95,0.2),(10.47,0.2),(10.47,2.62),(7.95,2.62)]}
def inside(poly,x,y):
    c=False; n=len(poly)
    for a in range(n):
        (x1,y1),(x2,y2)=poly[a],poly[(a+1)%n]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
HOME=(6.46,3.61)
lab,_=nd.label(ok); hi,hj=ij(*HOME); main=lab[hj,hi]; assert main, "충전대 앞이 막혔다"
reach=lab==main
print("다닐 수 있는 칸",int(reach.sum()),"갇힌 칸",int((ok&~reach).sum()))
cost=1+3*np.clip(0.5-dist,0,0.5)
def astar(a,b):
    A,B=ij(*a),ij(*b); q=[(0,A)]; g={A:0}; par={}
    while q:
        _,c=heapq.heappop(q)
        if c==B: break
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
            n=(c[0]+di,c[1]+dj)
            if not (0<=n[0]<W and 0<=n[1]<H) or not reach[n[1],n[0]]: continue
            w=g[c]+(1.4142 if di and dj else 1)*cost[n[1],n[0]]
            if w<g.get(n,1e9): g[n]=w; par[n]=c; heapq.heappush(q,(w+max(abs(n[0]-B[0]),abs(n[1]-B[1])),n))
    p=[B]
    while p[-1]!=A: p.append(par[p[-1]])
    return [xy(*c) for c in p[::-1]]
def clear(a,b):
    n=int(np.hypot(a[0]-b[0],a[1]-b[1])*PX)+1
    for t in np.linspace(0,1,n+1):
        i,j=ij(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
        if not reach[j,i]: return False
    return True
def short(p):                                                # 곧게 갈 수 있으면 중간 점을 뺀다
    o=[p[0]]; k=0
    while k<len(p)-1:
        m=len(p)-1
        while m>k+1 and not clear(p[k],p[m]): m-=max(1,(m-k)//6)
        o.append(p[m]); k=m
    return o
rnd=lambda p:[[round(x,2),round(y,2)] for x,y in p]
STEP={"kitchen":(0.46,"x"),"living":(0.52,"x"),"entrance":(0.44,"x"),"bedroom":(0.50,"x"),"bathroom":(0.40,"x")}
sweep={}
for r,poly in ROOMS.items():
    st,_=STEP[r]; ys=[p[1] for p in poly]; xs=[p[0] for p in poly]
    y=max(ys)-0.02; runs=[]
    while y>min(ys):
        row=[]; cur=None
        for i in range(W):
            x,_y=xy(i,0); j=ij(x,y)[1]
            good=0<=j<H and reach[j,i] and inside(poly,x,y)
            if good: cur=[x,x] if cur is None else [cur[0],x]
            elif cur: row.append((cur[0],cur[1],y)) if cur[1]-cur[0]>0.18 else None; cur=None
        runs.append(row); y-=st
    todo=[s for row in runs for s in row]
    if r=="entrance": todo=[s for s in todo]
    sweep[r]=(todo,poly)
out={}
def cover(r,start):
    todo=list(sweep[r][0]); pos=start; path=[start]
    while todo:
        def d(s): return min(np.hypot(pos[0]-s[0],pos[1]-s[2]),np.hypot(pos[0]-s[1],pos[1]-s[2]))
        s=min(todo,key=d); todo.remove(s); a,b=(s[0],s[2]),(s[1],s[2])
        if np.hypot(pos[0]-b[0],pos[1]-b[1])<np.hypot(pos[0]-a[0],pos[1]-a[1]): a,b=b,a
        path+=short(astar(pos,a))[1:]+[b]; pos=b
    return path
L=lambda p:sum(np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(p,p[1:]))
GATE={"kitchen":(4.0,5.1),"living":(3.95,4.2),"entrance":(5.4,2.6),"bedroom":(7.75,4.75),"bathroom":(8.35,2.05)}
def snap(p):
    i,j=ij(*p); jj,ii=np.where(reach); k=np.argmin((ii-i)**2+(jj-j)**2); return xy(ii[k],jj[k])
GATE={k:snap(v) for k,v in GATE.items()}; HOME=snap(HOME)
clean={r:cover(r,GATE[r]) for r in ROOMS}
ends={**{r:clean[r][-1] for r in ROOMS},"dock":HOME}
travel={}
for a,p in ends.items():
    for b in [*ROOMS,"dock"]:
        if a==b: continue
        q=HOME if b=="dock" else GATE[b]; travel[f"{a}>{b}"]=rnd(short(astar(p,q)))
for r in ROOMS: print(f"{r:9} 쓰는 길 {L(clean[r]):5.1f}m 점 {len(clean[r])}")
print("방 사이 가장 먼 길",max((round(L(v),1),k) for k,v in travel.items()))
# 브라우저에서 아무 자리에서나 길을 찾을 수 있게 10cm 칸으로 줄여 함께 넘긴다
import base64
G=0.1; gw,gh=int(round(SP/G)),int(round(H/PX/G)); cells=np.zeros((gh,gw),bool)
for b in range(gh):
    for a in range(gw):
        x=CX-SP/2+(a+0.5)*G; y=CY+H/PX/2-(b+0.5)*G; i,j=ij(x,y); cells[b,a]=0<=i<W and 0<=j<H and reach[j,i]
grid=dict(x0=round(CX-SP/2,3),y0=round(CY+H/PX/2,3),step=G,w=gw,h=gh,bits=base64.b64encode(np.packbits(cells.reshape(-1)).tobytes()).decode())
json.dump(dict(rooms=ROOMS,home=[round(v,2) for v in HOME],clean={k:rnd(v) for k,v in clean.items()},grid=grid),open(OUT,"w"),separators=(",",":"))
from PIL import ImageDraw
T=Image.fromarray(np.where(reach[...,None],[235,235,225],np.where(free[...,None],[200,205,215],[70,72,80])).astype(np.uint8)).resize((W*2,H*2),0); D=ImageDraw.Draw(T); q=lambda p:tuple(2*v+1 for v in ij(*p))
for r,c in zip(ROOMS,["#d33","#27a","#393","#a3a","#c80"]): D.line([q(p) for p in clean[r]],fill=c,width=2)
for k in ("dock>kitchen","dock>bedroom","dock>bathroom"): D.line([q(p) for p in travel[k]],fill="#000",width=2)
T.save(OUT.with_suffix(".png")); print("파일",OUT.stat().st_size,"바이트")
