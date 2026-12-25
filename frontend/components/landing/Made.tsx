import Link from "next/link";
import { Evening } from "./Evening";

const TEAM = [
  { name: "전유성", lead: true, role: "총괄, 백엔드, 웹과 모바일, 발표" },
  { name: "김준성", role: "데이터, 시장과 재무 분석, 사업 기획" },
  { name: "박주상", role: "위치 추정 모델, LLM 프롬프트" },
  { name: "조현서", role: "리서치, 발표 도입부, 멘토 질의응답" },
];

const REPO = "https://github.com/Team-LG-Clean-Robot/cleaning-context";

export function Made() {
  return (
    <section className="mood made" data-light="morning" id="made" aria-labelledby="made-title">
      <div className="sec-head">
        <h2 id="made-title">
          요리 끝난 저녁,
          <br />
          다시 그린 집
        </h2>
        <p>
          2026년 5월, 성균관대 RISE와 LG전자의 가전 멘토링에서 시작했습니다.
          <br />
          방 점수는 그달 말에 다시 정했습니다.
        </p>
      </div>
      <ol className="drawn">
        <li>
          <picture>
            <source type="image/avif" srcSet="/made/0514.avif" />
            <img src="/made/0514.webp" alt="다섯 방을 점수에 따라 노랑에서 주황으로 칠한 평면도. 주방이 50점으로 가장 높다" width={1680} height={1120} loading="lazy" decoding="async" />
          </picture>
          <h3>5월 14일</h3>
          <p>점수를 색으로 칠한 평면도</p>
        </li>
        <li>
          <Evening />
          <h3>12월 26일</h3>
          <p>신호와 결정이 함께 보이는 입체 모형</p>
        </li>
      </ol>
      <div className="story">
        <div>
          <h3>멘토의 말을 듣고 바꾼 두 가지</h3>
          <p>상황을 사람이 입력하는 대신 센서가 알아채게 했습니다. <br className="wide-only" />기록을 집 안에 두기로 한 것도 이때입니다.</p>
        </div>
        <div>
          <h3>‘거실에 사람’을 알아채는 위치 모델</h3>
          <p>
            사람이 어느 방에 있는지 <a href="https://zenodo.org/records/15708568">공개된 생활 데이터</a>로 배웠습니다. <br className="wide-only" />
            시험용 1만 2천 건에서 <span className="nowrap">98.9%를</span> 맞혔습니다.
          </p>
        </div>
      </div>
      <div className="team">
        <h3>팀 럭키 금성</h3>
        <dl>
          {TEAM.map((t) => (
            <div key={t.name}>
              <dt>
                {t.name}
                {t.lead && <small>팀장</small>}
              </dt>
              <dd>{t.role}</dd>
            </div>
          ))}
        </dl>
        <p className="papers">
          <a href={`${REPO}/blob/main/TECHNICAL_PLAN.md`}>기술 기획서</a>
          <a href={`${REPO}/blob/main/BUSINESS_PLAN.md`}>사업 기획서</a>
          <a href={REPO}>소스 코드</a>
        </p>
      </div>
      <div className="outro">
        <h2>집의 하루를 직접 바꿔 보세요</h2>
        <Link href="/demo" className="btn btn-main">데모 열기</Link>
      </div>
    </section>
  );
}
