// SIMUGO · Shared UI primitives
// Exports to window so other Babel scripts can use them.

const { useState, useEffect, useRef, useMemo } = React;

/* ───────── Logo (S monogram inside a notched shield mark) ───────── */
function SimugoLogo({ size = 32, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-label="SIMUGO">
      <path d="M16 2 L28 7 V18 C28 24 22 28 16 30 C10 28 4 24 4 18 V7 Z"
            stroke={color} strokeWidth="1.6" fill="none"/>
      {/* notch on the right side suggesting a "red line" cut */}
      <path d="M28 13 L24 13 L26 16 L24 19 L28 19" stroke={color} strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
      {/* S monogram */}
      <path d="M20 11.5 C20 10 18.5 9.2 16.5 9.2 C14.2 9.2 12.8 10.4 12.8 12 C12.8 13.6 14 14.2 16 14.6 C18 15 19.4 15.8 19.4 17.6 C19.4 19.4 17.8 20.4 15.8 20.4 C13.6 20.4 12 19.4 12 17.6"
            stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

function SimugoWordmark({ subtitle = "医代合规通", color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <SimugoLogo size={28} color={color || "var(--green-900)"} />
      <div style={{ lineHeight: 1.1 }}>
        <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "0.18em", color: color || "var(--green-900)" }}>
          SIMUGO
        </div>
        <div style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 2, letterSpacing: "0.04em" }}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}

/* ───────── Pill / Badge variants ───────── */
const STATUS_VARIANT = {
  "已合格": "green", "已完成": "green", "无需整改": "green", "已关闭": "green", "低风险": "green",
  "进行中": "info", "已分配": "info", "整改中": "info",
  "待整改": "amber", "待跟进": "amber", "待分配": "amber", "未开始": "amber", "中风险": "amber", "可预览": "amber", "待复测": "amber",
  "高风险": "redline", "未通过": "redline", "需整改": "redline",
};
function StatusPill({ label, variant }) {
  const v = variant || STATUS_VARIANT[label] || "ink";
  return <span className={`pill pill-${v}`}><span className="pill-dot" style={{background:"currentColor"}}/>{label}</span>;
}

const RISK_LABEL = { low: "低风险", medium: "中风险", high: "高风险" };
function RiskPill({ risk }) {
  const v = risk === "high" ? "redline" : risk === "medium" ? "amber" : "green";
  return <span className={`pill pill-${v}`}>{RISK_LABEL[risk]}</span>;
}

const CATEGORY_COLOR = { "知识考核": "var(--green-700)", "合规红线": "var(--redline-600)", "学术推广": "var(--ink-700)" };
function CategoryTag({ category }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      fontSize: 11, fontWeight: 600, letterSpacing: "0.04em",
      color: CATEGORY_COLOR[category],
    }}>
      <span style={{width: 6, height: 6, background: CATEGORY_COLOR[category], borderRadius: 1}}/>
      {category}
    </span>
  );
}

/* ───────── Progress bar ───────── */
function ProgressBar({ value, height = 6, tone }) {
  const t = tone || (value >= 85 ? "ok" : value >= 70 ? "warn" : "danger");
  const cls = t === "ok" ? "" : t === "warn" ? "warn" : "danger";
  return (
    <div className="bar-track" style={{ height }}>
      <div className={`bar-fill ${cls}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/* ───────── KPI card ───────── */
function KpiCard({ label, value, suffix, helper, accent, trend, kicker }) {
  return (
    <div className="card" style={{ padding: 18, position: "relative", overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div className="eyebrow" style={{ fontSize: 10 }}>{label}</div>
        {kicker && <span className="kicker mono" style={{fontSize: 10}}>{kicker}</span>}
      </div>
      <div style={{ marginTop: 14, display: "flex", alignItems: "baseline", gap: 6 }}>
        <div className="tnum" style={{ fontSize: 36, fontWeight: 600, lineHeight: 1, color: accent || "var(--ink-900)", letterSpacing: "-0.02em" }}>
          {value}
        </div>
        {suffix && <div style={{ fontSize: 14, color: "var(--ink-500)", fontWeight: 500 }}>{suffix}</div>}
      </div>
      {helper && <div style={{ marginTop: 10, fontSize: 12, color: "var(--ink-500)" }}>{helper}</div>}
      {trend && (
        <div style={{ position: "absolute", right: 14, bottom: 14, opacity: 0.9 }}>
          <Sparkline data={trend} width={72} height={24} color={accent || "var(--green-700)"} />
        </div>
      )}
    </div>
  );
}

/* ───────── Sparkline ───────── */
function Sparkline({ data, width = 80, height = 24, color = "var(--green-700)", fill = false }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const stepX = width / (data.length - 1 || 1);
  const points = data.map((v, i) => [i * stepX, height - ((v - min) / range) * (height - 2) - 1]);
  const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const dArea = `${d} L ${width} ${height} L 0 ${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {fill && <path d={dArea} fill={color} opacity="0.12"/>}
      <path d={d} stroke={color} strokeWidth="1.5" fill="none" strokeLinejoin="round" strokeLinecap="round"/>
      <circle cx={points[points.length-1][0]} cy={points[points.length-1][1]} r="2" fill={color}/>
    </svg>
  );
}

/* ───────── Bar chart (monochrome, paired) ───────── */
function BarPair({ data, height = 220, primaryLabel = "完成率", secondaryLabel = "通过率" }) {
  const max = 100;
  const groupW = 100 / data.length;
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", gap: 16, fontSize: 11, color: "var(--ink-500)", marginBottom: 12 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, background: "var(--green-700)", borderRadius: 1 }}/>{primaryLabel}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, background: "var(--ink-300)", borderRadius: 1 }}/>{secondaryLabel}</span>
      </div>
      <div style={{ position: "relative", height, paddingLeft: 28, paddingRight: 4, paddingBottom: 26 }}>
        {/* Y gridlines */}
        {[0, 25, 50, 75, 100].map((v) => (
          <div key={v} style={{
            position: "absolute", left: 28, right: 4, bottom: 26 + ((height - 26) * v / 100),
            borderTop: v === 0 ? "1px solid var(--ink-200)" : "1px dashed var(--ink-150)",
            fontSize: 10, color: "var(--ink-400)",
          }}>
            <span style={{ position: "absolute", left: -28, top: -7, width: 24, textAlign: "right" }}>{v}</span>
          </div>
        ))}
        {/* Bars */}
        <div style={{ position: "absolute", inset: "0 4px 26px 28px", display: "flex" }}>
          {data.map((d, i) => {
            const ph = (d.completion / max) * 100;
            const sh = (d.passRate / max) * 100;
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
                <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 4, width: "100%", justifyContent: "center" }}>
                  <div title={`完成率 ${d.completion}%`} style={{ width: "20%", height: `${ph}%`, background: "var(--green-700)", borderRadius: "2px 2px 0 0", minHeight: 2 }}/>
                  <div title={`通过率 ${d.passRate}%`} style={{ width: "20%", height: `${sh}%`, background: "var(--ink-300)", borderRadius: "2px 2px 0 0", minHeight: 2 }}/>
                </div>
              </div>
            );
          })}
        </div>
        {/* X labels */}
        <div style={{ position: "absolute", left: 28, right: 4, bottom: 0, height: 22, display: "flex" }}>
          {data.map((d, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center", fontSize: 12, color: "var(--ink-700)", fontWeight: 500 }}>{d.name}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────── Risk heatmap (region × productLine) ───────── */
function RiskHeatmap({ reps }) {
  const regions = [...new Set(reps.map(r => r.region))].sort();
  const products = [...new Set(reps.map(r => r.productLine))].sort();
  function cellRisk(region, product) {
    const cell = reps.filter(r => r.region === region && r.productLine === product);
    if (cell.length === 0) return null;
    const high = cell.filter(r => r.riskLevel === "high").length;
    const med  = cell.filter(r => r.riskLevel === "medium").length;
    const score = (high * 2 + med) / cell.length;
    return { count: cell.length, high, med, score };
  }
  function bg(score) {
    if (score == null) return "var(--ink-75)";
    if (score >= 1.5) return "var(--redline-600)";
    if (score >= 1.0) return "var(--redline-200)";
    if (score >= 0.5) return "var(--amber-100)";
    return "var(--green-100)";
  }
  function fg(score) {
    if (score == null) return "var(--ink-300)";
    return score >= 1.5 ? "#fff" : "var(--ink-900)";
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: `120px repeat(${products.length}, 1fr)`, gap: 4 }}>
      <div/>
      {products.map(p => <div key={p} style={{ fontSize: 11, color: "var(--ink-500)", textAlign: "center", paddingBottom: 4, fontWeight: 600 }}>{p}</div>)}
      {regions.map(r => (
        <React.Fragment key={r}>
          <div style={{ fontSize: 12, color: "var(--ink-700)", display: "flex", alignItems: "center", fontWeight: 500 }}>{r}</div>
          {products.map(p => {
            const c = cellRisk(r, p);
            return (
              <div key={p} style={{
                background: bg(c?.score), color: fg(c?.score),
                borderRadius: 3, padding: "10px 6px", textAlign: "center",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 44,
              }}>
                {c ? (
                  <>
                    <div className="tnum" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1 }}>{c.count}</div>
                    {(c.high + c.med) > 0 && (
                      <div className="mono" style={{ fontSize: 10, opacity: 0.85, marginTop: 2 }}>
                        H{c.high} · M{c.med}
                      </div>
                    )}
                  </>
                ) : <span style={{ fontSize: 11 }}>—</span>}
              </div>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ───────── Donut chart ───────── */
function Donut({ data, size = 160, thickness = 22 }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--ink-100)" strokeWidth={thickness}/>
      {data.map((d, i) => {
        const len = (d.value / total) * c;
        const off = c - acc;
        acc += len;
        return (
          <circle key={i}
            cx={size/2} cy={size/2} r={r} fill="none"
            stroke={d.color} strokeWidth={thickness}
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={off}
            transform={`rotate(-90 ${size/2} ${size/2})`}/>
        );
      })}
      <text x={size/2} y={size/2 - 4} textAnchor="middle" style={{ fontSize: 22, fontWeight: 600, fill: "var(--ink-900)" }} className="tnum">{total}</text>
      <text x={size/2} y={size/2 + 14} textAnchor="middle" style={{ fontSize: 10, fill: "var(--ink-500)", letterSpacing: "0.1em" }}>SCENARIOS</text>
    </svg>
  );
}

/* ───────── Radar chart for 3-dimension scoring ───────── */
function Radar({ values, labels, size = 200, max = 100 }) {
  const cx = size/2, cy = size/2, r = size/2 - 24;
  const n = values.length;
  function point(i, val) {
    const a = -Math.PI/2 + (i / n) * 2 * Math.PI;
    const dist = (val / max) * r;
    return [cx + Math.cos(a) * dist, cy + Math.sin(a) * dist];
  }
  const polyValue = values.map((v, i) => point(i, v).join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {[0.25, 0.5, 0.75, 1].map((s, i) => {
        const pts = Array.from({length: n}, (_, j) => point(j, max*s).join(",")).join(" ");
        return <polygon key={i} points={pts} fill="none" stroke="var(--ink-150)" strokeWidth="1"/>;
      })}
      {Array.from({length: n}).map((_, i) => {
        const [x, y] = point(i, max);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--ink-150)" strokeWidth="1"/>;
      })}
      <polygon points={polyValue} fill="var(--green-500)" fillOpacity="0.2" stroke="var(--green-700)" strokeWidth="1.5"/>
      {values.map((v, i) => {
        const [x, y] = point(i, v);
        return <circle key={i} cx={x} cy={y} r="3" fill="var(--green-700)"/>;
      })}
      {labels.map((label, i) => {
        const [x, y] = point(i, max + 14);
        return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 11, fill: "var(--ink-700)", fontWeight: 500 }}>{label}</text>;
      })}
      {values.map((v, i) => {
        const [x, y] = point(i, v);
        const [lx, ly] = point(i, max + 26);
        return <text key={`v${i}`} x={lx} y={ly + 14} textAnchor="middle" style={{ fontSize: 10, fill: "var(--ink-500)" }} className="tnum mono">{v}</text>;
      })}
    </svg>
  );
}

/* ───────── Section header with kicker / action ───────── */
function SectionHeader({ kicker, title, action, description }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, gap: 16 }}>
      <div>
        {kicker && <div className="eyebrow" style={{ marginBottom: 6 }}>{kicker}</div>}
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: "var(--ink-900)", letterSpacing: "-0.01em" }}>{title}</h2>
        {description && <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--ink-500)", maxWidth: 640 }}>{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ───────── Page intro (different from other panels) ───────── */
function PageIntro({ kicker, title, description, meta }) {
  return (
    <div style={{ borderBottom: "1px solid var(--ink-150)", paddingBottom: 20, marginBottom: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>{kicker}</div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600, color: "var(--ink-900)", letterSpacing: "-0.02em" }}>
            {title}
          </h1>
          {description && (
            <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--ink-500)", maxWidth: 720, lineHeight: 1.6 }}>
              {description}
            </p>
          )}
        </div>
        {meta && <div style={{ flexShrink: 0 }}>{meta}</div>}
      </div>
    </div>
  );
}

/* ───────── Red-line evidence block (signature component) ───────── */
function RedLineBlock({ event, evidenceId, timestamp }) {
  return (
    <div className="redline-block">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="rl-stamp">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor"><path d="M5.5 0 L11 9.5 L0 9.5 Z"/></svg>
            红线触发
          </span>
          <span className="rl-citation">{event.clause}</span>
          <span style={{ color: "var(--redline-700)", fontSize: 11, fontWeight: 600 }}>· 严重度 {event.severity}</span>
          {event.deduction != null && (
            <span className="mono" style={{ color: "var(--redline-700)", fontSize: 11 }}>−{event.deduction}分</span>
          )}
        </div>
        {timestamp && <span className="mono" style={{ fontSize: 11, color: "var(--redline-700)" }}>{timestamp}</span>}
      </div>
      {event.quote && (
        <blockquote style={{
          margin: "0 0 10px", padding: "10px 12px",
          background: "rgba(255,255,255,0.7)",
          borderLeft: "2px solid var(--redline-600)",
          fontSize: 14, color: "var(--ink-900)", lineHeight: 1.5,
          fontFamily: "var(--font-serif)",
        }}>
          「{event.quote}」
        </blockquote>
      )}
      <div style={{ fontSize: 13, color: "var(--redline-900)", display: "flex", gap: 8, alignItems: "flex-start" }}>
        <span style={{ fontWeight: 600 }}>判定：</span>
        <span>{event.note}</span>
      </div>
      {evidenceId && (
        <div style={{ marginTop: 8, fontSize: 11 }}>
          <span className="mono" style={{ color: "var(--redline-700)" }}>EVIDENCE · {evidenceId}</span>
        </div>
      )}
    </div>
  );
}

/* ───────── Modal shell ───────── */
function Modal({ open, onClose, children, width = 720 }) {
  useEffect(() => {
    if (!open) return;
    function onKey(e) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(6, 26, 18, 0.45)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24, zIndex: 50,
      animation: "pageFade 200ms ease",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "var(--surface)", borderRadius: 12, width: "100%", maxWidth: width,
        boxShadow: "var(--shadow-pop)", overflow: "hidden", maxHeight: "92vh", display: "flex", flexDirection: "column",
      }}>
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ kicker, title, onClose, accent }) {
  return (
    <div style={{
      padding: "20px 24px", borderBottom: "1px solid var(--ink-150)",
      display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16,
      background: accent || "var(--surface)",
    }}>
      <div>
        {kicker && <div className="eyebrow" style={{ marginBottom: 4 }}>{kicker}</div>}
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</h3>
      </div>
      <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: "0 8px", height: 28 }}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 3 L11 11 M11 3 L3 11"/></svg>
      </button>
    </div>
  );
}

/* ───────── Demo spotlight bubble ───────── */
function SpotlightBubble({ step, title, body, position = "tl", style }) {
  return (
    <div className={`spot-bubble pos-${position}`} style={style}>
      <div className="step">STEP · {step}</div>
      <div style={{ fontWeight: 600, marginTop: 4 }}>{title}</div>
      <div style={{ marginTop: 4, opacity: 0.85 }}>{body}</div>
    </div>
  );
}

/* ───────── Empty state ───────── */
function Empty({ title, body }) {
  return (
    <div style={{
      padding: "48px 24px", textAlign: "center", color: "var(--ink-500)",
      border: "1px dashed var(--ink-200)", borderRadius: 8,
    }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-700)" }}>{title}</div>
      {body && <div style={{ marginTop: 6, fontSize: 13 }}>{body}</div>}
    </div>
  );
}

Object.assign(window, {
  SimugoLogo, SimugoWordmark,
  StatusPill, RiskPill, CategoryTag,
  ProgressBar, KpiCard, Sparkline, BarPair, RiskHeatmap, Donut, Radar,
  SectionHeader, PageIntro,
  RedLineBlock,
  Modal, ModalHeader,
  SpotlightBubble, Empty,
  STATUS_VARIANT, RISK_LABEL, CATEGORY_COLOR,
});
