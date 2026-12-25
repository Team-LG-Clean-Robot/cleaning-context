"""로봇 그림 32방향을 한 장(8x4)으로 묶는다."""
import sys, pathlib
from PIL import Image
src,out=pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
for s in ("day","evening","night"):
    fs=sorted(src.glob(f"robot_{s}_*.png")); n=Image.open(fs[0]).width; T=Image.new("RGBA",(n*8,n*4))
    for i,f in enumerate(fs): T.paste(Image.open(f).convert("RGBA"),((i%8)*n,(i//8)*n))
    T.save(out/f"robot-{s}.webp",quality=88,method=6); print(s,n,(out/f"robot-{s}.webp").stat().st_size//1024,"KB")
