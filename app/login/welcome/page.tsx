import { config } from "@/lib/config";
import Welcome from "./Welcome";
export default function Page() {
  return <Welcome demo={config.features.demo} />;
}
