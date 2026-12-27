import { review } from "./financial-review";
import type { Book } from "../planning/state-machine";
import { dayPlus } from "../planning/model";
export function weekly(b: Book, to: string) {
  return review(b, dayPlus(to, -6), to);
}
