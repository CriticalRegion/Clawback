"use client";
import { useLayoutEffect, useRef, useState } from "react";

// THE CLAW (DESIGN.md "The claw"): a cyan line-drawn claw drops from above the wall, grabs the winner's
// red dot at the price they paid, carries it down to the new price and sets it down gold. 3400 ms,
// CSS keyframes from globals.css. Rendered inside the ladder SVG (viewBox = pixels), so y values are px.

export interface ClawProps {
  x: number;
  grabY: number; // dot centre at the price they paid
  dropY: number; // dot centre at the won price
  onDone: () => void;
}

const HUB_Y = -64; // hub centre, relative to the grabbed dot centre (y = 0)

export default function Claw({ x, grabY, dropY, onDone }: ClawProps) {
  const ref = useRef<SVGGElement>(null);
  const [startY, setStartY] = useState<number | null>(null);

  // Start above the top edge of the screen, whatever the counters band height is.
  useLayoutEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    const top = svg ? svg.getBoundingClientRect().top : 300;
    setStartY(-(top + 140));
  }, []);

  const vars = {
    "--claw-start-y": `${startY ?? -2000}px`,
    "--claw-grab-y": `${grabY}px`,
    "--claw-drop-y": `${dropY}px`,
  } as React.CSSProperties;

  return (
    <g ref={ref} className="claw" style={vars} aria-hidden>
      {startY !== null && (
        <>
          {/* the seal ring appears where the dot is set down */}
          <circle className="claw-seal animate-claw-seal" cx={x} cy={dropY} r={28} fill="none" stroke="var(--win)" strokeWidth={3} />
          {/* the carried dot: red at the price paid, gold when set down */}
          <circle className="claw-dot animate-claw-dot" cx={x} cy={grabY} r={18} fill="var(--you)" />
          {/* the claw itself, drawn around y = 0 and moved by claw-travel */}
          <g className="animate-claw-travel" onAnimationEnd={(e) => e.target === e.currentTarget && onDone()}>
            <line x1={x} x2={x} y1={-4000} y2={HUB_Y - 20} stroke="var(--scan)" strokeWidth={4} />
            <circle className="claw-part" cx={x} cy={HUB_Y} r={20} fill="var(--ink)" stroke="var(--scan)" strokeWidth={4} />
            <path
              className="claw-prong animate-claw-prong-l"
              d={`M ${x - 12} ${HUB_Y + 16} L ${x - 30} ${HUB_Y + 52} L ${x - 14} ${HUB_Y + 74}`}
              fill="none"
              stroke="var(--scan)"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              className="claw-prong animate-claw-prong-r"
              d={`M ${x + 12} ${HUB_Y + 16} L ${x + 30} ${HUB_Y + 52} L ${x + 14} ${HUB_Y + 74}`}
              fill="none"
              stroke="var(--scan)"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </>
      )}
    </g>
  );
}

/** The claw at rest before it has work: parked at the top of the ladder, open, over where the next win is grabbed.
 *  Static (no animation), so it also shows under reduced motion. `y` = hub centre. */
export function ClawParked({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden opacity={0.9} pointerEvents="none">
      <line x1={x} x2={x} y1={0} y2={y - 20} stroke="var(--scan)" strokeWidth={4} />
      <circle cx={x} cy={y} r={20} fill="var(--ink)" stroke="var(--scan)" strokeWidth={4} />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={`M ${x + 12 * side} ${y + 16} L ${x + 30 * side} ${y + 52} L ${x + 14 * side} ${y + 74}`}
          fill="none"
          stroke="var(--scan)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          transform={`rotate(${28 * -side} ${x + 12 * side} ${y + 16})`}
        />
      ))}
    </g>
  );
}
