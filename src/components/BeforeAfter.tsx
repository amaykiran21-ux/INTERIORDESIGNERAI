"use client";

import { useState, type ReactNode } from "react";

interface Props {
  before: string;
  after: string;
  width: number;
  height: number;
  /** Where the divider starts, from 0 (all after) to 100 (all before). */
  start?: number;
  /** Markers drawn on the "after" picture, as percentages. */
  points?: { label: ReactNode; x: number; y: number }[];
}

export function BeforeAfter({ before, after, width, height, start = 50, points = [] }: Props) {
  const [at, setAt] = useState(start);
  return (
    <div className="compare" style={{ aspectRatio: `${width} / ${height}` }}>
      <img src={after} alt="The room after the redesign" width={width} height={height} />
      <img src={before} alt="The room before the redesign" width={width} height={height} style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
      {points.map((p, i) => (
        <span key={i} className="point" aria-hidden="true" style={{ left: `${p.x}%`, top: `${p.y}%`, visibility: p.x > at + 1.5 ? "visible" : "hidden" }}>
          {p.label}
        </span>
      ))}
      <span className="divider" aria-hidden="true" style={{ left: `${at}%` }} />
      <span className="tag tag-before" aria-hidden="true" style={{ opacity: at > 14 ? 1 : 0 }}>Before</span>
      <span className="tag tag-after" aria-hidden="true" style={{ opacity: at < 86 ? 1 : 0 }}>After</span>
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-label="Compare before and after"
        aria-valuetext={`${at}% before, ${100 - at}% after`}
      />
    </div>
  );
}
