import type { Metadata } from "next";
import TextPage from "@/components/TextPage";
import TrackForm from "@/components/order/TrackForm";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.track.title, robots: { index: false } };
}

export default async function TrackPage() {
  const { t } = await getDictionary();
  return (
    <TextPage title={t.track.title} paragraphs={[t.track.text]}>
      <TrackForm />
    </TextPage>
  );
}
