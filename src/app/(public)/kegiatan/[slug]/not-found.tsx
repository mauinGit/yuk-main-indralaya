import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function EventNotFound() {
  return (
    <div className="container-page py-16 sm:py-24">
      <Empty className="rounded-2xl border border-dashed bg-surface py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>Kegiatan tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Kegiatan ini mungkin sudah selesai, dibatalkan, atau tautannya salah ketik.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="cta">
            <Link href="/kegiatan">Lihat kegiatan lain</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}
