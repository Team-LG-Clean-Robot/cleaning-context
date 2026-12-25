"""사이트가 읽는 자리로 옮긴다: 좌표·길·조각 위치는 json 하나, 그림은 두 크기의 avif 와 webp."""
import json, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def one(job):
    src,D,q=job; src=pathlib.Path(src); D=pathlib.Path(D); im=Image.open(src).convert("RGBA"); n=0
    for tag,k in (("",1),("-s",2)):
        a=im if k==1 else im.resize((max(1,round(im.width/2)),max(1,round(im.height/2))),Image.LANCZOS)
        a.save(D/f"{src.stem}{tag}.avif",quality=q[0],speed=5); a.save(D/f"{src.stem}{tag}.webp",quality=q[1],method=5)
    return src.stem,{f"{t}{e}":(D/f"{src.stem}{t}.{e}").stat().st_size for t in ("","-s") for e in ("avif","webp")}
if __name__=="__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    PK, WEB = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    R=json.loads((PK/"rects.json").read_text()); geo=json.loads((PK.parent/"m/geo.json").read_text()); nav=json.loads((PK.parent/"nav.json").read_text())
    f=lambda v:[round(x,6) for x in v]
    data=dict(geo=dict(right=f(geo["right"]),up=f(geo["up"]),cu=round(geo["cu"],5),cv=round(geo["cv"],5),span=geo["span"],w=2000,h=1600),nav=nav,parts=R["parts"])
    p=WEB/"lib/house/house-data.json"; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8"); print(p.name,p.stat().st_size)
    D=WEB/"public/house"; D.mkdir(parents=True,exist_ok=True)
    jobs=[(str(s),str(D),(58,80) if s.stem.startswith("base") else (62,84)) for s in sorted(PK.glob("*.png"))]
    tot={}
    with ProcessPoolExecutor(6) as ex:
        for stem,z in ex.map(one,jobs):
            for k,v in z.items(): tot[k]=tot.get(k,0)+v
            if stem.startswith(("base","floor")): print(f"{stem:14}"," ".join(f"{k}:{v//1024}KB" for k,v in z.items()))
    print("모두",{k:f"{v//1024}KB" for k,v in tot.items()},"파일",len(list(D.iterdir())))
