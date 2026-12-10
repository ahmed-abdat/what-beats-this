"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function RoomQr({
  path,
  label,
  className,
}: {
  path: string;
  label: string;
  className: string;
}) {
  const [drawing, setDrawing] = useState<{
    modules: string;
    size: number;
  } | null>(null);

  useEffect(() => {
    const url =
      path === "/"
        ? window.location.origin
        : new URL(path, window.location.origin).href;
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    const size = qr.modules.size;
    let modules = "";
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (qr.modules.get(x, y)) modules += `M${x} ${y}h1v1h-1z`;
      }
    }
    setDrawing({ modules, size });
  }, [path]);

  if (!drawing) return <div className={className} />;
  return (
    <svg
      className={className}
      viewBox={`-4 -4 ${drawing.size + 8} ${drawing.size + 8}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <path d={drawing.modules} className="fill-ink" />
    </svg>
  );
}
