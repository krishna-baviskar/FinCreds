import { redirect } from "next/navigation";
import { verified } from "@/lib/security/auth";

export default async function Home() {
  redirect((await verified(true)) ? "/dashboard" : "/login/welcome");
}
