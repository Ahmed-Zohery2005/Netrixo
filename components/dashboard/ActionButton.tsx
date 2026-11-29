"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import toast from "react-hot-toast";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";

export default function ActionButton({
  action,
  children,
  confirm,
  prompt,
  success,
  className,
}: {
  action: (input?: string) => Promise<{ ok?: boolean; error?: string } | void>;
  children: React.ReactNode;
  confirm?: string;
  prompt?: string;
  success?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      className={cn("btn-ghost btn-sm", className)}
      onClick={() => {
        let input: string | undefined;
        if (prompt) {
          const v = window.prompt(prompt);
          if (v === null) return;
          input = v;
        } else if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          try {
            const res = await action(input);
            if (res && res.ok === false) toast.error(res.error || t.common.somethingWrong);
            else if (success) toast.success(success);
            router.refresh();
          } catch {
            toast.error(t.common.somethingWrong);
          }
        });
      }}
    >
      {children}
    </button>
  );
}
