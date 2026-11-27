"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { createClient } from "@/lib/supabase/client";
import { blobToDataUrl, compressImage, formatBytes } from "@/lib/image";
import { cn } from "@/lib/utils";

type ImageUploadProps = {
  value: string | null;
  onChange: (url: string | null) => void;
  folder: "events" | "categories";
  /** Mode contoh: simpan sebagai data URL, tanpa Supabase Storage. */
  demo: boolean;
  className?: string;
};

/** Pilih foto → dikompres di browser → diupload ke Supabase Storage (bucket "media"). */
export function ImageUpload({ value, onChange, folder, demo, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 15_000_000) {
      toast.error("Ukuran foto maksimal 15 MB.");
      return;
    }
    setBusy(true);
    try {
      const blob = await compressImage(file);
      if (demo) {
        onChange(await blobToDataUrl(blob));
      } else {
        const supabase = createClient();
        const path = `${folder}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage
          .from("media")
          .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (error) throw new Error(error.message);
        onChange(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
      }
      toast.success(`Foto siap (${formatBytes(file.size)} → ${formatBytes(blob.size)}).`);
    } catch (e) {
      console.error(e);
      toast.error("Foto gagal diupload. Coba foto lain atau periksa koneksi.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-dashed bg-surface">
        {value ? (
          <Image src={value} alt="Pratinjau foto" fill sizes="480px" className="object-cover" unoptimized={value.startsWith("data:")} />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground hover:bg-muted/60"
          >
            <ImagePlus className="size-8 text-navy-300" />
            <span className="font-medium text-foreground">Pilih foto</span>
            <span className="text-xs">JPG/PNG, otomatis dikompres. Rasio 16:9 paling pas.</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <Spinner className="size-6" />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          <Upload data-icon="inline-start" /> {value ? "Ganti foto" : "Upload foto"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} disabled={busy} className="text-muted-foreground">
            <Trash2 data-icon="inline-start" /> Hapus
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
