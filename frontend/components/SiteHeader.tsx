import Link from "next/link";

/** 로봇이 지나간 자리. 탭 아이콘과 같은 그림이다. */
export function Mark() {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className="mark">
      <path d="M304 208 L60 452" stroke="currentColor" strokeOpacity="0.25" strokeWidth="276" strokeLinecap="round" />
      <circle cx="304" cy="208" r="138" fill="var(--accent)" />
      <circle cx="304" cy="208" r="44" fill="var(--on-accent)" />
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
      <p>Lumos는 성균관대학교 학생 네 명이 2026년 5월에 만든 학내 프로젝트입니다. LG전자의 제품이 아닙니다.</p>
      <nav aria-label="바깥 링크">
        <a href="https://github.com/Team-LG-Clean-Robot/cleaning-context">GitHub</a>
        <a href="https://askewly.com/">Askewly</a>
      </nav>
    </footer>
  );
}
