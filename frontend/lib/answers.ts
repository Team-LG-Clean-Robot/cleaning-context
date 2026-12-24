// 정해진 질문은 서버를 거치지 않고 화면의 점수표로 답한다.
// 점수 숫자는 읊지 않고 맥락의 말로 답한다 (backend/app/routers/ask.py 규칙).
import STATIC_SCENARIOS from "./static-scenarios.json";
import { ROOM_LABEL } from "./types";
import type { RoomScore, SimulateResponse } from "./types";

export const GROUNDED_SUGGESTIONS = [
  "왜 이 방을 가장 먼저 청소해?",
  "이 점수는 어떤 센서들이 영향을 줬어?",
  "지금 청소 안 해도 되는 곳은 어디야?",
] as const;

export const GENERAL_SUGGESTIONS = [
  "이 시뮬레이터는 어떻게 동작해?",
  "점수 계산과 설명은 어떻게 나눠져 있어?",
  "어떤 시나리오가 있어?",
] as const;

// 받침 유무에 따라 조사를 고른다. 한글로 끝나는 말에만 쓴다.
function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code % 28 > 0 ? withFinal : withoutFinal;
}

const topic = (w: string) => `${w}${josa(w, "은", "는")}`;
const quote = (label: string) => `‘${label}’`;

// 둘이면 ‘A’와 ‘B’, 셋 이상이면 ‘A’, ‘B’, ‘C’
function quotedList(labels: string[]): string {
  if (labels.length > 2) return labels.map(quote).join(", ");
  return labels
    .map((l, i) => (i < labels.length - 1 ? `${quote(l)}${josa(l, "과", "와")}` : quote(l)))
    .join(" ");
}

const byFinal = (rooms: RoomScore[]) => [...rooms].sort((a, b) => b.final - a.final);
const contextRows = (r: RoomScore) => r.breakdown.filter((c) => c.source !== "base");
const isOccupied = (r: RoomScore) => r.breakdown.some((c) => c.source === "user_occupancy");
const boosts = (r: RoomScore) =>
  contextRows(r)
    .filter((c) => c.delta > 0)
    .sort((a, b) => b.delta - a.delta);

function whyFirst(response: SimulateResponse): string {
  const top = byFinal(response.rooms)[0];
  const name = ROOM_LABEL[top.room_id];
  if (top.mode === "excluded") {
    return "지금은 모든 방이 청소에서 제외되어 먼저 청소할 방이 없습니다.";
  }
  const first = `${name}${josa(name, "을", "를")} 가장 먼저 청소합니다.`;
  const labels = boosts(top).map((c) => c.label_ko).slice(0, 2);
  const why = labels.length
    ? `평소 오염도에 ${quotedList(labels)} 상황이 더해져 우선순위가 가장 높아졌기 때문입니다.`
    : `이 방의 점수를 올린 상황은 따로 없지만, 평소 오염도를 반영한 우선순위가 가장 높기 때문입니다.`;
  const caveat =
    top.mode === "delayed"
      ? " 다만 사용자가 머무르고 있어 잠시 뒤에 청소합니다."
      : top.mode === "quiet"
        ? " 취침이 가까워 저소음 모드로 청소합니다."
        : "";
  return `${first} ${why}${caveat}`;
}

// 근거별로 영향받은 방을 모으고, 방 묶음이 같은 근거끼리 합친다.
function effects(response: SimulateResponse, sign: 1 | -1): string[] {
  const byLabel = new Map<string, { rooms: string[]; total: number }>();
  for (const room of byFinal(response.rooms)) {
    for (const c of contextRows(room)) {
      if (Math.sign(c.delta) !== sign) continue;
      const entry = byLabel.get(c.label_ko) ?? { rooms: [], total: 0 };
      entry.rooms.push(ROOM_LABEL[room.room_id]);
      entry.total += Math.abs(c.delta);
      byLabel.set(c.label_ko, entry);
    }
  }
  const byRooms = new Map<string, string[]>();
  for (const [label, { rooms }] of [...byLabel].sort((a, b) => b[1].total - a[1].total)) {
    const target =
      rooms.length === response.rooms.length ? "모든 방" : rooms.join("·");
    byRooms.set(target, [...(byRooms.get(target) ?? []), label]);
  }
  return [...byRooms].map(([target, labels]) => {
    const last = labels[labels.length - 1];
    return `${quotedList(labels)}${josa(last, "은", "는")} ${target}의`;
  });
}

function whatAffected(response: SimulateResponse): string {
  const up = effects(response, 1);
  const down = effects(response, -1);
  if (!up.length && !down.length) {
    return "지금은 점수에 반영된 센서나 생활 상황이 없습니다. 방마다 정해 둔 평소 오염도만으로 순서를 정했습니다.";
  }
  const sentences: string[] = [];
  if (up.length) sentences.push(`${up.join(", ")} 우선순위를 올렸습니다.`);
  if (down.length) {
    sentences.push(`${up.length ? "반대로 " : ""}${down.join(", ")} 우선순위를 낮췄습니다.`);
  }

  const inferred = new Set(response.inferred_events.map((e) => e.event_id));
  const sensed = [
    ...new Set(
      response.rooms.flatMap((r) =>
        contextRows(r)
          .filter((c) => inferred.has(c.source))
          .map((c) => c.label_ko),
      ),
    ),
  ];
  sentences.push(
    sensed.length
      ? `이 가운데 센서 신호로 추론한 상황은 ${quotedList(sensed)}입니다.`
      : "어떤 센서가 감지했는지는 이 결과에 담겨 있지 않습니다.",
  );
  return sentences.join(" ");
}

function skippable(response: SimulateResponse): string {
  const ranked = byFinal(response.rooms);
  const excluded = ranked.filter((r) => r.mode === "excluded");
  const delayed = ranked.filter((r) => r.mode === "delayed");
  const sentences: string[] = [];

  for (const r of excluded) {
    const name = topic(ROOM_LABEL[r.room_id]);
    // exclusion_reason 은 "취침 2시간 이내 (-20)" 꼴이라 점수 부분을 뗀다.
    const reason = r.exclusion_reason?.replace(/\s*\([+-]?\d+\)$/, "");
    if (!reason) {
      sentences.push(`${name} 우선순위가 낮아 지금 청소에서 제외합니다.`);
    } else if (isOccupied(r)) {
      sentences.push(
        `${name} ${reason === "사용자 머무름" ? "" : `${quote(reason)} 상황이고 `}사용자가 머무르고 있어 지금 청소에서 제외합니다.`,
      );
    } else {
      sentences.push(`${name} ${quote(reason)} 상황이라 지금 청소에서 제외합니다.`);
    }
  }
  for (const r of delayed) {
    // exclusion_reason 은 "30분 후 재시도" 꼴이다.
    const wait = r.exclusion_reason?.match(/^(\d+분) 후/)?.[1];
    sentences.push(
      `${topic(ROOM_LABEL[r.room_id])} 사용자가 머무르고 있어 ${wait ? `${wait} 후에` : "나중에"} 다시 시도합니다.`,
    );
  }
  if (sentences.length === 1) {
    const quiet = ranked.filter((r) => r.mode === "quiet").map((r) => ROOM_LABEL[r.room_id]);
    const last = quiet[quiet.length - 1];
    sentences.push(
      quiet.length
        ? `나머지 방은 순서대로 청소하되, ${quiet.join("·")}${josa(last, "은", "는")} 저소음 모드로 합니다.`
        : "나머지 방은 순서대로 청소합니다.",
    );
  }
  if (sentences.length) return sentences.join(" ");

  const last = ranked[ranked.length - 1];
  const name = ROOM_LABEL[last.room_id];
  const lowered = contextRows(last)
    .filter((c) => c.delta < 0)
    .map((c) => c.label_ko);
  const raised = boosts(last).map((c) => c.label_ko);
  const why = lowered.length
    ? `${topic(name)} ${quotedList(lowered)} 상황이 반영되면서 우선순위가 가장 낮아졌습니다.`
    : raised.length
      ? `${topic(name)} ${quotedList(raised)} 상황을 더해도 다른 방보다 우선순위가 낮습니다.`
      : `${topic(name)} 점수를 올린 상황이 없어 우선순위가 가장 낮습니다.`;
  return `지금 제외하거나 미룬 방은 없고, 순서가 가장 뒤인 곳은 ${name}입니다. ${why}`;
}

function scenarioList(): string {
  const names = STATIC_SCENARIOS.map((s) => s.name_ko);
  const last = names[names.length - 1];
  return `시나리오는 모두 ${names.length}개입니다. ${names.join(", ")}${josa(last, "이", "가")} 있고, 하나를 고르면 그 상황의 청소 순서를 볼 수 있습니다.`;
}

const GENERAL_ANSWERS: Record<(typeof GENERAL_SUGGESTIONS)[number], () => string> = {
  "이 시뮬레이터는 어떻게 동작해?": () =>
    "시간, 날씨, 생활 상황, 사용자 위치를 바탕으로 방마다 청소 우선순위 점수를 매깁니다. 점수에 따라 청소 순서를 정하고, 상황에 맞춰 저소음·지연·제외를 판단한 뒤 그 이유를 말로 설명합니다.",
  "점수 계산과 설명은 어떻게 나눠져 있어?": () =>
    "점수는 정해진 규칙으로만 계산해서 같은 입력에는 항상 같은 순서가 나옵니다. AI는 점수를 바꾸지 않고, 계산된 점수표를 말로 풀어 설명하는 일만 맡습니다.",
  "어떤 시나리오가 있어?": scenarioList,
};

/** 정해진 질문이면 답 문장을, 답할 수 없으면 null 을 돌려준다. */
export function answerQuestion(
  response: SimulateResponse | null,
  question: string,
): string | null {
  const q = question.trim();
  const general = GENERAL_SUGGESTIONS.find((s) => s === q);
  if (general) return GENERAL_ANSWERS[general]();
  if (!response || response.rooms.length === 0) return null;
  if (q === GROUNDED_SUGGESTIONS[0]) return whyFirst(response);
  if (q === GROUNDED_SUGGESTIONS[1]) return whatAffected(response);
  if (q === GROUNDED_SUGGESTIONS[2]) return skippable(response);
  return null;
}
