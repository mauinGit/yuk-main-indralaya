"use client";

import { useTransition } from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import { setRoleAction } from "@/actions/admin";
import type { UserRole } from "@/types/database";

export function RoleControl({ userId, name, role, isSelf }: { userId: string; name: string; role: UserRole; isSelf: boolean }) {
  const [pending, startTransition] = useTransition();
  const target: UserRole = role === "admin" ? "member" : "admin";

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={target === "admin" ? "default" : "outline"} disabled={pending} className="w-full">
          {pending ? <Spinner data-icon="inline-start" /> : target === "admin" ? <ShieldCheck data-icon="inline-start" /> : <ShieldOff data-icon="inline-start" />}
          {target === "admin" ? "Jadikan admin" : "Jadikan anggota biasa"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{target === "admin" ? `Jadikan ${name} admin?` : `Cabut akses admin ${name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {target === "admin"
              ? "Admin bisa membuat & publish kegiatan, melihat data semua anggota (termasuk nomor WA), dan mengubah role orang lain."
              : isSelf
                ? "Kamu akan kehilangan akses ke admin panel setelah ini."
                : "Akun ini tidak bisa lagi membuka admin panel."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            variant={target === "admin" ? "default" : "destructive"}
            onClick={() =>
              startTransition(async () => {
                const result = await setRoleAction(userId, target);
                if (result.ok) toast.success(result.message ?? "Role diubah.");
                else toast.error(result.error);
              })
            }
          >
            Ya, ubah role
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
