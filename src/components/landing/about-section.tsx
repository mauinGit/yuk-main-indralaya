import Image from "next/image";
import { aboutContent, siteConfig } from "@/config/site";
import { SectionHeading } from "./section-heading";

export function AboutSection() {
  return (
    <section id="tentang" className="scroll-mt-20 bg-surface py-16 sm:py-20" aria-labelledby="tentang-title">
      <div className="container-page">
        <div className="grid items-center gap-10 md:grid-cols-[3fr_1fr] md:gap-12">
          <div>
            <SectionHeading id="tentang-title" eyebrow={aboutContent.eyebrow} title={aboutContent.title} />
            <div className="mt-5 space-y-4 text-justify text-base leading-relaxed text-muted-foreground hyphens-auto sm:text-lg">
              {aboutContent.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <div className="mx-auto w-full max-w-60 md:max-w-none">
            <Image
              src={siteConfig.logo}
              alt={`Logo ${siteConfig.name}`}
              width={694}
              height={694}
              sizes="(min-width: 768px) 25vw, 240px"
              className="aspect-square w-full rounded-3xl object-cover shadow-lg shadow-navy-900/10"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
