"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Copy, ExternalLink, MoreHorizontal, Pencil, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { duplicateEventAction } from "@/actions/admin";

export function EventRowActions({ id, slug, published }: { id: string; slug: string; published: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Aksi kegiatan" disabled={pending}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link href={`/admin/kegiatan/${id}`}>
            <Pencil /> Edit & status
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/admin/kegiatan/${id}/peserta`}>
            <Users /> Peserta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            startTransition(async () => {
              const result = await duplicateEventAction(id);
              if (result.ok) {
                toast.success(result.message ?? "Salinan dibuat.");
                router.push(`/admin/kegiatan/${result.data.id}`);
              } else toast.error(result.error);
            })
          }
        >
          <Copy /> Duplikat (+7 hari)
        </DropdownMenuItem>
        {published && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/kegiatan/${slug}`} target="_blank">
                <ExternalLink /> Lihat di website
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
