import { Suspense } from "react";
import { AboutSection } from "@/components/landing/about-section";
import { CategoriesSection } from "@/components/landing/categories-section";
import { HeroSection, HeroSkeleton } from "@/components/landing/hero-section";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection />
      </Suspense>
      <AboutSection />
      <CategoriesSection />
    </>
  );
}
