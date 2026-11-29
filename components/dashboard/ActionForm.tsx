"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

type State = { ok?: boolean; error?: string };

/** A form bound to a server action returning { ok, error }: shows a toast, refreshes the page and resets on success. */
export default function ActionForm({
  action,
  children,
  success,
  className,
  reset = true,
}: {
  action: (state: State, formData: FormData) => Promise<State>;
  children: React.ReactNode;
  success?: string;
  className?: string;
  reset?: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});
  useEffect(() => {
    if (state.ok) {
      if (success) toast.success(success);
      if (reset) ref.current?.reset();
      router.refresh();
    } else if (state.error) toast.error(state.error);
  }, [state, success, reset, router]);
  return (
    <form ref={ref} action={formAction} className={cn(className, pending && "opacity-70 pointer-events-none")} aria-busy={pending}>
      {children}
    </form>
  );
}
