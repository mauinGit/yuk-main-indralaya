"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { CoverImage } from "@/components/events/cover-image";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  id: string;
  href: string;
  name: string;
  imageUrl: string | null;
  slug: string;
  color: string;
};

/** Carousel jenis kegiatan: foto + nama kegiatan saja. */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [api, setApi] = useState<CarouselApi>();
  // Autoplay 5 detik; berhenti saat kursor di atas carousel atau saat disentuh/digeser.
  const [autoplay] = useState(() =>
    Autoplay({ delay: 5000, stopOnMouseEnter: true, stopOnInteraction: false, stopOnFocusIn: true }),
  );

  // Hormati pengaturan "kurangi animasi" di perangkat.
  useEffect(() => {
    if (api && window.matchMedia("(prefers-reduced-motion: reduce)").matches) autoplay.stop();
  }, [api, autoplay]);

  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );
  const selected = useSyncExternalStore(subscribe, () => api?.selectedScrollSnap() ?? 0, () => 0);
  const multiple = slides.length > 1;

  return (
    <div className="relative">
      <Carousel
        setApi={setApi}
        opts={{ loop: multiple, align: "start" }}
        plugins={multiple ? [autoplay] : []}
        aria-label="Kegiatan Yuk Main Indralaya"
        className="overflow-hidden rounded-3xl bg-navy-700 shadow-xl shadow-navy-900/10"
      >
        <CarouselContent className="ml-0">
          {slides.map((slide, index) => (
            <CarouselItem key={slide.id} className="pl-0" aria-label={`${index + 1} dari ${slides.length}`}>
              <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9]">
                <CoverImage
                  src={slide.imageUrl}
                  alt={slide.name}
                  color={slide.color}
                  category={slide.slug}
                  sizes="(min-width: 1152px) 1152px, 100vw"
                  priority={index === 0}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/30 to-navy-950/0 lg:bg-gradient-to-r lg:from-navy-950/85 lg:via-navy-950/40 lg:to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-6 pb-8 sm:p-10 lg:top-0 lg:flex lg:max-w-xl lg:flex-col lg:justify-end lg:p-14">
                  <h2 className="text-4xl leading-none font-extrabold text-white sm:text-5xl lg:text-6xl">{slide.name}</h2>
                  <div className="mt-6">
                    <Button asChild variant="cta" size="lg" className="shadow-lg shadow-black/20">
                      <Link href={slide.href} tabIndex={index === selected ? 0 : -1}>
                        Lihat jadwal
                        <ArrowRight data-icon="inline-end" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {multiple && (
          <div className="absolute right-5 bottom-8 hidden gap-2 sm:flex lg:right-8">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full border-white/30 bg-white/15 text-white backdrop-blur hover:bg-white/30 hover:text-white"
              onClick={() => api?.scrollPrev()}
              aria-label="Sebelumnya"
            >
              <ChevronLeft className="size-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full border-white/30 bg-white/15 text-white backdrop-blur hover:bg-white/30 hover:text-white"
              onClick={() => api?.scrollNext()}
              aria-label="Berikutnya"
            >
              <ChevronRight className="size-5" />
            </Button>
          </div>
        )}
      </Carousel>

      {multiple && (
        <div className="mt-4 flex items-center justify-center gap-1.5" role="group" aria-label="Pilih slide">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => api?.scrollTo(index)}
              aria-label={`Tampilkan ${slide.name}`}
              aria-current={index === selected}
              className="grid h-6 place-items-center px-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-all duration-300",
                  index === selected ? "w-7 bg-cta" : "w-2 bg-navy-200 hover:bg-navy-300",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
