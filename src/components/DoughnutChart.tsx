import { useEffect, useRef, useState } from 'react';
import type { ShareRow } from '../utils/faraidEngine';
import { formatRp } from '../utils/faraidEngine';

const CHART_PALETTE = [
  '#047857',
  '#0d9488',
  '#d97706',
  '#0284c7',
  '#7c3aed',
  '#db2777',
  '#65a30d',
  '#ea580c',
  '#4f46e5',
  '#475569',
];

interface SliceMeta {
  label: string;
  pct: number;
  rp: number;
  color: string;
  startAngle: number;
  endAngle: number;
  cx: number;
  cy: number;
  innerR: number;
  outerR: number;
}

interface DoughnutChartProps {
  shares: ShareRow[];
  netEstate: number;
}

export function DoughnutChart({ shares, netEstate }: DoughnutChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slicesRef = useRef<SliceMeta[]>([]);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    text: string;
  } | null>(null);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const width = container.clientWidth || 300;
      const height = container.clientHeight || 220;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const outerR = Math.max(40, Math.min(cx, cy) - 10);
      const innerR = outerR * 0.58;

      let startAngle = -Math.PI / 2;
      const nextSlices: SliceMeta[] = [];

      shares.forEach((s, idx) => {
        const val = s.frac.val();
        const sweep = val * Math.PI * 2;
        const endAngle = startAngle + sweep;
        const color = CHART_PALETTE[idx % CHART_PALETTE.length];

        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAngle, endAngle);
        ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        nextSlices.push({
          label: s.name,
          pct: val * 100,
          rp: netEstate * val,
          color,
          startAngle,
          endAngle,
          cx,
          cy,
          innerR,
          outerR,
        });

        startAngle = endAngle;
      });

      slicesRef.current = nextSlices;

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100%', cx, cy - 8);
      ctx.fillStyle = '#64748b';
      ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${shares.length} kelompok`, cx, cy + 10);
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [shares, netEstate]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const slices = slicesRef.current;
    const canvas = canvasRef.current;
    if (!slices.length || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - slices[0].cx;
    const dy = y - slices[0].cy;
    const dist = Math.hypot(dx, dy);

    if (dist < slices[0].innerR || dist > slices[0].outerR) {
      setTooltip(null);
      return;
    }

    let angle = Math.atan2(dy, dx);
    if (angle < -Math.PI / 2) angle += Math.PI * 2;
    const hit = slices.find((sl) => angle >= sl.startAngle && angle <= sl.endAngle);
    if (hit) {
      setTooltip({
        x,
        y,
        text: `${hit.label}: ${hit.pct.toFixed(2)}% (${formatRp(hit.rp)})`,
      });
    } else {
      setTooltip(null);
    }
  };

  return (
    <div>
      <div ref={containerRef} className="relative h-[220px] w-full">
        <canvas
          ref={canvasRef}
          data-testid="inheritance-chart"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTooltip(null)}
          className="block h-full w-full"
        />
        {tooltip && (
          <div
            style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[115%] whitespace-nowrap rounded-lg bg-slate-900/95 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-md"
          >
            {tooltip.text}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
        {shares.map((s, idx) => (
          <span key={s.id} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-xs"
              style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
            />
            <span className="tabular-nums">
              {s.name} ({(s.frac.val() * 100).toFixed(1)}%)
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
