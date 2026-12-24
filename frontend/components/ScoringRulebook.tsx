"use client";

import { useEffect, useRef } from "react";

type Props = { onClose: () => void };

export function ScoringRulebook({ onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-sm animate-[fadeIn_0.15s_ease]">
      <div
        ref={ref}
        className="bg-surface-base border border-border-default rounded-xl shadow-lg max-w-2xl w-full mx-4 max-h-[85vh] overflow-y-auto p-6 space-y-5 animate-[slideUp_0.2s_ease]"
      >
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3 sticky top-0 bg-surface-base -mt-2 pt-2 pb-2 border-b border-border-default">
          <div>
            <h3 className="text-[18px] font-bold text-text-default">점수 설명서</h3>
            <p className="text-[12px] text-text-muted mt-0.5">
              항목마다 점수를 정한 방법
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[18px] leading-none text-text-muted hover:text-text-default px-2 -mr-2"
            aria-label="닫기"
          >
            ×
          </button>
        </div>

        {/* 1. 한 줄 산식 */}
        <Section title="1. 계산식">
          <div className="bg-surface-muted border border-border-default rounded-md p-3 font-mono text-[13px] text-text-default leading-relaxed">
            최종 점수 = <strong>얼마나 더러운가</strong> + <strong>지금 청소해도 되는가</strong>
          </div>
        </Section>

        {/* 2. Base score */}
        <Section title="2. 방마다 정해 둔 기본 점수">
          <Table
            headers={["방", "점수", "근거"]}
            rows={[
              ["주방", "28", "위생이 중요하고 요리로 자주 더러워져 가장 높음"],
              ["현관", "22", "밖에서 드나드는 곳이라 흙과 물기가 들어오기 쉬움"],
              ["거실", "20", "가족이 함께 쓰고 주로 생활하는 곳"],
              ["욕실", "18", "습기와 물때가 생겨 정기적으로 청소해야 함"],
              ["침실", "12", "움직임이 적어 먼지가 천천히 쌓임"],
            ]}
          />
        </Section>

        {/* 3. Need 이벤트 */}
        <Section title="3. 「얼마나 더러운가」에 반영하는 상황">
          <Table
            headers={["상황", "방별 점수", "근거"]}
            rows={[
              ["비", "현관 +25 / 거실 +5", "젖은 신발과 우산으로 현관이 더러워지고 거실도 조금 영향을 받음"],
              ["사용자 귀가", "현관 +15 / 거실 +5", "밖에서 방금 들어옴"],
              ["요리 완료", "주방 +35 / 거실 +5", "요리 직후 음식 부스러기·기름"],
              ["요리 진행 중", "주방 −40 / 거실 +15", "요리하는 동안 주방은 빼고 거실부터 청소"],
              ["샤워 직후", "욕실 +25", "습기와 머리카락이 남음"],
              ["택배 도착", "현관 +35 / 거실 +10", "택배를 받느라 드나들어 현관이 더러워짐"],
            ]}
          />
        </Section>

        {/* 4. Opportunity 신호 */}
        <Section title="4. 「지금 청소해도 되는가」에 반영하는 상황">
          <Table
            headers={["상황", "방별 점수", "근거"]}
            rows={[
              ["손님 방문 임박", "거실 +30 / 현관 +15 / 욕실 +15 / 침실 −5", "캘린더 일정을 보고 손님이 오기 전에 정리, 침실은 손님에게 보이지 않는 곳"],
              ["취침 30분 이내", "침실 −40 / 욕실 +15", "곧 잘 시간이라 침실에서 소음을 내지 않음"],
              ["취침 2시간 이내", "침실 −20 / 거실 +5", "잠들기 전에 거실을 정리해 두는 편이 좋음"],
              ["사용자 머무름", "사용자가 있는 방 −20", "사용자가 있다고 추정한 방은 방해하지 않도록 나중에 청소"],
              ["취침 전 소음에 민감", "침실 −10", "취침 30분 이내이고 소음에 민감한 방일 때 더 뺌"],
            ]}
          />
        </Section>

        {/* 5. 값 결정 원리 */}
        <Section title="5. 점수 크기를 정한 기준">
          <ul className="text-[13px] text-text-default leading-relaxed space-y-1.5 pl-4 list-disc marker:text-text-muted">
            <li>영향이 큰 상황(요리 완료, 취침 30분 이내): <strong>30~40</strong>점, 기본 점수와 비슷한 크기</li>
            <li>영향이 작은 상황(비 오는 날과 귀가 때의 거실): <strong>5~15</strong>점</li>
            <li>따로 더 빼는 점수(사용자 머무름, 취침 전 소음에 민감): <strong>−10 ~ −20</strong>점</li>
          </ul>
        </Section>

        {/* 6. 확장성 */}
        <Section title="6. 새 상황은 30분 안에 추가">
          <p className="text-[13px] text-text-default leading-relaxed">
            점수는 모두 코드와 분리된 JSON 파일에 적혀 있습니다 (
            <code className="font-mono text-[12px] px-1 py-0.5 bg-surface-muted border border-border-default rounded">
              rooms.json
            </code>
            ·
            <code className="font-mono text-[12px] px-1 py-0.5 bg-surface-muted border border-border-default rounded">
              events.json
            </code>
            ·
            <code className="font-mono text-[12px] px-1 py-0.5 bg-surface-muted border border-border-default rounded">
              scoring_rules.json
            </code>
            ). 새로운 상황이나 가전을 추가할 때 코드는 그대로 두고 데이터만 고치면 됩니다. 학습 기간과 조정 비용을 줄이는 것이 목표입니다.
          </p>
        </Section>

        <div className="pt-2 border-t border-border-default">
          <button
            onClick={onClose}
            className="w-full py-2 text-[13px] font-medium text-text-muted hover:text-text-default border border-border-default rounded-lg hover:bg-surface-muted transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-[14px] font-semibold text-text-default">{title}</h4>
      {children}
    </section>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12px]">
        <thead>
          <tr className="border-b border-border-default">
            {headers.map((h, i) => (
              <th key={i} className="text-left py-1.5 px-2 text-text-muted font-semibold uppercase tracking-wider text-[10px]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border-default last:border-b-0">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`py-1.5 px-2 align-top ${j === 0 ? "font-mono text-text-default" : "text-text-muted"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
