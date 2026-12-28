// Adapted from React Bits BlurText-TS-TW (David Haz). See LICENSE.md.
// Keep only the word reveal. Render the full accessible phrase once.
import { motion } from "motion/react";
export default function BlurText({
  text,
  delay,
  stepDuration,
  className,
}: {
  text: string;
  delay: number;
  stepDuration: number;
  className: string;
}) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {text.split(" ").map((piece, i) => (
        <span aria-hidden="true" key={i}>
          <motion.span
            style={{ display: "inline-block" }}
            initial={{ filter: "blur(8px)", opacity: 0, y: 14 }}
            whileInView={{ filter: "blur(0px)", opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: stepDuration * 2,
              delay: (i * delay) / 1000,
            }}
          >
            {piece}
          </motion.span>{" "}
        </span>
      ))}
    </span>
  );
}
