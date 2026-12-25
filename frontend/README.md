# Lumos 웹

Next.js 15 + Tailwind v4. 소개(`/`)와 데모(`/demo`) 두 페이지다. 점수를 브라우저에서 계산하므로 백엔드 없이 동작한다.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck
```

## 구조

- `app/page.tsx`, `components/landing/` — 소개 페이지
- `app/demo/page.tsx`, `components/demo/` — 데모 페이지. `/demo?s=rainy_return` 처럼 상황을 주소로 열 수 있다
- `components/house/HouseStage.tsx` — 집 모형. 미리 구운 그림을 겹치고 로봇과 먼지만 canvas 에 그린다
- `lib/scoring.ts` — 점수 계산. `backend/app/services/scoring.py` 와 같은 규칙이다
- `lib/situations.ts` — 여덟 상황, 하루 열 장면, 설명 문장, 예시 센서값
- `lib/house/` — 좌표, 로봇의 길, 장면, 센서가 놓인 자리
- `components/house/Signals.tsx` — 신호가 켜져 로봇에게 가고 점수가 정해지기까지의 네 박자
- `lib/types.ts` — 백엔드 schema 와 1:1 (변경 시 양쪽 동시 업데이트)

모양의 기준은 루트 [`DESIGN.md`](../DESIGN.md)에 있다.

## 고친 뒤에 돌릴 것

| 고친 것 | 돌릴 것 |
|---|---|
| 점수 규칙이나 이벤트 | `../backend/.venv/Scripts/python scripts/check-scoring.py` |
| 화면 문구 | `pnpm font` (쓰는 글자만 담은 글꼴을 다시 만든다) |
| 집 모형 | `python scripts/house/build.py` |
