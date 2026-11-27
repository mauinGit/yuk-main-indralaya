"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { googleSignInAction } from "@/actions/auth";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.92l-3.87-3a7.2 7.2 0 0 1-10.71-3.78H1.35v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.35 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.43-3.43A11.97 11.97 0 0 0 1.35 6.6l4 3.1A7.17 7.17 0 0 1 12 4.77z" />
    </svg>
  );
}

/** Tombol "Lanjutkan dengan Google" + pemisah "atau". */
export function GoogleButton({ next }: { next?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-6">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full bg-white font-semibold"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await googleSignInAction(next);
            if (result && !result.ok) toast.error(result.error);
          })
        }
      >
        {pending ? <Spinner data-icon="inline-start" /> : <GoogleMark />}
        Lanjutkan dengan Google
      </Button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        atau pakai email
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
