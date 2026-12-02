import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "success" | "warning" | "danger" | "info" | "brand";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[#EFECE6] text-[#52525B] border-[#E4E2DD]",
  success: "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]",
  warning: "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]",
  danger: "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]",
  info: "bg-[#EFECE6] text-[#18181B] border-[#D6D3CD]",
  brand: "bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA]",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium tracking-tight",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
