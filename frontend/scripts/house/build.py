"""집 모형을 다시 구워 사이트의 그림과 좌표를 새로 쓴다.

    python frontend/scripts/house/build.py            # 전부 (RTX 그래픽카드로 6분쯤)
    python frontend/scripts/house/build.py --plan     # 바닥과 길만 다시 구해 지금 것과 견준다. 사이트는 그대로 둔다

집을 고치려면 house.py 를 고친다. 단위는 미터이고 x 는 동쪽, y 는 북쪽이다.
    kit.py     상자·쿠션·화분·사람 같은 작은 도구와 재질
    house.py   집과 가구, 사람, 로봇
    render.py  카메라와 다섯 시간대의 빛, 굽기
    nav.py     로봇이 다닐 수 있는 칸과 방마다 쓸고 다니는 길
    pack.py    빈 집 한 장과, 달라진 자리만 오려 낸 사람·물건 조각
    export.py  사이트가 읽는 자리(public/house, lib/house/house-data.json)로 옮기기
    sheet.py   로봇 32방향을 한 장으로 묶기

필요한 것: Blender 5.1(다른 자리에 있으면 환경 변수 BLENDER), python 에 numpy·scipy·pillow 11.3 이상.
중간 그림은 레포의 tmp/house 에 쌓인다.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE.parents[1]
OUT = WEB.parent / "tmp/house"
BLENDER = os.environ.get("BLENDER", r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe")
sys.stdout.reconfigure(encoding="utf-8")


def blender(job: str, folder: str, *options: str) -> subprocess.Popen:
    log = open(OUT / f"{folder}-{job}-{len(options)}.log", "w", encoding="utf-8")
    return subprocess.Popen(
        [BLENDER, "-b", "--factory-startup", "-P", str(HERE / "render.py"), "--", job, "--quiet", "--out", str(OUT / folder), *options],
        stdout=log, stderr=subprocess.STDOUT)


def wait(name: str, *jobs: subprocess.Popen) -> None:
    if any(j.wait() for j in jobs):
        sys.exit(f"{name} 에서 멈췄다. {OUT} 의 log 를 본다")
    print(name, "끝", flush=True)


def python(script: str, *args: object) -> None:
    subprocess.run([sys.executable, str(HERE / script), *map(str, args)], check=True)


OUT.mkdir(parents=True, exist_ok=True)
wait("바닥", blender("masks", "m", "--w", "2000"))
python("nav.py", OUT / "m", OUT / "nav.json")
if "--plan" in sys.argv:
    now = json.loads((WEB / "lib/house/house-data.json").read_text(encoding="utf-8"))["nav"]
    print("지금 사이트의 길과 같다" if json.loads((OUT / "nav.json").read_text()) == now else "지금 사이트의 길과 다르다")
    sys.exit()
# 두 갈래로 나눠야 그래픽 메모리가 넘치지 않으면서 빨리 끝난다
wait("집과 사람", blender("plates", "f", "--w", "2000", "--samples", "160", "--states", "morning,day,late"),
     blender("plates", "f", "--w", "2000", "--samples", "160", "--states", "evening,night", "--az", "20"))
wait("로봇", blender("robot", "r", "--w", "112", "--samples", "96", "--states", "day,evening,night"))
python("pack.py", OUT / "f", OUT / "m", OUT / "pk", "morning,day,evening,night,late", 2000, "png")
python("export.py", OUT / "pk", WEB)
python("sheet.py", OUT / "r", WEB / "public/house")
