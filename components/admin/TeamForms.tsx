"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useTransition } from "react";
import toast from "react-hot-toast";
import { addTeamMember, updateTeamPermissions, type TeamState } from "@/app/actions/team";
import { useI18n } from "@/components/providers/I18nProvider";
import { PERMISSIONS } from "@/lib/permissions";

function PermissionBoxes({ selected }: { selected: string[] }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {PERMISSIONS.map((p) => (
        <label key={p} className="flex items-center gap-2 text-[15px]">
          <input type="checkbox" name="permissions" value={p} defaultChecked={selected.includes(p)} className="rounded border-line text-brand focus:ring-brand" />
          {({ ...t.perms, ...t.x.perms } as Record<string, string>)[p]}
        </label>
      ))}
    </div>
  );
}

export function AddTeamMemberForm() {
  const { t } = useI18n();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<TeamState, FormData>(addTeamMember, {});
  useEffect(() => {
    if (state.ok) {
      toast.success(t.team.saved);
      ref.current?.reset();
      router.refresh();
    } else if (state.error) toast.error(state.error);
  }, [state, t, router]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="tm-name">{t.team.name}</label>
          <input id="tm-name" name="name" required className="field h-11" />
        </div>
        <div>
          <label className="label" htmlFor="tm-email">{t.team.email}</label>
          <input id="tm-email" name="email" type="email" required dir="ltr" className="field h-11 text-start" />
        </div>
        <div>
          <label className="label" htmlFor="tm-pw">{t.team.password}</label>
          <input id="tm-pw" name="password" type="password" minLength={12} autoComplete="new-password" dir="ltr" className="field h-11 text-start" />
        </div>
      </div>
      <p className="text-xs text-ink-mute">{t.team.passwordHint}</p>
      <fieldset>
        <legend className="label">{t.team.access}</legend>
        <PermissionBoxes selected={[]} />
      </fieldset>
      <button className="btn-primary" disabled={pending}>{t.team.add}</button>
    </form>
  );
}

export function EditPermissionsForm({ id, selected }: { id: string; selected: string[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap items-center gap-3"
      action={(fd) =>
        start(async () => {
          const res = await updateTeamPermissions(id, fd);
          if (res.ok) toast.success(t.team.updated);
          else toast.error(t.common.somethingWrong);
          router.refresh();
        })
      }
    >
      <PermissionBoxes selected={selected} />
      <button className="btn-dark btn-sm" disabled={pending}>{t.common.save}</button>
    </form>
  );
}
