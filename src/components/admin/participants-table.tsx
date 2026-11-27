"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Check, Copy, Download, ExternalLink, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { setAttendanceAction } from "@/actions/admin";
import { formatWhatsapp, whatsappLink } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type ParticipantRow = {
  id: string;
  name: string;
  email: string;
  whatsapp: string | null;
  domicile: string | null;
  registeredLabel: string;
  registeredIso: string;
  status: "registered" | "cancelled";
  attended: boolean | null;
};

function toCsv(rows: ParticipantRow[]) {
  const header = ["No", "Nama", "WhatsApp", "Email", "Domisili", "Waktu daftar (WIB)", "Status", "Kehadiran"];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = rows.map((r, i) =>
    [
      String(i + 1),
      r.name,
      r.whatsapp ? formatWhatsapp(r.whatsapp) : "",
      r.email,
      r.domicile ?? "",
      r.registeredLabel,
      r.status === "registered" ? "Terdaftar" : "Dibatalkan",
      r.attended === true ? "Hadir" : r.attended === false ? "Tidak hadir" : "",
    ]
      .map(esc)
      .join(","),
  );
  // BOM supaya Excel membaca UTF-8 dengan benar.
  return "﻿" + [header.map(esc).join(","), ...lines].join("\r\n");
}

export function ParticipantsTable({ rows, fileName, canAttend }: { rows: ParticipantRow[]; fileName: string; canAttend: boolean }) {
  const [query, setQuery] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(
    rows,
    (state, change: { id: string; attended: boolean }) =>
      state.map((r) => (r.id === change.id ? { ...r, attended: change.attended } : r)),
  );
  const [copied, setCopied] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return optimistic
      .filter((r) => showCancelled || r.status === "registered")
      .filter((r) => !q || [r.name, r.email, r.whatsapp ?? "", r.domicile ?? ""].some((v) => v.toLowerCase().includes(q)));
  }, [optimistic, query, showCancelled]);

  const active = optimistic.filter((r) => r.status === "registered");
  const cancelledCount = optimistic.length - active.length;
  const attendedCount = active.filter((r) => r.attended).length;

  async function copy(text: string, key: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(message);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      toast.error("Gagal menyalin. Salin manual, ya.");
    }
  }

  function exportCsv() {
    const blob = new Blob([toCsv(optimistic)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleAttendance(row: ParticipantRow, attended: boolean) {
    startTransition(async () => {
      setOptimistic({ id: row.id, attended });
      const result = await setAttendanceAction(row.id, attended);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <div className="rounded-2xl border bg-white">
      <div className="grid grid-cols-3 divide-x border-b text-center">
        {[
          { label: "Terdaftar", value: active.length },
          { label: "Hadir", value: canAttend ? attendedCount : "–" },
          { label: "Dibatalkan", value: cancelledCount },
        ].map((s) => (
          <div key={s.label} className="px-3 py-3">
            <p className="text-xl font-extrabold text-navy-600">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, WA, domisili…" className="pl-9" aria-label="Cari peserta" />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={showCancelled} onCheckedChange={(v) => setShowCancelled(v === true)} />
          Tampilkan yang batal
        </label>
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <Button
            variant="outline"
            size="sm"
            disabled={!active.length}
            onClick={() =>
              copy(
                active.filter((r) => r.whatsapp).map((r) => formatWhatsapp(r.whatsapp)).join("\n"),
                "all",
                `${active.length} nomor WA disalin.`,
              )
            }
          >
            {copied === "all" ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
            Salin semua nomor WA
          </Button>
          <Button variant="outline" size="sm" disabled={!optimistic.length} onClick={exportCsv}>
            <Download data-icon="inline-start" /> Export CSV
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty className="py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Users />
            </EmptyMedia>
            <EmptyTitle>{rows.length ? "Tidak ada yang cocok" : "Belum ada pendaftar"}</EmptyTitle>
            <EmptyDescription>
              {rows.length ? "Coba kata kunci lain." : "Peserta akan muncul di sini begitu ada yang mendaftar."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 pl-5">No</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Domisili</TableHead>
              <TableHead>Waktu daftar</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5">Hadir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((r, i) => (
              <TableRow key={r.id} className={cn(r.status === "cancelled" && "text-muted-foreground")}>
                <TableCell className="pl-5 text-muted-foreground">{i + 1}</TableCell>
                <TableCell>
                  <p className="font-semibold text-foreground">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.email}</p>
                </TableCell>
                <TableCell>
                  {r.whatsapp ? (
                    <div className="flex items-center gap-1">
                      <span className="tabular-nums">{formatWhatsapp(r.whatsapp)}</span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Salin nomor ${r.name}`}
                        onClick={() => copy(formatWhatsapp(r.whatsapp), r.id, "Nomor WA disalin.")}
                      >
                        {copied === r.id ? <Check /> : <Copy />}
                      </Button>
                      <Button asChild variant="ghost" size="icon-xs" aria-label={`Chat ${r.name} di WhatsApp`}>
                        <a href={whatsappLink(r.whatsapp)} target="_blank" rel="noopener noreferrer">
                          <ExternalLink />
                        </a>
                      </Button>
                    </div>
                  ) : (
                    "–"
                  )}
                </TableCell>
                <TableCell>{r.domicile ?? "–"}</TableCell>
                <TableCell className="tabular-nums">{r.registeredLabel}</TableCell>
                <TableCell>
                  <StatusBadge tone={r.status === "registered" ? "success" : "muted"}>
                    {r.status === "registered" ? "Terdaftar" : "Dibatalkan"}
                  </StatusBadge>
                </TableCell>
                <TableCell className="pr-5">
                  {r.status === "registered" && canAttend ? (
                    <label className="flex items-center gap-2">
                      <Checkbox
                        checked={r.attended === true}
                        onCheckedChange={(v) => toggleAttendance(r, v === true)}
                        aria-label={`Kehadiran ${r.name}`}
                      />
                      <span className="text-xs text-muted-foreground">
                        {r.attended === true ? "Hadir" : r.attended === false ? "Tidak hadir" : "Belum"}
                      </span>
                    </label>
                  ) : (
                    <span className="text-xs text-muted-foreground">–</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
