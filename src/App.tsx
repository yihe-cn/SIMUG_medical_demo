import { useMemo, useState } from "react";
import clsx from "clsx";
import {
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileArchive,
  FileText,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  UserRoundCheck,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ComplianceRecord,
  Representative,
  RiskLevel,
  ScenarioCategory,
  complianceRecords,
  drugKnowledge,
  representatives,
  scenarios,
} from "./data";

type PageKey = "dashboard" | "tasks" | "reps" | "profile" | "knowledge" | "audit";

const categoryOptions: Array<ScenarioCategory | "全部"> = ["全部", "知识考核", "合规红线", "学术推广"];
const riskOptions: Array<RiskLevel | "all"> = ["all", "high", "medium", "low"];

const navItems = [
  { key: "dashboard" as const, label: "总览仪表盘", icon: LayoutDashboard },
  { key: "tasks" as const, label: "训练任务", icon: ListChecks },
  { key: "reps" as const, label: "代表管理", icon: Users },
  { key: "profile" as const, label: "个人合规档案", icon: FileText },
  { key: "knowledge" as const, label: "药品知识层", icon: FlaskConical },
  { key: "audit" as const, label: "审计预览", icon: FileArchive },
];

const categoryColors: Record<ScenarioCategory, string> = {
  知识考核: "#0f766e",
  合规红线: "#b45309",
  学术推广: "#334155",
};

const riskLabels: Record<RiskLevel, string> = {
  low: "低风险",
  medium: "中风险",
  high: "高风险",
};

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function average(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getScenarioName(scenarioId: string) {
  return scenarios.find((scenario) => scenario.id === scenarioId)?.name ?? "未知场景";
}

function getRepresentativeRecords(repId: string) {
  return complianceRecords.filter((record) => record.representativeId === repId);
}

function App() {
  const [activePage, setActivePage] = useState<PageKey>("dashboard");
  const [selectedRepId, setSelectedRepId] = useState("rep-005");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ScenarioCategory | "全部">("全部");
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);

  const selectedRep = representatives.find((rep) => rep.id === selectedRepId) ?? representatives[0];
  const selectedRecords = getRepresentativeRecords(selectedRep.id);

  const metrics = useMemo(() => {
    const assessedReps = representatives.filter((rep) => rep.status !== "未开始");
    const covered = representatives.filter((rep) => rep.completionRate > 0).length;
    const passed = assessedReps.filter((rep) => rep.latestScore >= 80).length;
    const redLineEvents = complianceRecords.reduce((sum, record) => sum + record.redLineEvents.length, 0);
    const pendingFollowUp = representatives.filter((rep) => rep.status === "待整改" || rep.status === "未开始").length;
    const avgCompletion = average(representatives.map((rep) => rep.completionRate));
    const avgScore = average(assessedReps.map((rep) => rep.latestScore));

    return {
      coverage: (covered / representatives.length) * 100,
      passRate: assessedReps.length > 0 ? (passed / assessedReps.length) * 100 : 0,
      redLineEvents,
      pendingFollowUp,
      avgCompletion,
      avgScore,
    };
  }, []);

  const productProgress = useMemo(() => {
    const productLines = Array.from(new Set(representatives.map((rep) => rep.productLine)));
    return productLines.map((productLine) => {
      const reps = representatives.filter((rep) => rep.productLine === productLine);
      return {
        name: productLine,
        completion: Math.round(average(reps.map((rep) => rep.completionRate))),
        passRate: Math.round(average(reps.filter((rep) => rep.latestScore > 0).map((rep) => rep.latestScore))),
      };
    });
  }, []);

  const scenarioMix = useMemo(() => {
    return categoryOptions
      .filter((category): category is ScenarioCategory => category !== "全部")
      .map((category) => ({
        name: category,
        value: scenarios.filter((scenario) => scenario.category === category).length,
        color: categoryColors[category],
      }));
  }, []);

  const filteredScenarios = scenarios.filter((scenario) => {
    return categoryFilter === "全部" || scenario.category === categoryFilter;
  });

  const filteredRepresentatives = representatives.filter((rep) => {
    const matchesRisk = riskFilter === "all" || rep.riskLevel === riskFilter;
    const matchesSearch = [rep.name, rep.region, rep.productLine, rep.manager]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());
    return matchesRisk && matchesSearch;
  });

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }

  function openProfile(rep: Representative) {
    setSelectedRepId(rep.id);
    setActivePage("profile");
  }

  return (
    <div className="min-h-screen bg-[#f5f7f6] text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-900 text-white">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-wide text-emerald-950">SIMUGO</div>
              <div className="text-xs text-slate-500">医代合规通 · MVP 启用版</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActivePage(item.key)}
                className={clsx(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium transition",
                  active
                    ? "bg-emerald-950 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
                )}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <Sparkles size={16} />
              静态 Mock Demo
            </div>
            <p className="mt-1 text-xs leading-5 text-amber-800">
              所有数据来自前端本地样例，不调用后端、LLM 或数据库。
            </p>
          </div>
        </div>
      </aside>

      <main className="ml-72 min-h-screen">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between px-8 py-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Training Owner Workspace</div>
              <h1 className="mt-1 text-xl font-semibold text-slate-950">培训负责人合规工作台</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-md border border-slate-200 px-3 py-2 text-sm">
                <span className="text-slate-500">租户</span>
                <span className="ml-2 font-medium">亨特医疗 Alpha</span>
              </div>
              <div className="rounded-md border border-slate-200 px-3 py-2 text-sm">
                <span className="text-slate-500">产品线</span>
                <span className="ml-2 font-medium">CardioX / GlucoZen / Respira</span>
              </div>
              <button
                type="button"
                onClick={() => setAuditOpen(true)}
                className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
              >
                <Download size={16} />
                导出审计包
              </button>
            </div>
          </div>
        </header>

        <div className="px-8 py-6">
          {activePage === "dashboard" && (
            <DashboardPage
              metrics={metrics}
              productProgress={productProgress}
              scenarioMix={scenarioMix}
              onViewHighRisk={() => {
                setRiskFilter("high");
                setActivePage("reps");
              }}
              onOpenAudit={() => setAuditOpen(true)}
            />
          )}
          {activePage === "tasks" && (
            <TasksPage
              categoryFilter={categoryFilter}
              filteredScenarios={filteredScenarios}
              onCategoryChange={setCategoryFilter}
              onAssign={() => showToast("已模拟分配任务：此 Demo 不写入后端")}
            />
          )}
          {activePage === "reps" && (
            <RepresentativesPage
              reps={filteredRepresentatives}
              riskFilter={riskFilter}
              searchTerm={searchTerm}
              onRiskChange={setRiskFilter}
              onSearchChange={setSearchTerm}
              onOpenProfile={openProfile}
            />
          )}
          {activePage === "profile" && (
            <ProfilePage
              rep={selectedRep}
              records={selectedRecords}
              onSelectRep={(repId) => setSelectedRepId(repId)}
              onOpenAudit={() => setAuditOpen(true)}
            />
          )}
          {activePage === "knowledge" && <KnowledgePage />}
          {activePage === "audit" && (
            <AuditPage
              rep={selectedRep}
              records={selectedRecords}
              onOpenAudit={() => setAuditOpen(true)}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-40 rounded-md border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-950 shadow-lg">
          {toast}
        </div>
      )}

      {auditOpen && (
        <AuditModal
          rep={selectedRep}
          records={selectedRecords}
          onClose={() => setAuditOpen(false)}
          onToast={showToast}
        />
      )}
    </div>
  );
}

function DashboardPage({
  metrics,
  productProgress,
  scenarioMix,
  onViewHighRisk,
  onOpenAudit,
}: {
  metrics: {
    coverage: number;
    passRate: number;
    redLineEvents: number;
    pendingFollowUp: number;
    avgCompletion: number;
    avgScore: number;
  };
  productProgress: Array<{ name: string; completion: number; passRate: number }>;
  scenarioMix: Array<{ name: string; value: number; color: string }>;
  onViewHighRisk: () => void;
  onOpenAudit: () => void;
}) {
  const cards = [
    { label: "培训覆盖率", value: formatPercent(metrics.coverage), helper: "已进入训练流程代表占比", icon: ClipboardCheck, tone: "emerald" },
    { label: "考核通过率", value: formatPercent(metrics.passRate), helper: `平均分 ${Math.round(metrics.avgScore)} 分`, icon: BadgeCheck, tone: "slate" },
    { label: "红线触发数", value: metrics.redLineEvents.toString(), helper: "来自当前样例证据链", icon: AlertTriangle, tone: "amber" },
    { label: "待跟进代表", value: metrics.pendingFollowUp.toString(), helper: "待整改或未开始", icon: UserRoundCheck, tone: "rose" },
  ];

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{card.label}</span>
                <span className={clsx("rounded-md p-2", toneBg(card.tone))}>
                  <Icon size={18} />
                </span>
              </div>
              <div className="mt-4 text-3xl font-semibold tracking-tight">{card.value}</div>
              <div className="mt-1 text-xs text-slate-500">{card.helper}</div>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-[1.45fr_0.9fr] gap-4">
        <Panel
          title="产品线训练进度"
          kicker={`平均完成率 ${formatPercent(metrics.avgCompletion)}`}
          action={<button type="button" onClick={onViewHighRisk} className="text-sm font-medium text-emerald-800 hover:text-emerald-950">查看高风险代表</button>}
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productProgress} margin={{ left: 0, right: 16, top: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={34} />
                <Tooltip cursor={{ fill: "#f1f5f9" }} />
                <Bar dataKey="completion" name="完成率" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="passRate" name="平均分" fill="#94a3b8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="12 个核心场景结构" kicker="MVP 启用版">
          <div className="grid h-72 grid-cols-[1fr_1.1fr] items-center gap-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={scenarioMix} dataKey="value" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={3}>
                  {scenarioMix.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {scenarioMix.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm font-medium">{item.name}</span>
                  </div>
                  <span className="text-sm text-slate-500">{item.value} 个</span>
                </div>
              ))}
              <button
                type="button"
                onClick={onOpenAudit}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
              >
                <FileArchive size={16} />
                查看审计包结构
              </button>
            </div>
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-3 gap-4">
        <StatusPanel title="待办优先级" items={["5 名代表需整改或启动训练", "2 个合规红线场景通过率低于 72%", "CardioX 产品线已有完整档案样例"]} />
        <StatusPanel title="本周演示路径" items={["总览定位风险", "进入代表档案查看证据链", "打开审计预览说明交付物"]} />
        <StatusPanel title="MVP 边界" items={["静态 Mock 数据", "无后端 API", "无真实 PDF 导出"]} />
      </section>
    </div>
  );
}

function TasksPage({
  categoryFilter,
  filteredScenarios,
  onCategoryChange,
  onAssign,
}: {
  categoryFilter: ScenarioCategory | "全部";
  filteredScenarios: typeof scenarios;
  onCategoryChange: (category: ScenarioCategory | "全部") => void;
  onAssign: () => void;
}) {
  return (
    <div className="space-y-5">
      <PageIntro title="训练任务" description="按 12 个核心场景跟踪分配、完成率和通过率，帮助培训负责人判断先补哪类能力。" />
      <div className="flex items-center justify-between">
        <SegmentedControl options={categoryOptions} value={categoryFilter} onChange={onCategoryChange} />
        <button type="button" onClick={onAssign} className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900">
          <Send size={16} />
          分配任务
        </button>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {filteredScenarios.map((scenario) => (
          <div key={scenario.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CategoryBadge category={scenario.category} />
                <h3 className="mt-3 text-base font-semibold text-slate-950">{scenario.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{scenario.riskFocus}</p>
              </div>
              <StatusBadge label={scenario.assignmentStatus} />
            </div>
            <div className="mt-4 space-y-3">
              <MetricBar label="完成率" value={scenario.completionRate} />
              <MetricBar label="通过率" value={scenario.passRate} />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>{scenario.regulation}</span>
              <span>{scenario.productLine}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RepresentativesPage({
  reps,
  riskFilter,
  searchTerm,
  onRiskChange,
  onSearchChange,
  onOpenProfile,
}: {
  reps: Representative[];
  riskFilter: RiskLevel | "all";
  searchTerm: string;
  onRiskChange: (risk: RiskLevel | "all") => void;
  onSearchChange: (value: string) => void;
  onOpenProfile: (rep: Representative) => void;
}) {
  return (
    <div className="space-y-5">
      <PageIntro title="代表管理" description="筛选高风险和待整改代表，进入个人合规档案查看可审计证据链。" />
      <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="搜索姓名、区域、产品线、主管"
            className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700"
          />
        </div>
        <div className="flex gap-2">
          {riskOptions.map((risk) => (
            <button
              key={risk}
              type="button"
              onClick={() => onRiskChange(risk)}
              className={clsx(
                "rounded-md px-3 py-2 text-sm font-medium",
                riskFilter === risk ? "bg-emerald-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {risk === "all" ? "全部风险" : riskLabels[risk]}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">代表</th>
              <th className="px-4 py-3">区域</th>
              <th className="px-4 py-3">产品线</th>
              <th className="px-4 py-3">训练进度</th>
              <th className="px-4 py-3">最近分数</th>
              <th className="px-4 py-3">合规状态</th>
              <th className="px-4 py-3">风险</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reps.map((rep) => (
              <tr key={rep.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-950">{rep.name}</div>
                  <div className="text-xs text-slate-500">主管：{rep.manager}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">{rep.region}</td>
                <td className="px-4 py-3 text-slate-600">{rep.productLine}</td>
                <td className="px-4 py-3">
                  <MetricBar label="" value={rep.completionRate} compact />
                </td>
                <td className="px-4 py-3 font-medium">{rep.latestScore || "-"}</td>
                <td className="px-4 py-3"><StatusBadge label={rep.status} /></td>
                <td className="px-4 py-3"><RiskBadge risk={rep.riskLevel} /></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => onOpenProfile(rep)} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-800 hover:text-emerald-950">
                    档案
                    <ChevronRight size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {reps.length === 0 && <div className="px-4 py-12 text-center text-sm text-slate-500">没有匹配的代表。</div>}
      </div>
    </div>
  );
}

function ProfilePage({
  rep,
  records,
  onSelectRep,
  onOpenAudit,
}: {
  rep: Representative;
  records: ComplianceRecord[];
  onSelectRep: (repId: string) => void;
  onOpenAudit: () => void;
}) {
  const hasRedLine = records.some((record) => record.redLineEvents.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="text-sm font-medium text-slate-500">个人合规档案</div>
          <div className="mt-2 flex items-center gap-3">
            <h2 className="text-2xl font-semibold">{rep.name}</h2>
            <RiskBadge risk={rep.riskLevel} />
            <StatusBadge label={rep.status} />
          </div>
          <div className="mt-2 text-sm text-slate-500">{rep.region} · {rep.productLine} · 主管 {rep.manager}</div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={rep.id}
            onChange={(event) => onSelectRep(event.target.value)}
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
          >
            {representatives.map((item) => (
              <option key={item.id} value={item.id}>{item.name} · {item.productLine}</option>
            ))}
          </select>
          <button type="button" onClick={onOpenAudit} className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900">
            <FileArchive size={16} />
            审计预览
          </button>
        </div>
      </div>

      <section className="grid grid-cols-4 gap-4">
        <MiniStat label="训练完成率" value={formatPercent(rep.completionRate)} />
        <MiniStat label="最近分数" value={rep.latestScore ? `${rep.latestScore}` : "-"} />
        <MiniStat label="红线事件" value={records.reduce((sum, record) => sum + record.redLineEvents.length, 0).toString()} alert={hasRedLine} />
        <MiniStat label="证据记录" value={records.length.toString()} />
      </section>

      <section className="grid grid-cols-[1fr_0.82fr] gap-4">
        <Panel title="培训与考核记录" kicker="带时间戳的证据链">
          <div className="space-y-3">
            {records.map((record) => (
              <div key={record.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold">{getScenarioName(record.scenarioId)}</div>
                    <div className="mt-1 text-xs text-slate-500">{record.timestamp} · {record.evidenceId}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-semibold">{record.score}</div>
                    <StatusBadge label={record.rectificationStatus} />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <MetricBar label="知识准确性" value={record.dimensionScores.knowledgeAccuracy} />
                  <MetricBar label="红线控制" value={record.dimensionScores.redLineControl} />
                  <MetricBar label="沟通有效性" value={record.dimensionScores.communicationEffectiveness} />
                </div>
                {record.redLineEvents.length > 0 && (
                  <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                      <AlertTriangle size={16} />
                      红线触发记录
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-amber-900">
                      {record.redLineEvents.map((event) => <li key={event}>· {event}</li>)}
                    </ul>
                  </div>
                )}
                <p className="mt-3 text-sm text-slate-600">{record.recommendation}</p>
              </div>
            ))}
            {records.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
                当前代表暂无详细考核记录。可在演示中切换到高风险代表查看完整证据链。
              </div>
            )}
          </div>
        </Panel>

        <Panel title="整改闭环" kicker="MVP 静态状态">
          <div className="space-y-3">
            <TimelineItem title="训练任务完成" status={rep.completionRate === 100 ? "已完成" : "进行中"} detail={`完成率 ${formatPercent(rep.completionRate)}`} />
            <TimelineItem title="合规评分生成" status={rep.latestScore >= 80 ? "已通过" : rep.latestScore > 0 ? "待复测" : "未开始"} detail={rep.latestScore ? `最近分数 ${rep.latestScore}` : "暂无考核"} />
            <TimelineItem title="红线复核" status={hasRedLine ? "需整改" : "无触发"} detail={hasRedLine ? "主管需确认替代表述训练" : "当前无红线记录"} />
            <TimelineItem title="审计归档" status="可预览" detail="可生成简单导出包结构说明" />
          </div>
        </Panel>
      </section>
    </div>
  );
}

function KnowledgePage() {
  return (
    <div className="space-y-5">
      <PageIntro title="药品知识层" description="示例展示产品说明书被结构化为六维度知识图谱后的结果，用于支撑知识考核与合规判分。" />
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm font-medium text-slate-500">示例药品</div>
            <h2 className="mt-1 text-2xl font-semibold">{drugKnowledge.productName}</h2>
            <div className="mt-2 text-sm text-slate-500">{drugKnowledge.source}</div>
          </div>
          <div className="text-right text-sm text-slate-500">
            <div>{drugKnowledge.version}</div>
            <div className="mt-1">更新：{drugKnowledge.updatedAt}</div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {drugKnowledge.dimensions.map((dimension) => (
          <div key={dimension.title} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-base font-semibold">
              <BookOpenCheck className="text-emerald-800" size={18} />
              {dimension.title}
            </div>
            <p className="mt-3 min-h-20 text-sm leading-6 text-slate-600">{dimension.summary}</p>
            <div className="mt-4 border-t border-slate-100 pt-3">
              {dimension.evidence.map((item) => (
                <div key={item} className="mt-2 flex gap-2 text-xs text-slate-500">
                  <CheckCircle2 size={14} className="shrink-0 text-emerald-700" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuditPage({
  rep,
  records,
  onOpenAudit,
  onToast,
}: {
  rep: Representative;
  records: ComplianceRecord[];
  onOpenAudit: () => void;
  onToast: (message: string) => void;
}) {
  return (
    <div className="space-y-5">
      <PageIntro title="审计预览" description="静态展示简单导出包结构，说明监管/审计检查时可交付的材料清单。" />
      <div className="grid grid-cols-[1fr_0.9fr] gap-4">
        <Panel
          title="导出包目录"
          kicker="Preview Only"
          action={<button type="button" onClick={onOpenAudit} className="text-sm font-medium text-emerald-800">打开弹窗预览</button>}
        >
          <div className="space-y-3">
            {[
              "01_培训覆盖率与通过率摘要.pdf",
              `02_${rep.name}_个人合规档案.pdf`,
              "03_场景与法规条款映射表.xlsx",
              "04_红线触发与整改闭环记录.pdf",
              "05_药品知识层审核快照.pdf",
            ].map((item) => (
              <div key={item} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <FileText size={16} className="text-slate-500" />
                  {item}
                </div>
                <span className="text-xs text-slate-400">Mock</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="当前档案摘要" kicker={rep.name}>
          <div className="space-y-3 text-sm">
            <AuditRow label="代表" value={`${rep.name} · ${rep.region}`} />
            <AuditRow label="产品线" value={rep.productLine} />
            <AuditRow label="训练完成率" value={formatPercent(rep.completionRate)} />
            <AuditRow label="最近考核分" value={rep.latestScore ? `${rep.latestScore}` : "未考核"} />
            <AuditRow label="证据记录数" value={`${records.length}`} />
            <AuditRow label="红线事件数" value={`${records.reduce((sum, record) => sum + record.redLineEvents.length, 0)}`} />
          </div>
          <button
            type="button"
            onClick={() => onToast("已模拟导出：MVP 不生成真实 PDF")}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Download size={16} />
            模拟导出
          </button>
        </Panel>
      </div>
    </div>
  );
}

function AuditModal({
  rep,
  records,
  onClose,
  onToast,
}: {
  rep: Representative;
  records: ComplianceRecord[];
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-6">
      <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="text-sm font-medium text-slate-500">简单审计导出包预览</div>
            <h3 className="mt-1 text-lg font-semibold">{rep.name} · {rep.productLine}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="grid grid-cols-[0.85fr_1fr] gap-5 px-6 py-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-semibold">包内材料</div>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <div>· 个人合规档案</div>
              <div>· 培训与考核记录</div>
              <div>· 红线触发记录</div>
              <div>· 整改建议与状态</div>
              <div>· 药品知识快照版本</div>
            </div>
          </div>
          <div className="space-y-3">
            <AuditRow label="证据链编号" value={records[0]?.evidenceId ?? "EV-MOCK-PENDING"} />
            <AuditRow label="最近考核时间" value={rep.lastAssessmentAt} />
            <AuditRow label="红线事件数" value={`${records.reduce((sum, record) => sum + record.redLineEvents.length, 0)}`} />
            <AuditRow label="整改状态" value={records.find((record) => record.rectificationStatus !== "无需整改")?.rectificationStatus ?? "无需整改"} />
            <AuditRow label="法规映射" value="第十条 / 第二十一条 / 第二十四条" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <span className="text-xs text-slate-500">此弹窗只做静态演示，不生成真实文件。</span>
          <button
            type="button"
            onClick={() => onToast("已模拟导出：审计包结构已展示")}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Download size={16} />
            模拟导出
          </button>
        </div>
      </div>
    </div>
  );
}

function Panel({
  title,
  kicker,
  action,
  children,
}: {
  title: string;
  kicker?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          {kicker && <div className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">{kicker}</div>}
          <h2 className="mt-1 text-base font-semibold text-slate-950">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function PageIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function StatusPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div key={item} className="flex gap-2 text-sm text-slate-600">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-700" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({ label, value, alert = false }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={clsx("rounded-lg border bg-white p-4 shadow-sm", alert ? "border-amber-200" : "border-slate-200")}>
      <div className="text-sm text-slate-500">{label}</div>
      <div className={clsx("mt-2 text-2xl font-semibold", alert ? "text-amber-800" : "text-slate-950")}>{value}</div>
    </div>
  );
}

function MetricBar({ label, value, compact = false }: { label: string; value: number; compact?: boolean }) {
  return (
    <div>
      <div className={clsx("mb-1 flex items-center justify-between text-xs", compact && "sr-only")}>
        <span className="text-slate-500">{label}</span>
        <span className="font-medium text-slate-700">{formatPercent(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={clsx("h-full rounded-full", value >= 85 ? "bg-emerald-700" : value >= 70 ? "bg-amber-500" : "bg-rose-600")}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      {compact && <div className="mt-1 text-xs font-medium text-slate-600">{formatPercent(value)}</div>}
    </div>
  );
}

function CategoryBadge({ category }: { category: ScenarioCategory }) {
  return (
    <span
      className="inline-flex rounded-md px-2 py-1 text-xs font-semibold text-white"
      style={{ backgroundColor: categoryColors[category] }}
    >
      {category}
    </span>
  );
}

function RiskBadge({ risk }: { risk: RiskLevel }) {
  return (
    <span className={clsx(
      "inline-flex rounded-md px-2 py-1 text-xs font-semibold",
      risk === "high" && "bg-rose-100 text-rose-800",
      risk === "medium" && "bg-amber-100 text-amber-800",
      risk === "low" && "bg-emerald-100 text-emerald-800",
    )}>
      {riskLabels[risk]}
    </span>
  );
}

function StatusBadge({ label }: { label: string }) {
  return (
    <span className={clsx(
      "inline-flex rounded-md px-2 py-1 text-xs font-semibold",
      (label === "已合格" || label === "已完成" || label === "无需整改" || label === "已关闭") && "bg-emerald-100 text-emerald-800",
      (label === "进行中" || label === "已分配" || label === "整改中") && "bg-sky-100 text-sky-800",
      (label === "待整改" || label === "待跟进" || label === "待分配" || label === "未开始") && "bg-amber-100 text-amber-800",
    )}>
      {label}
    </span>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={clsx(
            "rounded-md px-3 py-2 text-sm font-medium",
            value === option ? "bg-emerald-950 text-white" : "text-slate-600 hover:bg-slate-100",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function TimelineItem({ title, status, detail }: { title: string; status: string; detail: string }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold">{title}</div>
        <StatusBadge label={status} />
      </div>
      <div className="mt-1 text-sm text-slate-500">{detail}</div>
    </div>
  );
}

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-950">{value}</span>
    </div>
  );
}

function toneBg(tone: string) {
  if (tone === "emerald") return "bg-emerald-100 text-emerald-800";
  if (tone === "amber") return "bg-amber-100 text-amber-800";
  if (tone === "rose") return "bg-rose-100 text-rose-800";
  return "bg-slate-100 text-slate-700";
}

export default App;
