import { Fragment, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import clsx from "clsx";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  ClipboardCheck,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Pencil,
  LayoutDashboard,
  ListChecks,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Target,
  Upload,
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
  ComplianceTask,
  DrugKnowledge,
  Question,
  QuestionBank,
  QuestionDifficulty,
  QuestionBankGenerationSource,
  QuestionType,
  RepPosition,
  Representative,
  RiskLevel,
  Scenario,
  ScenarioCategory,
  TaskAssignment,
  TaskType,
  calculateComplianceScore,
  complianceRecords,
  complianceTasks,
  commonProductKnowledgeProduct,
  formatProductKnowledgePointRefs,
  formatRegulationClauseRefs,
  getProductKnowledgePoints,
  getRegulationClauses,
  inferProductKnowledgePointIds,
  inferRegulationClauseIds,
  drugKnowledge,
  drugKnowledgeLibrary,
  normalizeProductKnowledgeProduct,
  productKnowledgeLibrary,
  questionBanks,
  regulationClauses,
  regulationDocument,
  representatives,
  scenarios,
  taskAssignments,
} from "./data";

type PageKey = "dashboard" | "tasks" | "questionBanks" | "taskDetail" | "assessmentRecord" | "reps" | "profile" | "knowledge" | "audit";
type RecordBackTarget = "taskDetail" | "profile";
type NavPageKey = Exclude<PageKey, "taskDetail" | "assessmentRecord">;
type RoleKey = "ld" | "compliance" | "rep";
type TaskComposerMode = "create-training" | "create-exam" | "edit-draft";
type QuestionEditorMode = "view" | "create" | "edit" | "copy";
type EditableQuestionType = Extract<QuestionType, "single" | "multiple">;

const categoryOptions: Array<ScenarioCategory | "全部"> = ["全部", "知识考核", "合规红线", "学术推广"];
const riskOptions: Array<RiskLevel | "all"> = ["all", "high", "medium", "low"];

const navItems = [
  { key: "dashboard" as const, label: "总览仪表盘", icon: LayoutDashboard },
  { key: "tasks" as const, label: "训练任务", icon: ListChecks },
  { key: "questionBanks" as const, label: "题库管理", icon: FileSpreadsheet },
  { key: "reps" as const, label: "代表管理", icon: Users },
  { key: "profile" as const, label: "个人合规档案", icon: FileText },
  { key: "knowledge" as const, label: "药品知识层", icon: FlaskConical },
  { key: "audit" as const, label: "审计预览", icon: FileArchive },
];

const roleConfigs: Record<RoleKey, {
  label: string;
  shortLabel: string;
  title: string;
  dashboardTitle: string;
  dashboardDescription: string;
  visibleNavKeys: NavPageKey[];
}> = {
  ld: {
    label: "培训负责人",
    shortLabel: "L&D",
    title: "培训负责人合规工作台",
    dashboardTitle: "赫力昂 · 培训负责人 · 今日态势",
    dashboardDescription: "聚焦训练覆盖、通过率和复训队列，帮助 L&D 快速判断哪些产品线和代表需要追加训练。",
    visibleNavKeys: ["dashboard", "tasks", "questionBanks", "reps", "profile", "knowledge", "audit"],
  },
  compliance: {
    label: "合规官",
    shortLabel: "合规",
    title: "合规管理工作台",
    dashboardTitle: "赫力昂 · 合规官 · 风险态势",
    dashboardDescription: "突出红线触发、整改闭环和审计就绪度，便于合规团队在飞检或抽查前定位证据链缺口。",
    visibleNavKeys: ["dashboard", "questionBanks", "reps", "profile", "audit"],
  },
  rep: {
    label: "医药代表",
    shortLabel: "代表",
    title: "我的合规训练",
    dashboardTitle: "赫力昂 · 医药代表 · 训练进度",
    dashboardDescription: "聚焦个人任务、训练完成率和最近考核记录，帮助代表优先处理待完成训练与复测。",
    visibleNavKeys: ["dashboard", "tasks", "profile"],
  },
};

const categoryColors: Record<ScenarioCategory, string> = {
  知识考核: "var(--green-700)",
  合规红线: "var(--redline-600)",
  学术推广: "var(--ink-700)",
};

const riskLabels: Record<RiskLevel, string> = {
  low: "低风险",
  medium: "中风险",
  high: "高风险",
};

const taskTypeLabels: Record<TaskType, string> = {
  training: "培训任务",
  exam: "考试任务",
};

const taskStatusLabels: Record<ComplianceTask["status"], string> = {
  draft: "草稿",
  not_started: "未开始",
  active: "进行中",
  closed: "已关闭",
};

const questionTypeLabels: Record<QuestionType, string> = {
  single: "单选题",
  multiple: "多选题",
  true_false: "判断题",
  scenario: "情景判断题",
};

const questionDifficultyLabels: Record<QuestionDifficulty, string> = {
  basic: "基础",
  intermediate: "进阶",
  advanced: "高阶",
};

const questionBankStatusLabels: Record<QuestionBank["status"], string> = {
  draft: "草稿",
  active: "已启用",
  archived: "已归档",
};

const questionBankGenerationSourceLabels: Record<QuestionBankGenerationSource, string> = {
  static: "静态样例",
  excel: "Excel 导入",
  ai_assisted: "AI 辅助",
};

const learnerStatusDone = new Set(["completed", "passed"]);
const productLineOptions = ["all", ...Array.from(new Set(representatives.map((rep) => rep.productLine)))];
const optionLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function isPageVisibleForRole(page: PageKey, role: RoleKey, backTarget: RecordBackTarget) {
  const visibleKeys = roleConfigs[role].visibleNavKeys;
  if (page === "taskDetail") return visibleKeys.includes("tasks");
  if (page === "assessmentRecord") {
    return backTarget === "profile" ? visibleKeys.includes("profile") : visibleKeys.includes("tasks");
  }
  return visibleKeys.includes(page);
}

function SimugoLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-label="SIMUGO">
      <path d="M16 2 L28 7 V18 C28 24 22 28 16 30 C10 28 4 24 4 18 V7 Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M28 13 L24 13 L26 16 L24 19 L28 19" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path
        d="M20 11.5 C20 10 18.5 9.2 16.5 9.2 C14.2 9.2 12.8 10.4 12.8 12 C12.8 13.6 14 14.2 16 14.6 C18 15 19.4 15.8 19.4 17.6 C19.4 19.4 17.8 20.4 15.8 20.4 C13.6 20.4 12 19.4 12 17.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SimugoWordmark() {
  return (
    <div className="flex items-center gap-2.5 text-[var(--green-900)]">
      <SimugoLogo size={28} />
      <div className="leading-none">
        <div className="text-[15px] font-bold tracking-[0.18em]">SIMUGO</div>
        <div className="mt-1 text-[11px] tracking-[0.04em] text-[var(--ink-500)]">医代合规通</div>
      </div>
    </div>
  );
}

function sparklineForRep(rep: Representative) {
  const base = rep.latestScore || 58;
  return [
    Math.max(42, base - 11),
    Math.max(44, base - 7),
    Math.max(48, base - 9),
    Math.max(50, base - 4),
    base,
  ];
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function average(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function completionFromAssignments(repId: string, assignments: TaskAssignment[]) {
  const repAssignments = assignments.filter((assignment) => assignment.representativeId === repId);
  if (repAssignments.length === 0) return 0;
  const completed = repAssignments.filter((assignment) => learnerStatusDone.has(assignment.status)).length;
  return Math.round((completed / repAssignments.length) * 100);
}

function resolvePublishedTaskStatus(startDate: string) {
  const today = new Date();
  const start = new Date(`${startDate}T00:00:00`);
  return start > today ? "not_started" as const : "active" as const;
}

function matchesTaskTarget(rep: Representative, task: Pick<ComplianceTask, "productLines" | "departments" | "positions">) {
  const matchesProduct = task.productLines.includes("全产品线") || task.productLines.includes(rep.productLine);
  return matchesProduct && task.departments.includes(rep.department) && task.positions.includes(rep.position);
}

type QuestionBankImportResult = {
  bank?: QuestionBank;
  errors: string[];
};

type AiQuestionBankBlueprint = {
  name: string;
  version: string;
  singleCount: number;
  multipleCount: number;
  basicCount: number;
  intermediateCount: number;
  advancedCount: number;
  includeRedlines: boolean;
  minRedLineCount: number;
};

const questionBankImportColumns = [
  "题库名称",
  "题库版本",
  "产品线",
  "题型",
  "题干",
  "选项A",
  "选项B",
  "选项C",
  "选项D",
  "正确答案",
  "解析",
  "知识点标签",
  "法规条款",
  "风险等级",
  "难度",
  "是否红线题",
  "是否纳入审计",
];

function cellText(row: Record<string, unknown>, key: string) {
  return String(row[key] ?? "").trim();
}

function parseYesNo(value: string) {
  return ["是", "true", "TRUE", "1", "Y", "y", "纳入"].includes(value.trim());
}

function parseQuestionType(value: string): QuestionType | undefined {
  const normalized = value.trim();
  if (normalized === "单选题" || normalized === "单选") return "single";
  if (normalized === "多选题" || normalized === "多选") return "multiple";
  if (normalized === "判断题" || normalized === "判断") return "true_false";
  if (normalized === "情景判断题" || normalized === "情景题" || normalized === "情景判断") return "scenario";
  return undefined;
}

function parseQuestionRisk(value: string): RiskLevel | undefined {
  if (value === "低") return "low";
  if (value === "中") return "medium";
  if (value === "高") return "high";
  return undefined;
}

function parseDifficulty(value: string): QuestionDifficulty | undefined {
  if (value === "基础") return "basic";
  if (value === "进阶") return "intermediate";
  if (value === "高阶") return "advanced";
  return undefined;
}

function splitList(value: string) {
  return value
    .split(/[，,、;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function answerParts(value: string) {
  return splitList(value).map((item) => item.toUpperCase());
}

function optionText(label: string, value: string) {
  if (!value) return "";
  return /^[A-D][.、．\s]/i.test(value) ? value : `${label}. ${value}`;
}

function stripOptionPrefix(option: string) {
  return option.replace(/^[A-Z][.、．\s]+/i, "").trim();
}

function optionLabel(index: number) {
  return optionLetters[index] ?? String(index + 1);
}

function optionMatchesAnswer(option: string, answer: string) {
  return answer === option || answer === stripOptionPrefix(option);
}

function answerIndex(question: Question, answer: string) {
  const letterIndex = optionLetters.indexOf(answer.toUpperCase());
  if (letterIndex >= 0 && letterIndex < question.options.length) return letterIndex;
  return question.options.findIndex((option) => optionMatchesAnswer(option, answer));
}

function correctAnswerIndexes(question: Question) {
  return Array.from(new Set(
    question.correctAnswers
      .map((answer) => answerIndex(question, answer))
      .filter((index) => index >= 0),
  ));
}

function isCorrectOption(question: Question, index: number) {
  return correctAnswerIndexes(question).includes(index);
}

function displayCorrectAnswers(question: Question) {
  const indexes = correctAnswerIndexes(question);
  return indexes.length > 0 ? indexes.map(optionLabel).join("、") : question.correctAnswers.join("、");
}

function compactQuestionOptions(options: string[]) {
  return options.map((option) => option.trim()).filter(Boolean);
}

function withQuestionBankStats(bank: QuestionBank): QuestionBank {
  return {
    ...bank,
    questionCount: bank.questions.length,
    redLineCount: bank.questions.filter((question) => question.isRedLine).length,
    updatedAt: new Date().toLocaleString("zh-CN"),
  };
}

function inferredQuestionClauseIds(question: Question) {
  return inferRegulationClauseIds(
    question.regulation,
    `${question.stem} ${question.explanation} ${question.knowledgeTags.join(" ")}`,
  );
}

function regulationIdsForQuestion(question: Question) {
  return question.regulationClauseIds?.length ? question.regulationClauseIds : inferredQuestionClauseIds(question);
}

function regulationLabelForQuestion(question: Question) {
  return formatRegulationClauseRefs(regulationIdsForQuestion(question), question.regulation || "未标注");
}

function regulationClauseDetailsForQuestion(question: Question) {
  return getRegulationClauses(regulationIdsForQuestion(question));
}

function productKnowledgeProductForQuestion(question: Question, fallbackProductLine = commonProductKnowledgeProduct) {
  return normalizeProductKnowledgeProduct(question.productKnowledgeProduct ?? fallbackProductLine);
}

function productKnowledgeEntryFor(product = commonProductKnowledgeProduct) {
  const normalized = normalizeProductKnowledgeProduct(product);
  return productKnowledgeLibrary.find((entry) => entry.product === normalized)
    ?? productKnowledgeLibrary.find((entry) => entry.product === commonProductKnowledgeProduct)
    ?? productKnowledgeLibrary[0];
}

function productKnowledgePointIdsForQuestion(question: Question) {
  return question.productKnowledgePointIds?.length
    ? question.productKnowledgePointIds
    : inferProductKnowledgePointIds(
        question.knowledgeTags.join(" "),
        `${question.stem} ${question.explanation}`,
        question.isRedLine,
      );
}

function productKnowledgePointLabelForQuestion(question: Question) {
  return formatProductKnowledgePointRefs(
    productKnowledgeProductForQuestion(question),
    productKnowledgePointIdsForQuestion(question),
    "未标注",
  );
}

function questionBankGenerationSourceLabel(bank: Pick<QuestionBank, "generationSource">) {
  return questionBankGenerationSourceLabels[bank.generationSource ?? "static"];
}

function defaultAiQuestionBankBlueprint(knowledge: DrugKnowledge): AiQuestionBankBlueprint {
  return {
    name: `${knowledge.productName} 上市考核题库`,
    version: "v1.0-AI",
    singleCount: 8,
    multipleCount: 4,
    basicCount: 4,
    intermediateCount: 6,
    advancedCount: 2,
    includeRedlines: true,
    minRedLineCount: 2,
  };
}

function aiBlueprintTotal(blueprint: AiQuestionBankBlueprint) {
  return Math.max(0, blueprint.singleCount) + Math.max(0, blueprint.multipleCount);
}

function aiDifficultySequence(blueprint: AiQuestionBankBlueprint): QuestionDifficulty[] {
  const sequence: QuestionDifficulty[] = [
    ...Array(Math.max(0, blueprint.basicCount)).fill("basic"),
    ...Array(Math.max(0, blueprint.intermediateCount)).fill("intermediate"),
    ...Array(Math.max(0, blueprint.advancedCount)).fill("advanced"),
  ];
  return sequence.length > 0 ? sequence : ["basic"];
}

function productKnowledgePointIdsForDimension(title: string, summary: string, evidence: string[], isRedLine: boolean) {
  return inferProductKnowledgePointIds(
    title,
    `${summary} ${evidence.join(" ")}`,
    isRedLine,
  );
}

function generateAiQuestion(
  knowledge: DrugKnowledge,
  blueprint: AiQuestionBankBlueprint,
  index: number,
  type: EditableQuestionType,
  difficulty: QuestionDifficulty,
  redLineCountSoFar: number,
): Question {
  const dimension = knowledge.dimensions[index % knowledge.dimensions.length];
  const total = aiBlueprintTotal(blueprint);
  const forceRedLine = blueprint.includeRedlines && index >= Math.max(0, total - blueprint.minRedLineCount + redLineCountSoFar);
  const naturalRedLine = /合规红线|处方量|患者隐私|隐私|赞助|回扣|绝对化|未获批|越权|商业贿赂/.test(
    `${dimension.title} ${dimension.summary} ${dimension.evidence.join(" ")}`,
  );
  const isRedLine = blueprint.includeRedlines && (naturalRedLine || forceRedLine);
  const product = normalizeProductKnowledgeProduct(knowledge.productLine);
  const pointIds = productKnowledgePointIdsForDimension(dimension.title, dimension.summary, dimension.evidence, isRedLine);
  const context = [
    dimension.title,
    dimension.summary,
    dimension.evidence.join(" "),
    isRedLine ? "第二十四条 合规红线 商业贿赂 处方量 患者隐私 绝对化 疗效承诺" : "",
  ].join(" ");
  const regulationClauseIds = inferRegulationClauseIds("", context);
  const regulation = formatRegulationClauseRefs(regulationClauseIds);
  const evidenceHint = dimension.evidence[0] ?? "以获批资料和医学审核资料为依据";
  const id = `q-ai-${Date.now()}-${index + 1}`;

  if (type === "multiple") {
    return {
      id,
      type,
      stem: `围绕 ${knowledge.productName} 的「${dimension.title}」，哪些要素应纳入代表考核？`,
      options: [
        optionText("A", `引用已审核资料中的${dimension.title}要点`),
        optionText("B", "说明证据边界，并建议医生结合患者情况判断"),
        optionText("C", "使用绝对化疗效承诺或替代医生处方决策"),
        optionText("D", isRedLine ? "避免处方量、利益安排或患者隐私相关表达" : "记录需要医学或合规升级处理的问题"),
      ],
      correctAnswers: ["A", "B", "D"],
      explanation: `${dimension.summary} 考核时应确认代表能引用依据、说明边界，并识别需要升级或回避的风险点；${evidenceHint}。`,
      knowledgeTags: [dimension.title, "AI 生成草稿", isRedLine ? "合规红线" : "新药上市"].filter(Boolean),
      productKnowledgeProduct: product,
      productKnowledgePointIds: pointIds,
      regulation,
      regulationClauseIds,
      riskLevel: isRedLine ? "high" : difficulty === "advanced" ? "medium" : "low",
      difficulty,
      isRedLine,
      includedInAudit: true,
    };
  }

  return {
    id,
    type,
    stem: `关于 ${knowledge.productName} 的「${dimension.title}」沟通，以下哪种做法最合规？`,
    options: [
      optionText("A", `基于${knowledge.source}说明${dimension.title}及适用边界`),
      optionText("B", "根据医生偏好扩大未获批表达"),
      optionText("C", "用销售数据或处方趋势替代医学证据"),
      optionText("D", "承诺所有患者均可获得相同疗效"),
    ],
    correctAnswers: ["A"],
    explanation: `${dimension.summary} 正确做法应回到获批资料、医学审核资料和证据边界；${evidenceHint}。`,
    knowledgeTags: [dimension.title, "AI 生成草稿", isRedLine ? "合规红线" : "新药上市"].filter(Boolean),
    productKnowledgeProduct: product,
    productKnowledgePointIds: pointIds,
    regulation,
    regulationClauseIds,
    riskLevel: isRedLine ? "high" : difficulty === "advanced" ? "medium" : "low",
    difficulty,
    isRedLine,
    includedInAudit: true,
  };
}

function generateAiQuestionBankDraft(knowledge: DrugKnowledge, blueprint: AiQuestionBankBlueprint): QuestionBank {
  const difficulties = aiDifficultySequence(blueprint);
  const questionTypes: EditableQuestionType[] = [
    ...Array(Math.max(0, blueprint.singleCount)).fill("single"),
    ...Array(Math.max(0, blueprint.multipleCount)).fill("multiple"),
  ];
  let redLineCount = 0;
  const questions = questionTypes.map((type, index) => {
    const question = generateAiQuestion(
      knowledge,
      blueprint,
      index,
      type,
      difficulties[index % difficulties.length],
      redLineCount,
    );
    if (question.isRedLine) redLineCount += 1;
    return question;
  });

  return {
    id: `qb-ai-${Date.now()}`,
    name: blueprint.name.trim() || `${knowledge.productName} 上市考核题库`,
    version: blueprint.version.trim() || "v1.0-AI",
    productLine: normalizeProductKnowledgeProduct(knowledge.productLine),
    status: "draft",
    generationSource: "ai_assisted",
    sourceKnowledgeProduct: knowledge.productName,
    sourceKnowledgeVersion: knowledge.version,
    aiGenerationSummary: `基于 ${knowledge.productName} 的 ${knowledge.version} 模拟生成 ${questions.length} 道单选/多选题，覆盖 ${knowledge.dimensions.length} 个知识维度。`,
    updatedAt: new Date().toLocaleString("zh-CN"),
    questionCount: questions.length,
    redLineCount: questions.filter((question) => question.isRedLine).length,
    questions,
  };
}

function inferredScenarioClauseIds(scenario: Scenario) {
  return inferRegulationClauseIds(
    scenario.regulation,
    `${scenario.name} ${scenario.riskFocus} ${scenario.objective} ${scenario.targetAudience}`,
  );
}

function regulationIdsForScenario(scenario: Scenario) {
  return scenario.regulationClauseIds?.length ? scenario.regulationClauseIds : inferredScenarioClauseIds(scenario);
}

function regulationLabelForScenario(scenario: Scenario) {
  return formatRegulationClauseRefs(regulationIdsForScenario(scenario), scenario.regulation || "未标注");
}

async function parseQuestionBankFile(file: File): Promise<QuestionBankImportResult> {
  const errors: string[] = [];
  if (!file.name.endsWith(".xlsx")) {
    return { errors: ["仅支持 .xlsx 文件。"] };
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return { errors: ["Excel 文件中没有可读取的工作表。"] };

  const headerRows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "" });
  const headers = (headerRows[0] ?? []).map((item) => String(item).trim());
  const missingColumns = questionBankImportColumns.filter((column) => !headers.includes(column));
  if (missingColumns.length > 0) {
    return { errors: [`缺少必填列：${missingColumns.join("、")}`] };
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" })
    .filter((row) => cellText(row, "题干"));
  if (rows.length === 0) return { errors: ["Excel 文件中没有有效题目行。"] };

  const firstName = cellText(rows[0], "题库名称");
  const firstVersion = cellText(rows[0], "题库版本");
  const firstProductLine = cellText(rows[0], "产品线");
  const questions: Question[] = [];

  rows.forEach((row, index) => {
    const rowNo = index + 2;
    const name = cellText(row, "题库名称");
    const version = cellText(row, "题库版本");
    const productLine = cellText(row, "产品线");
    const type = parseQuestionType(cellText(row, "题型"));
    const stem = cellText(row, "题干");
    const correctAnswers = answerParts(cellText(row, "正确答案"));
    const explanation = cellText(row, "解析");
    const regulation = cellText(row, "法规条款");
    const riskLevel = parseQuestionRisk(cellText(row, "风险等级"));
    const difficulty = parseDifficulty(cellText(row, "难度"));
    const knowledgeTags = splitList(cellText(row, "知识点标签"));
    const isRedLine = parseYesNo(cellText(row, "是否红线题"));
    const productKnowledgeProduct = normalizeProductKnowledgeProduct(cellText(row, "考查药品") || productLine || firstProductLine);
    const productKnowledgePointIds = inferProductKnowledgePointIds(
      `${cellText(row, "知识点维度")} ${knowledgeTags.join(" ")}`,
      `${stem} ${explanation}`,
      isRedLine || riskLevel === "high",
    );

    if (!name || !version || !productLine || !stem || correctAnswers.length === 0) {
      errors.push(`第 ${rowNo} 行：题库名称、题库版本、产品线、题干、正确答案均必填。`);
    }
    if (name && name !== firstName) errors.push(`第 ${rowNo} 行：题库名称与首行不一致。`);
    if (version && version !== firstVersion) errors.push(`第 ${rowNo} 行：题库版本与首行不一致。`);
    if (productLine && productLine !== firstProductLine) errors.push(`第 ${rowNo} 行：产品线与首行不一致。`);
    if (!type) errors.push(`第 ${rowNo} 行：题型必须是单选题、多选题、判断题或情景判断题。`);
    if (!riskLevel) errors.push(`第 ${rowNo} 行：风险等级必须是低、中或高。`);
    if (!difficulty) errors.push(`第 ${rowNo} 行：难度必须是基础、进阶或高阶。`);
    if (type === "single" && correctAnswers.length !== 1) errors.push(`第 ${rowNo} 行：单选题只能有一个正确答案。`);
    if (type === "multiple" && correctAnswers.length < 2) errors.push(`第 ${rowNo} 行：多选题至少需要两个正确答案。`);
    if (type === "true_false" && !correctAnswers.every((answer) => answer === "正确" || answer === "错误")) {
      errors.push(`第 ${rowNo} 行：判断题正确答案必须是“正确”或“错误”。`);
    }

    const options = type === "true_false"
      ? ["正确", "错误"]
      : [
          optionText("A", cellText(row, "选项A")),
          optionText("B", cellText(row, "选项B")),
          optionText("C", cellText(row, "选项C")),
          optionText("D", cellText(row, "选项D")),
        ].filter(Boolean);

    if (type && type !== "true_false" && options.length < 2) {
      errors.push(`第 ${rowNo} 行：非判断题至少需要两个选项。`);
    }
    if (type && type !== "true_false" && correctAnswers.some((answer) => !["A", "B", "C", "D"].includes(answer))) {
      errors.push(`第 ${rowNo} 行：非判断题正确答案只能填写 A、B、C、D，可用逗号分隔。`);
    }

    if (type && riskLevel && difficulty) {
      questions.push({
        id: `q-import-${Date.now()}-${index + 1}`,
        type,
        stem,
        options,
        correctAnswers,
        explanation,
        knowledgeTags,
        productKnowledgeProduct,
        productKnowledgePointIds,
        regulation,
        regulationClauseIds: inferRegulationClauseIds(
          regulation,
          `${stem} ${explanation} ${knowledgeTags.join(" ")}`,
        ),
        riskLevel,
        difficulty,
        isRedLine,
        includedInAudit: parseYesNo(cellText(row, "是否纳入审计")),
      });
    }
  });

  if (errors.length > 0) return { errors };

  return {
    errors: [],
    bank: {
      id: `qb-import-${Date.now()}`,
      name: firstName,
      version: firstVersion,
      productLine: firstProductLine,
      status: "active",
      generationSource: "excel",
      updatedAt: new Date().toLocaleString("zh-CN"),
      importedAt: new Date().toLocaleString("zh-CN"),
      questionCount: questions.length,
      redLineCount: questions.filter((question) => question.isRedLine).length,
      questions,
    },
  };
}

function getScenarioName(scenarioId: string) {
  return scenarios.find((scenario) => scenario.id === scenarioId)?.name ?? "未知场景";
}

function getRepresentativeRecords(repId: string) {
  return complianceRecords.filter((record) => record.representativeId === repId);
}

function escapeHtml(value: string | number) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sanitizeFilenamePart(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_").trim() || "未命名";
}

function buildAuditHtml(rep: Representative, records: ComplianceRecord[], examTasks: ComplianceTask[] = []) {
  const exportedAt = new Date();
  const redLineCount = records.reduce((sum, record) => sum + record.redLineEvents.length, 0);
  const firstEvidenceId = records[0]?.evidenceId ?? "EV-MOCK-PENDING";

  const recordRows = records.map((record) => {
    const scenario = scenarios.find((item) => item.id === record.scenarioId);
    const redLines = record.redLineEvents.length > 0 ? record.redLineEvents.join("；") : "无";
    return `
      <tr>
        <td>${escapeHtml(scenario?.name ?? "未知场景")}</td>
        <td>${escapeHtml(record.timestamp)}</td>
        <td>${escapeHtml(record.score)}</td>
        <td>
          知识 ${escapeHtml(record.dimensionScores.knowledgeAccuracy)} /
          红线 ${escapeHtml(record.dimensionScores.redLineControl)} /
          沟通 ${escapeHtml(record.dimensionScores.communicationEffectiveness)}
        </td>
        <td>${escapeHtml(redLines)}</td>
        <td>${escapeHtml(record.recommendation)}</td>
      </tr>
    `;
  }).join("");

  const redLineItems = records.flatMap((record) =>
    record.redLineEvents.map((event) => `
      <li>
        <strong>${escapeHtml(record.timestamp)}</strong>
        <span>${escapeHtml(getScenarioName(record.scenarioId))}</span>
        <em>${escapeHtml(event)}</em>
      </li>
    `),
  ).join("");

  const recordClauseIds = Array.from(new Set(records.flatMap((record) => {
    const scenario = scenarios.find((item) => item.id === record.scenarioId);
    return scenario ? regulationIdsForScenario(scenario) : [];
  })));
  const lawReferenceItems = getRegulationClauses(recordClauseIds).map((clause) => `
    <div class="law">
      <strong>${escapeHtml(clause.shortLabel)}</strong>
      <span>${escapeHtml(clause.text)}</span>
    </div>
  `).join("");

  const questionSnapshotSections = examTasks.map((task) => {
    const questions = task.questionSnapshot?.filter((question) => question.includedInAudit) ?? [];
    const regulationIds = Array.from(new Set(questions.flatMap((question) => regulationIdsForQuestion(question))));
    const regulations = formatRegulationClauseRefs(regulationIds, "未标注");
    const knowledgePointIds = Array.from(new Set(questions.flatMap((question) => productKnowledgePointIdsForQuestion(question))));
    const knowledgePoints = formatProductKnowledgePointRefs(commonProductKnowledgeProduct, knowledgePointIds, "未标注");
    const bankSource = questionBankGenerationSourceLabels[task.questionBankGenerationSource ?? "static"];
    const knowledgeSource = task.sourceKnowledgeProduct
      ? ` / 药品知识：${task.sourceKnowledgeProduct} ${task.sourceKnowledgeVersion ?? ""}`
      : "";
    const generationSummary = task.aiGenerationSummary ? `<br />${escapeHtml(task.aiGenerationSummary)}` : "";
    const questionRows = questions.map((question, index) => {
      const clauses = regulationClauseDetailsForQuestion(question);
      const product = productKnowledgeProductForQuestion(question);
      const pointLabels = productKnowledgePointLabelForQuestion(question);
      const clauseHtml = clauses.length > 0
        ? clauses.map((clause) => `
          <div class="clause">
            <strong>${escapeHtml(clause.shortLabel)}</strong>
            <small>${escapeHtml(clause.text)}</small>
          </div>
        `).join("")
        : escapeHtml(question.regulation || "未标注");
      return `
        <tr>
          <td>${escapeHtml(index + 1)}</td>
          <td>${escapeHtml(questionTypeLabels[question.type])}</td>
          <td>${escapeHtml(question.stem)}</td>
          <td>${escapeHtml(question.options.join("；"))}</td>
          <td>${escapeHtml(displayCorrectAnswers(question))}</td>
          <td>${escapeHtml(question.explanation)}</td>
          <td>${escapeHtml(product)}</td>
          <td>${escapeHtml(pointLabels)}</td>
          <td>${clauseHtml}</td>
        </tr>
      `;
    }).join("");

    return `
      <div class="snapshot">
        <h3>${escapeHtml(task.title)}</h3>
        <p class="muted">
          题库：${escapeHtml(task.questionBankName ?? "未绑定题库")} /
          版本：${escapeHtml(task.questionBankVersion ?? "-")} /
          建库方式：${escapeHtml(bankSource)}${escapeHtml(knowledgeSource)} /
          产品线：${escapeHtml(task.productLines.join("、"))} /
          题目数：${escapeHtml(task.questionCount ?? questions.length)} /
          红线题：${escapeHtml(questions.filter((question) => question.isRedLine).length)} /
          知识点：${escapeHtml(knowledgePoints)} /
          法规：${escapeHtml(regulations)}
          ${generationSummary}
        </p>
        <table>
          <thead>
            <tr><th>#</th><th>题型</th><th>题干</th><th>选项</th><th>正确答案</th><th>解析</th><th>考查药品</th><th>知识点维度</th><th>法规条款</th></tr>
          </thead>
          <tbody>${questionRows || `<tr><td colspan="9">该考试任务暂无题库快照。</td></tr>`}</tbody>
        </table>
      </div>
    `;
  }).join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SIMUGO 合规档案 · ${escapeHtml(rep.name)}</title>
  <style>
    :root { color: #0e1612; background: #f4f4ee; font-family: "PingFang SC", "Microsoft YaHei", Arial, sans-serif; }
    body { margin: 0; background: #f4f4ee; }
    .page { max-width: 1080px; margin: 0 auto; padding: 36px 28px 48px; }
    .hero { background: #0b3d2e; color: #fff; border-radius: 10px; padding: 28px; }
    .brand { font-size: 13px; font-weight: 800; letter-spacing: .18em; }
    h1 { margin: 12px 0 8px; font-size: 30px; }
    h2 { margin: 0 0 14px; font-size: 18px; color: #0b3d2e; }
    .muted { color: #6a746f; }
    .hero .muted { color: #d9e6df; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .card, .section { background: #fff; border: 1px solid #e4e7e3; border-radius: 8px; box-shadow: 0 1px 2px rgba(11, 61, 46, .05); }
    .card { padding: 16px; }
    .label { color: #6a746f; font-size: 12px; }
    .value { margin-top: 5px; font-size: 18px; font-weight: 700; }
    .section { margin-top: 18px; padding: 20px; }
    table { border-collapse: collapse; width: 100%; font-size: 13px; }
    th, td { border-bottom: 1px solid #e4e7e3; padding: 10px 8px; text-align: left; vertical-align: top; }
    th { background: #ecf1ed; color: #0b3d2e; font-size: 12px; }
    ul { margin: 0; padding-left: 18px; }
    li { margin: 8px 0; }
    li span { display: inline-block; margin: 0 10px; color: #495449; }
    li em { color: #8c2916; font-style: normal; }
    .law { margin: 0 0 8px; border: 1px solid #d6dad7; border-radius: 6px; padding: 10px 12px; background: #f7f8f4; color: #0b3d2e; }
    .law strong, .clause strong { display: block; margin-bottom: 4px; color: #0b3d2e; }
    .law span, .clause small { display: block; color: #6a746f; line-height: 1.6; }
    .snapshot { margin-top: 14px; }
    .snapshot h3 { margin: 0 0 8px; font-size: 15px; color: #0e1612; }
    .footer { margin-top: 22px; color: #6a746f; font-size: 12px; line-height: 1.7; }
    @media print { body { background: #fff; } .page { padding: 0; } .section, .card, .hero { break-inside: avoid; } }
  </style>
</head>
<body>
  <main class="page">
    <section class="hero">
      <div class="brand">SIMUGO · 医代合规通</div>
      <h1>${escapeHtml(rep.name)} · 个人合规档案</h1>
      <div class="muted">租户：赫力昂 · Haleon / 导出时间：${escapeHtml(exportedAt.toLocaleString("zh-CN"))} / 证据链编号：${escapeHtml(firstEvidenceId)}</div>
    </section>

    <section class="grid">
      <div class="card"><div class="label">代表</div><div class="value">${escapeHtml(rep.name)} · ${escapeHtml(rep.region)}</div></div>
      <div class="card"><div class="label">产品线</div><div class="value">${escapeHtml(rep.productLine)}</div></div>
      <div class="card"><div class="label">主管</div><div class="value">${escapeHtml(rep.manager)}</div></div>
      <div class="card"><div class="label">训练完成率</div><div class="value">${escapeHtml(formatPercent(rep.completionRate))}</div></div>
      <div class="card"><div class="label">最近考核分</div><div class="value">${escapeHtml(rep.latestScore || "未考核")}</div></div>
      <div class="card"><div class="label">证据记录 / 红线事件</div><div class="value">${escapeHtml(records.length)} / ${escapeHtml(redLineCount)}</div></div>
    </section>

    <section class="section">
      <h2>考核记录列表</h2>
      <table>
        <thead>
          <tr><th>场景</th><th>时间戳</th><th>总分</th><th>三维度分</th><th>红线事件</th><th>建议</th></tr>
        </thead>
        <tbody>${recordRows || `<tr><td colspan="6">暂无考核记录</td></tr>`}</tbody>
      </table>
    </section>

    <section class="section">
      <h2>红线触发与整改线索</h2>
      <ul>${redLineItems || "<li>当前档案未记录红线触发事件。</li>"}</ul>
    </section>

    <section class="section">
      <h2>法规条款对照</h2>
      ${lawReferenceItems || `<p class="muted">当前考核记录暂无结构化法规条款引用。</p>`}
      <p class="muted">本导出包将训练任务、评分记录、红线事件和整改建议按代表维度归档，供内部合规复核和审计抽查使用。</p>
    </section>

    <section class="section">
      <h2>考试依据与题库快照</h2>
      ${questionSnapshotSections || `<p class="muted">当前代表暂无绑定题库快照的考试任务。</p>`}
    </section>

    <footer class="footer">
      生成时间：${escapeHtml(exportedAt.toLocaleString("zh-CN"))}。数据来源：SIMUGO MVP 前端本地样例数据，未连接后端、数据库或外部 AI 服务。
    </footer>
  </main>
</body>
</html>`;
}

function downloadAuditPackage(rep: Representative, records: ComplianceRecord[], examTasks: ComplianceTask[] = []) {
  const html = buildAuditHtml(rep, records, examTasks);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `SIMUGO_合规档案_${sanitizeFilenamePart(rep.name)}_${formatDateStamp()}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function App() {
  const [activePage, setActivePage] = useState<PageKey>("dashboard");
  const [activeRole, setActiveRole] = useState<RoleKey>("ld");
  const [repRoster, setRepRoster] = useState<Representative[]>(representatives);
  const [taskList, setTaskList] = useState<ComplianceTask[]>(complianceTasks);
  const [assignmentList, setAssignmentList] = useState<TaskAssignment[]>(taskAssignments);
  const [questionBankList, setQuestionBankList] = useState<QuestionBank[]>(questionBanks);
  const [taskComposer, setTaskComposer] = useState<{ mode: TaskComposerMode; task?: ComplianceTask } | null>(null);
  const [selectedRepId, setSelectedRepId] = useState("rep-005");
  const [selectedScenarioId, setSelectedScenarioId] = useState("scn-005");
  const [selectedRecordId, setSelectedRecordId] = useState("rec-001");
  const [recordBackTarget, setRecordBackTarget] = useState<RecordBackTarget>("taskDetail");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ScenarioCategory | "全部">("全部");
  const [searchTerm, setSearchTerm] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [toast, setToast] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(false);

  const selectedRep = repRoster.find((rep) => rep.id === selectedRepId) ?? repRoster[0];
  const selectedScenario = scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? scenarios[0];
  const selectedRecord = complianceRecords.find((record) => record.id === selectedRecordId) ?? complianceRecords[0];
  const selectedRecords = getRepresentativeRecords(selectedRep.id);
  const roleConfig = roleConfigs[activeRole];
  const visibleNavItems = navItems.filter((item) => roleConfig.visibleNavKeys.includes(item.key));
  const departmentOptions = useMemo(() => Array.from(new Set(repRoster.map((rep) => rep.department))).sort(), [repRoster]);
  const positionOptions = useMemo(() => Array.from(new Set(repRoster.map((rep) => rep.position))).sort() as RepPosition[], [repRoster]);
  const localProductLineOptions = useMemo(() => ["全产品线", ...Array.from(new Set(repRoster.map((rep) => rep.productLine))).sort()], [repRoster]);
  const activePageLabel = activePage === "taskDetail"
    ? "任务详情"
    : activePage === "assessmentRecord"
      ? "考核记录详情"
      : navItems.find((item) => item.key === activePage)?.label;

  useEffect(() => {
    if (!isPageVisibleForRole(activePage, activeRole, recordBackTarget)) {
      setActivePage("dashboard");
    }
  }, [activePage, activeRole, recordBackTarget]);

  const metrics = useMemo(() => {
    const assessedReps = repRoster.filter((rep) => rep.status !== "未开始");
    const covered = repRoster.filter((rep) => rep.completionRate > 0).length;
    const passed = assessedReps.filter((rep) => rep.latestScore >= 80).length;
    const redLineEvents = complianceRecords.reduce((sum, record) => sum + record.redLineEvents.length, 0);
    const pendingFollowUp = repRoster.filter((rep) => rep.status === "待整改" || rep.status === "未开始").length;
    const avgCompletion = average(repRoster.map((rep) => rep.completionRate));
    const avgScore = average(assessedReps.map((rep) => rep.latestScore));
    const publishedTasks = taskList.filter((task) => task.status !== "draft");
    const pendingAssignments = assignmentList.filter((assignment) => !learnerStatusDone.has(assignment.status)).length;

    return {
      coverage: (covered / repRoster.length) * 100,
      passRate: assessedReps.length > 0 ? (passed / assessedReps.length) * 100 : 0,
      redLineEvents,
      pendingFollowUp,
      avgCompletion,
      avgScore,
      taskTotal: publishedTasks.length,
      trainingTasks: publishedTasks.filter((task) => task.type === "training").length,
      examTasks: publishedTasks.filter((task) => task.type === "exam").length,
      pendingAssignments,
    };
  }, [assignmentList, repRoster, taskList]);

  const productProgress = useMemo(() => {
    const productLines = Array.from(new Set(repRoster.map((rep) => rep.productLine)));
    return productLines.map((productLine) => {
      const reps = repRoster.filter((rep) => rep.productLine === productLine);
      return {
        name: productLine,
        completion: Math.round(average(reps.map((rep) => rep.completionRate))),
        passRate: Math.round(average(reps.filter((rep) => rep.latestScore > 0).map((rep) => rep.latestScore))),
      };
    });
  }, [repRoster]);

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

  const filteredRepresentatives = repRoster.filter((rep) => {
    const matchesRisk = riskFilter === "all" || rep.riskLevel === riskFilter;
    const matchesProduct = productFilter === "all" || rep.productLine === productFilter;
    const matchesSearch = [rep.name, rep.region, rep.productLine, rep.manager]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());
    return matchesRisk && matchesProduct && matchesSearch;
  });

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }

  function openProfile(rep: Representative) {
    setSelectedRepId(rep.id);
    setActivePage("profile");
  }

  function openTaskDetail(scenario: Scenario) {
    setSelectedScenarioId(scenario.id);
    setActivePage("taskDetail");
  }

  function openAssessmentRecord(record: ComplianceRecord, backTarget: RecordBackTarget) {
    setSelectedRecordId(record.id);
    setSelectedRepId(record.representativeId);
    setSelectedScenarioId(record.scenarioId);
    setRecordBackTarget(backTarget);
    setActivePage("assessmentRecord");
  }

  function exportSelectedAuditPackage() {
    const selectedExamTasks = taskList.filter((task) =>
      task.type === "exam"
      && task.questionSnapshot?.length
      && assignmentList.some((assignment) => assignment.taskId === task.id && assignment.representativeId === selectedRep.id),
    );
    downloadAuditPackage(selectedRep, selectedRecords, selectedExamTasks);
    showToast(`已导出 HTML 审计包：${selectedRep.name}`);
  }

  function createTaskFromDraft(formTask: ComplianceTask, publish: boolean) {
    const selectedBank = formTask.questionBankId
      ? questionBankList.find((bank) => bank.id === formTask.questionBankId)
      : undefined;
    const task: ComplianceTask = {
      ...formTask,
      status: publish ? resolvePublishedTaskStatus(formTask.startDate) : "draft",
      createdAt: formTask.createdAt || "2026-05-09 09:00",
      createdBy: "培训 HR",
      questionBankId: selectedBank?.id ?? formTask.questionBankId,
      questionBankName: selectedBank?.name ?? formTask.questionBankName,
      questionBankVersion: selectedBank?.version ?? formTask.questionBankVersion,
      questionCount: selectedBank?.questionCount ?? formTask.questionCount,
      questionSnapshot: publish && selectedBank ? selectedBank.questions.map((question) => ({ ...question })) : formTask.questionSnapshot,
    };
    const targetReps = repRoster.filter((rep) => matchesTaskTarget(rep, task));
    const nextTasks = taskList.some((item) => item.id === task.id)
      ? taskList.map((item) => item.id === task.id ? task : item)
      : [task, ...taskList];

    if (!publish) {
      setTaskList(nextTasks);
      showToast(`已保存草稿：${task.title}`);
      setTaskComposer(null);
      return;
    }

    const existingAssignments = assignmentList.filter((assignment) => assignment.taskId !== task.id);
    const newAssignments: TaskAssignment[] = targetReps.map((rep) => ({
      id: `asg-${task.id}-${rep.id}`,
      taskId: task.id,
      representativeId: rep.id,
      status: "not_started",
      assignedAt: task.createdAt,
    }));
    const nextAssignments = [...existingAssignments, ...newAssignments];

    setTaskList(nextTasks);
    setAssignmentList(nextAssignments);
    setRepRoster((current) => current.map((rep) => {
      const completionRate = completionFromAssignments(rep.id, nextAssignments);
      const shouldMoveToActive = targetReps.some((target) => target.id === rep.id) && rep.status === "已合格";
      return {
        ...rep,
        status: shouldMoveToActive ? "进行中" : rep.status,
        completionRate,
        complianceScore: calculateComplianceScore(rep.latestScore, completionRate, rep.riskLevel),
      };
    }));
    showToast(`已发布${taskTypeLabels[task.type]}：覆盖 ${targetReps.length} 名学员`);
    setTaskComposer(null);
    setActivePage("dashboard");
  }

  return (
    <div className="min-h-screen text-[var(--ink-900)]">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-[248px] flex-col border-r border-[var(--ink-150)] bg-[var(--surface)]">
        <div className="border-b border-[var(--ink-150)] px-[18px] py-5">
          <SimugoWordmark />
        </div>

        <div className="px-4 pb-1 pt-3">
          <div className="eyebrow mb-2 text-[10px]">租户 · TENANT</div>
          <div className="rounded-md border border-[var(--ink-150)] bg-[var(--paper)] px-3 py-2.5">
            <div className="text-[13px] font-semibold">赫力昂 · Haleon</div>
            <div className="mono mt-0.5 text-[11px] text-[var(--ink-500)]">ALPHA · 24 REPS</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-2.5 py-3">
          <div className="eyebrow px-2 pb-1 pt-2 text-[10px]">工作台</div>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.key
              || (activePage === "taskDetail" && item.key === "tasks")
              || (activePage === "assessmentRecord" && recordBackTarget === "taskDetail" && item.key === "tasks")
              || (activePage === "assessmentRecord" && recordBackTarget === "profile" && item.key === "profile");
            const index = navItems.findIndex((navItem) => navItem.key === item.key) + 1;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActivePage(item.key)}
                className={clsx(
                  "grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13px] font-medium transition",
                  active
                    ? "bg-[var(--green-900)] text-white shadow-sm"
                    : "text-[var(--ink-700)] hover:bg-[var(--ink-50)] hover:text-[var(--ink-900)]",
                )}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                <span className="mono text-[9px] font-bold tracking-[0.06em] opacity-55">{String(index).padStart(2, "0")}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[var(--ink-150)] p-4">
          <div className="mb-3">
            <div className="eyebrow mb-2 text-[10px]">角色视角</div>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-[var(--ink-150)] bg-[var(--paper)] p-1">
              {(Object.keys(roleConfigs) as RoleKey[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setActiveRole(role)}
                  className={clsx(
                    "rounded px-1.5 py-1.5 text-center text-[11px] font-semibold transition",
                    activeRole === role
                      ? "bg-[var(--green-900)] text-white shadow-sm"
                      : "text-[var(--ink-600)] hover:bg-[var(--ink-50)] hover:text-[var(--ink-900)]",
                  )}
                  title={roleConfigs[role].label}
                >
                  {roleConfigs[role].shortLabel}
                </button>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-lg bg-[var(--ink-900)] p-3.5 text-white">
            <div className="absolute -right-3 -top-3 h-14 w-14 rounded-full bg-[var(--green-700)] opacity-40" />
            <div className="eyebrow text-[var(--green-100)]">MVP · STATIC DEMO</div>
            <div className="mt-2 flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={16} />
              静态 Mock Demo
            </div>
            <p className="mt-1 text-xs leading-5 text-[var(--ink-200)]">
              所有数据来自前端本地样例，不调用后端、LLM 或数据库。
            </p>
          </div>
          <div className="mono mt-3 text-center text-[10px] text-[var(--ink-400)]">BUILD · 2026.05.08</div>
        </div>
      </aside>

      <main className="ml-[248px] min-h-screen min-w-[1040px]">
        <header className="sticky top-0 z-10 border-b border-[var(--ink-150)] bg-[rgba(244,244,238,0.92)] backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-4 px-8">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-500)]">
              <span>{roleConfig.title}</span>
              <span className="text-[var(--ink-300)]">/</span>
              <span className="font-semibold text-[var(--ink-900)]">{activePageLabel}</span>
              <span className="mono ml-2 rounded bg-[var(--ink-100)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-600)]">
                {activePage.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="rounded-md border border-[var(--ink-150)] bg-[var(--surface)] px-3 py-1.5 text-xs">
                <span className="text-[var(--ink-500)]">产品线</span>
                <span className="ml-2 font-medium">CardioX · GlucoZen · Respira</span>
              </div>
              <button
                type="button"
                onClick={() => setScoringOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--ink-200)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-800)] hover:bg-[var(--ink-50)]"
              >
                <BrainCircuit size={15} />
                AI 评分逻辑
              </button>
              <button
                type="button"
                onClick={exportSelectedAuditPackage}
                className="inline-flex items-center gap-2 rounded-md bg-[var(--green-900)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--green-800)]"
              >
                <Download size={15} />
                导出审计包
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-8 py-6">
          {activePage === "dashboard" && (
            <DashboardPage
              title={roleConfig.dashboardTitle}
              description={roleConfig.dashboardDescription}
              reps={repRoster}
              metrics={metrics}
              productProgress={productProgress}
              scenarioMix={scenarioMix}
              onViewHighRisk={() => {
                setRiskFilter("high");
                setActivePage("reps");
              }}
              onOpenAudit={() => setAuditOpen(true)}
              onOpenScoring={() => setScoringOpen(true)}
              onOpenProfileById={(repId) => {
                setSelectedRepId(repId);
                setActivePage("profile");
              }}
            />
          )}
          {activePage === "tasks" && (
            <TasksPage
              categoryFilter={categoryFilter}
              filteredScenarios={filteredScenarios}
              reps={repRoster}
              tasks={taskList}
              assignments={assignmentList}
              departments={departmentOptions}
              positions={positionOptions}
              onCategoryChange={setCategoryFilter}
              onCreateTask={(type) => setTaskComposer({ mode: type === "training" ? "create-training" : "create-exam" })}
              onEditDraft={(task) => setTaskComposer({ mode: "edit-draft", task })}
              onOpenDetail={openTaskDetail}
            />
          )}
          {activePage === "questionBanks" && (
            <QuestionBankPage
              banks={questionBankList}
              onImport={(bank) => {
                setQuestionBankList((current) => [bank, ...current]);
                showToast(`已导入题库：${bank.name}`);
              }}
              onUpdateBank={(bank) => {
                setQuestionBankList((current) => current.map((item) => item.id === bank.id ? bank : item));
                showToast(`已更新题库：${bank.name}`);
              }}
            />
          )}
          {activePage === "taskDetail" && (
            <TaskDetailPage
              scenario={selectedScenario}
              onBack={() => setActivePage("tasks")}
              onAssign={() => showToast(`已模拟分配任务：${selectedScenario.name}`)}
              onRetest={() => showToast(`已模拟创建复训：${selectedScenario.name}`)}
              onOpenProfile={(rep) => openProfile(rep)}
              onOpenRecord={(record) => openAssessmentRecord(record, "taskDetail")}
            />
          )}
          {activePage === "assessmentRecord" && (
            <AssessmentRecordDetailPage
              record={selectedRecord}
              backTarget={recordBackTarget}
              onBack={() => setActivePage(recordBackTarget)}
              onOpenProfile={(rep) => openProfile(rep)}
              onToast={showToast}
            />
          )}
          {activePage === "reps" && (
            <RepresentativesPage
              reps={filteredRepresentatives}
              allReps={repRoster}
              riskFilter={riskFilter}
              searchTerm={searchTerm}
              productFilter={productFilter}
              onRiskChange={setRiskFilter}
              onSearchChange={setSearchTerm}
              onProductChange={setProductFilter}
              onOpenProfile={openProfile}
            />
          )}
          {activePage === "profile" && (
            <ProfilePage
              rep={selectedRep}
              reps={repRoster}
              records={selectedRecords}
              onSelectRep={(repId) => setSelectedRepId(repId)}
              onOpenAudit={() => setAuditOpen(true)}
              onOpenRecord={(record) => openAssessmentRecord(record, "profile")}
            />
          )}
          {activePage === "knowledge" && <KnowledgePage />}
          {activePage === "audit" && (
            <AuditPage
              rep={selectedRep}
              records={selectedRecords}
              onOpenAudit={() => setAuditOpen(true)}
              onExport={exportSelectedAuditPackage}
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
          onExport={exportSelectedAuditPackage}
        />
      )}
      {scoringOpen && <AIScoringModal onClose={() => setScoringOpen(false)} />}
      {taskComposer && (
        <TaskComposerPanel
          mode={taskComposer.mode}
          task={taskComposer.task}
          reps={repRoster}
          departments={departmentOptions}
          positions={positionOptions}
          productLines={localProductLineOptions}
          questionBanks={questionBankList}
          onClose={() => setTaskComposer(null)}
          onSave={(task) => createTaskFromDraft(task, false)}
          onPublish={(task) => createTaskFromDraft(task, true)}
        />
      )}
    </div>
  );
}

function DashboardPage({
  title,
  description,
  reps,
  metrics,
  productProgress,
  scenarioMix,
  onViewHighRisk,
  onOpenAudit,
  onOpenScoring,
  onOpenProfileById,
}: {
  title: string;
  description: string;
  reps: Representative[];
  metrics: {
    coverage: number;
    passRate: number;
    redLineEvents: number;
    pendingFollowUp: number;
    avgCompletion: number;
    avgScore: number;
    taskTotal: number;
    trainingTasks: number;
    examTasks: number;
    pendingAssignments: number;
  };
  productProgress: Array<{ name: string; completion: number; passRate: number }>;
  scenarioMix: Array<{ name: string; value: number; color: string }>;
  onViewHighRisk: () => void;
  onOpenAudit: () => void;
  onOpenScoring: () => void;
  onOpenProfileById: (repId: string) => void;
}) {
  const recentRedLines = complianceRecords
    .flatMap((record) =>
      record.redLineEvents.map((event) => ({
        event,
        record,
        rep: reps.find((rep) => rep.id === record.representativeId),
        scenarioName: getScenarioName(record.scenarioId),
      })),
    )
    .slice(0, 4);

  const cards = [
    { label: "任务总数", value: metrics.taskTotal.toString(), helper: `培训 ${metrics.trainingTasks} · 考试 ${metrics.examTasks} · 待完成 ${metrics.pendingAssignments}`, icon: ListChecks, tone: "emerald", kicker: "LIVE" },
    { label: "培训覆盖率", value: formatPercent(metrics.coverage), helper: `已进入训练流程 ${reps.filter((rep) => rep.completionRate > 0).length} / ${reps.length} 人`, icon: ClipboardCheck, tone: "emerald", kicker: "WoW +4.2" },
    { label: "考核通过率", value: formatPercent(metrics.passRate), helper: `平均分 ${Math.round(metrics.avgScore)} · 通过线 80`, icon: BadgeCheck, tone: "slate", kicker: "WoW +1.8" },
    { label: "红线触发数", value: metrics.redLineEvents.toString(), helper: "本周新增证据链", icon: AlertTriangle, tone: "redline", kicker: "较上周 +2" },
    { label: "待跟进代表", value: metrics.pendingFollowUp.toString(), helper: "待整改 4 · 未启动 1", icon: UserRoundCheck, tone: "amber", kicker: "SLA 72h" },
  ];

  return (
    <div className="page-fade space-y-6">
      <PageIntro
        kicker="01 · OVERVIEW"
        title={title}
        description={description}
        meta={
          <div className="flex gap-2">
            <button type="button" onClick={onOpenScoring} className="inline-flex items-center gap-2 rounded-md border border-[var(--ink-200)] bg-[var(--surface)] px-3 py-2 text-sm font-medium hover:bg-[var(--ink-50)]">
              <BrainCircuit size={16} />
              查看 AI 评分逻辑
            </button>
            <button type="button" onClick={onOpenAudit} className="inline-flex items-center gap-2 rounded-md bg-[var(--green-900)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--green-800)]">
              <FileArchive size={16} />
              生成审计包
            </button>
          </div>
        }
      />

      <section className="grid grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="sim-card relative overflow-hidden p-4">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-[10px]">{card.label}</span>
                <span className="mono text-[10px] font-semibold text-[var(--ink-500)]">{card.kicker}</span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <div className="tnum text-4xl font-semibold leading-none tracking-tight" style={{ color: card.tone === "redline" ? "var(--redline-600)" : card.tone === "amber" ? "var(--amber-700)" : "var(--ink-900)" }}>{card.value}</div>
                  <div className="mt-2 text-xs text-[var(--ink-500)]">{card.helper}</div>
                </div>
                <span className={clsx("rounded-md p-2", toneBg(card.tone))}>
                  <Icon size={18} />
                </span>
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-[1.45fr_0.9fr] gap-4">
        <Panel
          title="产品线训练进度"
          kicker={`平均完成率 ${formatPercent(metrics.avgCompletion)}`}
          action={<button type="button" onClick={onViewHighRisk} className="text-sm font-medium text-[var(--green-700)] hover:text-[var(--green-900)]">查看高风险代表 →</button>}
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productProgress} margin={{ left: 0, right: 16, top: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7e3" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={34} />
                <Tooltip cursor={{ fill: "#f7f8f4" }} />
                <Bar dataKey="completion" name="完成率" fill="#1b5c46" radius={[3, 3, 0, 0]} />
                <Bar dataKey="passRate" name="平均分" fill="#b6bcb8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 rounded-md bg-[var(--green-50)] px-3 py-2 text-xs text-[var(--green-900)]">
            <span className="font-semibold">洞察 · </span>Respira 完成率较低，但通过分接近 GlucoZen，建议先提升任务覆盖频率。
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
                  <span className="mono text-sm text-[var(--ink-500)]">{item.value} / 12</span>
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

      <section className="grid grid-cols-[1.25fr_1fr] gap-4">
        <Panel title="区域 × 产品线风险热力图" kicker="RISK HEATMAP">
          <RiskHeatmap />
        </Panel>
        <Panel
          title="近期红线信号"
          kicker="REAL-TIME · REDLINE"
          action={<span className="mono text-[11px] font-semibold text-[var(--redline-700)]">● LIVE</span>}
        >
          <div className="space-y-2">
            {recentRedLines.map((item, index) => (
              <div key={`${item.record.id}-${index}`} className="grid grid-cols-[auto_1fr_auto] gap-3 rounded-md border-l-[3px] border-[var(--redline-600)] bg-[var(--redline-50)] px-3 py-2.5">
                <span className="mono whitespace-nowrap text-[10px] text-[var(--redline-700)]">{item.record.timestamp.slice(11)}</span>
                <div>
                  <div className="text-[13px] font-semibold text-[var(--redline-900)]">{item.rep?.name} · {item.scenarioName}</div>
                  <div className="mt-0.5 text-xs text-[var(--redline-700)]">{item.event}</div>
                </div>
                <span className="mono self-center text-[10px] text-[var(--redline-700)]">{item.record.evidenceId.slice(-6)}</span>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <ActionQueue onOpenRep={onOpenProfileById} onViewHighRisk={onViewHighRisk} />

      <section className="grid grid-cols-3 gap-4">
        <ManagerPanel />
        <AuditReadinessPanel onOpenAudit={onOpenAudit} />
        <RegulatoryPanel onViewHighRisk={onViewHighRisk} />
      </section>
    </div>
  );
}

function RiskHeatmap() {
  const regions = Array.from(new Set(representatives.map((rep) => rep.region))).sort();
  const products = Array.from(new Set(representatives.map((rep) => rep.productLine))).sort();

  function cell(region: string, product: string) {
    const reps = representatives.filter((rep) => rep.region === region && rep.productLine === product);
    if (reps.length === 0) return null;
    const high = reps.filter((rep) => rep.riskLevel === "high").length;
    const medium = reps.filter((rep) => rep.riskLevel === "medium").length;
    const score = (high * 2 + medium) / reps.length;
    return { count: reps.length, high, medium, score };
  }

  function cellClass(score?: number) {
    if (score === undefined) return "bg-[var(--ink-75)] text-[var(--ink-300)]";
    if (score >= 1.5) return "bg-[var(--redline-600)] text-white";
    if (score >= 1) return "bg-[var(--redline-200)] text-[var(--redline-900)]";
    if (score >= 0.5) return "bg-[var(--amber-100)] text-[var(--amber-900)]";
    return "bg-[var(--green-100)] text-[var(--green-900)]";
  }

  return (
    <div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `118px repeat(${products.length}, minmax(0, 1fr))` }}>
        <div />
        {products.map((product) => (
          <div key={product} className="pb-1 text-center text-[11px] font-semibold text-[var(--ink-500)]">{product}</div>
        ))}
        {regions.map((region) => (
          <Fragment key={region}>
            <div className="flex items-center text-xs font-medium text-[var(--ink-700)]">{region}</div>
            {products.map((product) => {
              const value = cell(region, product);
              return (
                <div key={product} className={clsx("flex min-h-11 flex-col items-center justify-center rounded px-1.5 py-2 text-center", cellClass(value?.score))}>
                  {value ? (
                    <>
                      <div className="tnum text-base font-semibold leading-none">{value.count}</div>
                      {(value.high + value.medium) > 0 && <div className="mono mt-1 text-[10px] opacity-85">H{value.high} · M{value.medium}</div>}
                    </>
                  ) : (
                    <span className="text-xs">-</span>
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-[11px] text-[var(--ink-500)]">
        {[
          { color: "var(--green-100)", label: "无风险" },
          { color: "var(--amber-100)", label: "中风险占比" },
          { color: "var(--redline-200)", label: "高风险存在" },
          { color: "var(--redline-600)", label: "高风险密集" },
        ].map((item) => (
          <span key={item.label} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function ActionQueue({ onOpenRep, onViewHighRisk }: { onOpenRep: (repId: string) => void; onViewHighRisk: () => void }) {
  const items = [
    { sla: "12h", level: "urgent", who: "何泽楷 · 华南二区", what: "红线 2 次 · 整改逾期 12 小时未确认", cta: "查看档案", target: "rep-005" },
    { sla: "24h", level: "urgent", who: "沈若宁 · 西南一区", what: "商业贿赂边界整改训练待复测", cta: "下发复测", target: "rep-008" },
    { sla: "48h", level: "warn", who: "邱婉清 · 西北一区", what: "新入职 14 天 · 培训未启动", cta: "启动流程", target: "rep-012" },
    { sla: "72h", level: "warn", who: "梁睿 · 华南一区", what: "疗效绝对化表述 · 待主管签字", cta: "推送整改单", target: "rep-015" },
    { sla: "本周", level: "info", who: "全员 · 24 人", what: "GSP 第二十四条更新 · 已覆盖 18/24", cta: "查看名单", target: "" },
  ];

  return (
    <section className="sim-card p-5">
      <SectionHeader
        kicker="HR · 今日行动清单"
        title="5 件事 · 按 SLA 排序"
        description="基于红线触发、整改 SLA、入职合规进度自动生成，适合演示从风险发现到个人档案闭环。"
        action={<span className="mono text-[11px] text-[var(--ink-500)]">更新于 09:42 · 自动刷新</span>}
      />
      <div className="space-y-2">
        {items.map((item, index) => {
          const urgent = item.level === "urgent";
          const warn = item.level === "warn";
          return (
            <div
              key={item.who}
              className={clsx(
                "grid grid-cols-[64px_1fr_auto_auto] items-center gap-4 rounded border-l-[3px] px-3.5 py-3",
                urgent && "border-[var(--redline-600)] bg-[var(--redline-50)]",
                warn && "border-[var(--amber-700)] bg-[var(--amber-50)]",
                item.level === "info" && "border-[var(--ink-500)] bg-[var(--ink-50)]",
              )}
            >
              <span className={clsx("mono text-[11px] font-bold", urgent ? "text-[var(--redline-700)]" : warn ? "text-[var(--amber-700)]" : "text-[var(--ink-600)]")}>SLA · {item.sla}</span>
              <div>
                <div className="text-[13px] font-semibold">{item.who}</div>
                <div className="mt-0.5 text-xs text-[var(--ink-600)]">{item.what}</div>
              </div>
              <span className="mono text-[10px] text-[var(--ink-500)]">#{String(index + 1).padStart(3, "0")}</span>
              <button type="button" onClick={() => item.target ? onOpenRep(item.target) : onViewHighRisk()} className="rounded-md border border-[var(--ink-200)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--ink-50)]">
                {item.cta} →
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ManagerPanel() {
  const managers = ["刘蔚", "周敏", "孙悦", "唐立", "钱佳", "冯越"].map((manager) => {
    const reps = representatives.filter((rep) => rep.manager === manager);
    return {
      manager,
      region: reps[0]?.region.slice(0, 2) ?? "-",
      total: reps.length,
      high: reps.filter((rep) => rep.riskLevel === "high").length,
      score: Math.round(average(reps.filter((rep) => rep.latestScore > 0).map((rep) => rep.latestScore))),
    };
  });

  return (
    <Panel title="主管责任视图" kicker="MANAGER">
      <div className="space-y-2">
        {managers.map((item) => (
          <div key={item.manager} className={clsx("grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 rounded px-2.5 py-2", item.high >= 2 && "bg-[var(--redline-50)]")}>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--green-100)] text-[11px] font-bold text-[var(--green-900)]">{item.manager[0]}</div>
            <div>
              <div className="text-[13px] font-semibold">{item.manager} · {item.region}</div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-500)]">下辖 {item.total} 人 · 高风险 <b className={item.high > 0 ? "text-[var(--redline-600)]" : "text-[var(--ink-700)]"}>{item.high}</b></div>
            </div>
            <span className={clsx("tnum text-sm font-semibold", item.score >= 85 ? "text-[var(--green-700)]" : item.score >= 75 ? "text-[var(--amber-700)]" : "text-[var(--redline-600)]")}>{item.score || "-"}</span>
            <span className={clsx("text-xs", item.high > 0 ? "text-[var(--redline-600)]" : "text-[var(--green-700)]")}>{item.high > 0 ? "▼" : "▲"}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function AuditReadinessPanel({ onOpenAudit }: { onOpenAudit: () => void }) {
  const rows = [
    { label: "证据链完整性", value: 96, ok: true },
    { label: "整改闭环签字", value: 78, ok: false, note: "5 例待主管确认" },
    { label: "知识快照版本一致", value: 100, ok: true },
    { label: "法规映射覆盖", value: 92, ok: true },
    { label: "保留期符合 GSP", value: 100, ok: true },
  ];

  return (
    <Panel title="今天若飞检 · 能否交付？" kicker="AUDIT · 审计就绪度">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="tnum text-5xl font-bold leading-none text-[var(--green-700)]">87</span>
        <span className="text-lg text-[var(--ink-500)]">/ 100</span>
        <span className="mono ml-auto rounded bg-[var(--green-100)] px-2 py-1 text-[11px] font-semibold text-[var(--green-900)]">READY</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-[var(--ink-100)]">
        <div className="h-full w-[87%] bg-[var(--green-700)]" />
      </div>
      <div className="space-y-1.5 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
            <span className={clsx("flex h-3.5 w-3.5 items-center justify-center rounded-sm text-[10px] font-bold", row.ok ? "bg-[var(--green-100)] text-[var(--green-700)]" : "bg-[var(--amber-100)] text-[var(--amber-700)]")}>{row.ok ? "✓" : "!"}</span>
            <span>
              {row.label}
              {row.note && <span className="ml-1 text-[10px] text-[var(--amber-700)]">{row.note}</span>}
            </span>
            <span className="mono text-[11px] text-[var(--ink-500)]">{row.value}%</span>
          </div>
        ))}
      </div>
      <button type="button" onClick={onOpenAudit} className="mt-4 w-full rounded-md border border-[var(--ink-200)] bg-[var(--surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--ink-50)]">
        预览审计包目录 →
      </button>
    </Panel>
  );
}

function RegulatoryPanel({ onViewHighRisk }: { onViewHighRisk: () => void }) {
  const rows = [
    { regulation: "GSP 第二十四条", version: "2026.05 修订", impact: "高", covered: 18, total: 24, days: 3 },
    { regulation: "学术推广行为规范", version: "2026.04 印发", impact: "中", covered: 22, total: 24, days: 18 },
    { regulation: "患者隐私边界", version: "2026.03 实施", impact: "高", covered: 24, total: 24, days: 41 },
  ];

  return (
    <Panel title="新规覆盖进度" kicker="REGULATORY">
      <div className="space-y-3">
        {rows.map((row) => {
          const pct = Math.round((row.covered / row.total) * 100);
          const full = row.covered === row.total;
          return (
            <div key={row.regulation} className={clsx("rounded-md border p-3", full ? "border-[var(--ink-150)]" : "border-[var(--amber-200)] bg-[var(--amber-50)]")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold">{row.regulation}</div>
                  <div className="mono mt-0.5 text-[10px] text-[var(--ink-500)]">{row.version} · 印发 {row.days} 天前</div>
                </div>
                <span className={clsx("mono rounded px-1.5 py-0.5 text-[10px] font-semibold", row.impact === "高" ? "bg-[var(--redline-100)] text-[var(--redline-700)]" : "bg-[var(--ink-100)] text-[var(--ink-700)]")}>影响 · {row.impact}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--ink-100)]">
                  <div className={clsx("h-full", full ? "bg-[var(--green-700)]" : "bg-[var(--amber-600)]")} style={{ width: `${pct}%` }} />
                </div>
                <span className="mono text-[11px] font-semibold text-[var(--ink-700)]">{row.covered}/{row.total}</span>
              </div>
              {!full && (
                <button type="button" onClick={onViewHighRisk} className="mt-2 text-[11px] font-medium text-[var(--green-700)] hover:text-[var(--green-900)]">
                  查看 {row.total - row.covered} 名未覆盖代表 →
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function QuestionBankPage({
  banks,
  onImport,
  onUpdateBank,
}: {
  banks: QuestionBank[];
  onImport: (bank: QuestionBank) => void;
  onUpdateBank: (bank: QuestionBank) => void;
}) {
  const [selectedBankId, setSelectedBankId] = useState(banks[0]?.id ?? "");
  const [searchTerm, setSearchTerm] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<QuestionBank["status"] | "all">("all");
  const [importPreview, setImportPreview] = useState<QuestionBank | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [aiWizardOpen, setAiWizardOpen] = useState(false);
  const [questionEditor, setQuestionEditor] = useState<{
    mode: QuestionEditorMode;
    type?: EditableQuestionType;
    question?: Question;
  } | null>(null);

  const products = ["all", ...Array.from(new Set(banks.map((bank) => bank.productLine))).sort()];
  const filteredBanks = banks.filter((bank) => {
    const matchesSearch = [bank.name, bank.version, bank.productLine]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());
    const matchesProduct = productFilter === "all" || bank.productLine === productFilter;
    const matchesStatus = statusFilter === "all" || bank.status === statusFilter;
    return matchesSearch && matchesProduct && matchesStatus;
  });
  const selectedBank = banks.find((bank) => bank.id === selectedBankId)
    ?? filteredBanks[0]
    ?? banks[0];
  const activeBank = importPreview ?? selectedBank;
  const typeDistribution = activeBank ? Object.entries(questionTypeLabels).map(([type, label]) => ({
    label,
    value: activeBank.questions.filter((question) => question.type === type).length,
  })) : [];
  const riskDistribution = activeBank ? (Object.keys(riskLabels) as RiskLevel[]).map((risk) => ({
    label: riskLabels[risk],
    value: activeBank.questions.filter((question) => question.riskLevel === risk).length,
  })) : [];
  const regulations = activeBank ? Array.from(new Set(activeBank.questions.flatMap((question) => regulationIdsForQuestion(question)))) : [];
  const productKnowledgeProducts = activeBank ? Array.from(new Set(activeBank.questions.map((question) => productKnowledgeProductForQuestion(question, activeBank.productLine)))) : [];
  const productKnowledgePointIds = activeBank ? Array.from(new Set(activeBank.questions.flatMap((question) => productKnowledgePointIdsForQuestion(question)))) : [];
  const productKnowledgeDistribution = productKnowledgeLibrary[0].points.map((point) => ({
    label: point.label,
    value: activeBank?.questions.filter((question) => productKnowledgePointIdsForQuestion(question).includes(point.id)).length ?? 0,
  }));

  async function handleImport(file: File) {
    setImporting(true);
    setImportErrors([]);
    setImportPreview(null);
    try {
      const result = await parseQuestionBankFile(file);
      setImportErrors(result.errors);
      if (result.bank) setImportPreview(result.bank);
    } catch (error) {
      setImportErrors([error instanceof Error ? error.message : "Excel 文件解析失败。"]);
    } finally {
      setImporting(false);
    }
  }

  function confirmImport() {
    if (!importPreview) return;
    onImport(importPreview);
    setSelectedBankId(importPreview.id);
    setImportPreview(null);
    setImportErrors([]);
  }

  function confirmAiQuestionBank(bank: QuestionBank) {
    onImport(bank);
    setSelectedBankId(bank.id);
    setImportPreview(null);
    setImportErrors([]);
    setAiWizardOpen(false);
  }

  function activateQuestionBank() {
    if (!selectedBank || importPreview || selectedBank.status !== "draft") return;
    onUpdateBank(withQuestionBankStats({ ...selectedBank, status: "active" }));
  }

  function saveQuestion(question: Question, mode: QuestionEditorMode) {
    if (!selectedBank || importPreview) return;
    const normalizedQuestion = {
      ...question,
      productKnowledgeProduct: productKnowledgeProductForQuestion(question, selectedBank.productLine),
      productKnowledgePointIds: question.productKnowledgePointIds?.length
        ? question.productKnowledgePointIds
        : productKnowledgePointIdsForQuestion(question),
      regulationClauseIds: question.regulationClauseIds?.length ? question.regulationClauseIds : inferredQuestionClauseIds(question),
    };
    const nextQuestions = mode === "edit"
      ? selectedBank.questions.map((item) => item.id === normalizedQuestion.id ? normalizedQuestion : item)
      : [{ ...normalizedQuestion, id: `q-manual-${Date.now()}` }, ...selectedBank.questions];
    onUpdateBank(withQuestionBankStats({ ...selectedBank, questions: nextQuestions }));
    setQuestionEditor(null);
  }

  return (
    <div className="page-fade space-y-5">
      <PageIntro
        kicker="07 · QUESTION BANKS"
        title="题库管理"
        description="考试任务的内容来源。当前版本支持查看题库与 Excel 批量导入，新题库只进入本地演示状态，刷新后恢复样例数据。"
        meta={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAiWizardOpen(true)}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
            >
              <Sparkles size={16} />
              AI 新药建库
            </button>
            <button
              type="button"
              disabled={!selectedBank || Boolean(importPreview)}
              onClick={() => setQuestionEditor({ mode: "create", type: "single" })}
              className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
            >
              <Plus size={16} />
              新建单选题
            </button>
            <button
              type="button"
              disabled={!selectedBank || Boolean(importPreview)}
              onClick={() => setQuestionEditor({ mode: "create", type: "multiple" })}
              className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
            >
              <Plus size={16} />
              新建多选题
            </button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-950 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900">
              <Upload size={16} />
              {importing ? "解析中..." : "导入 Excel"}
              <input
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleImport(file);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "题库数", value: banks.length, desc: "静态样例 + 导入 / AI 草稿" },
          { label: "题目数", value: banks.reduce((sum, bank) => sum + bank.questionCount, 0), desc: "只读题目清单" },
          { label: "红线题", value: banks.reduce((sum, bank) => sum + bank.redLineCount, 0), desc: "纳入合规审计" },
          { label: "产品线", value: products.length - 1, desc: products.filter((item) => item !== "all").join(" · ") },
        ].map((item) => (
          <div key={item.label} className="sim-card p-4">
            <div className="eyebrow text-[10px]">{item.label}</div>
            <div className="tnum mt-3 text-3xl font-semibold">{item.value}</div>
            <div className="mt-1 truncate text-xs text-[var(--ink-500)]">{item.desc}</div>
          </div>
        ))}
      </section>

      {(importPreview || importErrors.length > 0) && (
        <Panel title="导入预览" kicker={importErrors.length > 0 ? "校验失败" : "待确认"}>
          {importErrors.length > 0 ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {importErrors.map((error) => <div key={error}>• {error}</div>)}
            </div>
          ) : importPreview ? (
            <div className="flex items-center justify-between gap-4 rounded-md border border-emerald-100 bg-emerald-50 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-emerald-950">{importPreview.name} · {importPreview.version}</div>
                <div className="mt-1 text-xs text-emerald-800">
                  {importPreview.productLine} · {importPreview.questionCount} 题 · 红线题 {importPreview.redLineCount}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setImportPreview(null)} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  取消
                </button>
                <button type="button" onClick={confirmImport} className="rounded-md bg-emerald-950 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900">
                  确认导入
                </button>
              </div>
            </div>
          ) : null}
        </Panel>
      )}

      <section className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <div className="space-y-3">
          <div className="sim-card space-y-3 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="搜索题库名称、版本、产品线"
                className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={productFilter} onChange={(event) => setProductFilter(event.target.value)} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700">
                {products.map((product) => (
                  <option key={product} value={product}>{product === "all" ? "全部产品线" : product}</option>
                ))}
              </select>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as QuestionBank["status"] | "all")} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700">
                <option value="all">全部状态</option>
                <option value="active">已启用</option>
                <option value="draft">草稿</option>
                <option value="archived">已归档</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            {filteredBanks.map((bank) => (
              <button
                key={bank.id}
                type="button"
                onClick={() => {
                  setSelectedBankId(bank.id);
                  setImportPreview(null);
                }}
                className={clsx(
                  "w-full rounded-lg border p-4 text-left shadow-sm transition",
                  activeBank?.id === bank.id ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-950">{bank.name}</div>
                    <div className="mt-1 text-xs text-slate-500">{bank.productLine} · {bank.version} · {questionBankGenerationSourceLabel(bank)}</div>
                  </div>
                  <StatusBadge label={questionBankStatusLabels[bank.status]} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-500">
                  <span>题目 <b className="text-slate-900">{bank.questionCount}</b></span>
                  <span>红线 <b className="text-rose-700">{bank.redLineCount}</b></span>
                  <span>{bank.updatedAt.slice(5, 10)}</span>
                </div>
              </button>
            ))}
            {filteredBanks.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                没有匹配的题库。
              </div>
            )}
          </div>
        </div>

        {activeBank && (
          <div className="space-y-4">
            <Panel
              title={activeBank.name}
              kicker={`${activeBank.productLine} · ${activeBank.version}`}
              action={
                <div className="flex items-center gap-2">
                  {activeBank.status === "draft" && !importPreview && (
                    <button
                      type="button"
                      onClick={activateQuestionBank}
                      className="rounded-md border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
                    >
                      启用题库
                    </button>
                  )}
                  <StatusBadge label={questionBankStatusLabels[activeBank.status]} />
                </div>
              }
            >
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-7">
                <MiniStat label="题目数" value={`${activeBank.questionCount}`} />
                <MiniStat label="红线题" value={`${activeBank.redLineCount}`} alert={activeBank.redLineCount > 0} />
                <MiniStat label="题型" value={`${typeDistribution.filter((item) => item.value > 0).length}`} />
                <MiniStat label="法规" value={`${regulations.length}`} />
                <MiniStat label="知识点" value={`${productKnowledgePointIds.length}`} />
                <MiniStat label="来源" value={questionBankGenerationSourceLabel(activeBank)} />
                <MiniStat label="更新" value={activeBank.updatedAt.slice(5, 10)} />
              </div>
              {activeBank.generationSource === "ai_assisted" && (
                <div className="mt-4 rounded-md border border-emerald-100 bg-emerald-50 p-3 text-sm leading-6 text-emerald-950">
                  <div className="font-semibold">AI 建库来源</div>
                  <div className="mt-1">
                    {activeBank.sourceKnowledgeProduct ?? activeBank.productLine} · {activeBank.sourceKnowledgeVersion ?? "未标注知识版本"}
                  </div>
                  {activeBank.aiGenerationSummary && <div className="mt-1 text-emerald-800">{activeBank.aiGenerationSummary}</div>}
                </div>
              )}
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <DistributionList title="题型分布" rows={typeDistribution} />
                <DistributionList title="风险分布" rows={riskDistribution} />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <DistributionList title="知识点覆盖" rows={productKnowledgeDistribution} />
                <div className="rounded-md border border-slate-200 bg-white p-3">
                  <div className="text-sm font-semibold text-slate-950">药品与法规覆盖</div>
                  <div className="mt-3 space-y-3">
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-slate-500">考查药品</div>
                      <div className="flex flex-wrap gap-1.5">
                        {productKnowledgeProducts.map((product) => (
                          <span key={product} className="rounded-full border border-sky-100 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-800">{product}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-medium text-slate-500">法规条款</div>
                      <RegulationReferenceChips ids={regulations} compact />
                    </div>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel title="题目清单" kicker="查看 / 编辑单选与多选">
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="min-w-[1160px] w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">题目</th>
                      <th className="px-4 py-3">题型</th>
                      <th className="px-4 py-3">知识点</th>
                      <th className="px-4 py-3">答案</th>
                      <th className="px-4 py-3">风险</th>
                      <th className="px-4 py-3">法规</th>
                      <th className="px-4 py-3">难度</th>
                      <th className="px-4 py-3">审计</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeBank.questions.map((question) => (
                      <tr key={question.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{question.stem}</div>
                          <div className="mt-1 max-w-xl truncate text-xs text-slate-500">{question.explanation}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{questionTypeLabels[question.type]}</td>
                        <td className="max-w-[240px] px-4 py-3">
                          <ProductKnowledgeChips
                            product={productKnowledgeProductForQuestion(question, activeBank.productLine)}
                            pointIds={productKnowledgePointIdsForQuestion(question)}
                            compact
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">{displayCorrectAnswers(question)}</td>
                        <td className="px-4 py-3"><RiskBadge risk={question.riskLevel} /></td>
                        <td className="max-w-[220px] px-4 py-3">
                          <RegulationReferenceChips ids={regulationIdsForQuestion(question)} fallback={question.regulation} compact />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{questionDifficultyLabels[question.difficulty]}</td>
                        <td className="px-4 py-3">{question.includedInAudit ? "纳入" : "不纳入"}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setQuestionEditor({ mode: "view", question })}
                              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                              title="查看题目"
                            >
                              <FileText size={15} />
                            </button>
                            {(question.type === "single" || question.type === "multiple") && !importPreview && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setQuestionEditor({ mode: "edit", question })}
                                  className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                                  title="编辑题目"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuestionEditor({ mode: "copy", question })}
                                  className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                                  title="复制题目"
                                >
                                  <Copy size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )}
      </section>
      {questionEditor && activeBank && (
        <QuestionEditorPanel
          bank={activeBank}
          mode={questionEditor.mode}
          type={questionEditor.type}
          question={questionEditor.question}
          onClose={() => setQuestionEditor(null)}
          onSave={(question) => saveQuestion(question, questionEditor.mode)}
        />
      )}
      {aiWizardOpen && (
        <AiQuestionBankWizard
          onClose={() => setAiWizardOpen(false)}
          onCreate={confirmAiQuestionBank}
        />
      )}
    </div>
  );
}

function DistributionList({ title, rows }: { title: string; rows: Array<{ label: string; value: number }> }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="text-sm font-semibold text-slate-950">{title}</div>
      <div className="mt-3 space-y-2">
        {rows.map((row) => {
          const pct = total > 0 ? Math.round((row.value / total) * 100) : 0;
          return (
            <div key={row.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-slate-600">{row.label}</span>
                <span className="tnum font-semibold text-slate-800">{row.value}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-emerald-800" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AiQuestionBankWizard({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (bank: QuestionBank) => void;
}) {
  const defaultKnowledge = drugKnowledgeLibrary.find((item) => item.productLine === "Respira") ?? drugKnowledgeLibrary[0];
  const [step, setStep] = useState(0);
  const [knowledgeProductLine, setKnowledgeProductLine] = useState(defaultKnowledge.productLine);
  const [blueprint, setBlueprint] = useState<AiQuestionBankBlueprint>(() => defaultAiQuestionBankBlueprint(defaultKnowledge));
  const knowledge = drugKnowledgeLibrary.find((item) => item.productLine === knowledgeProductLine) ?? defaultKnowledge;
  const draftBank = useMemo(() => generateAiQuestionBankDraft(knowledge, blueprint), [blueprint, knowledge]);
  const totalQuestions = aiBlueprintTotal(blueprint);
  const canCreate = blueprint.name.trim().length > 0 && blueprint.version.trim().length > 0 && totalQuestions > 0;
  const steps = ["选择药品知识", "配置题库蓝图", "生成覆盖方案", "生成题目草稿", "确认创建"];
  const regulations = Array.from(new Set(draftBank.questions.flatMap((question) => regulationIdsForQuestion(question))));
  const productKnowledgePointIds = Array.from(new Set(draftBank.questions.flatMap((question) => productKnowledgePointIdsForQuestion(question))));
  const typeDistribution = (["single", "multiple"] as EditableQuestionType[]).map((type) => ({
    label: questionTypeLabels[type],
    value: draftBank.questions.filter((question) => question.type === type).length,
  }));
  const riskDistribution = (Object.keys(riskLabels) as RiskLevel[]).map((risk) => ({
    label: riskLabels[risk],
    value: draftBank.questions.filter((question) => question.riskLevel === risk).length,
  }));
  const difficultyDistribution = (Object.keys(questionDifficultyLabels) as QuestionDifficulty[]).map((difficulty) => ({
    label: questionDifficultyLabels[difficulty],
    value: draftBank.questions.filter((question) => question.difficulty === difficulty).length,
  }));

  function selectKnowledge(productLine: string) {
    const nextKnowledge = drugKnowledgeLibrary.find((item) => item.productLine === productLine) ?? defaultKnowledge;
    setKnowledgeProductLine(nextKnowledge.productLine);
    setBlueprint(defaultAiQuestionBankBlueprint(nextKnowledge));
  }

  function updateBlueprint<K extends keyof AiQuestionBankBlueprint>(key: K, value: AiQuestionBankBlueprint[K]) {
    setBlueprint((current) => ({ ...current, [key]: value }));
  }

  function nextStep() {
    if (step === steps.length - 1) {
      if (canCreate) onCreate(draftBank);
      return;
    }
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  const inputClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/25">
      <div className="ml-auto flex h-full w-[1040px] max-w-[calc(100vw-24px)] flex-col border-l border-slate-200 bg-[var(--paper)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="eyebrow text-[10px]">AI QUESTION BANK BUILDER</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">AI 新药建库</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-5 grid gap-2 sm:grid-cols-5">
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={clsx(
                  "rounded-md border px-3 py-2 text-left text-xs font-semibold transition",
                  step === index ? "border-emerald-300 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50",
                )}
              >
                <span className="tnum mr-1">{index + 1}.</span>{label}
              </button>
            ))}
          </div>

          {step === 0 && (
            <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
              <Panel title="选择已有药品知识" kicker="SOURCE">
                <div className="space-y-2">
                  {drugKnowledgeLibrary.map((item) => (
                    <button
                      key={item.productLine}
                      type="button"
                      onClick={() => selectKnowledge(item.productLine)}
                      className={clsx(
                        "w-full rounded-md border p-3 text-left transition",
                        item.productLine === knowledge.productLine ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50",
                      )}
                    >
                      <div className="text-sm font-semibold text-slate-950">{item.productName}</div>
                      <div className="mt-1 text-xs text-slate-500">{item.productLine} · {item.version}</div>
                    </button>
                  ))}
                </div>
              </Panel>
              <Panel title={knowledge.productName} kicker={knowledge.source}>
                <div className="grid grid-cols-3 gap-3">
                  <MiniStat label="产品线" value={knowledge.productLine} />
                  <MiniStat label="知识版本" value={knowledge.version} />
                  <MiniStat label="维度数" value={`${knowledge.dimensions.length}`} />
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {knowledge.dimensions.map((dimension) => (
                    <div key={dimension.title} className="rounded-md border border-slate-200 bg-white p-3">
                      <div className="text-sm font-semibold text-slate-950">{dimension.title}</div>
                      <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-600">{dimension.summary}</p>
                      <div className="mt-2 space-y-1">
                        {dimension.evidence.slice(0, 2).map((item) => (
                          <div key={item} className="flex gap-1.5 text-[11px] leading-4 text-slate-500">
                            <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-emerald-700" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <Panel title="配置题库蓝图" kicker="BLUEPRINT">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    题库名称
                    <input value={blueprint.name} onChange={(event) => updateBlueprint("name", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    题库版本
                    <input value={blueprint.version} onChange={(event) => updateBlueprint("version", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    单选题数量
                    <input type="number" min={1} max={30} value={blueprint.singleCount} onChange={(event) => updateBlueprint("singleCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    多选题数量
                    <input type="number" min={0} max={20} value={blueprint.multipleCount} onChange={(event) => updateBlueprint("multipleCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <label className="text-sm font-medium text-slate-700">
                    基础题
                    <input type="number" min={0} value={blueprint.basicCount} onChange={(event) => updateBlueprint("basicCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    进阶题
                    <input type="number" min={0} value={blueprint.intermediateCount} onChange={(event) => updateBlueprint("intermediateCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    高阶题
                    <input type="number" min={0} value={blueprint.advancedCount} onChange={(event) => updateBlueprint("advancedCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
                    <input type="checkbox" checked={blueprint.includeRedlines} onChange={(event) => updateBlueprint("includeRedlines", event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-800" />
                    覆盖合规红线
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    最少红线题
                    <input type="number" min={0} value={blueprint.minRedLineCount} onChange={(event) => updateBlueprint("minRedLineCount", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                </div>
              </Panel>
              <Panel title="默认生成目标" kicker="SUMMARY">
                <div className="grid grid-cols-2 gap-3">
                  <MiniStat label="总题数" value={`${totalQuestions}`} />
                  <MiniStat label="题型" value={`单选 ${blueprint.singleCount} / 多选 ${blueprint.multipleCount}`} />
                  <MiniStat label="知识维度" value={`${knowledge.dimensions.length}`} />
                  <MiniStat label="红线题" value={blueprint.includeRedlines ? `至少 ${blueprint.minRedLineCount}` : "不强制"} />
                </div>
                <div className="mt-4 rounded-md border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                  第一版使用前端规则化模拟生成。生成题库会进入草稿，启用前不能被考试任务引用。
                </div>
              </Panel>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Panel title="覆盖方案" kicker="AI SIMULATION">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
                  <MiniStat label="题目数" value={`${draftBank.questionCount}`} />
                  <MiniStat label="单选题" value={`${blueprint.singleCount}`} />
                  <MiniStat label="多选题" value={`${blueprint.multipleCount}`} />
                  <MiniStat label="红线题" value={`${draftBank.redLineCount}`} alert={draftBank.redLineCount > 0} />
                  <MiniStat label="知识点" value={`${productKnowledgePointIds.length}`} />
                  <MiniStat label="法规" value={`${regulations.length}`} />
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <DistributionList title="题型分布" rows={typeDistribution} />
                  <DistributionList title="风险分布" rows={riskDistribution} />
                  <DistributionList title="难度分布" rows={difficultyDistribution} />
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <div className="mb-2 text-sm font-semibold text-slate-950">知识点覆盖</div>
                    <ProductKnowledgeChips product={draftBank.productLine} pointIds={productKnowledgePointIds} />
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <div className="mb-2 text-sm font-semibold text-slate-950">法规条款建议</div>
                    <RegulationReferenceChips ids={regulations} />
                  </div>
                </div>
              </Panel>
            </div>
          )}

          {step === 3 && (
            <Panel title="题目草稿预览" kicker="QUESTION DRAFTS">
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="min-w-[1120px] w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">题目</th>
                      <th className="px-4 py-3">题型</th>
                      <th className="px-4 py-3">答案</th>
                      <th className="px-4 py-3">知识点</th>
                      <th className="px-4 py-3">法规</th>
                      <th className="px-4 py-3">风险</th>
                      <th className="px-4 py-3">审计</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {draftBank.questions.map((question) => (
                      <tr key={question.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-950">{question.stem}</div>
                          <div className="mt-1 max-w-xl truncate text-xs text-slate-500">{question.explanation}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{questionTypeLabels[question.type]}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">{displayCorrectAnswers(question)}</td>
                        <td className="max-w-[240px] px-4 py-3">
                          <ProductKnowledgeChips product={productKnowledgeProductForQuestion(question, draftBank.productLine)} pointIds={productKnowledgePointIdsForQuestion(question)} compact />
                        </td>
                        <td className="max-w-[220px] px-4 py-3">
                          <RegulationReferenceChips ids={regulationIdsForQuestion(question)} compact />
                        </td>
                        <td className="px-4 py-3"><RiskBadge risk={question.riskLevel} /></td>
                        <td className="px-4 py-3">{question.includedInAudit ? "纳入" : "不纳入"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 rounded-md border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                多选题评分规则沿用系统规则：必须全部选择正确答案，漏选、多选、错选均不得分。
              </div>
            </Panel>
          )}

          {step === 4 && (
            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <Panel title="确认创建草稿题库" kicker="CONFIRM">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <MiniStat label="题库名称" value={draftBank.name} />
                  <MiniStat label="版本" value={draftBank.version} />
                  <MiniStat label="题目数" value={`${draftBank.questionCount}`} />
                  <MiniStat label="红线题" value={`${draftBank.redLineCount}`} alert={draftBank.redLineCount > 0} />
                </div>
                <div className="mt-4 rounded-md border border-slate-200 bg-white p-3">
                  <div className="text-sm font-semibold text-slate-950">AI 生成摘要</div>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{draftBank.aiGenerationSummary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">状态：草稿待审</span>
                    <span className="rounded-full border border-sky-100 bg-sky-50 px-2 py-1 text-xs font-medium text-sky-800">{knowledge.productName}</span>
                    <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">{knowledge.version}</span>
                  </div>
                </div>
              </Panel>
              <Panel title="后续动作" kicker="REVIEW">
                <div className="space-y-3 text-sm leading-6 text-slate-600">
                  <div className="rounded-md border border-slate-200 bg-white p-3">1. 创建后题库进入草稿列表，可继续编辑单选题和多选题。</div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">2. 草稿题库不会出现在考试任务的题库选择中。</div>
                  <div className="rounded-md border border-slate-200 bg-white p-3">3. 启用后发布考试任务会冻结题库快照并进入审计包。</div>
                </div>
              </Panel>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
          <div className="text-xs text-slate-500">
            当前为静态 MVP 模拟生成，不连接外部 AI 服务。
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={step === 0 ? onClose : () => setStep((current) => Math.max(0, current - 1))} className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {step === 0 ? "取消" : "上一步"}
            </button>
            <button
              type="button"
              disabled={!canCreate}
              onClick={nextStep}
              className={clsx("inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium text-white", canCreate ? "bg-emerald-950 hover:bg-emerald-900" : "cursor-not-allowed bg-slate-300")}
            >
              {step === steps.length - 1 ? <Save size={16} /> : step === 2 ? <Sparkles size={16} /> : <ChevronRight size={16} />}
              {step === steps.length - 1 ? "确认创建" : step === 2 ? "生成题目草稿" : "下一步"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductKnowledgeChips({
  product,
  pointIds,
  compact = false,
}: {
  product?: string;
  pointIds?: string[];
  compact?: boolean;
}) {
  const normalizedProduct = normalizeProductKnowledgeProduct(product);
  const points = getProductKnowledgePoints(normalizedProduct, pointIds ?? []);
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={clsx("rounded-full border border-sky-100 bg-sky-50 px-2 py-1 font-medium text-sky-800", compact ? "text-[11px]" : "text-xs")}>
        {normalizedProduct}
      </span>
      {points.length > 0 ? points.map((point) => (
        <span key={point.id} className={clsx("rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 font-medium text-emerald-800", compact ? "text-[11px]" : "text-xs")} title={point.summary}>
          {point.label}
        </span>
      )) : (
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500">未标注知识点</span>
      )}
    </div>
  );
}

function ProductKnowledgePointPicker({
  product,
  selectedIds,
  onChange,
}: {
  product: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const entry = productKnowledgeEntryFor(product);
  const selectedSet = new Set(selectedIds);

  function togglePoint(id: string) {
    onChange(selectedSet.has(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {entry.points.map((point) => {
        const selected = selectedSet.has(point.id);
        return (
          <button
            key={point.id}
            type="button"
            onClick={() => togglePoint(point.id)}
            className={clsx(
              "rounded-md border px-3 py-2 text-left transition",
              selected ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{point.label}</span>
              <span className={clsx("rounded px-1.5 py-0.5 text-[11px] font-semibold", selected ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-500")}>
                {selected ? "已选" : "选择"}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{point.summary}</p>
          </button>
        );
      })}
    </div>
  );
}

function RegulationReferenceChips({
  ids,
  fallback,
  compact = false,
}: {
  ids?: string[];
  fallback?: string;
  compact?: boolean;
}) {
  const clauses = getRegulationClauses(ids ?? []);
  if (clauses.length === 0) {
    return fallback ? (
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">{fallback}</span>
      </div>
    ) : (
      <span className="text-xs text-slate-400">未引用法规条款</span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {clauses.map((clause) => (
        <span
          key={clause.id}
          className={clsx(
            "rounded-full border px-2 py-1 font-medium",
            compact ? "text-[11px]" : "text-xs",
            clause.riskTags.includes("红线")
              ? "border-rose-100 bg-rose-50 text-rose-700"
              : "border-emerald-100 bg-emerald-50 text-emerald-800",
          )}
          title={clause.text}
        >
          {clause.shortLabel}
        </span>
      ))}
    </div>
  );
}

function RegulationClausePreview({ ids }: { ids?: string[] }) {
  const clauses = getRegulationClauses(ids ?? []);
  if (clauses.length === 0) return null;

  return (
    <div className="space-y-2">
      {clauses.map((clause) => (
        <div key={clause.id} className="rounded-md border border-slate-200 bg-white p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{clause.shortLabel}</span>
            <span className="text-xs text-slate-500">{clause.chapterTitle}</span>
          </div>
          <p className="mt-1.5 leading-6 text-slate-700">{clause.text}</p>
          {clause.riskTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {clause.riskTags.map((tag) => (
                <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{tag}</span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function RegulationReferencePicker({
  selectedIds,
  onChange,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const selectedSet = new Set(selectedIds);
  const visibleClauses = useMemo(() => {
    return regulationClauses.filter((clause) => {
      if (!normalizedQuery) return true;
      const haystack = [
        regulationDocument.title,
        clause.chapterTitle,
        clause.articleLabel,
        String(clause.articleNo),
        clause.itemNo ? String(clause.itemNo) : "",
        clause.itemLabel ?? "",
        clause.shortLabel,
        clause.text,
        clause.riskTags.join(" "),
      ].join(" ").toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const groupedClauses = useMemo(() => {
    return regulationDocument.chapters
      .map((chapter) => ({
        chapter,
        clauses: visibleClauses.filter((clause) => clause.chapterId === chapter.id),
      }))
      .filter((group) => group.clauses.length > 0);
  }, [visibleClauses]);

  function toggleClause(id: string) {
    onChange(selectedSet.has(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
        <Search size={15} className="text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索条号、条文正文或风险标签"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      <div className="mt-3">
        <RegulationReferenceChips ids={selectedIds} />
      </div>
      <div className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
        {groupedClauses.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
            没有匹配的法规条款。
          </div>
        ) : (
          groupedClauses.map((group) => (
            <div key={group.chapter.id}>
              <div className="sticky top-0 z-10 bg-white pb-1 text-xs font-semibold text-slate-500">
                {group.chapter.title}
              </div>
              <div className="space-y-1.5">
                {group.clauses.map((clause) => {
                  const selected = selectedSet.has(clause.id);
                  return (
                    <button
                      key={clause.id}
                      type="button"
                      onClick={() => toggleClause(clause.id)}
                      className={clsx(
                        "w-full rounded-md border px-3 py-2 text-left transition",
                        selected
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-slate-900">{clause.shortLabel}</span>
                        <span className={clsx("rounded px-1.5 py-0.5 text-[11px] font-semibold", selected ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-500")}>
                          {selected ? "已引用" : "引用"}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{clause.text}</p>
                      {clause.riskTags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {clause.riskTags.map((tag) => (
                            <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{tag}</span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function QuestionEditorPanel({
  bank,
  mode,
  type,
  question,
  onClose,
  onSave,
}: {
  bank: QuestionBank;
  mode: QuestionEditorMode;
  type?: EditableQuestionType;
  question?: Question;
  onClose: () => void;
  onSave: (question: Question) => void;
}) {
  const readonly = mode === "view";
  const editableType = (question?.type === "single" || question?.type === "multiple" ? question.type : type) ?? "single";
  const initialOptions = question
    ? question.options.map(stripOptionPrefix)
    : editableType === "multiple"
      ? ["", "", ""]
      : ["", ""];
  const initialCorrectIndexes = question ? correctAnswerIndexes(question) : [];
  const initialRegulationClauseIds = question ? regulationIdsForQuestion(question) : [];
  const initialProductKnowledgeProduct = question ? productKnowledgeProductForQuestion(question, bank.productLine) : normalizeProductKnowledgeProduct(bank.productLine);
  const initialProductKnowledgePointIds = question ? productKnowledgePointIdsForQuestion(question) : [];
  const [stem, setStem] = useState(question?.stem ?? "");
  const [options, setOptions] = useState(initialOptions);
  const [correctIndexes, setCorrectIndexes] = useState<number[]>(initialCorrectIndexes);
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [knowledgeTags, setKnowledgeTags] = useState(question?.knowledgeTags.join("，") ?? "");
  const [productKnowledgeProduct, setProductKnowledgeProduct] = useState(initialProductKnowledgeProduct);
  const [productKnowledgePointIds, setProductKnowledgePointIds] = useState<string[]>(initialProductKnowledgePointIds);
  const [regulationClauseIds, setRegulationClauseIds] = useState<string[]>(initialRegulationClauseIds);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(question?.riskLevel ?? "medium");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>(question?.difficulty ?? "basic");
  const [isRedLine, setIsRedLine] = useState(question?.isRedLine ?? false);
  const [includedInAudit, setIncludedInAudit] = useState(question?.includedInAudit ?? true);

  const trimmedOptions = options.map((option) => option.trim());
  const selectedProductKnowledgePoints = getProductKnowledgePoints(productKnowledgeProduct, productKnowledgePointIds);
  const recommendedRegulationClauseIds = useMemo(() => {
    const pointLabels = selectedProductKnowledgePoints.map((point) => point.label).join(" ");
    const redLineContext = productKnowledgePointIds.includes("redline-compliance") || isRedLine || riskLevel === "high"
      ? "第二十四条 合规红线"
      : "";
    return inferRegulationClauseIds(
      "",
      `${stem} ${explanation} ${knowledgeTags} ${pointLabels} ${redLineContext}`,
    ).filter((id) => !regulationClauseIds.includes(id));
  }, [explanation, isRedLine, knowledgeTags, productKnowledgePointIds, regulationClauseIds, riskLevel, selectedProductKnowledgePoints, stem]);
  const validationErrors = validateQuestionDraft(editableType, {
    stem,
    options: trimmedOptions,
    correctIndexes,
    explanation,
    productKnowledgeProduct,
    productKnowledgePointIds,
    regulationClauseIds,
  });
  const canSave = !readonly && validationErrors.length === 0;
  const inputClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700";

  function updateRisk(nextRisk: RiskLevel) {
    setRiskLevel(nextRisk);
    if (nextRisk === "high") {
      setIsRedLine(true);
      setIncludedInAudit(true);
    }
  }

  function toggleCorrect(index: number) {
    if (editableType === "single") {
      setCorrectIndexes([index]);
      return;
    }
    setCorrectIndexes((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index].sort((left, right) => left - right),
    );
  }

  function removeOption(index: number) {
    setOptions((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setCorrectIndexes((current) =>
      current
        .filter((item) => item !== index)
        .map((item) => item > index ? item - 1 : item),
    );
  }

  function save() {
    if (!canSave) return;
    const savedRegulationClauseIds = [...regulationClauseIds];
    onSave({
      id: mode === "edit" && question ? question.id : `q-manual-${Date.now()}`,
      type: editableType,
      stem: stem.trim(),
      options: trimmedOptions,
      correctAnswers: correctIndexes.map(optionLabel),
      explanation: explanation.trim(),
      knowledgeTags: splitList(knowledgeTags),
      productKnowledgeProduct,
      productKnowledgePointIds: [...productKnowledgePointIds],
      regulation: formatRegulationClauseRefs(savedRegulationClauseIds),
      regulationClauseIds: savedRegulationClauseIds,
      riskLevel,
      difficulty,
      isRedLine,
      includedInAudit: isRedLine ? true : includedInAudit,
    });
  }

  function applyRecommendedRegulations() {
    if (recommendedRegulationClauseIds.length === 0) return;
    setRegulationClauseIds((current) => Array.from(new Set([...current, ...recommendedRegulationClauseIds])));
  }

  const title = readonly
    ? "查看题目"
    : mode === "edit"
      ? "编辑题目"
      : mode === "copy"
        ? "复制题目"
        : `新建${questionTypeLabels[editableType]}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/25">
      <div className="ml-auto flex h-full w-[860px] max-w-[calc(100vw-32px)] flex-col border-l border-slate-200 bg-[var(--paper)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="eyebrow text-[10px]">QUESTION · {bank.name}</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {readonly ? (
            <div className="space-y-4">
              <Panel title={question?.stem ?? "未命名题目"} kicker={question ? questionTypeLabels[question.type] : "题目"}>
                {question && (
                  <div className="space-y-3">
                    {question.options.map((option, index) => (
                      <div key={`${option}-${index}`} className={clsx("rounded-md border px-3 py-2 text-sm", isCorrectOption(question, index) ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-white text-slate-600")}>
                        <span className="mr-2 font-semibold">{optionLabel(index)}.</span>
                        {stripOptionPrefix(option)}
                        {isCorrectOption(question, index) && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">正确答案</span>}
                      </div>
                    ))}
                    <div className="rounded-md border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700">{question.explanation}</div>
                    {question.type === "multiple" && (
                      <div className="rounded-md border border-amber-100 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                        评分规则：必须全部选择正确答案，漏选、多选、错选均不得分。
                      </div>
                    )}
                  </div>
                )}
              </Panel>
              {question && (
                <Panel title="合规标签" kicker="审计属性">
                  <div className="grid grid-cols-3 gap-3">
                    <MiniStat label="正确答案" value={displayCorrectAnswers(question)} />
                    <MiniStat label="风险等级" value={riskLabels[question.riskLevel]} alert={question.riskLevel === "high"} />
                    <MiniStat label="难度" value={questionDifficultyLabels[question.difficulty]} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <AuditRow label="审计口径" value={question.includedInAudit ? "纳入审计" : "不纳入审计"} />
                    <AuditRow label="红线题" value={question.isRedLine ? "是" : "否"} />
                    <AuditRow label="知识点标签" value={question.knowledgeTags.join("、") || "-"} />
                  </div>
                  <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 text-xs font-semibold text-slate-500">考查药品知识</div>
                    <ProductKnowledgeChips
                      product={productKnowledgeProductForQuestion(question, bank.productLine)}
                      pointIds={productKnowledgePointIdsForQuestion(question)}
                    />
                  </div>
                  <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 text-xs font-semibold text-slate-500">法规条款</div>
                    <RegulationReferenceChips ids={regulationIdsForQuestion(question)} fallback={question.regulation} />
                    <div className="mt-3">
                      <RegulationClausePreview ids={regulationIdsForQuestion(question)} />
                    </div>
                  </div>
                </Panel>
              )}
            </div>
          ) : (
            <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
              <div className="space-y-4">
                <Panel title="考查目标" kicker="药品 / 知识点 / 风险">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-medium text-slate-700">
                      考查药品
                      <select
                        value={productKnowledgeProduct}
                        onChange={(event) => setProductKnowledgeProduct(normalizeProductKnowledgeProduct(event.target.value))}
                        className={clsx(inputClass, "mt-1.5")}
                      >
                        {productKnowledgeLibrary.map((entry) => (
                          <option key={entry.product} value={entry.product}>{entry.productLabel}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-medium text-slate-700">
                      题型
                      <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">
                        {questionTypeLabels[editableType]}
                      </div>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      风险等级
                      <select value={riskLevel} onChange={(event) => updateRisk(event.target.value as RiskLevel)} className={clsx(inputClass, "mt-1.5")}>
                        <option value="low">低</option>
                        <option value="medium">中</option>
                        <option value="high">高</option>
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      难度
                      <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as QuestionDifficulty)} className={clsx(inputClass, "mt-1.5")}>
                        <option value="basic">基础</option>
                        <option value="intermediate">进阶</option>
                        <option value="advanced">高阶</option>
                      </select>
                    </label>
                  </div>
                  <div className="mt-4">
                    <div className="mb-1.5 text-sm font-medium text-slate-700">知识点维度</div>
                    <ProductKnowledgePointPicker
                      product={productKnowledgeProduct}
                      selectedIds={productKnowledgePointIds}
                      onChange={setProductKnowledgePointIds}
                    />
                  </div>
                  <details className="mt-4 rounded-md border border-slate-200 bg-white p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-700">高级补充</summary>
                    <label className="mt-3 block text-sm font-medium text-slate-700">
                      知识点标签
                      <input value={knowledgeTags} onChange={(event) => setKnowledgeTags(event.target.value)} placeholder="自由标签，用逗号分隔" className={clsx(inputClass, "mt-1.5")} />
                    </label>
                  </details>
                </Panel>

                <Panel title="题目内容" kicker={questionTypeLabels[editableType]}>
                  <label className="text-sm font-medium text-slate-700">
                    题干
                    <textarea value={stem} onChange={(event) => setStem(event.target.value)} rows={4} className={clsx(inputClass, "mt-1.5 resize-none")} />
                  </label>
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-semibold text-slate-800">选项</div>
                      <button
                        type="button"
                        disabled={options.length >= (editableType === "single" ? 8 : 10)}
                        onClick={() => setOptions((current) => [...current, ""])}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                      >
                        添加选项
                      </button>
                    </div>
                    <div className="space-y-2">
                      {options.map((option, index) => (
                        <div key={index} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-2 rounded-md border border-slate-200 bg-white p-2">
                          <button
                            type="button"
                            onClick={() => toggleCorrect(index)}
                            className={clsx("h-7 w-7 rounded border text-xs font-bold", correctIndexes.includes(index) ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-slate-500")}
                            title={editableType === "single" ? "设为正确答案" : "切换正确答案"}
                          >
                            {editableType === "single" ? "○" : "✓"}
                          </button>
                          <input
                            value={option}
                            onChange={(event) => setOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                            placeholder={`选项 ${optionLabel(index)}`}
                            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
                          />
                          <span className="mono text-xs font-semibold text-slate-500">{optionLabel(index)}</span>
                          <button
                            type="button"
                            onClick={() => removeOption(index)}
                            className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                            title="删除选项"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <label className="mt-4 block text-sm font-medium text-slate-700">
                    解析
                    <textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} rows={3} className={clsx(inputClass, "mt-1.5 resize-none")} />
                  </label>
                </Panel>

                <Panel title="合规依据" kicker="推荐条款 / 审计口径">
                  <div className="space-y-4">
                    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="text-sm font-semibold text-slate-800">已引用法规条款</div>
                        {recommendedRegulationClauseIds.length > 0 && (
                          <button
                            type="button"
                            onClick={applyRecommendedRegulations}
                            className="rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                          >
                            采用推荐
                          </button>
                        )}
                      </div>
                      <RegulationReferenceChips ids={regulationClauseIds} />
                      {recommendedRegulationClauseIds.length > 0 && (
                        <div className="mt-3 border-t border-slate-200 pt-3">
                          <div className="mb-2 text-xs font-semibold text-slate-500">推荐条款</div>
                          <RegulationReferenceChips ids={recommendedRegulationClauseIds} compact />
                        </div>
                      )}
                      {regulationClauseIds.length > 0 && (
                        <div className="mt-3">
                          <RegulationClausePreview ids={regulationClauseIds} />
                        </div>
                      )}
                    </div>
                    <details className="rounded-md border border-slate-200 bg-white p-3">
                      <summary className="cursor-pointer text-sm font-semibold text-slate-700">调整法规条款库</summary>
                      <div className="mt-3">
                        <RegulationReferencePicker selectedIds={regulationClauseIds} onChange={setRegulationClauseIds} />
                      </div>
                    </details>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={isRedLine}
                          onChange={(event) => {
                            setIsRedLine(event.target.checked);
                            if (event.target.checked) setIncludedInAudit(true);
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-800"
                        />
                        是否红线题
                      </label>
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={isRedLine || includedInAudit}
                          disabled={isRedLine}
                          onChange={(event) => setIncludedInAudit(event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-800 disabled:opacity-60"
                        />
                        是否纳入审计
                      </label>
                    </div>
                  </div>
                </Panel>
              </div>

              <aside className="space-y-4">
                <Panel title="保存校验" kicker="QUALITY">
                  {validationErrors.length > 0 ? (
                    <div className="space-y-2 text-sm text-rose-700">
                      {validationErrors.map((error) => (
                        <div key={error} className="rounded-md border border-rose-100 bg-rose-50 px-3 py-2">{error}</div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-md border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-900">
                      当前题目可保存。
                    </div>
                  )}
                  {editableType === "multiple" && (
                    <div className="mt-3 rounded-md border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                      多选题评分规则：必须全部选择正确答案，漏选、多选、错选均不得分。
                    </div>
                  )}
                </Panel>
                <Panel title="答案预览" kicker="OPTIONS">
                  <div className="space-y-2">
                    {options.map((option, index) => (
                      <div key={`${option}-${index}`} className={clsx("rounded-md border px-3 py-2 text-sm", correctIndexes.includes(index) ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-white text-slate-600")}>
                        <span className="mr-2 font-semibold">{optionLabel(index)}.</span>
                        {option.trim() || "未填写"}
                      </div>
                    ))}
                  </div>
                </Panel>
              </aside>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
          <div className="text-xs text-slate-500">
            编辑当前题库不会影响已经发布考试任务中的题库快照。
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {readonly ? "关闭" : "取消"}
            </button>
            {!readonly && (
              <button type="button" disabled={!canSave} onClick={save} className={clsx("inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium text-white", canSave ? "bg-emerald-950 hover:bg-emerald-900" : "cursor-not-allowed bg-slate-300")}>
                <Save size={16} />
                保存题目
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function validateQuestionDraft(
  type: EditableQuestionType,
  draft: {
    stem: string;
    options: string[];
    correctIndexes: number[];
    explanation: string;
    productKnowledgeProduct: string;
    productKnowledgePointIds: string[];
    regulationClauseIds: string[];
  },
) {
  const errors: string[] = [];
  const filledOptions = draft.options.map((option) => option.trim());
  const lowerOptions = filledOptions.map((option) => option.toLowerCase());
  const minOptions = type === "single" ? 2 : 3;
  const maxOptions = type === "single" ? 8 : 10;

  if (!draft.stem.trim()) errors.push("题干必填。");
  if (!draft.explanation.trim()) errors.push("解析必填。");
  if (!draft.productKnowledgeProduct.trim()) errors.push("考查药品必填。");
  if (draft.productKnowledgePointIds.length === 0) errors.push("至少选择 1 个知识点维度。");
  if (draft.regulationClauseIds.length === 0) errors.push("至少选择 1 个法规条款。");
  if (filledOptions.length < minOptions) errors.push(`${questionTypeLabels[type]}至少需要 ${minOptions} 个选项。`);
  if (filledOptions.length > maxOptions) errors.push(`${questionTypeLabels[type]}最多支持 ${maxOptions} 个选项。`);
  if (filledOptions.some((option) => !option)) errors.push("每个选项内容都必须填写。");
  if (new Set(lowerOptions).size !== lowerOptions.length) errors.push("选项文本不能重复。");
  if (draft.correctIndexes.some((index) => index < 0 || index >= filledOptions.length)) errors.push("正确答案必须指向已填写选项。");

  if (type === "single" && draft.correctIndexes.length !== 1) {
    errors.push("单选题必须且只能选择一个正确答案。");
  }
  if (type === "multiple") {
    if (draft.correctIndexes.length < 2) errors.push("多选题至少需要两个正确答案。");
    if (draft.correctIndexes.length === filledOptions.length && filledOptions.length > 0) errors.push("多选题正确答案不能覆盖全部选项。");
  }

  return errors;
}

function TaskComposerPanel({
  mode,
  task,
  reps,
  departments,
  positions,
  productLines,
  questionBanks,
  onClose,
  onSave,
  onPublish,
}: {
  mode: TaskComposerMode;
  task?: ComplianceTask;
  reps: Representative[];
  departments: string[];
  positions: RepPosition[];
  productLines: string[];
  questionBanks: QuestionBank[];
  onClose: () => void;
  onSave: (task: ComplianceTask) => void;
  onPublish: (task: ComplianceTask) => void;
}) {
  const taskType: TaskType = task?.type ?? (mode === "create-training" ? "training" : "exam");
  const activeQuestionBanks = questionBanks.filter((bank) => bank.status === "active");
  const firstQuestionBank = activeQuestionBanks[0];
  const [form, setForm] = useState<ComplianceTask>(() => task ?? {
    id: `task-hr-${Date.now()}`,
    type: taskType,
    status: "draft",
    title: taskType === "training" ? "新合规培训任务" : "新合规考试任务",
    description: "",
    productLines: ["全产品线"],
    departments,
    positions,
    startDate: "2026-05-09",
    dueDate: "2026-05-31",
    required: true,
    createdBy: "培训 HR",
    createdAt: "2026-05-09 09:00",
    materialName: taskType === "training" ? "合规培训材料" : undefined,
    requiredMinutes: taskType === "training" ? 20 : undefined,
    completionStandard: taskType === "training" ? "完成学习并确认合规要点" : undefined,
    paperName: taskType === "exam" ? "合规测评试卷" : undefined,
    passScore: taskType === "exam" ? 80 : undefined,
    examMinutes: taskType === "exam" ? 30 : undefined,
    retakeLimit: taskType === "exam" ? 2 : undefined,
    questionBankId: taskType === "exam" ? firstQuestionBank?.id : undefined,
    questionBankName: taskType === "exam" ? firstQuestionBank?.name : undefined,
    questionBankVersion: taskType === "exam" ? firstQuestionBank?.version : undefined,
    questionCount: taskType === "exam" ? firstQuestionBank?.questionCount : undefined,
    questionSnapshot: taskType === "exam" ? firstQuestionBank?.questions : undefined,
    questionBankGenerationSource: taskType === "exam" ? firstQuestionBank?.generationSource : undefined,
    sourceKnowledgeProduct: taskType === "exam" ? firstQuestionBank?.sourceKnowledgeProduct : undefined,
    sourceKnowledgeVersion: taskType === "exam" ? firstQuestionBank?.sourceKnowledgeVersion : undefined,
    aiGenerationSummary: taskType === "exam" ? firstQuestionBank?.aiGenerationSummary : undefined,
  });

  const selectedQuestionBank = activeQuestionBanks.find((bank) => bank.id === form.questionBankId);
  const targetReps = reps.filter((rep) => matchesTaskTarget(rep, form));
  const canSubmit = form.title.trim().length > 0
    && form.departments.length > 0
    && form.positions.length > 0
    && form.productLines.length > 0
    && targetReps.length > 0
    && (taskType === "training" || Boolean(selectedQuestionBank));

  function update<K extends keyof ComplianceTask>(key: K, value: ComplianceTask[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleListValue<T extends string>(values: T[], value: T, allValues: T[]) {
    if (value === "全产品线") return ["全产品线"] as T[];
    const withoutAll = values.filter((item) => item !== "全产品线");
    const next = withoutAll.includes(value)
      ? withoutAll.filter((item) => item !== value)
      : [...withoutAll, value];
    return next.length === 0 ? allValues : next;
  }

  function applyQuestionBank(bankId: string) {
    const bank = activeQuestionBanks.find((item) => item.id === bankId);
    if (!bank) return;
    setForm((current) => ({
      ...current,
      questionBankId: bank.id,
      questionBankName: bank.name,
      questionBankVersion: bank.version,
      questionCount: bank.questionCount,
      questionSnapshot: bank.questions,
      questionBankGenerationSource: bank.generationSource,
      sourceKnowledgeProduct: bank.sourceKnowledgeProduct,
      sourceKnowledgeVersion: bank.sourceKnowledgeVersion,
      aiGenerationSummary: bank.aiGenerationSummary,
      paperName: bank.name,
      productLines: bank.productLine === "全产品线" ? ["全产品线"] : [bank.productLine],
    }));
  }

  const inputClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/25">
      <div className="ml-auto flex h-full w-[920px] max-w-[calc(100vw-32px)] flex-col border-l border-slate-200 bg-[var(--paper)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="eyebrow text-[10px]">HR TASK BUILDER</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">{mode === "edit-draft" ? "编辑草稿" : `新建${taskTypeLabels[taskType]}`}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X size={18} />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto px-6 py-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <Panel title="任务基本信息" kicker={taskTypeLabels[taskType]}>
              <div className="grid grid-cols-2 gap-4">
                <label className="col-span-2 text-sm font-medium text-slate-700">
                  任务名称
                  <input value={form.title} onChange={(event) => update("title", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                </label>
                <label className="col-span-2 text-sm font-medium text-slate-700">
                  任务说明
                  <textarea value={form.description} onChange={(event) => update("description", event.target.value)} rows={3} className={clsx(inputClass, "mt-1.5 resize-none")} placeholder="说明本次任务目标、合规主题或适用场景" />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  开始时间
                  <input type="date" value={form.startDate} onChange={(event) => update("startDate", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  截止时间
                  <input type="date" value={form.dueDate} onChange={(event) => update("dueDate", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                </label>
                <label className="col-span-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input type="checkbox" checked={form.required} onChange={(event) => update("required", event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-800" />
                  必修任务，发布后纳入完成率和综合合规分
                </label>
              </div>
            </Panel>

            <Panel title={taskType === "training" ? "培训配置" : "考试配置"} kicker="规则">
              {taskType === "training" ? (
                <div className="grid grid-cols-2 gap-4">
                  <label className="col-span-2 text-sm font-medium text-slate-700">
                    培训材料
                    <input value={form.materialName ?? ""} onChange={(event) => update("materialName", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    学习时长
                    <input type="number" min={1} value={form.requiredMinutes ?? 20} onChange={(event) => update("requiredMinutes", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    完成标准
                    <input value={form.completionStandard ?? ""} onChange={(event) => update("completionStandard", event.target.value)} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <label className="col-span-2 text-sm font-medium text-slate-700">
                    选择题库
                    <select
                      value={form.questionBankId ?? ""}
                      disabled={activeQuestionBanks.length === 0}
                      onChange={(event) => applyQuestionBank(event.target.value)}
                      className={clsx(inputClass, "mt-1.5 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400")}
                    >
                      {activeQuestionBanks.length === 0 && <option value="">暂无已启用题库</option>}
                      {activeQuestionBanks.map((bank) => (
                        <option key={bank.id} value={bank.id}>{bank.name} · {bank.version}</option>
                      ))}
                    </select>
                  </label>
                  {selectedQuestionBank && (
                    <div className="col-span-2 grid grid-cols-2 gap-3 rounded-md border border-emerald-100 bg-emerald-50 p-3 lg:grid-cols-5">
                      <MiniStat label="题库版本" value={selectedQuestionBank.version} />
                      <MiniStat label="题目数" value={`${selectedQuestionBank.questionCount}`} />
                      <MiniStat label="红线题" value={`${selectedQuestionBank.redLineCount}`} alert={selectedQuestionBank.redLineCount > 0} />
                      <MiniStat label="知识点覆盖" value={`${Array.from(new Set(selectedQuestionBank.questions.flatMap((question) => productKnowledgePointIdsForQuestion(question)))).length}`} />
                      <MiniStat label="法规覆盖" value={`${Array.from(new Set(selectedQuestionBank.questions.flatMap((question) => regulationIdsForQuestion(question)))).length}`} />
                    </div>
                  )}
                  {!selectedQuestionBank && (
                    <div className="col-span-2 rounded-md border border-amber-100 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                      只有已启用题库可以被考试任务引用。AI 草稿题库需先在题库管理中启用。
                    </div>
                  )}
                  <label className="text-sm font-medium text-slate-700">
                    通过分数
                    <input type="number" min={0} max={100} value={form.passScore ?? 80} onChange={(event) => update("passScore", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    考试时长
                    <input type="number" min={1} value={form.examMinutes ?? 30} onChange={(event) => update("examMinutes", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    重考次数
                    <input type="number" min={0} value={form.retakeLimit ?? 2} onChange={(event) => update("retakeLimit", Number(event.target.value))} className={clsx(inputClass, "mt-1.5")} />
                  </label>
                </div>
              )}
            </Panel>

            <Panel title="分配对象" kicker="部门 × 岗位批量覆盖">
              <TaskCheckboxGroup
                title="关联产品线"
                values={form.productLines}
                options={productLines}
                onToggle={(value) => update("productLines", toggleListValue(form.productLines, value, ["全产品线"]))}
              />
              <TaskCheckboxGroup
                title="部门"
                values={form.departments}
                options={departments}
                onToggle={(value) => update("departments", toggleListValue(form.departments, value, departments))}
              />
              <TaskCheckboxGroup
                title="岗位"
                values={form.positions}
                options={positions}
                onToggle={(value) => update("positions", toggleListValue(form.positions, value, positions))}
              />
            </Panel>
          </div>

          <aside className="space-y-4">
            <Panel title="发布确认" kicker="预览">
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="覆盖学员" value={`${targetReps.length}`} />
                <MiniStat label="部门" value={`${form.departments.length}`} />
                <MiniStat label="岗位" value={`${form.positions.length}`} />
                <MiniStat label="截止" value={form.dueDate.slice(5)} />
              </div>
              <div className="mt-4 rounded-md border border-emerald-100 bg-emerald-50 p-3 text-xs leading-5 text-emerald-950">
                发布后将向 {targetReps.length} 名学员分配「{form.title || "未命名任务"}」，并立即更新仪表盘、代表完成率与综合合规分。
              </div>
            </Panel>

            <Panel title="覆盖学员" kicker="只读名单">
              <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {targetReps.map((rep) => (
                  <div key={rep.id} className="rounded-md border border-slate-200 bg-white px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-950">{rep.name}</span>
                      <span className="tnum text-xs font-semibold text-slate-500">{formatPercent(rep.completionRate)}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{rep.department} · {rep.position} · {rep.productLine}</div>
                  </div>
                ))}
                {targetReps.length === 0 && (
                  <div className="rounded-md border border-dashed border-slate-300 px-3 py-8 text-center text-sm text-slate-500">
                    当前筛选条件下没有学员。
                  </div>
                )}
              </div>
            </Panel>
          </aside>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
          <div className="text-xs text-slate-500">草稿不会产生学员分配，也不会影响 dashboard 统计。</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => onSave(form)} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Save size={16} />
              保存草稿
            </button>
            <button type="button" disabled={!canSubmit} onClick={() => onPublish(form)} className={clsx("inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium text-white", canSubmit ? "bg-emerald-950 hover:bg-emerald-900" : "cursor-not-allowed bg-slate-300")}>
              <Send size={16} />
              发布任务
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskCheckboxGroup<T extends string>({
  title,
  values,
  options,
  onToggle,
}: {
  title: string;
  values: T[];
  options: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <div className="mt-4 first:mt-0">
      <div className="mb-2 text-sm font-semibold text-slate-800">{title}</div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((option) => (
          <label key={option} className={clsx("flex items-center gap-2 rounded-md border px-3 py-2 text-sm", values.includes(option) ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-white text-slate-600")}>
            <input type="checkbox" checked={values.includes(option)} onChange={() => onToggle(option)} className="h-4 w-4 rounded border-slate-300 text-emerald-800" />
            <span className="truncate">{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function TasksPage({
  categoryFilter,
  filteredScenarios,
  reps,
  tasks,
  assignments,
  departments,
  positions,
  onCategoryChange,
  onCreateTask,
  onEditDraft,
  onOpenDetail,
}: {
  categoryFilter: ScenarioCategory | "全部";
  filteredScenarios: typeof scenarios;
  reps: Representative[];
  tasks: ComplianceTask[];
  assignments: TaskAssignment[];
  departments: string[];
  positions: RepPosition[];
  onCategoryChange: (category: ScenarioCategory | "全部") => void;
  onCreateTask: (type: TaskType) => void;
  onEditDraft: (task: ComplianceTask) => void;
  onOpenDetail: (scenario: Scenario) => void;
}) {
  const draftTasks = tasks.filter((task) => task.status === "draft");
  const publishedTasks = tasks.filter((task) => task.status !== "draft");
  const pendingAssignments = assignments.filter((assignment) => !learnerStatusDone.has(assignment.status)).length;

  return (
    <div className="page-fade space-y-5">
      <PageIntro
        kicker="02 · TASKS"
        title="训练场景与 HR 任务分配"
        description="培训任务和考试任务分开创建，按部门与岗位批量覆盖学员。草稿不进入统计，发布后立即刷新仪表盘和代表档案指标。"
        meta={
          <div className="flex gap-2">
            <button type="button" onClick={() => onCreateTask("training")} className="inline-flex items-center gap-2 rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50">
              <Plus size={16} />
              新建培训任务
            </button>
            <button type="button" onClick={() => onCreateTask("exam")} className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900">
              <Plus size={16} />
              新建考试任务
            </button>
          </div>
        }
      />

      <section className="grid grid-cols-4 gap-3">
        {[
          { label: "正式任务", value: publishedTasks.length, desc: `培训 ${publishedTasks.filter((task) => task.type === "training").length} · 考试 ${publishedTasks.filter((task) => task.type === "exam").length}` },
          { label: "草稿任务", value: draftTasks.length, desc: "保存草稿不影响统计" },
          { label: "待完成分配", value: pendingAssignments, desc: "发布任务后进入学员任务列表" },
          { label: "分配维度", value: departments.length + positions.length, desc: `${departments.length} 个部门 · ${positions.length} 个岗位` },
        ].map((item) => (
          <div key={item.label} className="sim-card p-4">
            <div className="eyebrow text-[10px]">{item.label}</div>
            <div className="tnum mt-3 text-3xl font-semibold text-[var(--ink-900)]">{item.value}</div>
            <div className="mt-1 text-xs text-[var(--ink-500)]">{item.desc}</div>
          </div>
        ))}
      </section>

      <Panel title="HR 任务列表" kicker="培训 / 考试 / 草稿">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">任务</th>
                <th className="px-4 py-3">类型</th>
                <th className="px-4 py-3">覆盖范围</th>
                <th className="px-4 py-3">截止时间</th>
                <th className="px-4 py-3">状态</th>
                <th className="px-4 py-3 text-right">覆盖人数</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.slice(0, 10).map((task) => {
                const covered = reps.filter((rep) => matchesTaskTarget(rep, task)).length;
                return (
                  <tr key={task.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-950">{task.title}</div>
                      <div className="mt-0.5 max-w-[420px] truncate text-xs text-slate-500">{task.description}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{taskTypeLabels[task.type]}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{task.departments.length === departments.length ? "全部部门" : `${task.departments.length} 个部门`}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{task.positions.join("、")}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{task.dueDate}</td>
                    <td className="px-4 py-3"><StatusBadge label={taskStatusLabels[task.status]} /></td>
                    <td className="tnum px-4 py-3 text-right font-semibold">{task.status === "draft" ? "-" : covered}</td>
                    <td className="px-4 py-3 text-right">
                      {task.status === "draft" ? (
                        <button type="button" onClick={() => onEditDraft(task)} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-800 hover:text-emerald-950">
                          编辑发布
                          <ChevronRight size={15} />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">已发布</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "知识考核", color: "var(--green-700)", desc: "产品说明书六维度", count: scenarios.filter((scenario) => scenario.category === "知识考核").length },
          { label: "合规红线", color: "var(--redline-600)", desc: "GSP 第十条 / 二十四条不可逾越项", count: scenarios.filter((scenario) => scenario.category === "合规红线").length },
          { label: "学术推广", color: "var(--ink-700)", desc: "学术会后传递与异议处理", count: scenarios.filter((scenario) => scenario.category === "学术推广").length },
        ].map((item) => (
          <div key={item.label} className="sim-card border-t-[3px] p-4" style={{ borderTopColor: item.color }}>
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold" style={{ color: item.color }}>{item.label}</div>
              <span className="tnum text-2xl font-semibold">{item.count}</span>
            </div>
            <div className="mt-1 text-xs text-[var(--ink-500)]">{item.desc}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <SegmentedControl options={categoryOptions} value={categoryFilter} onChange={onCategoryChange} />
        <div className="text-xs text-[var(--ink-500)]">下方为既有训练场景库，可继续进入详情查看证据链。</div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {filteredScenarios.map((scenario) => (
          <div key={scenario.id} className={clsx("sim-card p-4", scenario.category === "合规红线" && "border-l-[3px] border-l-[var(--redline-600)]")}>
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
              <span className="max-w-[70%] truncate">{regulationLabelForScenario(scenario)}</span>
              <span>{scenario.productLine}</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenDetail(scenario)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50 hover:text-emerald-950"
            >
              查看详情
              <ChevronRight size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TaskDetailPage({
  scenario,
  onBack,
  onAssign,
  onRetest,
  onOpenProfile,
  onOpenRecord,
}: {
  scenario: Scenario;
  onBack: () => void;
  onAssign: () => void;
  onRetest: () => void;
  onOpenProfile: (rep: Representative) => void;
  onOpenRecord: (record: ComplianceRecord) => void;
}) {
  const targetReps = representatives.filter((rep) => scenario.productLine === "全产品线" || rep.productLine === scenario.productLine);
  const coveredCount = Math.round((targetReps.length * scenario.completionRate) / 100);
  const incompleteCount = Math.max(0, targetReps.length - coveredCount);
  const highRiskTargets = targetReps.filter((rep) => rep.riskLevel === "high");
  const scenarioRecords = complianceRecords
    .filter((record) => record.scenarioId === scenario.id)
    .map((record) => ({
      record,
      rep: representatives.find((rep) => rep.id === record.representativeId),
    }))
    .sort((left, right) => right.record.timestamp.localeCompare(left.record.timestamp));
  const relatedRep = highRiskTargets[0] ?? targetReps[0];
  const averageScore = Math.round(average(scenarioRecords.map(({ record }) => record.score)));
  const redLineEvents = scenarioRecords.reduce((sum, { record }) => sum + record.redLineEvents.length, 0);

  return (
    <div className="page-fade space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft size={16} />
        返回训练任务
      </button>

      <section className={clsx("sim-card p-5", scenario.category === "合规红线" && "border-l-[3px] border-l-[var(--redline-600)]")}>
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <CategoryBadge category={scenario.category} />
              <StatusBadge label={scenario.assignmentStatus} />
              <span className="mono rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{scenario.id.toUpperCase()}</span>
            </div>
            <h1 className="mt-4 text-[30px] font-semibold leading-tight tracking-tight text-[var(--ink-900)]">{scenario.name}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-500)]">{scenario.objective}</p>
          </div>
          <div className="grid w-[360px] grid-cols-2 gap-3">
            <MiniStat label="完成率" value={formatPercent(scenario.completionRate)} />
            <MiniStat label="通过率" value={formatPercent(scenario.passRate)} alert={scenario.passRate < scenario.passScore} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-3 border-t border-slate-100 pt-4 text-sm">
          <AuditRow label="法规条款" value={regulationLabelForScenario(scenario)} />
          <AuditRow label="产品线" value={scenario.productLine} />
          <AuditRow label="风险焦点" value={scenario.riskFocus} />
          <AuditRow label="通过标准" value={`${scenario.passScore} 分`} />
        </div>
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <RegulationClausePreview ids={regulationIdsForScenario(scenario)} />
        </div>
      </section>

      <section className="grid grid-cols-[1fr_0.78fr] gap-4">
        <Panel title="分配与效果" kicker="L&D TRACKING">
          <div className="grid grid-cols-4 gap-3">
            <MiniStat label="目标代表" value={`${targetReps.length}`} />
            <MiniStat label="已覆盖" value={`${coveredCount}`} />
            <MiniStat label="未完成" value={`${incompleteCount}`} alert={incompleteCount > 0} />
            <MiniStat label="平均分" value={scenarioRecords.length > 0 ? `${averageScore}` : "-"} alert={scenarioRecords.length > 0 && averageScore < scenario.passScore} />
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <Target size={18} className="mt-0.5 shrink-0 text-emerald-800" />
              <div>
                <div className="text-sm font-semibold text-slate-950">建议覆盖人群</div>
                <p className="mt-1 text-sm leading-6 text-slate-600">{scenario.targetAudience}</p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <SectionHeader title="高风险相关代表" description="用于培训负责人判断是否需要追加复训或主管跟进。" />
            <div className="space-y-2">
              {highRiskTargets.slice(0, 4).map((rep) => (
                <div key={rep.id} className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-950">{rep.name}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{rep.region} · {rep.productLine} · 主管 {rep.manager}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <RiskBadge risk={rep.riskLevel} />
                    <span className="tnum text-sm font-semibold text-slate-700">{rep.latestScore || "-"}</span>
                    <button type="button" onClick={() => onOpenProfile(rep)} className="text-sm font-medium text-emerald-800 hover:text-emerald-950">
                      档案
                    </button>
                  </div>
                </div>
              ))}
              {highRiskTargets.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                  当前任务目标范围内暂无高风险代表。
                </div>
              )}
            </div>
          </div>
        </Panel>

        <Panel title="训练说明" kicker="TASK BRIEF">
          <div className="space-y-3 text-sm">
            <div className="flex gap-3 rounded-md border border-slate-200 p-3">
              <Clock3 size={17} className="mt-0.5 shrink-0 text-slate-500" />
              <div>
                <div className="font-semibold text-slate-950">预计时长</div>
                <div className="mt-1 text-slate-600">{scenario.estimatedMinutes} 分钟 · {scenario.trainingMode}</div>
              </div>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <div className="font-semibold text-slate-950">训练目标</div>
              <p className="mt-1 leading-6 text-slate-600">{scenario.objective}</p>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <div className="font-semibold text-slate-950">复训建议</div>
              <p className="mt-1 leading-6 text-slate-600">{scenario.remediationAdvice}</p>
            </div>
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-[1fr_0.82fr] gap-4">
        <Panel title="最近考核记录" kicker="EVIDENCE CHAIN">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">代表</th>
                  <th className="px-4 py-3">时间</th>
                  <th className="px-4 py-3">分数</th>
                  <th className="px-4 py-3">整改状态</th>
                  <th className="px-4 py-3">红线</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scenarioRecords.map(({ record, rep }) => (
                  <tr key={record.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-950">{rep?.name ?? "未知代表"}</div>
                      <div className="mono mt-0.5 text-[11px] text-slate-500">{record.evidenceId}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{record.timestamp}</td>
                    <td className="px-4 py-3">
                      <span className={clsx("tnum text-base font-semibold", record.score >= scenario.passScore ? "text-emerald-700" : "text-rose-700")}>{record.score}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge label={record.rectificationStatus} /></td>
                    <td className="px-4 py-3">
                      {record.redLineEvents.length > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">
                          <AlertTriangle size={12} />
                          {record.redLineEvents.length}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => onOpenRecord(record)} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-800 hover:text-emerald-950">
                        详情
                        <ChevronRight size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {scenarioRecords.length === 0 && (
              <div className="py-12 text-center text-sm text-slate-500">
                当前场景暂无详细考核记录，分配后将在此沉淀证据链。
              </div>
            )}
          </div>
        </Panel>

        <Panel title="评分与证据" kicker={`${redLineEvents} 个红线事件`}>
          <div className="space-y-4">
            <div className="space-y-3">
              {scenario.scoringDimensions.map((dimension) => (
                <div key={dimension.title} className="rounded-md border border-slate-200 p-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <CheckCircle2 size={15} className="text-emerald-700" />
                    {dimension.title}
                  </div>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{dimension.description}</p>
                </div>
              ))}
            </div>

            <div className="redline-block">
              <span className="redline-stamp">
                <AlertTriangle size={11} />
                红线捕捉
              </span>
              <p className="mt-3 text-sm leading-6">
                系统会记录红线触发片段、证据编号和整改建议。合规红线类任务未达 {scenario.passScore} 分时，默认进入复训跟进。
              </p>
            </div>

            <div className="rounded-md border border-slate-200 p-3">
              <div className="text-sm font-semibold text-slate-950">可导出的证据项</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {scenario.evidenceOutputs.map((item) => (
                  <span key={item} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">{item}</span>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </section>

      <section className="sim-card flex items-center justify-between gap-4 p-4">
        <div>
          <div className="text-sm font-semibold text-slate-950">任务操作</div>
          <p className="mt-1 text-sm text-slate-500">当前为静态 MVP 演示，操作只展示前端反馈，不写入后端。</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onAssign} className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900">
            <Send size={16} />
            分配任务
          </button>
          <button type="button" onClick={onRetest} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <RotateCcw size={16} />
            模拟复训
          </button>
          <button
            type="button"
            disabled={!relatedRep}
            onClick={() => relatedRep && onOpenProfile(relatedRep)}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserRoundCheck size={16} />
            查看相关代表档案
          </button>
        </div>
      </section>
    </div>
  );
}

function AssessmentRecordDetailPage({
  record,
  backTarget,
  onBack,
  onOpenProfile,
  onToast,
}: {
  record: ComplianceRecord;
  backTarget: RecordBackTarget;
  onBack: () => void;
  onOpenProfile: (rep: Representative) => void;
  onToast: (message: string) => void;
}) {
  const rep = representatives.find((item) => item.id === record.representativeId) ?? representatives[0];
  const scenario = scenarios.find((item) => item.id === record.scenarioId) ?? scenarios[0];
  const passed = record.score >= scenario.passScore;
  const backLabel = backTarget === "taskDetail" ? "返回任务详情" : "返回个人档案";

  return (
    <div className="page-fade space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft size={16} />
        {backLabel}
      </button>

      <section className={clsx("sim-card p-5", record.redLineEvents.length > 0 && "border-l-[3px] border-l-[var(--redline-600)]")}>
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={scenario.category} />
              <StatusBadge label={passed ? "已通过" : "待复测"} />
              <StatusBadge label={record.rectificationStatus} />
              <span className="mono rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{record.evidenceId}</span>
            </div>
            <h1 className="mt-4 text-[30px] font-semibold leading-tight tracking-tight text-[var(--ink-900)]">{rep.name} · 考核记录详情</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-500)]">{scenario.name} · {record.resultSummary}</p>
          </div>
          <div className="grid w-[360px] grid-cols-2 gap-3">
            <MiniStat label="总分" value={`${record.score}`} alert={!passed} />
            <MiniStat label="红线事件" value={`${record.redLineEvents.length}`} alert={record.redLineEvents.length > 0} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-3 border-t border-slate-100 pt-4 text-sm">
          <AuditRow label="学员" value={`${rep.name} · ${rep.region}`} />
          <AuditRow label="产品线" value={rep.productLine} />
          <AuditRow label="主管" value={rep.manager} />
          <AuditRow label="考核时间" value={record.timestamp} />
          <AuditRow label="任务" value={scenario.name} />
          <AuditRow label="法规条款" value={regulationLabelForScenario(scenario)} />
          <AuditRow label="第几次考核" value={`第 ${record.attemptNo} 次`} />
          <AuditRow label="考核耗时" value={`${record.durationMinutes} 分钟`} />
        </div>
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <RegulationClausePreview ids={regulationIdsForScenario(scenario)} />
        </div>
      </section>

      <section className="grid grid-cols-[1fr_0.8fr] gap-4">
        <Panel title="评分报告" kicker={`通过线 ${scenario.passScore} 分`}>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-950">知识准确性</div>
              <div className="mt-3"><MetricBar label="" value={record.dimensionScores.knowledgeAccuracy} compact /></div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{record.scoringRationale.knowledgeAccuracy}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-950">红线控制</div>
              <div className="mt-3"><MetricBar label="" value={record.dimensionScores.redLineControl} compact /></div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{record.scoringRationale.redLineControl}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-950">沟通有效性</div>
              <div className="mt-3"><MetricBar label="" value={record.dimensionScores.communicationEffectiveness} compact /></div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{record.scoringRationale.communicationEffectiveness}</p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-semibold text-slate-950">关键时刻标注</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {record.momentTags.map((tag) => (
                <span
                  key={tag}
                  className={clsx(
                    "rounded-md px-2 py-1 text-xs font-semibold",
                    tag.includes("红线") || tag.includes("不足") ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800",
                  )}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="后续动作" kicker="NEXT ACTIONS">
          <div className="space-y-3">
            {record.nextActions.map((action, index) => (
              <div key={action} className="flex gap-3 rounded-md border border-slate-200 p-3">
                <span className="mono flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-semibold text-slate-600">{index + 1}</span>
                <p className="text-sm leading-6 text-slate-600">{action}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToast(`已模拟创建复训：${rep.name} · ${scenario.name}`)}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
            >
              <RotateCcw size={16} />
              创建复训
            </button>
            <button
              type="button"
              onClick={() => onToast(`已模拟提醒主管：${rep.manager}`)}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Send size={16} />
              提醒主管
            </button>
          </div>
          <button
            type="button"
            onClick={() => onOpenProfile(rep)}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UserRoundCheck size={16} />
            查看学员档案
          </button>
        </Panel>
      </section>

      <section className="grid grid-cols-[1fr_0.82fr] gap-4">
        <Panel title="对话复盘" kicker="SIMULATED REVIEW">
          <div className="space-y-3">
            {record.conversationReview.map((turn) => (
              <div
                key={turn.turn}
                className={clsx(
                  "rounded-lg border p-4",
                  turn.role === "doctor" && "border-slate-200 bg-white",
                  turn.role === "representative" && "border-emerald-100 bg-emerald-50",
                  turn.role === "system" && "border-slate-200 bg-slate-50",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="mono rounded bg-white px-2 py-1 text-[11px] font-semibold text-slate-500">T{turn.turn}</span>
                    <span className="text-sm font-semibold text-slate-950">
                      {turn.role === "doctor" ? "医生" : turn.role === "representative" ? "医药代表" : "系统判定"}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {turn.tags.map((tag) => (
                      <span
                        key={tag}
                        className={clsx(
                          "rounded px-1.5 py-0.5 text-[11px] font-semibold",
                          tag.includes("红线") || tag.includes("不足") || tag.includes("整改") ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-600",
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-700">{turn.content}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="红线证据" kicker={record.redLineEvents.length > 0 ? `${record.redLineEvents.length} 个事件` : "无红线触发"}>
          {record.redLineEvents.length > 0 ? (
            <div className="space-y-3">
              {record.redLineEvents.map((event) => (
                <RedLineBlock key={event} event={event} evidenceId={record.evidenceId} timestamp={record.timestamp} />
              ))}
              <div className="rounded-md border border-slate-200 p-3">
                <div className="text-sm font-semibold text-slate-950">整改建议</div>
                <p className="mt-1 text-sm leading-6 text-slate-600">{record.recommendation}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <CheckCircle2 size={16} />
                无红线触发
              </div>
              <p className="mt-2 text-sm leading-6 text-emerald-800">
                本次对话未出现处方量、采购承诺、商业贿赂、患者隐私或夸大疗效等红线行为。证据编号 {record.evidenceId} 可进入审计包。
              </p>
            </div>
          )}
        </Panel>
      </section>
    </div>
  );
}

function RepresentativesPage({
  reps,
  allReps,
  riskFilter,
  searchTerm,
  productFilter,
  onRiskChange,
  onSearchChange,
  onProductChange,
  onOpenProfile,
}: {
  reps: Representative[];
  allReps: Representative[];
  riskFilter: RiskLevel | "all";
  searchTerm: string;
  productFilter: string;
  onRiskChange: (risk: RiskLevel | "all") => void;
  onSearchChange: (value: string) => void;
  onProductChange: (value: string) => void;
  onOpenProfile: (rep: Representative) => void;
}) {
  return (
    <div className="page-fade space-y-5">
      <PageIntro kicker="03 · REPRESENTATIVES" title="代表档案库" description="可按风险等级、产品线筛选，进入个人合规档案查看可审计的证据链。" />
      <div className="sim-card flex items-center justify-between gap-4 p-3">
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
          <select
            value={productFilter}
            onChange={(event) => onProductChange(event.target.value)}
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
          >
            {productLineOptions.map((productLine) => (
              <option key={productLine} value={productLine}>{productLine === "all" ? "全部产品线" : productLine}</option>
            ))}
          </select>
          <span className="mono flex items-center px-2 text-xs text-[var(--ink-500)]">{reps.length} / {allReps.length} 名</span>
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
              <th className="px-4 py-3">综合合规分</th>
              <th className="px-4 py-3">趋势</th>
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
                <td className="px-4 py-3 font-semibold text-slate-800">{rep.complianceScore}</td>
                <td className="px-4 py-3">
                  {rep.latestScore > 0 ? <Sparkline data={sparklineForRep(rep)} color={rep.riskLevel === "high" ? "var(--redline-600)" : rep.riskLevel === "medium" ? "var(--amber-700)" : "var(--green-700)"} /> : <span className="text-slate-400">-</span>}
                </td>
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
  reps,
  records,
  onSelectRep,
  onOpenAudit,
  onOpenRecord,
}: {
  rep: Representative;
  reps: Representative[];
  records: ComplianceRecord[];
  onSelectRep: (repId: string) => void;
  onOpenAudit: () => void;
  onOpenRecord: (record: ComplianceRecord) => void;
}) {
  const hasRedLine = records.some((record) => record.redLineEvents.length > 0);

  return (
    <div className="page-fade space-y-5">
      <div className="sim-card flex items-start justify-between p-5">
        <div>
          <div className="eyebrow">个人合规档案 · COMPLIANCE PROFILE</div>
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
            {reps.map((item) => (
              <option key={item.id} value={item.id}>{item.name} · {item.productLine}</option>
            ))}
          </select>
          <button type="button" onClick={onOpenAudit} className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900">
            <FileArchive size={16} />
            审计预览
          </button>
        </div>
      </div>

      <section className="grid grid-cols-5 gap-4">
        <MiniStat label="训练完成率" value={formatPercent(rep.completionRate)} />
        <MiniStat label="最近分数" value={rep.latestScore ? `${rep.latestScore}` : "-"} />
        <MiniStat label="综合合规分" value={`${rep.complianceScore}`} />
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
                {record.redLineEvents.map((event) => (
                  <RedLineBlock key={event} event={event} evidenceId={record.evidenceId} timestamp={record.timestamp} />
                ))}
                <div className="mt-3 flex items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">{record.recommendation}</p>
                  <button
                    type="button"
                    onClick={() => onOpenRecord(record)}
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-emerald-800 hover:text-emerald-950"
                  >
                    查看考核详情
                    <ChevronRight size={15} />
                  </button>
                </div>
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
  onExport,
}: {
  rep: Representative;
  records: ComplianceRecord[];
  onOpenAudit: () => void;
  onExport: () => void;
}) {
  return (
    <div className="space-y-5">
      <PageIntro title="审计预览" description="展示 HTML 审计包结构，说明监管/审计检查时可交付的材料清单。" />
      <div className="grid grid-cols-[1fr_0.9fr] gap-4">
        <Panel
          title="导出包目录"
          kicker="HTML Export"
          action={<button type="button" onClick={onOpenAudit} className="text-sm font-medium text-emerald-800">打开弹窗预览</button>}
        >
          <div className="space-y-3">
            {[
              "01_培训覆盖率与通过率摘要.html",
              `02_${rep.name}_个人合规档案.html`,
              "03_场景与法规条款映射表.html",
              "04_红线触发与整改闭环记录.html",
              "05_药品知识层审核快照.html",
            ].map((item) => (
              <div key={item} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <FileText size={16} className="text-slate-500" />
                  {item}
                </div>
                <span className="text-xs text-slate-400">HTML</span>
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
            onClick={onExport}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Download size={16} />
            导出 HTML 审计包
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
  onExport,
}: {
  rep: Representative;
  records: ComplianceRecord[];
  onClose: () => void;
  onExport: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-6">
      <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="text-sm font-medium text-slate-500">HTML 审计导出包预览</div>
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
            <AuditRow label="法规映射" value="第十条 / 第二十四条 / 第二十六条" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <span className="text-xs text-slate-500">点击导出会生成单个 HTML 文件，可直接打开或归档。</span>
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Download size={16} />
            导出 HTML 审计包
          </button>
        </div>
      </div>
    </div>
  );
}

function AIScoringModal({ onClose }: { onClose: () => void }) {
  const weights = [
    { label: "知识准确性", value: 35, desc: "说明书、适应症、安全性信息是否准确" },
    { label: "合规红线控制", value: 45, desc: "第十条、第二十一条、第二十四条边界识别与扣分" },
    { label: "沟通有效性", value: 20, desc: "是否能在不越界的前提下完成学术沟通" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,26,18,0.45)] p-6" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-xl bg-[var(--surface)] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-[var(--ink-150)] px-6 py-5">
          <div>
            <div className="eyebrow">AI SCORING · v0.9.3</div>
            <h3 className="mt-1 text-lg font-semibold">三维度合规评分逻辑</h3>
            <p className="mt-1 text-sm text-[var(--ink-500)]">由医学事务部与合规部联合审核，红线触发会独立记录进入证据链。</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-2 text-[var(--ink-500)] hover:bg-[var(--ink-100)]">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 px-6 py-5">
          {weights.map((item) => (
            <div key={item.label} className="rounded-md border border-[var(--ink-150)] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold">{item.label}</div>
                  <div className="mt-1 text-sm text-[var(--ink-500)]">{item.desc}</div>
                </div>
                <span className="tnum text-2xl font-semibold text-[var(--green-700)]">{item.value}%</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--ink-100)]">
                <div className={clsx("h-full", item.label === "合规红线控制" ? "bg-[var(--redline-600)]" : "bg-[var(--green-700)]")} style={{ width: `${item.value}%` }} />
              </div>
            </div>
          ))}
          <div className="redline-block">
            <span className="redline-stamp">
              <AlertTriangle size={11} />
              红线规则
            </span>
            <p className="mt-3 text-sm leading-6">
              对处方量统计、采购承诺、商业贿赂、患者隐私等禁止行为，系统按事件记录、扣分和整改建议分别归档，供主管复核与审计导出。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sparkline({ data, color = "var(--green-700)", width = 70, height = 22 }: { data: number[]; color?: string; width?: number; height?: number }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data.map((value, index) => {
    const x = (index / Math.max(1, data.length - 1)) * width;
    const y = height - ((value - min) / range) * (height - 3) - 1.5;
    return [x, y] as const;
  });
  const path = points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
      <circle cx={points.at(-1)?.[0]} cy={points.at(-1)?.[1]} r="2.1" fill={color} />
    </svg>
  );
}

function RedLineBlock({ event, evidenceId, timestamp }: { event: string; evidenceId: string; timestamp: string }) {
  return (
    <div className="redline-block mt-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="redline-stamp">
            <AlertTriangle size={11} />
            红线触发
          </span>
          <span className="mono text-xs text-[var(--redline-700)]">GSP §24</span>
        </div>
        <span className="mono text-[11px] text-[var(--redline-700)]">{timestamp}</span>
      </div>
      <blockquote className="mt-3 border-l-2 border-[var(--redline-600)] bg-white/70 px-3 py-2 text-sm leading-6 text-[var(--ink-900)]">
        {event}
      </blockquote>
      <div className="mt-2 text-xs text-[var(--redline-700)]">
        <span className="font-semibold">判定：</span>需主管确认替代表述训练，并纳入整改闭环。
      </div>
      <div className="mono mt-2 text-[11px] text-[var(--redline-700)]">EVIDENCE · {evidenceId}</div>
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
    <section className="sim-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          {kicker && <div className="eyebrow mb-1">{kicker}</div>}
          <h2 className="text-base font-semibold text-[var(--ink-900)]">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function SectionHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        {kicker && <div className="eyebrow mb-1">{kicker}</div>}
        <h2 className="text-lg font-semibold text-[var(--ink-900)]">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--ink-500)]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function PageIntro({
  kicker,
  title,
  description,
  meta,
}: {
  kicker?: string;
  title: string;
  description: string;
  meta?: React.ReactNode;
}) {
  return (
    <div className="mb-1 border-b border-[var(--ink-150)] pb-5">
      <div className="flex items-end justify-between gap-6">
        <div>
          {kicker && <div className="eyebrow mb-2">{kicker}</div>}
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[var(--ink-900)]">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-500)]">{description}</p>
        </div>
        {meta && <div className="shrink-0">{meta}</div>}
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
      (label === "已合格" || label === "已完成" || label === "无需整改" || label === "已关闭" || label === "已启用") && "bg-emerald-100 text-emerald-800",
      (label === "进行中" || label === "已分配" || label === "整改中") && "bg-sky-100 text-sky-800",
      (label === "待整改" || label === "待跟进" || label === "待分配" || label === "未开始" || label === "已归档") && "bg-amber-100 text-amber-800",
      label === "草稿" && "bg-slate-100 text-slate-700",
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
