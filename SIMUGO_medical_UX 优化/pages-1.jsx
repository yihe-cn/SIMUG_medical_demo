// SIMUGO · Page implementations
// Requires: window.SIMUGO_DATA + ui.jsx primitives

const { useState: pUseState, useMemo: pUseMemo, useEffect: pUseEffect, useRef: pUseRef } = React;

const fmtPct = v => `${Math.round(v)}%`;
const avg = arr => arr.length ? arr.reduce((s,v)=>s+v,0)/arr.length : 0;

/* ============================================================
   DASHBOARD
   ============================================================ */
function DashboardPage({ onNav, onOpenAudit, onOpenScoring, demoStep }) {
  const { representatives, scenarios, complianceRecords } = window.SIMUGO_DATA;

  const m = pUseMemo(() => {
    const assessed = representatives.filter(r => r.status !== "未开始");
    const covered  = representatives.filter(r => r.completionRate > 0).length;
    const passed   = assessed.filter(r => r.latestScore >= 80).length;
    const redLine  = complianceRecords.reduce((s, r) => s + r.redLineEvents.length, 0);
    const pending  = representatives.filter(r => r.status === "待整改" || r.status === "未开始").length;
    return {
      coverage: covered / representatives.length * 100,
      passRate: assessed.length ? passed / assessed.length * 100 : 0,
      redLineEvents: redLine,
      pendingFollowUp: pending,
      avgScore: avg(assessed.map(r => r.latestScore)),
      avgCompletion: avg(representatives.map(r => r.completionRate)),
    };
  }, []);

  const productProgress = pUseMemo(() => {
    const lines = [...new Set(representatives.map(r => r.productLine))];
    return lines.map(line => {
      const reps = representatives.filter(r => r.productLine === line);
      const scored = reps.filter(r => r.latestScore > 0);
      return {
        name: line,
        completion: Math.round(avg(reps.map(r => r.completionRate))),
        passRate: Math.round(avg(scored.map(r => r.latestScore))),
      };
    });
  }, []);

  const scenarioMix = pUseMemo(() => {
    const cats = ["知识考核", "合规红线", "学术推广"];
    return cats.map(c => ({
      name: c,
      value: scenarios.filter(s => s.category === c).length,
      color: c === "知识考核" ? "var(--green-700)" : c === "合规红线" ? "var(--redline-600)" : "var(--ink-700)",
    }));
  }, []);

  const recentRedLine = pUseMemo(() => {
    return complianceRecords
      .flatMap(r => r.redLineEvents.map(ev => ({ ...ev, repId: r.representativeId, scenarioId: r.scenarioId, timestamp: r.timestamp, evidenceId: r.evidenceId })))
      .slice(0, 4);
  }, []);

  const repById = id => representatives.find(r => r.id === id);
  const scnName = id => scenarios.find(s => s.id === id)?.name || id;

  // 7-day red-line trend (synthetic)
  const trend7d = [3, 1, 2, 4, 2, 3, 5];

  return (
    <div className="page-fade">
      <PageIntro
        kicker="01 · OVERVIEW"
        title="赫力昂 · 培训负责人 · 今日态势"
        description="早上好。当前 5 名代表待整改、6 例红线触发未闭环、3 名新入职合规未启动。审计就绪度 87/100，飞检可应对，但「整改闭环签字」一项有 5 例待主管确认。GSP 第二十四条 5 月修订还有 6 名代表未覆盖。"
        meta={
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={onOpenScoring}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="6"/><path d="M7 4 V7 L9 9"/></svg>
              查看 AI 评分逻辑
            </button>
            <button className="btn btn-primary btn-sm" onClick={onOpenAudit} data-demo-id="demo-audit-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 1 H8 L11 4 V13 H3 Z M8 1 V4 H11"/></svg>
              生成审计包
            </button>
          </div>
        }
      />

      {/* KPI strip */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }} data-demo-id="demo-kpi">
        <KpiCard label="培训覆盖率" value={fmtPct(m.coverage).replace("%","")} suffix="%" helper={`已进入训练流程 ${representatives.filter(r=>r.completionRate>0).length} / ${representatives.length} 人`} kicker="WoW +4.2"/>
        <KpiCard label="考核通过率" value={fmtPct(m.passRate).replace("%","")} suffix="%" helper={`平均分 ${Math.round(m.avgScore)} · 通过线 80`} trend={[68,71,73,72,76,78,80]} kicker="WoW +1.8"/>
        <KpiCard label="红线触发" value={m.redLineEvents} suffix="次" helper="本周新增证据链" accent="var(--redline-600)" trend={trend7d} kicker="较上周 +2"/>
        <KpiCard label="待跟进代表" value={m.pendingFollowUp} suffix="人" helper="待整改 4 · 未启动 1" accent="var(--amber-700)" kicker="SLA 72h"/>
      </section>

      {/* Main grid: chart + scenarios + redline feed */}
      <section style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <SectionHeader
            kicker="产品线训练表现"
            title="完成率 vs. 平均通过分"
            action={<button className="btn btn-ghost btn-sm" onClick={() => onNav("reps","high")}>查看高风险代表 →</button>}
          />
          <BarPair data={productProgress} height={220}/>
          <div style={{ marginTop: 14, padding: "10px 12px", background: "var(--green-50)", borderRadius: 6, fontSize: 12, color: "var(--green-900)", display: "flex", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>洞察 ·</span>
            <span>Respira 完成率较低 (68%)，但通过分追平 GlucoZen，建议提升任务分配频率而非加重训练强度。</span>
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <SectionHeader
            kicker="12 个核心场景"
            title="按合规类别分布"
            action={<button className="btn btn-ghost btn-sm" onClick={() => onNav("tasks")}>查看场景 →</button>}
          />
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 24, alignItems: "center" }}>
            <Donut data={scenarioMix} size={140}/>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {scenarioMix.map(s => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 10, height: 10, background: s.color, borderRadius: 1 }}/>
                  <span style={{ flex: 1, fontSize: 13 }}>{s.name}</span>
                  <span className="tnum mono" style={{ fontSize: 12, color: "var(--ink-500)" }}>{s.value} / 12</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Heatmap + red-line feed */}
      <section style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, marginBottom: 24 }} data-demo-id="demo-heatmap">
        <div className="card" style={{ padding: 20 }}>
          <SectionHeader
            kicker="风险热力图"
            title="区域 × 产品线"
            description="单元格内为代表数；H/M 表示其中高风险/中风险人数。"
          />
          <RiskHeatmap reps={representatives}/>
          <div style={{ display: "flex", gap: 14, marginTop: 14, fontSize: 11, color: "var(--ink-500)" }}>
            {[
              { c: "var(--green-100)", l: "无风险" },
              { c: "var(--amber-100)", l: "中风险占比" },
              { c: "var(--redline-200)", l: "高风险存在" },
              { c: "var(--redline-600)", l: "高风险密集" },
            ].map(x => (
              <span key={x.l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 12, height: 12, background: x.c, borderRadius: 2 }}/>{x.l}
              </span>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column" }}>
          <SectionHeader
            kicker="REAL-TIME · 红线信号"
            title="近期触发记录"
            action={<span className="mono" style={{ fontSize: 11, color: "var(--redline-700)" }}>● LIVE</span>}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
            {recentRedLine.map((ev, i) => {
              const rep = repById(ev.repId);
              return (
                <div key={i} style={{
                  display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 12,
                  padding: "10px 12px", background: "var(--redline-50)",
                  borderLeft: "3px solid var(--redline-600)", borderRadius: 4,
                }}>
                  <span className="mono" style={{ fontSize: 10, color: "var(--redline-700)", whiteSpace: "nowrap" }}>{ev.timestamp.slice(11)}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--redline-900)" }}>
                      {rep?.name} · {scnName(ev.scenarioId)}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--redline-700)", marginTop: 2 }}>{ev.note}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 10, color: "var(--redline-700)", alignSelf: "center" }}>{ev.clause}</span>
                </div>
              );
            })}
          </div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 12, width: "100%" }} onClick={() => onNav("profile", "rep-005")}>
            查看完整证据链 →
          </button>
        </div>
      </section>

      {/* HR Action Queue · 今日待办 */}
      <section className="card" style={{ padding: 20, marginBottom: 24 }}>
        <SectionHeader
          kicker="HR · 今日行动清单"
          title="5 件事 · 按 SLA 排序"
          description="基于红线触发、整改 SLA、入职合规进度自动生成。点击任一项进入对应档案。"
          action={<span className="mono" style={{ fontSize: 11, color: "var(--ink-500)" }}>更新于 09:42 · 自动刷新</span>}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { sla: "12h", lvl: "urgent",  who: "何泽楷 · 华南二区",  what: "红线 2 次 · 整改逾期 12 小时未确认",  cta: "致电主管刘蔚",  target: "rep-005" },
            { sla: "24h", lvl: "urgent",  who: "沈若宁 · 西南一区",  what: "商业贿赂边界整改训练待复测",          cta: "下发复测任务",  target: "rep-008" },
            { sla: "48h", lvl: "warn",    who: "邱婉清 · 西北一区",  what: "新入职 14 天 · 培训未启动",            cta: "启动入职合规流程", target: "rep-012" },
            { sla: "72h", lvl: "warn",    who: "梁睿 · 华南一区",    what: "疗效绝对化表述 · 待主管签字",          cta: "推送整改单",    target: "rep-015" },
            { sla: "本周", lvl: "info",    who: "全员 · 24 人",       what: "GSP 第二十四条 5 月版更新 · 已覆盖 18/24", cta: "查看未覆盖名单", target: null },
          ].map((t, i) => {
            const lvlColor = t.lvl === "urgent" ? "var(--redline-600)" : t.lvl === "warn" ? "var(--amber-700)" : "var(--ink-600)";
            const lvlBg    = t.lvl === "urgent" ? "var(--redline-50)"  : t.lvl === "warn" ? "var(--amber-50)"  : "var(--ink-50)";
            return (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "60px 1fr auto auto", gap: 16, alignItems: "center",
                padding: "12px 14px", background: lvlBg, borderLeft: `3px solid ${lvlColor}`, borderRadius: 4,
              }}>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: lvlColor }}>SLA · {t.sla}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-900)" }}>{t.who}</div>
                  <div style={{ fontSize: 12, color: "var(--ink-600)", marginTop: 2 }}>{t.what}</div>
                </div>
                <span className="mono" style={{ fontSize: 10, color: "var(--ink-500)" }}>#{String(i+1).padStart(3,"0")}</span>
                <button className="btn btn-secondary btn-sm"
                  onClick={() => t.target ? onNav("profile", t.target) : onNav("reps")}>
                  {t.cta} →
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* HR-tier triple: 主管责任 / 审计就绪度 / 法规追踪 */}
      <section style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr 1fr", gap: 16 }}>
        {/* 主管责任分布 */}
        <div className="card" style={{ padding: 20 }}>
          <SectionHeader kicker="MANAGER · 主管责任视图" title="主管下辖代表合规情况"/>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { mgr: "刘蔚", reg: "华南",  total: 4, high: 2, score: 71, trend: "down" },
              { mgr: "周敏", reg: "华东一区", total: 3, high: 0, score: 87, trend: "flat" },
              { mgr: "孙悦", reg: "华北",  total: 4, high: 1, score: 80, trend: "down" },
              { mgr: "唐立", reg: "西南",  total: 4, high: 1, score: 81, trend: "up" },
              { mgr: "钱佳", reg: "华中",  total: 4, high: 0, score: 86, trend: "up" },
              { mgr: "冯越", reg: "西北",  total: 3, high: 1, score: 76, trend: "down" },
            ].map(m => (
              <div key={m.mgr} style={{
                display: "grid", gridTemplateColumns: "auto 1fr auto auto", gap: 12, alignItems: "center",
                padding: "8px 10px", borderRadius: 4,
                background: m.high >= 2 ? "var(--redline-50)" : "transparent",
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: "50%", background: "var(--green-100)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 700, color: "var(--green-900)",
                }}>{m.mgr[0]}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{m.mgr} · {m.reg}</div>
                  <div style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 1 }}>
                    下辖 {m.total} 人 · 高风险 <b style={{ color: m.high > 0 ? "var(--redline-600)" : "var(--ink-700)" }}>{m.high}</b>
                  </div>
                </div>
                <span className="tnum" style={{ fontSize: 14, fontWeight: 600,
                  color: m.score >= 85 ? "var(--green-700)" : m.score >= 75 ? "var(--amber-700)" : "var(--redline-600)" }}>
                  {m.score}
                </span>
                <span style={{ fontSize: 13, color: m.trend === "up" ? "var(--green-700)" : m.trend === "down" ? "var(--redline-600)" : "var(--ink-400)" }}>
                  {m.trend === "up" ? "▲" : m.trend === "down" ? "▼" : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 审计就绪度 */}
        <div className="card" style={{ padding: 20, position: "relative", overflow: "hidden" }}>
          <SectionHeader kicker="AUDIT · 审计就绪度" title="今天若飞检 · 能否交付？"/>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
            <span className="tnum" style={{ fontSize: 48, fontWeight: 700, color: "var(--green-700)", letterSpacing: "-0.02em" }}>87</span>
            <span style={{ fontSize: 18, color: "var(--ink-500)" }}>/ 100</span>
            <span className="mono" style={{ marginLeft: "auto", fontSize: 11, padding: "3px 8px", background: "var(--green-100)", color: "var(--green-900)", borderRadius: 3, fontWeight: 600 }}>READY</span>
          </div>
          <div style={{ height: 6, background: "var(--ink-100)", borderRadius: 3, overflow: "hidden", marginBottom: 14 }}>
            <div style={{ width: "87%", height: "100%", background: "linear-gradient(90deg, var(--green-700), var(--green-500))" }}/>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
            {[
              { l: "证据链完整性",     v: 96, ok: true },
              { l: "整改闭环签字",     v: 78, ok: false, note: "5 例待主管确认" },
              { l: "知识快照版本一致", v: 100, ok: true },
              { l: "法规映射覆盖",     v: 92, ok: true },
              { l: "保留期符合 GSP",   v: 100, ok: true },
            ].map(x => (
              <div key={x.l} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 10, alignItems: "center" }}>
                <span style={{
                  width: 14, height: 14, borderRadius: 2, display: "inline-flex", alignItems: "center", justifyContent: "center",
                  background: x.ok ? "var(--green-100)" : "var(--amber-100)",
                  color: x.ok ? "var(--green-700)" : "var(--amber-700)", fontSize: 10, fontWeight: 700,
                }}>{x.ok ? "✓" : "!"}</span>
                <div>
                  <div style={{ color: "var(--ink-800)" }}>{x.l}</div>
                  {x.note && <div style={{ fontSize: 10, color: "var(--amber-700)", marginTop: 1 }}>{x.note}</div>}
                </div>
                <span className="tnum mono" style={{ color: "var(--ink-500)", fontSize: 11 }}>{x.v}%</span>
              </div>
            ))}
          </div>
          <button className="btn btn-secondary btn-sm" style={{ width: "100%", marginTop: 14 }} onClick={onOpenAudit}>
            预览审计包目录 →
          </button>
        </div>

        {/* 法规更新追踪 */}
        <div className="card" style={{ padding: 20 }}>
          <SectionHeader kicker="REGULATORY · 法规追踪" title="新规覆盖进度"/>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { reg: "GSP 第二十四条", ver: "2026.05 修订", impact: "高", covered: 18, total: 24, days: 3 },
              { reg: "学术推广行为规范", ver: "2026.04 印发", impact: "中", covered: 22, total: 24, days: 18 },
              { reg: "患者隐私边界（卫健委）", ver: "2026.03 实施", impact: "高", covered: 24, total: 24, days: 41 },
            ].map((r, i) => {
              const pct = (r.covered / r.total) * 100;
              const fullCov = r.covered === r.total;
              return (
                <div key={i} style={{
                  padding: 12, border: "1px solid var(--ink-150)", borderRadius: 6,
                  background: fullCov ? "transparent" : "var(--amber-50)",
                  borderColor: fullCov ? "var(--ink-150)" : "var(--amber-200)",
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{r.reg}</div>
                      <div className="mono" style={{ fontSize: 10, color: "var(--ink-500)", marginTop: 2 }}>
                        {r.ver} · 印发 {r.days} 天前
                      </div>
                    </div>
                    <span className="mono" style={{
                      fontSize: 10, padding: "2px 6px", borderRadius: 3, fontWeight: 600,
                      background: r.impact === "高" ? "var(--redline-100)" : "var(--ink-100)",
                      color:      r.impact === "高" ? "var(--redline-700)" : "var(--ink-700)",
                    }}>影响 · {r.impact}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                    <div style={{ flex: 1, height: 4, background: "var(--ink-100)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: fullCov ? "var(--green-700)" : "var(--amber-600)" }}/>
                    </div>
                    <span className="tnum mono" style={{ fontSize: 11, color: "var(--ink-700)", fontWeight: 600 }}>
                      {r.covered}/{r.total}
                    </span>
                  </div>
                  {!fullCov && (
                    <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, padding: "4px 0", fontSize: 11 }}
                      onClick={() => onNav("reps")}>
                      查看 {r.total - r.covered} 名未覆盖代表 →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============================================================
   TASKS  (训练任务)
   ============================================================ */
function TasksPage({ onAssign }) {
  const { scenarios } = window.SIMUGO_DATA;
  const [filter, setFilter] = pUseState("全部");
  const cats = ["全部", "知识考核", "合规红线", "学术推广"];
  const filtered = scenarios.filter(s => filter === "全部" || s.category === filter);

  const counts = {
    "知识考核": scenarios.filter(s => s.category === "知识考核").length,
    "合规红线": scenarios.filter(s => s.category === "合规红线").length,
    "学术推广": scenarios.filter(s => s.category === "学术推广").length,
  };

  return (
    <div className="page-fade">
      <PageIntro
        kicker="02 · TASKS"
        title="训练场景与分配"
        description="12 个核心训练场景按类别管理。每个场景对应明确的法规条款引用，由产品 + 合规团队共同维护。"
      />

      {/* Category strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { k: "知识考核", c: "var(--green-700)",   d: "产品说明书六维度", n: counts["知识考核"] },
          { k: "合规红线", c: "var(--redline-600)", d: "GSP 第十条 / 二十四条 不可逾越项",  n: counts["合规红线"] },
          { k: "学术推广", c: "var(--ink-700)",     d: "学术会后传递与异议处理", n: counts["学术推广"] },
        ].map(c => (
          <div key={c.k} className="card" style={{ padding: 16, borderTop: `3px solid ${c.c}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: c.c }}>{c.k}</div>
              <span className="tnum" style={{ fontSize: 24, fontWeight: 600 }}>{c.n}</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 4 }}>{c.d}</div>
          </div>
        ))}
      </div>

      {/* Filter + actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "inline-flex", background: "var(--surface)", border: "1px solid var(--ink-200)", borderRadius: 6, padding: 3 }}>
          {cats.map(c => (
            <button key={c} onClick={() => setFilter(c)} style={{
              background: filter === c ? "var(--ink-900)" : "transparent",
              color: filter === c ? "#fff" : "var(--ink-700)",
              border: 0, padding: "6px 14px", borderRadius: 4,
              fontSize: 13, fontWeight: 500, cursor: "pointer",
            }}>{c}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary btn-sm">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 4 H12 M3 7 H11 M4 10 H10"/></svg>
            筛选
          </button>
          <button className="btn btn-primary btn-sm" onClick={onAssign}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 7 L12 7 M8 3 L12 7 L8 11"/></svg>
            分配任务
          </button>
        </div>
      </div>

      {/* Scenario cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {filtered.map(s => {
          const isRedLine = s.category === "合规红线";
          return (
            <div key={s.id} className="card" style={{
              padding: 18, position: "relative",
              borderLeft: isRedLine ? "3px solid var(--redline-600)" : undefined,
              paddingLeft: isRedLine ? 17 : 18,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <CategoryTag category={s.category}/>
                <StatusPill label={s.assignmentStatus}/>
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: "12px 0 4px", color: "var(--ink-900)" }}>{s.name}</h3>
              <div style={{ fontSize: 12, color: "var(--ink-500)" }}>{s.riskFocus}</div>

              <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--ink-500)", marginBottom: 4 }}>
                    <span>完成率</span><span className="tnum" style={{ fontWeight: 600, color: "var(--ink-900)" }}>{s.completionRate}%</span>
                  </div>
                  <ProgressBar value={s.completionRate}/>
                </div>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--ink-500)", marginBottom: 4 }}>
                    <span>通过率</span><span className="tnum" style={{ fontWeight: 600, color: "var(--ink-900)" }}>{s.passRate}%</span>
                  </div>
                  <ProgressBar value={s.passRate}/>
                </div>
              </div>

              <div style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--ink-100)",
                fontSize: 11, color: "var(--ink-500)",
              }}>
                <span className="mono" style={{ color: isRedLine ? "var(--redline-700)" : "var(--ink-600)" }}>
                  ⓘ {s.regulation}
                </span>
                <span>{s.productLine}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   REPRESENTATIVES
   ============================================================ */
function RepsPage({ onOpenProfile, initialRisk }) {
  const { representatives } = window.SIMUGO_DATA;
  const [search, setSearch] = pUseState("");
  const [risk, setRisk] = pUseState(initialRisk || "all");
  const [productLine, setProductLine] = pUseState("all");
  pUseEffect(() => { if (initialRisk) setRisk(initialRisk); }, [initialRisk]);

  const productLines = ["all", ...new Set(representatives.map(r => r.productLine))];

  const filtered = representatives.filter(r => {
    const mr = risk === "all" || r.riskLevel === risk;
    const mp = productLine === "all" || r.productLine === productLine;
    const ms = !search || [r.name, r.region, r.productLine, r.manager].join(" ").toLowerCase().includes(search.toLowerCase());
    return mr && mp && ms;
  });

  return (
    <div className="page-fade">
      <PageIntro
        kicker="03 · REPRESENTATIVES"
        title="代表档案库"
        description="共 24 名医药代表。可按风险等级、产品线筛选，进入个人合规档案查看可审计的证据链。"
      />

      <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", width: 280 }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"
               style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ink-400)" }}>
            <circle cx="6" cy="6" r="4"/><path d="M9 9 L12 12"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索姓名 / 区域 / 产品线 / 主管"
            style={{
              width: "100%", padding: "8px 10px 8px 32px", border: "1px solid var(--ink-200)",
              borderRadius: 6, background: "var(--surface)", outline: "none", fontSize: 13,
            }}/>
        </div>

        <div style={{ display: "inline-flex", background: "var(--surface)", border: "1px solid var(--ink-200)", borderRadius: 6, padding: 3 }}>
          {[
            { k: "all",    l: "全部" },
            { k: "high",   l: "高风险" },
            { k: "medium", l: "中风险" },
            { k: "low",    l: "低风险" },
          ].map(r => (
            <button key={r.k} onClick={() => setRisk(r.k)} style={{
              background: risk === r.k ? "var(--ink-900)" : "transparent",
              color: risk === r.k ? "#fff" : "var(--ink-700)",
              border: 0, padding: "5px 12px", borderRadius: 4, fontSize: 12, fontWeight: 500, cursor: "pointer",
            }}>{r.l}</button>
          ))}
        </div>

        <select value={productLine} onChange={e => setProductLine(e.target.value)}
          style={{ padding: "7px 12px", border: "1px solid var(--ink-200)", borderRadius: 6, background: "var(--surface)", fontSize: 13 }}>
          {productLines.map(p => <option key={p} value={p}>{p === "all" ? "全部产品线" : p}</option>)}
        </select>

        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--ink-500)" }} className="tnum mono">
          {filtered.length} / {representatives.length} 名
        </span>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table style={{ width: "100%", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--ink-150)" }}>
              {["代表", "区域", "产品线", "训练进度", "通过分", "趋势", "状态", "风险", ""].map((h, i) => (
                <th key={i} style={{ textAlign: i >= 3 && i <= 5 ? "left" : "left",
                  padding: "10px 14px", fontSize: 11, fontWeight: 600, color: "var(--ink-500)",
                  textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--ink-100)" }} className="rep-row">
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ fontWeight: 600 }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: "var(--ink-500)" }}>主管 · {r.manager}</div>
                </td>
                <td style={{ padding: "12px 14px", color: "var(--ink-700)" }}>{r.region}</td>
                <td style={{ padding: "12px 14px", color: "var(--ink-700)" }}>{r.productLine}</td>
                <td style={{ padding: "12px 14px", width: 160 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ flex: 1 }}><ProgressBar value={r.completionRate}/></div>
                    <span className="tnum mono" style={{ fontSize: 11, width: 30, color: "var(--ink-700)" }}>{r.completionRate}%</span>
                  </div>
                </td>
                <td style={{ padding: "12px 14px" }} className="tnum">
                  {r.latestScore > 0 ? (
                    <span style={{
                      fontWeight: 600, fontSize: 14,
                      color: r.latestScore >= 80 ? "var(--green-700)" : r.latestScore >= 70 ? "var(--amber-700)" : "var(--redline-600)",
                    }}>{r.latestScore}</span>
                  ) : <span style={{ color: "var(--ink-400)" }}>—</span>}
                </td>
                <td style={{ padding: "12px 14px" }}>
                  {r.latestScore > 0
                    ? <Sparkline data={r.trend} width={64} height={20} color={r.riskLevel === "high" ? "var(--redline-600)" : r.riskLevel === "medium" ? "var(--amber-700)" : "var(--green-700)"}/>
                    : <span style={{ color: "var(--ink-400)" }}>—</span>}
                </td>
                <td style={{ padding: "12px 14px" }}><StatusPill label={r.status}/></td>
                <td style={{ padding: "12px 14px" }}><RiskPill risk={r.riskLevel}/></td>
                <td style={{ padding: "12px 14px", textAlign: "right" }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => onOpenProfile(r.id)}>
                    档案 <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 1 L7 5 L3 9"/></svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding: 48, textAlign: "center", color: "var(--ink-500)", fontSize: 13 }}>没有匹配的代表。</div>
        )}
      </div>

      <style>{`
        .rep-row:hover { background: var(--ink-50); }
      `}</style>
    </div>
  );
}

Object.assign(window, { DashboardPage, TasksPage, RepsPage });
