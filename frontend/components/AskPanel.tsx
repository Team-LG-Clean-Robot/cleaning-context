"use client";
import { useState } from "react";
import { GENERAL_SUGGESTIONS, GROUNDED_SUGGESTIONS, answerQuestion } from "@/lib/answers";
import type { SimulateResponse } from "@/lib/types";

type Turn = { question: string; answer: string };

type Props = { response: SimulateResponse | null };

export function AskPanel({ response }: Props) {
  // 시나리오를 고르기 전의 기본 점수표(__base__)는 근거로 삼지 않는다.
  const grounded = response !== null && response.scenario_id !== "__base__";
  const SUGGESTIONS = grounded ? GROUNDED_SUGGESTIONS : GENERAL_SUGGESTIONS;
  const [turns, setTurns] = useState<Turn[]>([]);

  function ask(question: string) {
    const answer = answerQuestion(response, question);
    if (answer) setTurns((t) => [...t, { question, answer }]);
  }

  return (
    <section
      aria-label="AI 후속 질문"
      className="p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
        <h2 className="text-[16px] font-semibold text-text-default">
          {grounded ? "이 결과에 대해 묻기" : "시뮬레이터에 대해 묻기"}
        </h2>
        <span className="text-[11px] text-gray-500">
          {grounded
            ? "지금 보이는 점수표로 답합니다"
            : "질문을 누르면 답이 나옵니다"}
        </span>
      </div>

      {turns.length > 0 && (
        <ol className="space-y-3">
          {turns.map((t, i) => (
            <li key={i} className="space-y-1.5">
              <div className="text-[13px] font-medium text-text-default">
                <span className="mr-1.5 text-gray-500">Q.</span>
                {t.question}
              </div>
              <div className="text-[13px] leading-relaxed text-text-muted pl-5 border-l-2 border-border-default">
                {t.answer}
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => ask(s)}
            className="text-[12px] px-2.5 py-1 rounded-full bg-surface-muted border border-border-default text-text-default hover:bg-white transition"
          >
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
