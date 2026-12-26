"use client";
import { motion } from "motion/react";
import Image from "next/image";
import { config } from "@/lib/config";
export function Brand() {
  return (
    <motion.h1
      initial={false}
      whileHover={{ scale: 1.02 }}
      className="inline-flex items-center gap-3 text-teal-950 tracking-tight"
    >
      <Image unoptimized src="/icon.svg" alt="" width={44} height={44} />
      {config.name}
    </motion.h1>
  );
}
