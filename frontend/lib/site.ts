export const SITE = "https://robot-cleaner.askewly.com";

/** 두 페이지가 함께 쓰는 공유 정보. 제목, 설명, 주소는 페이지마다 채운다. */
export const SHARE = {
  siteName: "Lumos",
  images: [{ url: "/og-house.jpg", width: 1200, height: 630, alt: "저녁 불이 켜진 집 모형과 이름 Lumos. 거실 바닥에 로봇청소기가 있다" }],
  locale: "ko_KR",
  type: "website",
} as const;
