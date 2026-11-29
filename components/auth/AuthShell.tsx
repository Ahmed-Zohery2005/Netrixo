import { LogoMark } from "@/components/Logo";

export default function AuthShell({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="container py-12">
      <div className="mx-auto max-w-md panel p-6 sm:p-8">
        <LogoMark className="h-11 w-11" />
        <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-ink-soft">{text}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
