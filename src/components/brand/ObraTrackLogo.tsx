import { cn } from "@/lib/utils";

interface ObraTrackMarkProps {
  className?: string;
}

/**
 * Símbolo oficial ObraTrack (grid 64x64):
 * - Estrutura arquitetônica (cobertura + pilares) em #F7F6F2 sobre #18181B
 * - Barra de medição segmentada em #EA580C (Terracota de sinalização)
 */
export function ObraTrackMark({ className }: ObraTrackMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("h-9 w-9 shrink-0", className)}
    >
      <rect width="64" height="64" rx="10" fill="#18181B" />
      <path
        d="M16 30L32 16L48 30"
        stroke="#F7F6F2"
        strokeWidth="4.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M21 26V41H43V26"
        stroke="#F7F6F2"
        strokeWidth="4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="16" y="47" width="12" height="4.5" rx="1" fill="#EA580C" />
      <rect x="30" y="47" width="10" height="4.5" rx="1" fill="#EA580C" />
      <rect x="42" y="47" width="6" height="4.5" rx="1" fill="#52525B" />
    </svg>
  );
}

interface ObraTrackLogoProps {
  subtitle?: string;
  markClassName?: string;
  className?: string;
}

export function ObraTrackLogo({
  subtitle,
  markClassName,
  className,
}: ObraTrackLogoProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <ObraTrackMark className={markClassName} />
      <div className="min-w-0">
        <span className="block truncate text-sm font-bold tracking-[-0.02em] text-[#18181B]">
          Obra<span className="text-[#EA580C]">Track</span>
        </span>
        {subtitle && (
          <span className="font-data block truncate text-[10px] font-medium text-[#52525B] uppercase">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
