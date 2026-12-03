"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon } from "lucide-react";

interface ResolvedPhotoProps {
  urlOrPath: string;
  alt: string;
  className?: string;
  onResolve: (urlOrPath: string) => Promise<string | null>;
}

/**
 * Exibe uma foto do diário: URLs diretas (data:/http) aparecem na hora;
 * caminhos de storage são resolvidos para URL assinada antes de renderizar.
 */
export function ResolvedPhoto({ urlOrPath, alt, className, onResolve }: ResolvedPhotoProps) {
  const isDirect = urlOrPath.startsWith("data:") || urlOrPath.startsWith("http");
  const [src, setSrc] = useState<string | null>(isDirect ? urlOrPath : null);

  useEffect(() => {
    if (isDirect) {
      setSrc(urlOrPath);
      return;
    }
    let mounted = true;
    onResolve(urlOrPath).then((resolved) => {
      if (mounted) setSrc(resolved);
    });
    return () => {
      mounted = false;
    };
  }, [urlOrPath, isDirect, onResolve]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#E2DED3] text-[#57534E] ${className ?? ""}`}
      >
        <ImageIcon className="h-5 w-5" strokeWidth={1.75} />
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}
