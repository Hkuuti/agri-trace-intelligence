"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Globe2, Layers, ShieldCheck } from "lucide-react";

/**
 * Interactive 3D Isometric Topographic & Supply-Chain Diorama.
 * Renders a live 3D wireframe elevation terrain on HTML5 Canvas paired with
 * mouse-reactive CSS 3D depth planes (`preserve-3d` + `translateZ`).
 */
export function Terrain3DShowcase({ compact = false }: { compact?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 8, ry: -10 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const renderTerrain = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) {
        rafId = requestAnimationFrame(renderTerrain);
        return;
      }
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cols = 18;
      const rows = 14;
      const isoScaleX = w * 0.036;
      const isoScaleY = h * 0.028;
      const originX = w * 0.5;
      const originY = h * 0.24;

      const project = (gx: number, gy: number, gz: number) => {
        const cx = gx - (cols - 1) / 2;
        const cy = gy - (rows - 1) / 2;
        const sx = originX + (cx - cy) * isoScaleX;
        const sy = originY + (cx + cy) * isoScaleY - gz;
        return { x: sx, y: sy };
      };

      const elevationAt = (gx: number, gy: number) => {
        const ridge1 =
          Math.sin(gx * 0.45 + phase * 0.6) * Math.cos(gy * 0.42 - phase * 0.4) * 18;
        const ridge2 =
          Math.exp(-((gx - 5) ** 2 + (gy - 5) ** 2) / 14) * 28 +
          Math.exp(-((gx - 12) ** 2 + (gy - 9) ** 2) / 16) * 24;
        return ridge1 + ridge2;
      };

      // Draw 3D elevation mesh lines
      for (let y = 0; y < rows; y++) {
        ctx.beginPath();
        for (let x = 0; x < cols; x++) {
          const z = elevationAt(x, y);
          const p = project(x, y, z);
          if (x === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = `rgba(126, 208, 160, ${0.14 + (y / rows) * 0.22})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let x = 0; x < cols; x++) {
        ctx.beginPath();
        for (let y = 0; y < rows; y++) {
          const z = elevationAt(x, y);
          const p = project(x, y, z);
          if (y === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "rgba(78, 155, 112, 0.16)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // Draw 3D extruded farm parcel blocks on the terrain
      const parcels = [
        { gx: 4.5, gy: 4.5, h: 24, label: "KE-NYR-01", color: "#4E9B70" },
        { gx: 7.2, gy: 6.2, h: 18, label: "KE-KRC-04", color: "#7ED0A0" },
        { gx: 11.8, gy: 8.6, h: 26, label: "RW-HUY-02", color: "#65BC8B" },
      ];

      const projectedParcels: Array<{ x: number; y: number; label: string }> = [];

      for (const parcel of parcels) {
        const baseZ = elevationAt(parcel.gx, parcel.gy);
        const s = 0.7;
        const b1 = project(parcel.gx + s, parcel.gy - s, baseZ);
        const b2 = project(parcel.gx + s, parcel.gy + s, baseZ);
        const b3 = project(parcel.gx - s, parcel.gy + s, baseZ);

        const t0 = project(parcel.gx - s, parcel.gy - s, baseZ + parcel.h);
        const t1 = project(parcel.gx + s, parcel.gy - s, baseZ + parcel.h);
        const t2 = project(parcel.gx + s, parcel.gy + s, baseZ + parcel.h);
        const t3 = project(parcel.gx - s, parcel.gy + s, baseZ + parcel.h);

        // Left face
        ctx.beginPath();
        ctx.moveTo(b3.x, b3.y);
        ctx.lineTo(b2.x, b2.y);
        ctx.lineTo(t2.x, t2.y);
        ctx.lineTo(t3.x, t3.y);
        ctx.closePath();
        ctx.fillStyle = "rgba(18, 60, 50, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "rgba(156, 227, 186, 0.45)";
        ctx.stroke();

        // Right face
        ctx.beginPath();
        ctx.moveTo(b2.x, b2.y);
        ctx.lineTo(b1.x, b1.y);
        ctx.lineTo(t1.x, t1.y);
        ctx.lineTo(t2.x, t2.y);
        ctx.closePath();
        ctx.fillStyle = "rgba(20, 42, 54, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(156, 227, 186, 0.45)";
        ctx.stroke();

        // Top glowing roof face
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x, t1.y);
        ctx.lineTo(t2.x, t2.y);
        ctx.lineTo(t3.x, t3.y);
        ctx.closePath();
        ctx.fillStyle = parcel.color;
        ctx.fill();
        ctx.strokeStyle = "#F7F9F7";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const centerTop = project(parcel.gx, parcel.gy, baseZ + parcel.h);
        projectedParcels.push({ x: centerTop.x, y: centerTop.y, label: parcel.label });
      }

      // Draw glowing supply chain custody arc connecting Kenya -> Rwanda nodes
      if (projectedParcels.length >= 3) {
        const pA = projectedParcels[0];
        const pB = projectedParcels[1];
        const pC = projectedParcels[2];

        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo((pA.x + pB.x) / 2, Math.min(pA.y, pB.y) - 34, pB.x, pB.y);
        ctx.quadraticCurveTo((pB.x + pC.x) / 2, Math.min(pB.y, pC.y) - 42, pC.x, pC.y);
        ctx.strokeStyle = "rgba(162, 230, 191, 0.85)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -phase * 18;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
      phase += 0.015;
      rafId = requestAnimationFrame(renderTerrain);
    };

    rafId = requestAnimationFrame(renderTerrain);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((6 - py * 10).toFixed(2)),
      ry: Number((-6 + px * 12).toFixed(2)),
    });
  };

  return (
    <div
      className="scene-3d relative select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 8, ry: -10 })}
    >
      <div
        className="preserve-3d relative rounded-3xl border border-white/20 bg-gradient-to-br from-[#0F3129]/95 via-[#0B231E]/95 to-[#122530]/95 p-5 shadow-[0_38px_90px_-18px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.2)] transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Top Hardware Header */}
        <div
          className="flex items-center justify-between border-b border-white/10 pb-3"
          style={{ transform: "translateZ(20px)" }}
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4E9B70] shadow-[0_0_12px_#4E9B70]" />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[#E2EFEA]">
              3D SPATIAL TWIN // EAST AFRICA CORRIDOR
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#4E9B70]/45 bg-[#4E9B70]/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#9CE3BA]">
            <ShieldCheck className="h-3 w-3" />
            RLS ENFORCED
          </span>
        </div>

        {/* 3D Topographic Canvas Stage */}
        <div
          className={`relative mt-4 overflow-hidden rounded-2xl border border-white/12 bg-[#071814] shadow-[inset_0_4px_18px_rgba(0,0,0,0.65)] ${
            compact ? "h-44" : "h-64 sm:h-72"
          }`}
          style={{ transform: "translateZ(12px)" }}
        >
          <canvas ref={canvasRef} className="h-full w-full block" />

          {/* Floating 3D Telemetry Card — Left Top */}
          <div className="animate-float-3d pointer-events-none absolute left-3.5 top-3.5 rounded-xl border border-white/20 bg-[#123C32]/85 px-3 py-2 text-white shadow-[0_14px_28px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9CE3BA]">
              <Globe2 className="h-3 w-3" />
              Geodesic Polygons
            </div>
            <div className="mt-0.5 font-display text-base font-semibold tabular-nums">
              23.52 ha{" "}
              <span className="font-mono text-[10px] font-normal text-[#C6DCD3]">
                (8/10 mapped)
              </span>
            </div>
          </div>

          {/* Floating 3D Telemetry Card — Right Bottom */}
          <div className="animate-float-3d-slow pointer-events-none absolute bottom-3.5 right-3.5 rounded-xl border border-white/20 bg-[#142A36]/90 px-3 py-2 text-white shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#7ED0A0]">
              <Layers className="h-3 w-3" />
              Batch Custody
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] font-semibold">
              <span>SYN-BCH-KE-001</span>
              <span className="inline-flex items-center gap-0.5 text-[#7ED0A0]">
                <CheckCircle2 className="h-3 w-3" />
                Verified
              </span>
            </div>
          </div>
        </div>

        {/* Extruded 3D Metric Deck */}
        {!compact && (
          <div
            className="mt-4 grid grid-cols-3 gap-3"
            style={{ transform: "translateZ(26px)" }}
          >
            <div className="rounded-xl border border-white/15 border-b-2 border-b-black/50 bg-gradient-to-b from-white/10 to-white/[0.04] p-3 shadow-lg">
              <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                Recorded Output
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
                23.23 t
              </div>
              <div className="text-[10px] text-[#7ED0A0]">Normalized kg</div>
            </div>
            <div className="rounded-xl border border-white/15 border-b-2 border-b-black/50 bg-gradient-to-b from-white/10 to-white/[0.04] p-3 shadow-lg">
              <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                Coop Readiness
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[#7ED0A0] tabular-nums">
                87.5%
              </div>
              <div className="text-[10px] text-[#C9D8D2]">8-dimension audit</div>
            </div>
            <div className="rounded-xl border border-white/15 border-b-2 border-b-black/50 bg-gradient-to-b from-white/10 to-white/[0.04] p-3 shadow-lg">
              <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                Corridors
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
                KE + RW
              </div>
              <div className="text-[10px] text-[#C9D8D2]">Synthetic demo</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
