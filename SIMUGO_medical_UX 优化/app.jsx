// SIMUGO · App root + sidebar + topbar

const { useState: aState, useEffect: aEffect, useRef: aRef } = React;

const NAV = [
  { k: "dashboard", l: "总览仪表盘", e: "DASHBOARD" },
  { k: "tasks",     l: "训练任务",   e: "TASKS" },
  { k: "reps",      l: "代表管理",   e: "REPRESENTATIVES" },
  { k: "profile",   l: "合规档案",   e: "PROFILE" },
  { k: "knowledge", l: "药品知识层", e: "KNOWLEDGE" },
  { k: "audit",     l: "审计预览",   e: "AUDIT" },
];

const NAV_ICONS = {
  dashboard: <path d="M3 3 H8 V8 H3 Z M10 3 H15 V6 H10 Z M10 8 H15 V15 H10 Z M3 10 H8 V15 H3 Z" stroke="currentColor" strokeWidth="1.4" fill="none"/>,
  tasks:     <path d="M3 4 H7 M3 9 H7 M3 14 H7 M10 3 L11 5 L15 5 V15 H10 V3 Z" stroke="currentColor" strokeWidth="1.4" fill="none"/>,
  reps:      <g stroke="currentColor" strokeWidth="1.4" fill="none"><circle cx="9" cy="6" r="3"/><path d="M3 16 C3 12 6 10 9 10 C12 10 15 12 15 16"/></g>,
  profile:   <path d="M4 2 H11 L14 5 V16 H4 Z M11 2 V5 H14 M6 8 H12 M6 11 H12 M6 14 H10" stroke="currentColor" strokeWidth="1.4" fill="none"/>,
  knowledge: <g stroke="currentColor" strokeWidth="1.4" fill="none"><circle cx="9" cy="9" r="6"/><path d="M9 3 V15 M3 9 H15 M5 5 L13 13 M5 13 L13 5"/></g>,
  audit:     <path d="M3 3 H10 L14 7 V16 H3 Z M10 3 V7 H14 M6 11 H11 M6 13 H9" stroke="currentColor" strokeWidth="1.4" fill="none"/>,
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "emerald",
  "density": "comfortable",
  "showDemoSpotlight": false,
  "chartStyle": "duotone"
}/*EDITMODE-END*/;

function App() {
  const [active, setActive] = aState("dashboard");
  const [selectedRepId, setSelectedRepId] = aState("rep-005");
  const [riskFilter, setRiskFilter] = aState(null);
  const [toast, setToast] = aState("");
  const [auditOpen, setAuditOpen] = aState(false);
  const [scoringOpen, setScoringOpen] = aState(false);
  const [rectifyOpen, setRectifyOpen] = aState(false);
  const [tweaks, setTweak] = window.useTweaks(TWEAK_DEFAULTS);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  }

  function nav(page, opt) {
    if (page === "reps" && opt) setRiskFilter(opt);
    if (page === "profile" && opt && opt.startsWith("rep-")) setSelectedRepId(opt);
    setActive(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Apply density on body
  aEffect(() => {
    document.body.classList.remove("density-comfortable", "density-compact");
    document.body.classList.add(`density-${tweaks.density}`);
  }, [tweaks.density]);

  // Apply accent
  aEffect(() => {
    const root = document.documentElement;
    if (tweaks.accent === "emerald") {
      root.style.setProperty("--green-900", "#0B3D2E");
      root.style.setProperty("--green-700", "#1B5C46");
      root.style.setProperty("--green-500", "#3D9277");
      root.style.setProperty("--green-100", "#E0EAE3");
      root.style.setProperty("--green-50",  "#ECF1ED");
    } else if (tweaks.accent === "deep-blue") {
      root.style.setProperty("--green-900", "#0F2B47");
      root.style.setProperty("--green-700", "#1F4A75");
      root.style.setProperty("--green-500", "#3F6E9E");
      root.style.setProperty("--green-100", "#DCE6F1");
      root.style.setProperty("--green-50",  "#EBF1F7");
    } else if (tweaks.accent === "ink") {
      root.style.setProperty("--green-900", "#161A18");
      root.style.setProperty("--green-700", "#2C3631");
      root.style.setProperty("--green-500", "#525F58");
      root.style.setProperty("--green-100", "#DBDFDB");
      root.style.setProperty("--green-50",  "#EBEEEA");
    }
  }, [tweaks.accent]);

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Sidebar */}
      <aside style={{
        position: "fixed", top: 0, bottom: 0, left: 0, width: "var(--sidebar-w)",
        background: "var(--surface)", borderRight: "1px solid var(--ink-150)",
        display: "flex", flexDirection: "column", zIndex: 10,
      }}>
        <div style={{ padding: "20px 18px", borderBottom: "1px solid var(--ink-150)" }}>
          <SimugoWordmark/>
        </div>

        <div style={{ padding: "12px 16px 4px" }}>
          <div className="eyebrow" style={{ fontSize: 10, marginBottom: 8 }}>租户 · TENANT</div>
          <div style={{
            padding: "10px 12px", background: "var(--paper)", border: "1px solid var(--ink-150)",
            borderRadius: 6,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>赫力昂 · Haleon</div>
            <div style={{ fontSize: 11, color: "var(--ink-500)", marginTop: 2 }} className="mono">ALPHA · 24 reps</div>
          </div>
        </div>

        <nav style={{ flex: 1, padding: "12px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
          <div className="eyebrow" style={{ fontSize: 10, padding: "8px 8px 6px" }}>工作台</div>
          {NAV.map((item, i) => {
            const isActive = active === item.k;
            return (
              <button key={item.k} onClick={() => nav(item.k)} style={{
                display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 12, alignItems: "center",
                padding: "9px 12px", borderRadius: 6, border: 0, background: isActive ? "var(--green-900)" : "transparent",
                color: isActive ? "#fff" : "var(--ink-700)",
                fontSize: 13, fontWeight: isActive ? 600 : 500,
                cursor: "pointer", textAlign: "left",
                transition: "background 120ms ease, color 120ms ease",
              }} onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "var(--ink-50)"; }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}>
                <svg width="16" height="16" viewBox="0 0 18 18" style={{ color: isActive ? "var(--green-400)" : "var(--ink-500)" }}>
                  {NAV_ICONS[item.k]}
                </svg>
                <span>{item.l}</span>
                <span className="mono" style={{ fontSize: 9, opacity: 0.5, fontWeight: 700, letterSpacing: "0.06em" }}>
                  {String(i+1).padStart(2,"0")}
                </span>
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 16, borderTop: "1px solid var(--ink-150)" }}>
          <div style={{
            padding: "12px 14px", background: "var(--ink-900)", color: "#fff", borderRadius: 8, position: "relative", overflow: "hidden",
          }}>
            <div style={{ position: "absolute", top: -10, right: -10, width: 50, height: 50, background: "var(--green-700)", opacity: 0.5, borderRadius: "50%" }}/>
            <div className="eyebrow" style={{ color: "var(--green-400)", fontSize: 9 }}>MVP · STATIC DEMO</div>
            <div style={{ fontSize: 12, marginTop: 6, lineHeight: 1.55, color: "var(--ink-200)" }}>
              所有数据来自前端样例，不调用后端、LLM 或数据库。
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: 10, color: "var(--ink-400)", textAlign: "center" }} className="mono">
            BUILD · 2026.05.08
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft: "var(--sidebar-w)", minHeight: "100vh" }}>
        <header style={{
          position: "sticky", top: 0, zIndex: 5,
          background: "rgba(244, 244, 238, 0.92)", backdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--ink-150)",
        }}>
          <div style={{
            padding: "0 var(--content-pad)", height: "var(--topbar-h)",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: "var(--ink-500)" }}>
              <span>培训负责人工作台</span>
              <span style={{ color: "var(--ink-300)" }}>/</span>
              <span style={{ color: "var(--ink-900)", fontWeight: 600 }}>{NAV.find(n => n.k === active)?.l}</span>
              <span className="mono" style={{ marginLeft: 8, padding: "2px 6px", background: "var(--ink-100)", borderRadius: 3, fontSize: 10 }}>
                {NAV.find(n => n.k === active)?.e}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "6px 12px", background: "var(--surface)", border: "1px solid var(--ink-150)", borderRadius: 6,
                fontSize: 12,
              }}>
                <span style={{ color: "var(--ink-500)" }}>产品线</span>
                <span style={{ fontWeight: 500 }}>CardioX · GlucoZen · Respira</span>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setScoringOpen(true)}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="6"/><path d="M7 4 V7 L9 9"/></svg>
                AI 评分逻辑
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setAuditOpen(true)}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M7 1 V10 M3 6 L7 10 L11 6 M2 12 H12"/></svg>
                导出审计包
              </button>
            </div>
          </div>
        </header>

        <div style={{ padding: "24px var(--content-pad) 60px", maxWidth: 1500, margin: "0 auto" }}>
          {active === "dashboard" && <DashboardPage onNav={nav} onOpenAudit={() => setAuditOpen(true)} onOpenScoring={() => setScoringOpen(true)}/>}
          {active === "tasks"     && <TasksPage onAssign={() => showToast("已模拟分配任务：此 Demo 不写入后端")}/>}
          {active === "reps"      && <RepsPage onOpenProfile={(id) => nav("profile", id)} initialRisk={riskFilter}/>}
          {active === "profile"   && <ProfilePage repId={selectedRepId} onSelectRep={setSelectedRepId} onOpenAudit={() => setAuditOpen(true)} onOpenScoring={() => setScoringOpen(true)} onOpenRectify={() => setRectifyOpen(true)}/>}
          {active === "knowledge" && <KnowledgePage/>}
          {active === "audit"     && <AuditPage repId={selectedRepId} onSelectRep={setSelectedRepId} onOpenAudit={() => setAuditOpen(true)} onToast={showToast}/>}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 60,
          padding: "12px 16px", background: "var(--ink-900)", color: "#fff",
          borderRadius: 8, fontSize: 13, fontWeight: 500,
          boxShadow: "var(--shadow-pop)", display: "flex", alignItems: "center", gap: 10,
          animation: "pageFade 200ms ease",
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--green-400)" strokeWidth="2"><path d="M2 7 L6 11 L12 3"/></svg>
          {toast}
        </div>
      )}

      {/* Modals */}
      <AuditExportModal open={auditOpen} onClose={() => setAuditOpen(false)} repId={selectedRepId} onToast={showToast}/>
      <AIScoringModal open={scoringOpen} onClose={() => setScoringOpen(false)}/>
      <RectifyFlowModal open={rectifyOpen} onClose={() => setRectifyOpen(false)}/>

      {/* Tweaks */}
      <window.TweaksPanel title="Tweaks">
        <window.TweakSection label="主色">
          <window.TweakRadio
            options={[
              { value: "emerald",   label: "医疗墨绿" },
              { value: "deep-blue", label: "深蓝" },
              { value: "ink",       label: "纯墨" },
            ]}
            value={tweaks.accent}
            onChange={v => setTweak("accent", v)}
          />
        </window.TweakSection>
        <window.TweakSection label="数据密度">
          <window.TweakRadio
            options={[
              { value: "comfortable", label: "宽松" },
              { value: "compact",     label: "紧凑" },
            ]}
            value={tweaks.density}
            onChange={v => setTweak("density", v)}
          />
        </window.TweakSection>
        <window.TweakSection label="演示气泡">
          <window.TweakToggle
            value={tweaks.showDemoSpotlight}
            onChange={v => setTweak("showDemoSpotlight", v)}
            label="开启演示路径高亮"
          />
        </window.TweakSection>
      </window.TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App/>);
