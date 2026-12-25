"""구운 그림을 웹에 올릴 조각으로 만든다 — 빈 집, 달라진 자리만 오려 낸 사람·물건, 바닥 가림막."""
import json, pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.stdout.reconfigure(encoding="utf-8")
SRC, MASK, OUT = map(pathlib.Path, sys.argv[1:4]); STATES=sys.argv[4].split(","); W=int(sys.argv[5]); FMT=sys.argv[6] if len(sys.argv)>6 else "webp"
OUT.mkdir(parents=True, exist_ok=True)
load=lambda p: np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)/255
def fit(a,w): return a if a.shape[1]==w else np.asarray(Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)).resize((w,round(a.shape[0]*w/a.shape[1])),Image.LANCZOS)).astype(np.float32)/255
smooth=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def save(a,name,q=82):
    im=Image.fromarray((np.clip(a,0,1)*255).round().astype(np.uint8)); p=OUT/f"{name}.{FMT}"
    if FMT=="png": im.save(p,compress_level=1)
    else: im.save(p,quality=q,method=6) if FMT=="webp" else im.save(p,quality=q-18,speed=4)
    return p.stat().st_size
m=fit(load(MASK/"mask_floor.png"),W); H=m.shape[0]
sil=m[...,3]; floor=np.where(sil>0,m[...,0]/np.maximum(sil,1e-3),0)*sil
yy,xx=np.mgrid[0:H,0:W]; edge=np.minimum.reduce([xx/W,(W-1-xx)/W,yy/H,(H-1-yy)/H]); fade=smooth(0.0,0.085,edge)
rects={}; total=0
for s in STATES:
    b=fit(load(SRC/f"base_{s}.png"),W); g=1-sil
    far=np.median(b[...,3][(edge<0.02)&(edge>0.004)])       # 집에서 먼 바닥의 그늘은 0 으로 — 네모난 자국이 남지 않게
    ga=np.clip((b[...,3]-far-0.02)/(1-far-0.02),0,1)*fade*(0.62 if s in("morning","day","evening") else 0.45)
    a=np.where(sil>0.999,1,b[...,3]*sil+ga*g); base=b.copy(); base[...,3]=np.where(sil>0.999,b[...,3],a)
    n=save(base,f"base-{s}"); total+=n; print(f"base-{s} {n/1024:.0f}KB")
    for f in sorted(SRC.glob(f"part_*_{s}.png")):
        k=f.stem[5:-len(s)-1]; p=fit(load(f),W)
        ins=nd.binary_erosion(p[...,3]>0.98,iterations=5)          # 구운 범위의 테두리는 반쯤 찬 칸이라 뺀다
        d=np.abs(p[...,:3]-b[...,:3]).max(-1)*ins*(sil>0.5)
        d=nd.gaussian_filter(nd.maximum_filter(d,3),0.8); al=smooth(0.010,0.045,d)
        lab,cnt=nd.label(al>0.35)
        if cnt:   # 잡음으로 생긴 작은 점은 버린다
            sz=nd.sum(np.ones_like(al),lab,range(1,cnt+1)); keep=np.isin(lab,1+np.flatnonzero(sz>max(40,sz.max()*0.004))); al*=nd.gaussian_filter(nd.maximum_filter(keep.astype(np.float32),9),2)
        ys,xs=np.where(al>0.02)
        if not len(ys): print("  빈 조각",f.name); continue
        x0,x1,y0,y1=max(0,xs.min()-2),min(W,xs.max()+3),max(0,ys.min()-2),min(H,ys.max()+3)
        o=p[y0:y1,x0:x1].copy(); o[...,3]=al[y0:y1,x0:x1]; o[...,:3]*=(o[...,3:]>0.003)
        n=save(o,f"{k}-{s}",84); total+=n; rects.setdefault(k,{})[s]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
        print(f"  {k}-{s} {x1-x0}x{y1-y0} {n/1024:.1f}KB")
fm=np.zeros((H,W,4),np.float32); fm[...,3]=nd.gaussian_filter(floor,0.6); n=save(fm,"floor",80); print(f"floor {n/1024:.0f}KB 합계 {total/1024:.0f}KB")
(OUT/"rects.json").write_text(json.dumps(dict(w=W,h=H,parts=rects)))
