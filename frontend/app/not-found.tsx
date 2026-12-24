import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "없는 페이지 | 럭키 금성" };

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-52px)] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">없는 페이지입니다</h1>
      <p className="mt-3 text-base">주소가 바뀌었거나 잘못 입력된 것 같습니다.</p>
      <Link href="/" className="mt-7 text-base font-semibold underline underline-offset-4">
        첫 화면으로
      </Link>
    </main>
  );
}
