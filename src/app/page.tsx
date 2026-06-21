import { getContent } from "@/lib/store";
import PublicSite from "@/components/PublicSite";

export const dynamic = "force-dynamic";

export default async function Home() {
  const content = await getContent();
  return <PublicSite content={content} />;
}
