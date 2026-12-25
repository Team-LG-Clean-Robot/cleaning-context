"""브라우저 점수 계산(lib/scoring.ts)이 서버(backend/app/services/scoring.py)와 같은지 견준다.

    backend\\.venv\\Scripts\\python frontend\\scripts\\check-scoring.py [무작위 상황 수]

여덟 상황과 하루 열 장면, 무작위로 만든 상황을 두 쪽에서 계산해 순서·점수·근거·모드를 모두 본다.
라벨 두 개는 화면용으로 다듬어 두었으니(소음 민감도, 저소음 모드) 비교에서 뺀다.
"""
import json
import random
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
sys.stdout.reconfigure(encoding="utf-8")

from app.schemas.event import Event  # noqa: E402
from app.schemas.room import Room  # noqa: E402
from app.schemas.simulation import CustomContext  # noqa: E402
from app.services.context_builder import build_custom_context  # noqa: E402
from app.services.scoring import compute_scores  # noqa: E402

DATA = ROOT / "backend/app/data"
WEB = ROOT / "frontend"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


events = {e["id"]: Event(**e) for e in load("events.json")}
rooms = {r["id"]: Room(**r) for r in load("rooms.json")}
rules = load("scoring_rules.json")

cases = [{k: s.get(k) for k in ("current_time", "sleep_time", "user_location", "active_events")} | {"gap_rooms": s.get("gap_rooms", [])} for s in load("scenarios.json")]
named = len(cases)
rng = random.Random(20261226)
ids = list(events)
for _ in range(int(sys.argv[1]) if len(sys.argv) > 1 else 5000):
    cases.append({
        "current_time": "12:00", "sleep_time": "23:00",
        "user_location": rng.choice([None, *rooms]),
        "active_events": rng.sample(ids, rng.randint(0, min(10, len(ids)))),
        "gap_rooms": rng.sample(list(rooms), rng.randint(0, 3)),
    })

server = []
for c in cases:
    out = compute_scores(build_custom_context(CustomContext(**c), events), rooms, rules)
    server.append([[r.room_id, r.final, r.mode, [[b.source, b.delta, b.axis] for b in r.breakdown]] for r in out])

# 깔려 있는 typescript 로 .ts 를 그 자리에서 풀어 읽는다. 따로 설치할 것이 없다.
runner = """
const ts = require("typescript"), fs = require("fs");
require.extensions[".ts"] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), {
  compilerOptions: { module: "commonjs", target: "es2022", esModuleInterop: true } }).outputText, f);
const { scoreRooms } = require("./lib/scoring");
const cases = JSON.parse(fs.readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(cases.map((c) => scoreRooms(c).map((r) =>
  [r.room_id, r.final, r.mode, r.breakdown.map((b) => [b.source, b.delta, b.axis])]))));
"""
done = subprocess.run(["node", "-e", runner], cwd=WEB, input=json.dumps(cases), capture_output=True, text=True, encoding="utf-8", check=False)
if done.returncode:
    sys.exit(done.stderr)
web = json.loads(done.stdout)

bad = [(c, s, w) for c, s, w in zip(cases, server, web) if s != w]
print(f"견준 상황 {len(cases)}개 (정해 둔 상황 {named}개 포함), 다른 것 {len(bad)}개")
for c, s, w in bad[:3]:
    print(json.dumps(c, ensure_ascii=False), "\n  서버", s, "\n  화면", w)
sys.exit(1 if bad else 0)
