import Link from "next/link";

const DRAWN = [
  { file: "0514", when: "5월 14일", text: "첫 화면입니다. 방을 네모로 나누고 점수를 색으로 칠했습니다." },
  { file: "0526", when: "5월 26일", text: "실제 집처럼 도면을 그려 로봇을 올리고, 센서 열두 가지를 붙였습니다." },
  { file: "0530", when: "5월 30일", text: "로봇이 문을 지나다니며 먼지를 치우게 해서 발표했습니다." },
  { file: "1226", when: "12월 26일", text: "시간과 사람이 보이도록 집을 입체로 다시 지었습니다." },
];

const TEAM = [
  { name: "전유성", lead: true, role: "총괄, 백엔드, LLM, 웹과 모바일, 배포, 발표 스토리와 덱" },
  { name: "김준성", role: "데이터, 시장과 재무 분석, 사업 기획서" },
  { name: "박주상", role: "ML 위치 추정 모델 설계와 학습, LLM 프롬프트" },
  { name: "조현서", role: "외부 리서치, 발표 도입부, 멘토 질의응답" },
];

const REPO = "https://github.com/Team-LG-Clean-Robot/cleaning-context";

export function Made() {
  return (
    <section className="mood made" data-light="morning" id="made" aria-labelledby="made-title">
      <div className="sec-head">
        <h2 id="made-title">같은 저녁을 네 번 그렸습니다</h2>
        <p>2026년 5월, 성균관대학교 RISE 사업단과 LG전자의 가전 멘토링에서 시작했습니다. 아래는 모두 ‘요리를 마친 뒤’ 장면입니다.</p>
      </div>
      <ol className="drawn">
        {DRAWN.map((d) => (
          <li key={d.file}>
            <picture>
              <source type="image/avif" srcSet={`/made/${d.file}.avif`} />
              <img src={`/made/${d.file}.webp`} alt="" width={960} height={640} loading="lazy" decoding="async" />
            </picture>
            <h3>{d.when}</h3>
            <p>{d.text}</p>
          </li>
        ))}
      </ol>
      <div className="story">
        <div>
          <h3>멘토의 말을 듣고 방향을 바꿨습니다</h3>
          <p>5월 16일 첫 멘토링에서 기획이 기술에 치우쳤고, 센서를 여럿 엮으면서 개인정보도 생각하라는 말을 들었습니다. 그날부터 사업과 기술을 따로 다시 쓰고, 원본 신호는 집 안에 둔다는 원칙을 세웠습니다.</p>
        </div>
        <div>
          <h3>사람이 있는 방은 모델이 맞힙니다</h3>
          <p>
            공개된 생활 데이터 <a href="https://zenodo.org/records/15708568">CASAS hh106</a>에서 뽑은 6만 건으로 만들었습니다. 5분의 1은 시험용으로 떼어 두었고, 그 1만 2천 건에서 98.9%를 맞혔습니다. 이 모델은 서버에 있고, 이 사이트의 장면은 정해 둔 위치를 씁니다.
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
