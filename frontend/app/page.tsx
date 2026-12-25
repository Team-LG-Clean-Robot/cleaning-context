import { DayStrip } from "@/components/landing/DayStrip";
import { Hero } from "@/components/landing/Hero";
import { How } from "@/components/landing/How";
import { Made } from "@/components/landing/Made";
import { Privacy } from "@/components/landing/Privacy";
import { SiteFooter } from "@/components/SiteHeader";
import "./landing.css";

export default function Page() {
  return (
    <main>
      <Hero />
      <DayStrip />
      <How />
      <Privacy />
      <Made />
      <div className="mood" data-light="morning">
        <SiteFooter />
      </div>
    </main>
  );
}
