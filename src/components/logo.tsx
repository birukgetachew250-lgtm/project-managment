
import { cn } from "@/lib/utils";
import Image from "next/image";

export function ZemenLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt="Zemen Bank Logo"
      width={512}
      height={512}
      className={cn("w-12 h-12", className)}
    />
  );
}
