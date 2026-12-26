import Link from "next/link";

/** 로봇이 지나간 길로 그린 L. 탭 아이콘과 같은 그림이다. 로봇 둘레는 뚫려 있어 시각마다 바뀌는 바탕이 비친다. */
export function Mark() {
  return (
    <svg viewBox="65 67 386 386" aria-hidden className="mark">
      <mask id="mark-gap" maskUnits="userSpaceOnUse" x="65" y="67" width="386" height="386">
        <rect x="65" y="67" width="386" height="386" fill="#fff" />
        <circle cx="350" cy="360" r="96" />
      </mask>
      <path d="M162 150 V360 H350" fill="none" stroke="currentColor" strokeWidth="156" strokeLinecap="round" strokeLinejoin="round" mask="url(#mark-gap)" />
      <circle cx="350" cy="360" r="80" fill="var(--accent)" />
      <circle cx="350" cy="360" r="27" fill="var(--on-accent)" />
    </svg>
  );
}

export function SiteHeader({ here }: { here: "intro" | "demo" | "lost" }) {
  return (
    <header className="site-head">
      <Link href="/" className="site-name">
        <Mark />
        Lumos
      </Link>
      <nav aria-label="주요 메뉴">
        {here === "intro" ? (
          <>
            <a href="#day">하루</a>
            <a href="#how">정하는 법</a>
            <a href="#made">만든 과정</a>
            <Link href="/demo" className="head-cta">데모</Link>
          </>
        ) : (
          <Link href={here === "demo" ? "/" : "/demo"} className="head-cta">{here === "demo" ? "소개" : "데모"}</Link>
        )}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <p>성균관대학교 학생 네 명의 학내 프로젝트이며, LG전자의 제품이 아닙니다.</p>
      <nav aria-label="바깥 링크">
        <a href="https://github.com/Team-LG-Clean-Robot/cleaning-context">GitHub</a>
        <a href="https://askewly.com/">Askewly</a>
      </nav>
    </footer>
  );
}
