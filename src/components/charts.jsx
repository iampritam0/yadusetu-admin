// Small charts for the dashboard, in plain SVG/HTML (no library). Brand-neutral specs: thin bars
// with a rounded data end, a hairline baseline, values in text ink, hover tooltips.
import { useState } from 'react';

const fmtDay = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// Columns for a daily count (one series, so no legend: the card title names it).
export function ColumnChart({ data, height = 150, label = 'sign-ups' }) {
  const [hover, setHover] = useState(null);
  const width = 600;
  const pad = { top: 14, bottom: 22, left: 4, right: 4 };
  const max = Math.max(1, ...data.map(d => d.count));
  const band = (width - pad.left - pad.right) / data.length;
  const bar = Math.min(14, band - 2);
  const y = v => pad.top + (height - pad.top - pad.bottom) * (1 - v / max);
  const base = height - pad.bottom;
  const peak = data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0);
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label} per day, last ${data.length} days`} onMouseLeave={() => setHover(null)}>
        <line x1={pad.left} x2={width - pad.right} y1={base} y2={base} className="chart-axis" />
        {data.map((d, i) => {
          const x = pad.left + i * band + (band - bar) / 2;
          const top = y(d.count);
          const h = Math.max(0, base - top);
          const r = Math.min(4, h / 2, bar / 2);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)}>
              <rect x={pad.left + i * band} y={pad.top} width={band} height={base - pad.top} fill="transparent" />
              {h > 0 ? (
                <path
                  className={`chart-bar ${hover === i ? 'on' : ''}`}
                  d={`M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bar - r} Q${x + bar},${top} ${x + bar},${top + r} V${base} Z`}
                />
              ) : null}
            </g>
          );
        })}
        {data[peak]?.count ? (
          <text x={pad.left + peak * band + band / 2} y={y(data[peak].count) - 4} className="chart-label" textAnchor="middle">
            {data[peak].count}
          </text>
        ) : null}
        <text x={pad.left} y={height - 6} className="chart-tick">
          {fmtDay(data[0].day)}
        </text>
        <text x={width - pad.right} y={height - 6} className="chart-tick" textAnchor="end">
          {fmtDay(data[data.length - 1].day)}
        </text>
      </svg>
      {hover !== null ? (
        <div className="chart-tip" style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
          <b>{data[hover].count}</b> {label}
          <span>{fmtDay(data[hover].day)}</span>
        </div>
      ) : null}
    </div>
  );
}

// Horizontal bars with the value written at the end (one series).
export function BarList({ rows, empty = 'Nothing yet.' }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  if (!rows.length) return <p className="muted small">{empty}</p>;
  return (
    <ul className="barlist">
      {rows.map(r => (
        <li key={r.label} title={`${r.label}: ${r.value.toLocaleString('en-IN')}`}>
          <span className="barlist-label">{r.label}</span>
          <span className="barlist-track">
            <span className="barlist-fill" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </span>
          <span className="barlist-value">{r.value.toLocaleString('en-IN')}</span>
        </li>
      ))}
    </ul>
  );
}

// Two shares of one whole, with a legend that also carries the numbers.
export function SplitBar({ parts }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={parts.map(p => `${p.label} ${p.value}`).join(', ')}>
        {total
          ? parts.map(p => (p.value ? <span key={p.label} className={`split-${p.tone}`} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${p.value}`} /> : null))
          : <span className="split-none" style={{ width: '100%' }} />}
      </div>
      <div className="split-legend">
        {parts.map(p => (
          <span key={p.label}>
            <i className={`split-${p.tone}`} />
            {p.label} <b>{p.value.toLocaleString('en-IN')}</b>
            {total ? <em>{Math.round((p.value / total) * 100)}%</em> : null}
          </span>
        ))}
      </div>
    </div>
  );
}
