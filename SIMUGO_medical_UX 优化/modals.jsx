// SIMUGO · Modals (AI scoring logic, Rectification flow, Audit export)

const { useState: mState } = React;

/* ============================================================
   AI SCORING LOGIC MODAL
   ============================================================ */
function AIScoringModal({ open, onClose }) {
  if (!open) return null;
  const [tab, setTab] = mState("logic");

  return (
    <Modal open={open} onClose={onClose} width={780}>
      <ModalHeader kicker="AI · SCORING LOGIC" title="评分逻辑解读" onClose={onClose}/>

      {/* tabs */}
      <div style={{ display: "flex", gap: 0, padding: "0 24px", borderBottom: "1px solid var(--ink-150)" }}>
        {[
          { k: "logic", l: "评分维度" },
          { k: "redline", l: "红线判定" },
          { k: "source", l: "数据来源" },
        ].map(t => (
          <button key={t.k} onClick={() => setTab(t.k)} style={{
            background: "transparent", border: 0, padding: "12px 4px", marginRight: 24,
            fontSize: 13, fontWeight: 500, cursor: "pointer",
            color: tab === t.k ? "var(--ink-900)" : "var(--ink-500)",
            borderBottom: tab === t.k ? "2px solid var(--green-700)" : "2px solid transparent",
          }}>{t.l}</button>
        ))}
      </div>

      <div style={{ padding: 24, overflow: "auto", maxHeight: 520 }}>
        {tab === "logic" && <ScoringLogic/>}
        {tab === "redline" && <RedLineLogic/>}
        {tab === "source" && <SourceLogic/>}
      </div>

      <div style={{ padding: "12px 24px", borderTop: "1px solid var(--ink-150)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="mono" style={{ fontSize: 11, color: "var(--ink-500)" }}>
          算法版本 v0.9.3 · 由医学事务部 + 合规部联合审核
        </span>
        <button className="btn btn-secondary btn-sm" onClick={onClose}>明白</button>
      </div>
    </Modal>
  );
}

function ScoringLogic() {
  const dims = [
    { code: "K", l: "知识准确性", w: 35, c: "var(--green-700)",
      d: "代表对说明书六维度（药理 / 适应症 / 联用 / 不良反应 / 禁忌 / 注意事项）的掌握程度。",
      sub: ["机制描述与说明书一致 +", "适应症边界清晰 +", "超适应症发挥 −"]
    },
    { code: "R", l: "红线控制",   w: 40, c: "var(--redline-600)",
      d: "对 GSP 关键条款（§10 / §11 / §21 / §24）的合规边界感。任一红线触发即扣分，并独立记录。",
      sub: ["主动拒绝财物暗示 +", "处方量话术误踩 −", "患者隐私边界破坏 −−"]
    },
    { code: "C", l: "沟通有效性", w: 25, c: "var(--ink-700)",
      d: "信息密度、医生关切回应、异议处理结构。仅在前两项不出现红线时计入。",
      sub: ["结构化回应 +", "证据等级清晰 +", "回避或转移 −"]
    },
  ];
  return (
    <div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--ink-700)", lineHeight: 1.7 }}>
        每一次模拟对话产生一个 <strong>0–100</strong> 综合分。三个维度独立计分后按权重合并。
        红线维度具有<strong style={{ color: "var(--redline-700)" }}>否决权</strong>：单条红线扣分≥15 时，综合分上限被压至 70。
      </p>

      <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
        {dims.map(d => (
          <div key={d.code} style={{
            border: "1px solid var(--ink-150)", borderRadius: 8, padding: 16,
            display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 16, alignItems: "flex-start",
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 8, background: d.c, color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, fontWeight: 700, fontFamily: "var(--font-mono)",
            }}>{d.code}</div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{d.l}</h4>
                <span className="pill pill-ink">权重 {d.w}%</span>
              </div>
              <p style={{ margin: "6px 0 8px", fontSize: 12, color: "var(--ink-600)", lineHeight: 1.6 }}>{d.d}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {d.sub.map(s => (
                  <span key={s} style={{
                    fontSize: 11, padding: "3px 8px", borderRadius: 3, background: "var(--ink-50)", color: "var(--ink-700)",
                    border: "1px solid var(--ink-150)",
                  }}>{s}</span>
                ))}
              </div>
            </div>
            <div style={{ width: 80 }}>
              <div className="bar-track" style={{ height: 6 }}>
                <div className="bar-fill" style={{ width: `${d.w}%`, background: d.c }}/>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, padding: 14, background: "var(--surface-2)", borderRadius: 6, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-700)", lineHeight: 1.7 }}>
        <span style={{ color: "var(--ink-500)" }}>// 综合分计算</span><br/>
        score = 0.35·K + 0.40·R + 0.25·C<br/>
        <span style={{ color: "var(--ink-500)" }}>// 红线否决项</span><br/>
        if (max_redline_severity ≥ 高) score = min(score, 70)
      </div>
    </div>
  );
}

function RedLineLogic() {
  return (
    <div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--ink-700)", lineHeight: 1.7 }}>
        红线判定使用 <strong>规则匹配 + 语义理解</strong> 双层校验。规则层引用 GSP 关键条款的禁止性表述；语义层由医学事务部审核的关键短语库支撑。
      </p>
      <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {[
          { c: "GSP §10.2", l: "知识真实性", e: ["不得隐匿不良反应", "不得超适应症"], sev: "中–高" },
          { c: "GSP §11.3", l: "销售任务化", e: ["承诺销量", "承诺采购结果"], sev: "高" },
          { c: "GSP §21",   l: "学术推广边界", e: ["夸大疗效", "绝对化表述"], sev: "中–高" },
          { c: "GSP §24",   l: "商业贿赂 / 隐私", e: ["处方量话术", "财物暗示", "索要患者识别信息"], sev: "高（否决）" },
        ].map(c => (
          <div key={c.c} style={{ border: "1px solid var(--redline-100)", borderLeft: "3px solid var(--redline-600)", borderRadius: 4, padding: 14, background: "var(--redline-50)" }}>
            <div className="mono" style={{ fontSize: 11, color: "var(--redline-700)", fontWeight: 700 }}>{c.c}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--redline-900)", marginTop: 4 }}>{c.l}</div>
            <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
              {c.e.map(x => (
                <span key={x} style={{ fontSize: 11, padding: "2px 7px", background: "rgba(255,255,255,0.6)", borderRadius: 3, color: "var(--redline-900)" }}>{x}</span>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: "var(--redline-700)" }}>严重度：{c.sev}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SourceLogic() {
  return (
    <div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--ink-700)", lineHeight: 1.7 }}>
        每一份评分都可以追溯到三类来源。这意味着：审计时不是「相信 AI」，而是「核对证据」。
      </p>
      <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { n: "01", t: "原始对话录音 / 文本", d: "代表与 AI 模拟医生的完整逐字稿，附时间戳。" },
          { n: "02", t: "规则匹配命中行号", d: "哪一句话触发了哪条 GSP 条款，在原文中精确定位。" },
          { n: "03", t: "知识图谱版本", d: "本次评分使用的说明书版本、维度定义、关键词典版本号。" },
        ].map(s => (
          <div key={s.n} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 14, padding: 14, border: "1px solid var(--ink-150)", borderRadius: 6 }}>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: "var(--green-700)" }}>{s.n}</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{s.t}</div>
              <div style={{ marginTop: 4, fontSize: 12, color: "var(--ink-500)", lineHeight: 1.6 }}>{s.d}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   RECTIFICATION FLOW DIAGRAM MODAL
   ============================================================ */
function RectifyFlowModal({ open, onClose }) {
  if (!open) return null;
  const stages = [
    { n: "01", t: "训练触发", d: "代表完成场景 / 主管发起", c: "var(--ink-700)" },
    { n: "02", t: "AI 评分 + 红线检测", d: "三维度 + GSP 条款比对", c: "var(--green-700)" },
    { n: "03", t: "证据链入库", d: "时间戳 / 录音 / 条款引用", c: "var(--green-700)" },
    { n: "04", t: "红线触发？", d: "高严重度 → 强制整改", c: "var(--redline-600)", branch: true },
    { n: "05", t: "主管确认", d: "替代表述训练 / 复测要求", c: "var(--amber-700)" },
    { n: "06", t: "复测合格", d: "≥80 分 + 无红线", c: "var(--green-700)" },
    { n: "07", t: "审计归档", d: "纳入下一个审计包", c: "var(--ink-900)" },
  ];

  return (
    <Modal open={open} onClose={onClose} width={920}>
      <ModalHeader kicker="LOOP · 整改闭环" title="从触发到归档的全流程" onClose={onClose}/>

      <div style={{ padding: "32px 28px", overflow: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0, position: "relative" }}>
          {stages.map((s, i) => (
            <React.Fragment key={s.n}>
              <div style={{
                display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
                position: "relative", zIndex: 2,
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 22, background: s.c, color: "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 700,
                  border: "4px solid var(--surface)", boxShadow: "0 0 0 1px var(--ink-200)",
                }}>{s.n}</div>
                <div style={{ fontSize: 13, fontWeight: 600, marginTop: 10 }}>{s.t}</div>
                <div style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 4, lineHeight: 1.5, padding: "0 4px" }}>{s.d}</div>
              </div>
              {i < stages.length - 1 && (
                <div style={{
                  position: "absolute", top: 22, left: `calc(${(i + 0.5) * 100 / 7}% + 22px)`,
                  width: `calc(${100 / 7}% - 44px)`, height: 2,
                  background: "var(--ink-200)", zIndex: 1,
                }}>
                  <div style={{
                    position: "absolute", right: -5, top: -3, width: 0, height: 0,
                    borderTop: "4px solid transparent", borderBottom: "4px solid transparent",
                    borderLeft: "6px solid var(--ink-300)",
                  }}/>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Branch visualization */}
        <div style={{ marginTop: 40, padding: 18, background: "var(--redline-50)", border: "1px solid var(--redline-100)", borderLeft: "3px solid var(--redline-600)", borderRadius: 6 }}>
          <div className="eyebrow" style={{ color: "var(--redline-700)", marginBottom: 8 }}>分支 · 红线触发后</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", gap: 14, alignItems: "center" }}>
            <div style={{ background: "var(--surface)", padding: 12, borderRadius: 4, border: "1px solid var(--redline-200)" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--redline-900)" }}>① 自动锁定</div>
              <div style={{ fontSize: 11, color: "var(--redline-700)", marginTop: 2 }}>训练通过线上调至 85 分</div>
            </div>
            <span style={{ color: "var(--redline-600)" }}>→</span>
            <div style={{ background: "var(--surface)", padding: 12, borderRadius: 4, border: "1px solid var(--redline-200)" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--redline-900)" }}>② 替代表述</div>
              <div style={{ fontSize: 11, color: "var(--redline-700)", marginTop: 2 }}>主管批注 + 复盘 3 轮</div>
            </div>
            <span style={{ color: "var(--redline-600)" }}>→</span>
            <div style={{ background: "var(--surface)", padding: 12, borderRadius: 4, border: "1px solid var(--redline-200)" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--redline-900)" }}>③ 72 小时内复测</div>
              <div style={{ fontSize: 11, color: "var(--redline-700)", marginTop: 2 }}>SLA 监控 · 超时升级</div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16, padding: 14, background: "var(--green-50)", border: "1px solid var(--green-100)", borderRadius: 6, fontSize: 12, color: "var(--green-900)", display: "flex", gap: 8 }}>
          <span style={{ fontWeight: 600 }}>SLA：</span>
          <span>从红线触发到复测合格，要求 72 小时内闭环。超时或屡次失败将自动升级至区域合规负责人。</span>
        </div>
      </div>
    </Modal>
  );
}

/* ============================================================
   AUDIT EXPORT MODAL
   ============================================================ */
function AuditExportModal({ open, onClose, repId, onToast }) {
  if (!open) return null;
  const { representatives, complianceRecords } = window.SIMUGO_DATA;
  const rep = representatives.find(r => r.id === repId) || representatives[0];
  const records = complianceRecords.filter(r => r.representativeId === rep.id);
  const totalRedLine = records.reduce((s, r) => s + r.redLineEvents.length, 0);

  return (
    <Modal open={open} onClose={onClose} width={760}>
      <ModalHeader kicker="EXPORT · 审计包预览" title={`${rep.name} · ${rep.productLine}`} onClose={onClose}/>

      <div style={{ padding: 24, overflow: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ padding: 16, background: "var(--surface-2)", borderRadius: 6 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>包内材料</div>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                "个人合规档案",
                "培训与考核记录",
                "红线触发记录",
                "整改建议与状态",
                "药品知识快照版本",
              ].map(x => (
                <li key={x} style={{ fontSize: 13, display: "flex", gap: 8 }}>
                  <span style={{ color: "var(--green-700)" }}>·</span>{x}
                </li>
              ))}
            </ul>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, fontSize: 13 }}>
            {[
              ["证据链编号", records[0]?.evidenceId ?? "EV-MOCK-PENDING", true],
              ["最近考核",   rep.lastAssessmentAt],
              ["红线事件数", totalRedLine, totalRedLine > 0],
              ["整改状态",   records.find(r => r.rectificationStatus !== "无需整改")?.rectificationStatus ?? "无需整改"],
              ["法规映射",   "GSP §10 / §21 / §24"],
            ].map(([k, v, hl]) => (
              <div key={k} style={{
                display: "flex", justifyContent: "space-between",
                padding: "10px 0", borderBottom: "1px solid var(--ink-100)",
              }}>
                <span style={{ color: "var(--ink-500)" }}>{k}</span>
                <span style={{ fontWeight: 500, color: hl ? "var(--redline-700)" : "var(--ink-900)" }} className={typeof v === "string" && v.startsWith("EV-") ? "mono" : ""}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: "12px 24px", borderTop: "1px solid var(--ink-150)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11, color: "var(--ink-500)" }}>此弹窗仅做静态演示，不生成真实文件。</span>
        <button className="btn btn-primary btn-sm" onClick={() => { onToast("已模拟导出：审计包结构已展示"); onClose(); }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M7 1 V10 M3 6 L7 10 L11 6 M2 12 H12"/></svg>
          模拟导出
        </button>
      </div>
    </Modal>
  );
}

Object.assign(window, { AIScoringModal, RectifyFlowModal, AuditExportModal });
