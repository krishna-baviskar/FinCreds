import { notFound } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import { config, indiaMonth } from "@/lib/config";
export default function Demo() {
  if (!config.features.demo) notFound();
  return <Dashboard demo initial={[]} today={indiaMonth(new Date())} />;
}
