// SIMUGO · Profile + Knowledge + Audit pages

const { useState: p2State, useMemo: p2Memo } = React;

/* ============================================================
   PROFILE  (个人合规档案 — 核心页)
   ============================================================ */
function ProfilePage({ repId, onSelectRep, onOpenAudit, onOpenScoring, onOpenRectify }) {
  const { representatives, complianceRecords, scenarios } = window.SIMUGO_DATA;
  const rep = representatives.find(r => r.id === repId) || representatives[0];
  const records = complianceRecords.filter(r => r.representativeId === rep.id);
  const scnName = id => scenarios.find(s => s.id === id)?.name || id;
  const scnCat = id => scenarios.find(s => s.id === id)?.category || "";
  const totalRedLine = records.reduce((s, r) => s + r.redLineEvents.length, 0);
  const [openTranscript, setOpenTranscript] = p2State(null);

  return (
    <div className="page-fade">
      {/* Letterhead */}
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 24, alignItems: "flex-start",
                    padding: "24px 28px", background: "var(--paper)", border: "1px solid var(--ink-150)",
                    borderRadius: 12, marginBottom: 24 }}>
        {/* Avatar placeholder */}
        <div style={{
          width: 72, height: 72, borderRadius: 8, overflow: "hidden",
          background: "var(--surface-2)", border: "1px solid var(--ink-200)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 26, fontWeight: 600, color: "var(--ink-500)",
        }}>
          {rep.name.slice(-2)}
        </div>

        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>个人合规档案 · COMPLIANCE PROFILE</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em" }}>{rep.name}</h1>
            <RiskPill risk={rep.riskLevel}/>
            <StatusPill label={rep.status}/>
          </div>
          <div style={{ marginTop: 8, fontSize: 13, color: "var(--ink-600)", display: "flex", gap: 18, flexWrap: "wrap" }}>
            <span>{rep.region}</span>
            <span style={{ color: "var(--ink-300)" }}>|</span>
            <span>{rep.productLine}</span>
            <span style={{ color: "var(--ink-300)" }}>|</span>
            <span>主管 {rep.manager}</span>
            <span style={{ color: "var(--ink-300)" }}>|</span>
            <span className="mono" style={{ fontSize: 12 }}>EMP-{rep.id.toUpperCase()}</span>
            <span style={{ color: "var(--ink-300)" }}>|</span>
            <span className="mono" style={{ fontSize: 12 }}>最近考核 {rep.lastAssessmentAt}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
          <select value={rep.id} onChange={e => onSelectRep(e.target.value)}
            style={{ padding: "7px 10px", border: "1px solid var(--ink-200)", borderRadius: 6, background: "var(--surface)", fontSize: 12 }}>
            {representatives.map(r => <option key={r.id} value={r.id}>{r.name} · {r.productLine}</option>)}
          </select>
          <button className="btn btn-primary btn-sm" onClick={onOpenAudit}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 1 H8 L11 4 V13 H3 Z M8 1 V4 H11"/></svg>
            导出此档案
          </button>
        </div>
      </div>

      {/* Stat strip */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        <KpiCard label="训练完成率" value={rep.completionRate} suffix="%" helper="共 12 个核心场景"/>
        <KpiCard label="最近通过分" value={rep.latestScore || "—"}
          helper={rep.latestScore ? (rep.latestScore >= 80 ? "已达通过线" : `距通过线 ${80 - rep.latestScore} 分`) : "尚未考核"}
          accent={rep.latestScore >= 80 ? "var(--green-700)" : rep.latestScore >= 70 ? "var(--amber-700)" : "var(--redline-600)"}
        />
        <KpiCard label="红线触发" value={totalRedLine} suffix="次" helper={totalRedLine === 0 ? "无触发" : "需主管确认"} accent={totalRedLine ? "var(--redline-600)" : undefined}/>
        <KpiCard label="证据记录" value={records.length} suffix="条" helper="可审计 · 含时间戳"/>
      </section>

      {/* Body */}
      <section style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
        {/* Evidence chain */}
        <div className="card" style={{ padding: 22 }}>
          <SectionHeader
            kicker="EVIDENCE CHAIN · 证据链"
            title="培训与考核记录"
            description="按时间倒序排列。红线事件以独立卡片标记，每一条都可追溯到原始对话与 GSP 条款。"
            action={<button className="btn btn-ghost btn-sm" onClick={onOpenScoring}>评分逻辑解读 →</button>}
          />

          {records.length === 0 ? (
            <Empty title="暂无考核记录" body="可在演示中切换至高风险代表查看完整证据链。"/>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {records.map((rec, idx) => (
                <article key={rec.id} style={{
                  position: "relative",
                  paddingLeft: 28,
                }}>
                  {/* Timeline rail */}
                  <div style={{ position: "absolute", left: 6, top: 8, bottom: idx === records.length - 1 ? 8 : -18, width: 2, background: "var(--ink-150)" }}/>
                  <div style={{
                    position: "absolute", left: 0, top: 4, width: 14, height: 14, borderRadius: 7,
                    background: rec.redLineEvents.length > 0 ? "var(--redline-600)" : "var(--green-700)",
                    border: "3px solid var(--surface)", boxShadow: "0 0 0 1px var(--ink-200)",
                  }}/>

                  {/* Header */}
                  <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <CategoryTag category={scnCat(rec.scenarioId)}/>
                        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{scnName(rec.scenarioId)}</h3>
                      </div>
                      <div style={{ marginTop: 4, fontSize: 11, color: "var(--ink-500)" }} className="mono">
                        {rec.timestamp} · {rec.evidenceId}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="tnum" style={{
                        fontSize: 28, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.02em",
                        color: rec.score >= 80 ? "var(--green-700)" : rec.score >= 70 ? "var(--amber-700)" : "var(--redline-600)",
                      }}>{rec.score}</div>
                      <div style={{ marginTop: 4 }}><StatusPill label={rec.rectificationStatus}/></div>
                    </div>
                  </header>

                  {/* Dimension scores */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 12 }}>
                    {[
                      { l: "知识准确性", v: rec.dimensionScores.knowledgeAccuracy },
                      { l: "红线控制",   v: rec.dimensionScores.redLineControl },
                      { l: "沟通有效性", v: rec.dimensionScores.communicationEffectiveness },
                    ].map(d => (
                      <div key={d.l}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--ink-500)", marginBottom: 4 }}>
                          <span>{d.l}</span>
                          <span className="tnum" style={{ fontWeight: 600, color: "var(--ink-900)" }}>{d.v}</span>
                        </div>
                        <ProgressBar value={d.v}/>
                      </div>
                    ))}
                  </div>

                  {/* Red-line events */}
                  {rec.redLineEvents.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
                      {rec.redLineEvents.map(ev => (
                        <RedLineBlock key={ev.id} event={ev} evidenceId={rec.evidenceId}/>
                      ))}
                      {rec.transcript && rec.transcript.length > 0 && (
                        <button className="btn btn-secondary btn-sm" onClick={() => setOpenTranscript(rec.id)}
                          style={{ alignSelf: "flex-start" }}>
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="2" width="10" height="8" rx="1"/><path d="M3 5 H9 M3 7 H7"/></svg>
                          查看对话记录
                        </button>
                      )}
                    </div>
                  )}

                  {/* Recommendation */}
                  <div style={{
                    padding: "10px 12px", background: "var(--green-50)",
                    borderLeft: "2px solid var(--green-700)", borderRadius: "0 4px 4px 0",
                    fontSize: 13, color: "var(--green-900)",
                  }}>
                    <span style={{ fontWeight: 600, marginRight: 6 }}>SIMUGO 建议：</span>
                    {rec.recommendation}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right column: Rectification + Radar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* 3D Radar */}
          {records.length > 0 && (
            <div className="card" style={{ padding: 20 }}>
              <SectionHeader kicker="ABILITY · 能力雷达" title="三维度能力分布" action={<button className="btn btn-ghost btn-sm" onClick={onOpenScoring}>逻辑解读</button>}/>
              <div style={{ display: "flex", justifyContent: "center" }}>
                <Radar
                  values={[
                    Math.round(records.reduce((s,r)=>s+r.dimensionScores.knowledgeAccuracy, 0) / records.length),
                    Math.round(records.reduce((s,r)=>s+r.dimensionScores.redLineControl, 0) / records.length),
                    Math.round(records.reduce((s,r)=>s+r.dimensionScores.communicationEffectiveness, 0) / records.length),
                  ]}
                  labels={["知识", "红线", "沟通"]}
                  size={220}
                />
              </div>
            </div>
          )}

          {/* Rectification loop */}
          <div className="card" style={{ padding: 20 }}>
            <SectionHeader kicker="LOOP · 整改闭环" title="状态" action={<button className="btn btn-ghost btn-sm" onClick={onOpenRectify}>查看流程图 →</button>}/>
            <RectificationTimeline rep={rep} hasRedLine={totalRedLine > 0}/>
          </div>
        </div>
      </section>

      {/* Transcript modal */}
      {openTranscript && (() => {
        const rec = records.find(r => r.id === openTranscript);
        return (
          <Modal open onClose={() => setOpenTranscript(null)} width={680}>
            <ModalHeader kicker={`${rec.evidenceId}`} title="对话记录 · 红线节选" onClose={() => setOpenTranscript(null)}/>
            <div style={{ padding: 24, overflow: "auto" }}>
              <div style={{ fontSize: 12, color: "var(--ink-500)", marginBottom: 16 }} className="mono">
                {scnName(rec.scenarioId)} · {rec.timestamp}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {rec.transcript.map((line, i) => (
                  <div key={i} style={{
                    padding: "10px 14px",
                    background: line.flagged ? "var(--redline-50)" : "var(--surface-2)",
                    border: line.flagged ? "1px solid var(--redline-200)" : "1px solid transparent",
                    borderLeft: line.flagged ? "3px solid var(--redline-600)" : undefined,
                    borderRadius: line.flagged ? 4 : 8,
                    fontSize: 14,
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: line.flagged ? "var(--redline-700)" : "var(--ink-500)", marginBottom: 4 }}>
                      {line.who}{line.flagged && " · 红线触发"}
                    </div>
                    <div style={{ color: line.flagged ? "var(--redline-900)" : "var(--ink-800)", fontFamily: "var(--font-serif)" }}>
                      {line.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}

function RectificationTimeline({ rep, hasRedLine }) {
  const steps = [
    { t: "训练任务完成", s: rep.completionRate === 100 ? "已完成" : "进行中", d: `完成率 ${rep.completionRate}%` },
    { t: "合规评分生成", s: rep.latestScore >= 80 ? "已通过" : rep.latestScore > 0 ? "待复测" : "未开始", d: rep.latestScore ? `最近分数 ${rep.latestScore}` : "暂无考核" },
    { t: "红线复核",     s: hasRedLine ? "需整改" : "无触发", d: hasRedLine ? "主管需确认替代表述训练" : "当前无红线记录" },
    { t: "审计归档",     s: "可预览", d: "可生成简单导出包结构说明" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {steps.map((s, i) => (
        <div key={i} style={{ position: "relative", paddingLeft: 22, paddingBottom: i === steps.length-1 ? 0 : 14 }}>
          {i < steps.length - 1 && (
            <div style={{ position: "absolute", left: 5, top: 14, bottom: -2, width: 2, background: "var(--ink-150)" }}/>
          )}
          <div style={{
            position: "absolute", left: 0, top: 3, width: 12, height: 12, borderRadius: 6,
            background: STATUS_VARIANT[s.s] === "redline" ? "var(--redline-600)"
                      : STATUS_VARIANT[s.s] === "amber"   ? "var(--amber-500)"
                      : STATUS_VARIANT[s.s] === "green"   ? "var(--green-700)"
                      : "var(--info-500)",
            border: "2px solid var(--surface)", boxShadow: "0 0 0 1px var(--ink-200)",
          }}/>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{s.t}</div>
            <StatusPill label={s.s}/>
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-500)", marginTop: 2 }}>{s.d}</div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   KNOWLEDGE
   ============================================================ */
function KnowledgePage() {
  const { drugKnowledge } = window.SIMUGO_DATA;

  return (
    <div className="page-fade">
      <PageIntro
        kicker="04 · KNOWLEDGE"
        title="药品知识层"
        description="产品说明书被结构化为六维度知识图谱，作为知识考核与红线判分的统一来源。任一更新都会触发场景重训提醒。"
      />

      {/* Drug card */}
      <div className="card" style={{
        padding: "22px 24px", marginBottom: 24, background: "var(--paper)",
        display: "grid", gridTemplateColumns: "1fr auto", gap: 24, alignItems: "center",
      }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>示例药品 · KNOWLEDGE GRAPH</div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: "-0.01em" }}>{drugKnowledge.productName}</h2>
          <div style={{ marginTop: 8, fontSize: 13, color: "var(--ink-600)" }}>{drugKnowledge.source}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="mono" style={{ fontSize: 12, color: "var(--ink-700)", fontWeight: 600 }}>{drugKnowledge.version}</div>
          <div className="mono" style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 4 }}>UPDATED · {drugKnowledge.updatedAt}</div>
          <div style={{ marginTop: 8 }}><StatusPill label="已审核" variant="green"/></div>
        </div>
      </div>

      {/* Dimension grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {drugKnowledge.dimensions.map((d, i) => (
          <div key={d.title} className="card" style={{ padding: 20, position: "relative" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div>
                <div className="mono" style={{ fontSize: 11, color: "var(--green-700)", fontWeight: 700, letterSpacing: "0.1em" }}>
                  D{String(i+1).padStart(2,"0")} · {d.code}
                </div>
                <h3 style={{ margin: "6px 0 0", fontSize: 16, fontWeight: 600 }}>{d.title}</h3>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="tnum" style={{ fontSize: 18, fontWeight: 600, color: "var(--green-700)" }}>{d.coverage}%</div>
                <div style={{ fontSize: 10, color: "var(--ink-500)" }}>覆盖度</div>
              </div>
            </div>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-700)", lineHeight: 1.65, minHeight: 78 }}>
              {d.summary}
            </p>
            <div style={{ paddingTop: 12, borderTop: "1px solid var(--ink-100)" }}>
              <div className="eyebrow" style={{ fontSize: 10, marginBottom: 8 }}>引用证据</div>
              {d.evidence.map(ev => (
                <div key={ev} style={{ display: "flex", gap: 8, fontSize: 12, color: "var(--ink-600)", marginTop: 6, lineHeight: 1.5 }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="var(--green-700)" strokeWidth="1.5" style={{ flexShrink: 0, marginTop: 3 }}>
                    <path d="M2 6 L5 9 L10 3"/>
                  </svg>
                  <span>{ev}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   AUDIT
   ============================================================ */
function AuditPage({ repId, onSelectRep, onOpenAudit, onToast }) {
  const { representatives, complianceRecords } = window.SIMUGO_DATA;
  const rep = representatives.find(r => r.id === repId) || representatives[0];
  const records = complianceRecords.filter(r => r.representativeId === rep.id);
  const totalRedLine = records.reduce((s, r) => s + r.redLineEvents.length, 0);

  const items = [
    { code: "01", name: "培训覆盖率与通过率摘要", type: "PDF", size: "2.1 MB", pages: 8 },
    { code: "02", name: `${rep.name} · 个人合规档案`, type: "PDF", size: "4.7 MB", pages: 24, highlight: true },
    { code: "03", name: "场景与法规条款映射表", type: "XLSX", size: "180 KB", pages: 1 },
    { code: "04", name: "红线触发与整改闭环记录", type: "PDF", size: "1.4 MB", pages: 12, redline: totalRedLine > 0 },
    { code: "05", name: "药品知识层审核快照", type: "PDF", size: "3.2 MB", pages: 18 },
  ];

  return (
    <div className="page-fade">
      <PageIntro
        kicker="06 · AUDIT"
        title="审计预览"
        description="一键打包当前租户在指定时间窗内的全部合规材料。任何材料均以可审计的证据链为根，时间戳与法规条款一一对应。"
      />

      {/* Manifest header */}
      <div className="card" style={{
        padding: "20px 24px", marginBottom: 20, background: "var(--paper)",
        display: "grid", gridTemplateColumns: "1fr auto", gap: 24, alignItems: "center",
      }}>
        <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 4 }}>审计包 · MANIFEST</div>
            <div style={{ fontSize: 18, fontWeight: 600, fontFamily: "var(--font-mono)" }}>
              SIMUGO-AUDIT-20260508-HALEON
            </div>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            <div>
              <div style={{ fontSize: 11, color: "var(--ink-500)" }}>包内材料</div>
              <div className="tnum" style={{ fontSize: 18, fontWeight: 600, marginTop: 2 }}>5 份</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--ink-500)" }}>总页数</div>
              <div className="tnum" style={{ fontSize: 18, fontWeight: 600, marginTop: 2 }}>63</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--ink-500)" }}>红线证据</div>
              <div className="tnum" style={{ fontSize: 18, fontWeight: 600, marginTop: 2, color: totalRedLine ? "var(--redline-600)" : "var(--ink-900)" }}>
                {totalRedLine} 条
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--ink-500)" }}>状态</div>
              <div style={{ marginTop: 4 }}><StatusPill label="可预览" variant="amber"/></div>
            </div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={onOpenAudit}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M7 1 V10 M3 6 L7 10 L11 6 M2 12 H12"/></svg>
          模拟导出
        </button>
      </div>

      <section style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--ink-150)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div className="eyebrow">导出包目录</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>5 份材料 · 监管对照清单</div>
            </div>
            <select value={rep.id} onChange={e => onSelectRep(e.target.value)}
              style={{ padding: "6px 10px", border: "1px solid var(--ink-200)", borderRadius: 6, fontSize: 12 }}>
              {representatives.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>

          {items.map((item, i) => (
            <div key={item.code} style={{
              padding: "16px 20px",
              borderBottom: i === items.length - 1 ? 0 : "1px solid var(--ink-100)",
              display: "grid", gridTemplateColumns: "auto 1fr auto auto", gap: 16, alignItems: "center",
              background: item.highlight ? "var(--green-50)" : item.redline ? "var(--redline-50)" : "transparent",
            }}>
              <div className="mono" style={{
                fontSize: 11, fontWeight: 700,
                color: item.redline ? "var(--redline-700)" : item.highlight ? "var(--green-700)" : "var(--ink-500)",
                width: 28,
              }}>{item.code}</div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: "var(--ink-900)" }}>{item.name}</div>
                <div className="mono" style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 2 }}>
                  {item.type} · {item.size} · {item.pages} 页
                </div>
              </div>
              <div>
                {item.redline && <span className="pill pill-redline">含红线</span>}
                {item.highlight && <span className="pill pill-green">个人档案</span>}
              </div>
              <button className="btn btn-ghost btn-sm">
                预览 <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 1 L7 5 L3 9"/></svg>
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <SectionHeader kicker={rep.name} title="档案摘要"/>
            <div style={{ display: "flex", flexDirection: "column", gap: 0, fontSize: 13 }}>
              {[
                ["代表",         `${rep.name} · ${rep.region}`],
                ["产品线",       rep.productLine],
                ["主管",         rep.manager],
                ["训练完成率",   `${rep.completionRate}%`],
                ["最近考核分",   rep.latestScore || "未考核"],
                ["证据记录数",   records.length],
                ["红线事件数",   totalRedLine],
                ["最近评估",     rep.lastAssessmentAt],
                ["法规映射",     "GSP §10 / §21 / §24"],
              ].map(([k, v]) => (
                <div key={k} style={{
                  display: "flex", justifyContent: "space-between", padding: "8px 0",
                  borderBottom: "1px solid var(--ink-100)",
                }}>
                  <span style={{ color: "var(--ink-500)" }}>{k}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 20, background: "var(--ink-900)", color: "var(--ink-100)" }}>
            <div className="eyebrow" style={{ color: "var(--green-400)", marginBottom: 8 }}>MVP · 边界声明</div>
            <h3 style={{ margin: 0, color: "#fff", fontSize: 15, fontWeight: 600 }}>静态演示版</h3>
            <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: 1.6, color: "var(--ink-200)" }}>
              本审计包不调用后端 / LLM / 数据库。导出按钮仅生成结构化目录摘要，用于客户验证交付物形态。
            </p>
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.12)", fontSize: 11, color: "var(--ink-300)" }} className="mono">
              tenant: HALEON-ALPHA · build: 2026.05.08
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

Object.assign(window, { ProfilePage, KnowledgePage, AuditPage });
