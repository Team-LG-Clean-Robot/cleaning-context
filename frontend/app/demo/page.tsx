import type { Metadata } from "next";
import { Demo } from "@/components/demo/Demo";
import { SHARE } from "@/lib/site";
import "./demo.css";

const DESCRIPTION = "상황을 고르면 로봇청소기가 어느 방부터 가는지, 왜 그런지 바로 보입니다.";

export const metadata: Metadata = {
  title: "데모",
  description: DESCRIPTION,
  alternates: { canonical: "/demo" },
  openGraph: { ...SHARE, images: [...SHARE.images], title: "Lumos 데모", description: DESCRIPTION, url: "/demo" },
};

export default function DemoPage() {
  return (
    <main>
      <Demo />
    </main>
  );
}
