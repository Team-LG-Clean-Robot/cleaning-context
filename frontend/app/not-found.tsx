import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "없는 페이지" };

export default function NotFound() {
  return (
    <main className="mood lost" data-light="late">
      <SiteHeader here="lost" />
      <div>
        <h1>없는 페이지입니다</h1>
        <p>주소가 바뀌었거나 잘못 입력된 것 같습니다.</p>
        <Link href="/" className="btn btn-main">첫 화면으로</Link>
      </div>
    </main>
  );
}
