import { verified } from "@/lib/security/auth";
import { redirect } from "next/navigation";
import Access from "@/components/access/Access";
export default async function Page() {
  if (await verified(true)) redirect("/download");
  return <Access signup />;
}
