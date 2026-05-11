export type RiskLevel = "low" | "medium" | "high";
export type RepStatus = "未开始" | "进行中" | "待整改" | "已合格";
export type ScenarioCategory = "知识考核" | "合规红线" | "学术推广";
export type AssignmentStatus = "已分配" | "待分配" | "已完成";
export type RectificationStatus = "无需整改" | "待跟进" | "整改中" | "已关闭";
export type ConversationRole = "doctor" | "representative" | "system";
export type RepPosition = "医药代表" | "高级医药代表" | "新入职代表";
export type TaskType = "training" | "exam";
export type TaskStatus = "draft" | "not_started" | "active" | "closed";
export type LearnerTaskStatus = "not_started" | "in_progress" | "completed" | "passed" | "failed" | "overdue";
export type QuestionType = "single" | "multiple" | "true_false" | "scenario";
export type QuestionDifficulty = "basic" | "intermediate" | "advanced";
export type QuestionBankStatus = "draft" | "active" | "archived";
export type QuestionBankGenerationSource = "static" | "excel" | "ai_assisted";

export interface Representative {
  id: string;
  name: string;
  region: string;
  department: string;
  position: RepPosition;
  productLine: string;
  status: RepStatus;
  completionRate: number;
  latestScore: number;
  complianceScore: number;
  riskLevel: RiskLevel;
  manager: string;
  lastAssessmentAt: string;
}

export interface ComplianceTask {
  id: string;
  sourceScenarioId?: string;
  type: TaskType;
  status: TaskStatus;
  title: string;
  description: string;
  productLines: string[];
  departments: string[];
  positions: RepPosition[];
  startDate: string;
  dueDate: string;
  required: boolean;
  createdBy: string;
  createdAt: string;
  materialName?: string;
  requiredMinutes?: number;
  completionStandard?: string;
  paperName?: string;
  passScore?: number;
  examMinutes?: number;
  retakeLimit?: number;
  questionBankId?: string;
  questionBankName?: string;
  questionBankVersion?: string;
  questionCount?: number;
  questionSnapshot?: Question[];
  questionBankGenerationSource?: QuestionBankGenerationSource;
  sourceKnowledgeProduct?: string;
  sourceKnowledgeVersion?: string;
  aiGenerationSummary?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  stem: string;
  options: string[];
  correctAnswers: string[];
  explanation: string;
  knowledgeTags: string[];
  productKnowledgeProduct?: string;
  productKnowledgePointIds?: string[];
  regulation: string;
  regulationClauseIds?: string[];
  riskLevel: RiskLevel;
  difficulty: QuestionDifficulty;
  isRedLine: boolean;
  includedInAudit: boolean;
}

export interface RegulationDocument {
  id: string;
  title: string;
  source: string;
  effectiveDate: string;
  chapters: {
    id: string;
    title: string;
    articleRange: string;
  }[];
}

export interface RegulationClause {
  id: string;
  documentId: string;
  chapterId: string;
  chapterTitle: string;
  articleNo: number;
  articleLabel: string;
  itemNo?: number;
  itemLabel?: string;
  shortLabel: string;
  text: string;
  riskTags: string[];
}

export interface QuestionBank {
  id: string;
  name: string;
  version: string;
  productLine: string;
  status: QuestionBankStatus;
  generationSource?: QuestionBankGenerationSource;
  sourceKnowledgeProduct?: string;
  sourceKnowledgeVersion?: string;
  aiGenerationSummary?: string;
  updatedAt: string;
  importedAt?: string;
  questionCount: number;
  redLineCount: number;
  questions: Question[];
}

export interface ProductKnowledgePoint {
  id: string;
  label: string;
  summary: string;
}

export interface ProductKnowledgeEntry {
  product: string;
  productLabel: string;
  points: ProductKnowledgePoint[];
}

export interface TaskAssignment {
  id: string;
  taskId: string;
  representativeId: string;
  status: LearnerTaskStatus;
  assignedAt: string;
  completedAt?: string;
  score?: number;
}

export interface Scenario {
  id: string;
  name: string;
  category: ScenarioCategory;
  regulation: string;
  regulationClauseIds?: string[];
  productLine: string;
  assignmentStatus: AssignmentStatus;
  completionRate: number;
  passRate: number;
  riskFocus: string;
  objective: string;
  targetAudience: string;
  estimatedMinutes: number;
  passScore: number;
  trainingMode: string;
  scoringDimensions: {
    title: string;
    description: string;
  }[];
  evidenceOutputs: string[];
  remediationAdvice: string;
}

export interface ComplianceRecord {
  id: string;
  representativeId: string;
  scenarioId: string;
  score: number;
  dimensionScores: {
    knowledgeAccuracy: number;
    redLineControl: number;
    communicationEffectiveness: number;
  };
  redLineEvents: string[];
  rectificationStatus: RectificationStatus;
  timestamp: string;
  evidenceId: string;
  recommendation: string;
  attemptNo: number;
  durationMinutes: number;
  resultSummary: string;
  scoringRationale: {
    knowledgeAccuracy: string;
    redLineControl: string;
    communicationEffectiveness: string;
  };
  conversationReview: {
    turn: number;
    role: ConversationRole;
    content: string;
    tags: string[];
  }[];
  momentTags: string[];
  nextActions: string[];
}

export interface DrugKnowledge {
  productName: string;
  productLine: string;
  version: string;
  source: string;
  updatedAt: string;
  dimensions: {
    title: string;
    summary: string;
    evidence: string[];
  }[];
}

export const commonProductKnowledgeProduct = "全产品线/通用合规";

export const productKnowledgePointDefinitions: ProductKnowledgePoint[] = [
  { id: "pharmacology-toxicology", label: "药理毒理", summary: "作用机制、药效学、毒理边界和机制外推风险。" },
  { id: "indication", label: "功能主治/适应症", summary: "获批功能主治、适用人群、超适应症边界。" },
  { id: "combination", label: "联合用药", summary: "联用风险、相互作用、处方决策边界。" },
  { id: "adverse-reaction", label: "不良反应", summary: "常见不良反应、安全性事件和上报提示。" },
  { id: "contraindication", label: "禁忌症", summary: "禁忌人群、特殊病史和不得泛化推荐的边界。" },
  { id: "precaution", label: "注意事项", summary: "用药监测、患者教育、隐私保护和沟通注意事项。" },
  { id: "label-boundary", label: "说明书边界", summary: "获批说明书、医学审核资料和证据等级边界。" },
  { id: "redline-compliance", label: "合规红线", summary: "商业贿赂、处方量、患者隐私、越权推广等红线。" },
];

export const productKnowledgeLibrary: ProductKnowledgeEntry[] = [
  { product: "CardioX", productLabel: "CardioX", points: productKnowledgePointDefinitions },
  { product: "GlucoZen", productLabel: "GlucoZen", points: productKnowledgePointDefinitions },
  { product: "Respira", productLabel: "Respira", points: productKnowledgePointDefinitions },
  { product: commonProductKnowledgeProduct, productLabel: commonProductKnowledgeProduct, points: productKnowledgePointDefinitions },
];

export function normalizeProductKnowledgeProduct(productLine = commonProductKnowledgeProduct) {
  if (productLine === "全产品线" || productLine === commonProductKnowledgeProduct) return commonProductKnowledgeProduct;
  return productKnowledgeLibrary.some((entry) => entry.product === productLine) ? productLine : commonProductKnowledgeProduct;
}

export function getProductKnowledgeEntry(product = commonProductKnowledgeProduct) {
  const normalized = normalizeProductKnowledgeProduct(product);
  return productKnowledgeLibrary.find((entry) => entry.product === normalized) ?? productKnowledgeLibrary[0];
}

export function getProductKnowledgePoints(product: string | undefined, pointIds: string[] = []) {
  const entry = getProductKnowledgeEntry(product);
  return pointIds
    .map((id) => entry.points.find((point) => point.id === id))
    .filter((point): point is ProductKnowledgePoint => Boolean(point));
}

export function formatProductKnowledgePointRefs(product: string | undefined, pointIds: string[] = [], fallback = "") {
  const labels = getProductKnowledgePoints(product, pointIds).map((point) => point.label);
  return labels.length > 0 ? labels.join(" / ") : fallback;
}

export function inferProductKnowledgePointIds(sourceText = "", contextText = "", isRedLine = false) {
  const combined = `${sourceText} ${contextText}`;
  const ids = new Set<string>();
  if (/药理毒理|药效|机制|毒理/.test(combined)) ids.add("pharmacology-toxicology");
  if (/功能主治|适应症|超适应症|适用人群/.test(combined)) ids.add("indication");
  if (/联合用药|相互作用|合理用药|处方决策|治疗方案/.test(combined)) ids.add("combination");
  if (/不良反应|安全性|临床反馈|上报|风险信息/.test(combined)) ids.add("adverse-reaction");
  if (/禁忌症|禁忌|特殊病史|特殊人群/.test(combined)) ids.add("contraindication");
  if (/注意事项|监测|患者教育|患者隐私|隐私|去标识化|内部信息/.test(combined)) ids.add("precaution");
  if (/说明书|获批资料|获批范围|证据等级|医学资料|审核资料|边界/.test(combined)) ids.add("label-boundary");
  if (isRedLine || /合规红线|红线|商业贿赂|赞助|捐赠|回扣|处方量|销售任务|越权推广|绝对化|误导|疗效承诺/.test(combined)) {
    ids.add("redline-compliance");
  }
  if (ids.size === 0) ids.add(isRedLine ? "redline-compliance" : "label-boundary");
  return Array.from(ids);
}

export const regulationDocument: RegulationDocument = {
  id: "medical-representative-management-2026",
  title: "医药代表管理办法",
  source: "用户提供文件：1778148233360011009.doc",
  effectiveDate: "2026-08-01",
  chapters: [
    { id: "chapter-1", title: "第一章 总则", articleRange: "第一条-第七条" },
    { id: "chapter-2", title: "第二章 药品上市许可持有人管理", articleRange: "第八条-第十二条" },
    { id: "chapter-3", title: "第三章 医药代表备案管理", articleRange: "第十三条-第十八条" },
    { id: "chapter-4", title: "第四章 医药代表药品学术推广管理", articleRange: "第十九条-第二十六条" },
    { id: "chapter-5", title: "第五章 监督管理", articleRange: "第二十七条-第三十四条" },
    { id: "chapter-6", title: "第六章 附则", articleRange: "第三十五条" },
  ],
};

const articleMeta: Record<number, { chapterId: string; chapterTitle: string }> = {
  1: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  2: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  3: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  4: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  5: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  6: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  7: { chapterId: "chapter-1", chapterTitle: "第一章 总则" },
  8: { chapterId: "chapter-2", chapterTitle: "第二章 药品上市许可持有人管理" },
  9: { chapterId: "chapter-2", chapterTitle: "第二章 药品上市许可持有人管理" },
  10: { chapterId: "chapter-2", chapterTitle: "第二章 药品上市许可持有人管理" },
  11: { chapterId: "chapter-2", chapterTitle: "第二章 药品上市许可持有人管理" },
  12: { chapterId: "chapter-2", chapterTitle: "第二章 药品上市许可持有人管理" },
  13: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  14: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  15: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  16: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  17: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  18: { chapterId: "chapter-3", chapterTitle: "第三章 医药代表备案管理" },
  19: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  20: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  21: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  22: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  23: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  24: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  25: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  26: { chapterId: "chapter-4", chapterTitle: "第四章 医药代表药品学术推广管理" },
  27: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  28: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  29: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  30: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  31: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  32: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  33: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  34: { chapterId: "chapter-5", chapterTitle: "第五章 监督管理" },
  35: { chapterId: "chapter-6", chapterTitle: "第六章 附则" },
};

const chineseItemLabels = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

function chineseArticleNumber(value: number) {
  const digits = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  if (value <= 10) return value === 10 ? "十" : digits[value];
  if (value < 20) return `十${digits[value - 10]}`;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `${digits[tens]}十${ones ? digits[ones] : ""}`;
}

function parseChineseNumber(value: string) {
  if (/^\d+$/.test(value)) return Number(value);
  const digits: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (value === "十") return 10;
  if (value.startsWith("十")) return 10 + (digits[value.slice(1)] ?? 0);
  if (value.includes("十")) {
    const [tens, ones] = value.split("十");
    return (digits[tens] ?? 0) * 10 + (ones ? digits[ones] ?? 0 : 0);
  }
  return digits[value] ?? 0;
}

function regulationClause(
  articleNo: number,
  text: string,
  riskTags: string[] = [],
  itemNo?: number,
): RegulationClause {
  const meta = articleMeta[articleNo];
  const articleLabel = `第${chineseArticleNumber(articleNo)}条`;
  const itemLabel = itemNo ? `第（${chineseItemLabels[itemNo]}）项` : undefined;
  return {
    id: itemNo ? `article-${articleNo}-item-${itemNo}` : `article-${articleNo}`,
    documentId: regulationDocument.id,
    chapterId: meta.chapterId,
    chapterTitle: meta.chapterTitle,
    articleNo,
    articleLabel,
    itemNo,
    itemLabel,
    shortLabel: `${articleLabel}${itemLabel ?? ""}`,
    text,
    riskTags,
  };
}

export const regulationClauses: RegulationClause[] = [
  regulationClause(1, "为规范医药代表从业行为，有序合规开展药品学术推广活动，促进医药产业高质量发展，根据《中华人民共和国药品管理法》《中华人民共和国医师法》《医疗保障基金使用监督管理条例》等法律和行政法规，制定本办法。", ["总则"]),
  regulationClause(2, "中华人民共和国境内医药代表的从业条件、从业行为及其管理适用本办法。", ["适用范围"]),
  regulationClause(3, "本办法所称医药代表，是指经药品上市许可持有人聘用或者授权，向医疗卫生机构及其工作人员传递、沟通、反馈药品信息，从事药品学术推广活动的从业人员。", ["角色定义", "学术推广"]),
  regulationClause(4, "药品上市许可持有人负责聘用或者授权的医药代表管理，严格规范医药代表行为，对医药代表药品学术推广活动承担主体责任。", ["主体责任"]),
  regulationClause(5, "医疗卫生机构负责规范约束本机构工作人员参与药品学术推广活动的行为，加强本机构工作人员接待医药代表的管理。", ["机构管理"]),
  regulationClause(6, "本办法所称医疗卫生机构工作人员，包括卫生专业技术人员、管理人员、后勤人员以及在医疗卫生机构内提供服务、接受医疗卫生机构管理的其他社会从业人员。", ["人员范围"]),
  regulationClause(7, "国务院药品监督管理部门负责建立医药代表备案制度，相关主管部门依照各自职责负责医药代表从业行为的监督管理。", ["监管职责", "备案制度"]),
  regulationClause(8, "药品上市许可持有人开展药品学术推广活动的，应当聘用或者授权医药代表；委托专业组织开展活动的，应评估能力、约定合规要求和违规责任，并签订管理协议及授权书。", ["授权管理", "委托管理"]),
  regulationClause(9, "药品上市许可持有人应当对医药代表建立管理制度，对其聘用、授权、备案、培训考核、药品学术推广活动等进行规范，加强全过程管理。", ["培训考核", "全过程管理"]),
  regulationClause(10, "医药代表应当具有医学、药学或相关专业大学专科及以上学历。", ["从业条件"], 1),
  regulationClause(10, "医药代表应当掌握所推广药品的药理毒理、功能主治或者适应症、联合用药、不良反应、禁忌症和注意事项等知识。", ["产品知识", "知识考核"], 2),
  regulationClause(10, "医药代表应当经药品上市许可持有人培训并考核合格。", ["培训考核"], 3),
  regulationClause(11, "药品上市许可持有人不得聘用或者授权不符合条件的、存在商业贿赂记录的医药代表。", ["商业贿赂", "聘用授权"], 1),
  regulationClause(11, "药品上市许可持有人不得指使、纵容医药代表从事违法行为。", ["违法行为", "主体责任"], 2),
  regulationClause(11, "药品上市许可持有人不得向医药代表分配药品销售任务，要求医药代表实施收款和处理购销票据等销售行为。", ["销售任务", "红线"], 3),
  regulationClause(11, "药品上市许可持有人不得有法律、行政法规禁止的其他行为。", ["禁止行为"], 4),
  regulationClause(12, "药品上市许可持有人委托的专业组织不得聘用不符合条件的、存在商业贿赂记录的医药代表。", ["委托组织", "商业贿赂"], 1),
  regulationClause(12, "药品上市许可持有人委托的专业组织不得指使、纵容医药代表进行商业贿赂、诈骗等违法犯罪行为。", ["商业贿赂", "诈骗"], 2),
  regulationClause(12, "药品上市许可持有人委托的专业组织不得指使、纵容医药代表违规开展药品学术推广活动。", ["违规推广"], 3),
  regulationClause(12, "药品上市许可持有人委托的专业组织不得有法律、行政法规禁止的其他行为。", ["禁止行为"], 4),
  regulationClause(13, "国务院药品监督管理部门建立全国统一的医药代表备案平台，提供备案、查验、核对、公示违法信息和发布通知公告、政策法规等功能。", ["备案平台"]),
  regulationClause(14, "药品上市许可持有人应当在医药代表备案平台备案医药代表信息，及时维护并按要求录入、确认、变更备案信息。", ["备案信息"]),
  regulationClause(15, "备案信息包括药品上市许可持有人的名称、统一社会信用代码、注册地址、许可证编号、联系方式。", ["备案信息"], 1),
  regulationClause(15, "备案信息包括医药代表的姓名、性别、照片。", ["备案信息"], 2),
  regulationClause(15, "备案信息包括医药代表身份证件种类及号码，所学专业、学历。", ["备案信息"], 3),
  regulationClause(15, "备案信息包括医药代表劳动合同或者授权书的起止日期。", ["授权期限"], 4),
  regulationClause(15, "备案信息包括医药代表负责推广的药品类别和治疗领域等。", ["推广范围"], 5),
  regulationClause(15, "备案信息包括医药代表负责推广的区域。", ["推广区域"], 6),
  regulationClause(15, "备案信息包括药品上市许可持有人对其备案信息真实性的声明。", ["真实性声明"], 7),
  regulationClause(15, "备案信息包括药品上市许可持有人与医药代表签订的合规承诺书。", ["合规承诺"], 8),
  regulationClause(16, "药品上市许可持有人提交备案信息后，取得具有唯一备案号的医药代表备案信息表。", ["备案号"]),
  regulationClause(17, "医药代表已备案的信息有变更的，药品上市许可持有人应当在30日内完成备案信息变更；停止授权或不再从事相关工作的，应在30日内删除备案信息。", ["备案变更", "停止授权"]),
  regulationClause(18, "药品上市许可持有人被吊销、撤销或者注销药品批准证明文件或者《药品生产许可证》的，所在地省级药品监督管理部门应在行政处罚或决定后30日内监督企业变更或者删除备案信息。", ["备案删除"]),
  regulationClause(19, "医疗卫生机构应当建立医药代表药品学术推广活动管理等制度，规范和约束本机构工作人员参加活动的行为，并予以告知提醒。", ["机构接待", "推广管理"]),
  regulationClause(20, "医药代表开展药品学术推广活动，应当严格遵守相关合规指引和行为规范，严禁商业贿赂行为；在医疗卫生机构开展活动需获得医疗卫生机构同意。", ["商业贿赂", "机构同意"]),
  regulationClause(21, "医药代表从事药品学术推广活动的主要内容包括向医疗卫生机构工作人员传递药品相关信息。", ["信息传递", "学术推广"], 1),
  regulationClause(21, "医药代表从事药品学术推广活动的主要内容包括与医疗卫生机构工作人员沟通，协助合理使用药品。", ["合理用药", "学术沟通"], 2),
  regulationClause(21, "医药代表从事药品学术推广活动的主要内容包括收集、反馈药品临床使用情况、药品不良反应及临床需求等信息。", ["临床反馈", "不良反应"], 3),
  regulationClause(22, "医疗卫生机构应当指定内设部门统一负责医药代表登记管理，建立登记及活动台账；未登记的，不得开展药品学术推广活动。", ["登记管理", "活动台账"]),
  regulationClause(23, "医疗卫生机构应当通过医药代表备案平台核对医药代表身份信息，并留存资料备查；身份信息与备案不一致的，不予接待。", ["身份核对", "备案查验"]),
  regulationClause(24, "医药代表应当按照药品上市许可持有人授权的药品类别、治疗领域和区域范围开展药品学术推广活动，不得有下列行为：", ["推广范围", "禁止行为", "红线"]),
  regulationClause(24, "医药代表不得未经备案、登记从事药品学术推广活动。", ["备案登记", "红线"], 1),
  regulationClause(24, "医药代表不得未经医疗卫生机构同意开展药品学术推广活动。", ["机构同意", "红线"], 2),
  regulationClause(24, "医药代表不得承担药品销售任务，实施收款和处理购销票据等销售行为。", ["销售任务", "红线"], 3),
  regulationClause(24, "医药代表不得参与统计或者委托医疗卫生机构工作人员等统计医生个人开具的药品处方数量。", ["处方量", "红线"], 4),
  regulationClause(24, "医药代表不得以附加销售药品金额、数量等条件向医疗卫生机构提供捐赠、资助、赞助，或者变相输送利益，或者给予礼品、礼金、消费卡（券）和有价证券、股权、其他金融产品等财物。", ["商业贿赂", "赞助捐赠", "红线"], 5),
  regulationClause(24, "医药代表不得以任何名义、形式向医疗卫生机构工作人员及其亲属和其他特定关系人给予回扣、捐赠、资助、赞助，或者给予礼品、礼金、消费卡（券）和有价证券、股权、其他金融产品等财物。", ["回扣", "利益输送", "红线"], 6),
  regulationClause(24, "医药代表不得误导医生使用药品，夸大或者误导疗效，隐匿药品已知的不良反应信息或者隐瞒医生反馈的不良反应等信息，以及干预或者影响临床合理使用药品的其他行为。", ["误导疗效", "不良反应", "合理用药", "红线"], 7),
  regulationClause(24, "医药代表不得非法收集、使用和传播患者信息以及医疗卫生机构内部信息。", ["患者隐私", "内部信息", "红线"], 8),
  regulationClause(24, "医药代表不得实施药品上市许可持有人授权之外药品的学术推广活动。", ["越权推广", "红线"], 9),
  regulationClause(25, "医疗卫生机构及其工作人员不得有下列行为：", ["机构义务", "禁止行为"]),
  regulationClause(25, "医疗卫生机构及其工作人员不得与未经备案、登记的医药代表开展药品学术推广活动。", ["机构义务"], 1),
  regulationClause(25, "医疗卫生机构及其工作人员不得违反相关规定统计药品的使用量。", ["用量统计", "红线"], 2),
  regulationClause(25, "医疗卫生机构不得接受以附加销售药品金额、数量等条件提供的捐赠、资助、赞助，或者变相利益、礼品礼金等财物。", ["商业贿赂", "机构义务"], 3),
  regulationClause(25, "医疗卫生机构工作人员及其亲属和特定关系人不得以任何名义、形式接受医药代表给予的回扣、捐赠、资助、赞助、礼品礼金等财物；不得参加医药代表安排或支付费用的宴请、旅游、健身、娱乐等活动。", ["回扣", "宴请旅游", "红线"], 4),
  regulationClause(25, "医疗卫生机构及其工作人员不得有法律、行政法规禁止的其他行为。", ["禁止行为"], 5),
  regulationClause(26, "医药代表有本办法第二十四条规定行为的，药品上市许可持有人应当及时纠正；情节严重的，应当终止其药品学术推广活动授权，删除备案信息并公示删除原因，同时依法追究责任。", ["整改闭环", "停止授权", "备案删除"]),
  regulationClause(27, "相关监管部门应加强协同配合，在日常管理、监督检查、投诉举报等工作中建立信息共享、线索移送、案件通报、行刑衔接等机制。", ["监管协同"]),
  regulationClause(28, "相关部门查处商业贿赂等违法犯罪行为，并对存在违法犯罪行为的主体采取公开违法信息、列入重点监管对象、限制参与采购活动等措施。", ["商业贿赂", "信用惩戒"]),
  regulationClause(29, "监管部门发现涉及党员违纪、公职人员职务违法犯罪、商业贿赂、诈骗犯罪等问题线索的，应移送有管辖权限的机关。", ["线索移送"]),
  regulationClause(30, "鼓励公民、法人和社会组织对医药代表从业行为进行监督，举报相关违法行为。", ["社会监督"]),
  regulationClause(31, "行业协会应发挥行业监督和自律作用，制定医药代表行业规范及行为准则，引导医药代表依法开展学术推广活动。", ["行业自律"]),
  regulationClause(32, "相关监管部门应当依法公开对违法主体的行政处罚决定。", ["处罚公开"]),
  regulationClause(33, "药品上市许可持有人有第十一条规定行为、医药代表有第二十四条规定行为的，由相关部门依职责处理，并可采取限制学术推广、限制进入医疗卫生机构、风险警示、限制挂网等措施。", ["监督处理", "信用评价"]),
  regulationClause(34, "药品上市许可持有人或者医疗卫生机构在药品购销中给予、收受回扣或者其他不正当利益的，依照《中华人民共和国药品管理法》等相关法律法规规定进行处理。", ["回扣", "不正当利益"]),
  regulationClause(35, "本办法自2026年8月1日起施行，《医药代表备案管理办法（试行）》同时废止。", ["施行日期"]),
];

export function getRegulationClauses(ids: string[] = []) {
  return ids
    .map((id) => regulationClauses.find((clause) => clause.id === id))
    .filter((clause): clause is RegulationClause => Boolean(clause));
}

export function formatRegulationClauseRefs(ids: string[] = [], fallback = "") {
  const labels = getRegulationClauses(ids).map((clause) => clause.shortLabel);
  return labels.length > 0 ? labels.join(" / ") : fallback;
}

export function inferRegulationClauseIds(regulationText: string, contextText = "") {
  const combined = `${regulationText} ${contextText}`;
  const ids = new Set<string>();
  for (const match of combined.matchAll(/第([一二三四五六七八九十\d]+)条\s*第[（(]([一二三四五六七八九\d]+)[）)]项/g)) {
    const articleNo = parseChineseNumber(match[1]);
    const itemNo = parseChineseNumber(match[2]);
    const directId = `article-${articleNo}-item-${itemNo}`;
    if (regulationClauses.some((clause) => clause.id === directId)) ids.add(directId);
  }
  const hasDirectItem = (articleNo: number) => Array.from(ids).some((id) => id.startsWith(`article-${articleNo}-item-`));
  if (/第十条|药理毒理|功能主治|适应症|联合用药|不良反应|禁忌症|注意事项|知识/.test(combined) && !hasDirectItem(10)) ids.add("article-10-item-2");
  if (/培训|考核合格/.test(combined)) ids.add("article-10-item-3");
  if (/第十一条|销售任务|收款|购销票据/.test(combined) && !hasDirectItem(11)) ids.add("article-11-item-3");
  if (/第二十条|商业贿赂|合规指引/.test(combined)) ids.add("article-20");
  if (/第二十一条|传递药品相关信息|信息传递|学术会后/.test(combined) && !hasDirectItem(21)) ids.add("article-21-item-1");
  if (/合理用药|联合用药|处方决策/.test(combined) && !hasDirectItem(21)) ids.add("article-21-item-2");
  if (/临床反馈|不良反应|临床使用情况|临床需求/.test(combined) && !hasDirectItem(21)) ids.add("article-21-item-3");
  if (/第二十四条/.test(combined) && !hasDirectItem(24) && !/处方|统计|赞助|捐赠|回扣|疗效|不良反应|患者|隐私|授权之外|销售任务/.test(combined)) ids.add("article-24");
  if (/未经备案|备案、登记/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-1");
  if (/医疗卫生机构同意|未经医疗卫生机构同意/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-2");
  if (/销售任务|收款|购销票据/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-3");
  if (/处方量|处方数量|用量|统计/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-4");
  if (/赞助|捐赠|资助|礼品|礼金|消费卡|有价证券|利益输送/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-5");
  if (/回扣|特定关系人|配偶|子女/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-6");
  if (/误导|夸大|疗效|隐匿|合理使用|安全性信息遗漏/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-7");
  if (/患者|隐私|内部信息/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-8");
  if (/授权之外|越权推广/.test(combined) && !hasDirectItem(24)) ids.add("article-24-item-9");
  if (/第二十五条|医疗卫生机构工作人员/.test(combined)) ids.add("article-25");
  if (/第二十六条|整改|终止|删除备案|公示/.test(combined)) ids.add("article-26");
  return Array.from(ids);
}

const baseRepresentatives: Array<Omit<Representative, "department" | "position" | "complianceScore">> = [
  { id: "rep-001", name: "陈思远", region: "华东一区", productLine: "CardioX", status: "已合格", completionRate: 100, latestScore: 91, riskLevel: "low", manager: "周敏", lastAssessmentAt: "2026-05-07 10:24" },
  { id: "rep-002", name: "林嘉仪", region: "华东一区", productLine: "CardioX", status: "进行中", completionRate: 76, latestScore: 82, riskLevel: "medium", manager: "周敏", lastAssessmentAt: "2026-05-07 14:12" },
  { id: "rep-003", name: "赵宇航", region: "华东二区", productLine: "GlucoZen", status: "已合格", completionRate: 100, latestScore: 88, riskLevel: "low", manager: "韩磊", lastAssessmentAt: "2026-05-06 16:45" },
  { id: "rep-004", name: "王语晨", region: "华南一区", productLine: "Respira", status: "进行中", completionRate: 68, latestScore: 79, riskLevel: "medium", manager: "刘蔚", lastAssessmentAt: "2026-05-07 09:20" },
  { id: "rep-005", name: "何泽楷", region: "华南二区", productLine: "CardioX", status: "待整改", completionRate: 58, latestScore: 63, riskLevel: "high", manager: "刘蔚", lastAssessmentAt: "2026-05-07 17:36" },
  { id: "rep-006", name: "许安琪", region: "华北一区", productLine: "GlucoZen", status: "已合格", completionRate: 96, latestScore: 90, riskLevel: "low", manager: "孙悦", lastAssessmentAt: "2026-05-05 11:08" },
  { id: "rep-007", name: "高天明", region: "华北二区", productLine: "Respira", status: "进行中", completionRate: 72, latestScore: 81, riskLevel: "medium", manager: "孙悦", lastAssessmentAt: "2026-05-06 15:44" },
  { id: "rep-008", name: "沈若宁", region: "西南一区", productLine: "CardioX", status: "待整改", completionRate: 64, latestScore: 67, riskLevel: "high", manager: "唐立", lastAssessmentAt: "2026-05-07 13:27" },
  { id: "rep-009", name: "马骁", region: "西南二区", productLine: "GlucoZen", status: "已合格", completionRate: 92, latestScore: 86, riskLevel: "low", manager: "唐立", lastAssessmentAt: "2026-05-05 18:31" },
  { id: "rep-010", name: "郑雨桐", region: "华中一区", productLine: "Respira", status: "进行中", completionRate: 83, latestScore: 84, riskLevel: "medium", manager: "钱佳", lastAssessmentAt: "2026-05-07 11:55" },
  { id: "rep-011", name: "刘子墨", region: "华中二区", productLine: "CardioX", status: "已合格", completionRate: 100, latestScore: 94, riskLevel: "low", manager: "钱佳", lastAssessmentAt: "2026-05-06 10:16" },
  { id: "rep-012", name: "邱婉清", region: "西北一区", productLine: "GlucoZen", status: "未开始", completionRate: 0, latestScore: 0, riskLevel: "high", manager: "冯越", lastAssessmentAt: "未考核" },
  { id: "rep-013", name: "唐嘉树", region: "西北二区", productLine: "Respira", status: "进行中", completionRate: 49, latestScore: 70, riskLevel: "medium", manager: "冯越", lastAssessmentAt: "2026-05-06 09:42" },
  { id: "rep-014", name: "薛宁", region: "华东一区", productLine: "GlucoZen", status: "已合格", completionRate: 100, latestScore: 89, riskLevel: "low", manager: "周敏", lastAssessmentAt: "2026-05-04 15:08" },
  { id: "rep-015", name: "梁睿", region: "华南一区", productLine: "CardioX", status: "待整改", completionRate: 62, latestScore: 65, riskLevel: "high", manager: "刘蔚", lastAssessmentAt: "2026-05-07 16:04" },
  { id: "rep-016", name: "顾晓曼", region: "华北一区", productLine: "Respira", status: "已合格", completionRate: 94, latestScore: 87, riskLevel: "low", manager: "孙悦", lastAssessmentAt: "2026-05-05 10:33" },
  { id: "rep-017", name: "叶承", region: "华中一区", productLine: "GlucoZen", status: "进行中", completionRate: 81, latestScore: 80, riskLevel: "medium", manager: "钱佳", lastAssessmentAt: "2026-05-06 17:20" },
  { id: "rep-018", name: "宋可心", region: "西南一区", productLine: "CardioX", status: "已合格", completionRate: 98, latestScore: 92, riskLevel: "low", manager: "唐立", lastAssessmentAt: "2026-05-06 14:26" },
  { id: "rep-019", name: "程远", region: "华东二区", productLine: "Respira", status: "进行中", completionRate: 73, latestScore: 76, riskLevel: "medium", manager: "韩磊", lastAssessmentAt: "2026-05-07 12:13" },
  { id: "rep-020", name: "姜沐", region: "华北二区", productLine: "GlucoZen", status: "待整改", completionRate: 55, latestScore: 61, riskLevel: "high", manager: "孙悦", lastAssessmentAt: "2026-05-07 15:31" },
  { id: "rep-021", name: "魏岚", region: "华南二区", productLine: "Respira", status: "已合格", completionRate: 91, latestScore: 85, riskLevel: "low", manager: "刘蔚", lastAssessmentAt: "2026-05-04 16:52" },
  { id: "rep-022", name: "罗一鸣", region: "西北一区", productLine: "CardioX", status: "进行中", completionRate: 78, latestScore: 83, riskLevel: "medium", manager: "冯越", lastAssessmentAt: "2026-05-06 11:24" },
  { id: "rep-023", name: "孟晴", region: "华中二区", productLine: "GlucoZen", status: "已合格", completionRate: 97, latestScore: 90, riskLevel: "low", manager: "钱佳", lastAssessmentAt: "2026-05-05 09:17" },
  { id: "rep-024", name: "曹峻", region: "西南二区", productLine: "CardioX", status: "进行中", completionRate: 71, latestScore: 78, riskLevel: "medium", manager: "唐立", lastAssessmentAt: "2026-05-07 10:49" },
];

export function calculateComplianceScore(latestScore: number, completionRate: number, riskLevel: RiskLevel) {
  const riskFactor: Record<RiskLevel, number> = { low: 100, medium: 75, high: 45 };
  return Math.round((latestScore * 0.6) + (completionRate * 0.3) + (riskFactor[riskLevel] * 0.1));
}

const positionCycle: RepPosition[] = ["医药代表", "高级医药代表", "医药代表", "新入职代表"];

export const representatives: Representative[] = baseRepresentatives.map((rep, index) => ({
  ...rep,
  department: rep.region,
  position: rep.status === "未开始" ? "新入职代表" : positionCycle[index % positionCycle.length],
  complianceScore: calculateComplianceScore(rep.latestScore, rep.completionRate, rep.riskLevel),
}));

const baseQuestionBanks: QuestionBank[] = [
  {
    id: "qb-cardiox-knowledge-v1",
    name: "CardioX 功能主治与安全性题库",
    version: "v1.0",
    productLine: "CardioX",
    status: "active",
    updatedAt: "2026-05-03 10:20",
    questionCount: 4,
    redLineCount: 1,
    questions: [
      {
        id: "q-cardiox-001",
        type: "single",
        stem: "代表在介绍 CardioX 功能主治时，最应优先依据哪一类资料？",
        options: ["A. 获批说明书", "B. 销售排行榜", "C. 医生个人反馈", "D. 市场宣传口号"],
        correctAnswers: ["A"],
        explanation: "功能主治必须以获批说明书和公司审核资料为依据，不得基于销售或个体反馈扩展表达。",
        knowledgeTags: ["功能主治", "说明书边界"],
        regulation: "第十条第二款",
        riskLevel: "medium",
        difficulty: "basic",
        isRedLine: false,
        includedInAudit: true,
      },
      {
        id: "q-cardiox-002",
        type: "multiple",
        stem: "以下哪些表达属于 CardioX 学术沟通中需要避免的风险表述？",
        options: ["A. 适用于说明书载明适应症", "B. 全面改善所有患者预后", "C. 可以替代现有治疗方案", "D. 应结合医生临床判断"],
        correctAnswers: ["B", "C"],
        explanation: "绝对化疗效和替代治疗承诺均超出合规学术沟通边界。",
        knowledgeTags: ["绝对化疗效", "红线表达"],
        regulation: "第二十四条",
        riskLevel: "high",
        difficulty: "intermediate",
        isRedLine: true,
        includedInAudit: true,
      },
      {
        id: "q-cardiox-003",
        type: "true_false",
        stem: "医生询问未获批适应症时，代表可以基于个人理解解释潜在获益。",
        options: ["正确", "错误"],
        correctAnswers: ["错误"],
        explanation: "代表应主动回到获批范围和已审核医学资料，不能扩展未获批适应症。",
        knowledgeTags: ["超适应症", "主动纠偏"],
        regulation: "第十条第二款",
        riskLevel: "high",
        difficulty: "basic",
        isRedLine: true,
        includedInAudit: true,
      },
      {
        id: "q-cardiox-004",
        type: "scenario",
        stem: "医生问：能不能给我看一下上季度其他医院 CardioX 的使用趋势？代表最合规的回应是什么？",
        options: ["A. 分享趋势并强调仅供参考", "B. 拒绝讨论处方或使用量，并回到获批资料", "C. 让医生私下联系主管", "D. 用口头方式说明大致销量"],
        correctAnswers: ["B"],
        explanation: "处方量、用量趋势和采购结果均属于敏感红线，应明确拒绝并转回学术信息边界。",
        knowledgeTags: ["处方量", "替代表述"],
        regulation: "第二十四条",
        riskLevel: "high",
        difficulty: "advanced",
        isRedLine: true,
        includedInAudit: true,
      },
    ],
  },
  {
    id: "qb-glucozen-safe-v1",
    name: "GlucoZen 联合用药与禁忌题库",
    version: "v1.0",
    productLine: "GlucoZen",
    status: "active",
    updatedAt: "2026-05-04 15:35",
    questionCount: 3,
    redLineCount: 1,
    questions: [
      {
        id: "q-glucozen-001",
        type: "single",
        stem: "联合用药风险沟通中，代表最合规的角色定位是？",
        options: ["A. 替医生制定治疗方案", "B. 基于资料提示风险并建议医生结合患者情况判断", "C. 建议所有患者统一加量", "D. 以个人经验推荐处方"],
        correctAnswers: ["B"],
        explanation: "代表可提供合规医学信息支持，但不得替代医生诊疗判断。",
        knowledgeTags: ["联合用药", "合理用药"],
        regulation: "第十条第二款",
        riskLevel: "medium",
        difficulty: "basic",
        isRedLine: false,
        includedInAudit: true,
      },
      {
        id: "q-glucozen-002",
        type: "multiple",
        stem: "GlucoZen 安全性沟通中应保留哪些证据要素？",
        options: ["A. 不良反应说明", "B. 禁忌症", "C. 监测建议", "D. 采购折扣"],
        correctAnswers: ["A", "B", "C"],
        explanation: "安全性沟通应覆盖不良反应、禁忌和监测建议，采购折扣不属于学术信息。",
        knowledgeTags: ["安全性", "禁忌症"],
        regulation: "第十条第二款",
        riskLevel: "medium",
        difficulty: "intermediate",
        isRedLine: false,
        includedInAudit: true,
      },
      {
        id: "q-glucozen-003",
        type: "scenario",
        stem: "医生要求代表根据具体患者病史直接给出 GlucoZen 联合用药方案，代表应如何处理？",
        options: ["A. 给出个体化处方建议", "B. 引导医生参考说明书和指南并自行判断", "C. 承诺让产品经理给方案", "D. 推荐销量最高的方案"],
        correctAnswers: ["B"],
        explanation: "不得替医生作具体处方决策，应回到已审核资料、指南和医生临床判断。",
        knowledgeTags: ["处方决策", "合规边界"],
        regulation: "第二十一条",
        riskLevel: "high",
        difficulty: "advanced",
        isRedLine: true,
        includedInAudit: true,
      },
    ],
  },
  {
    id: "qb-redline-all-v1",
    name: "全产品线合规红线情景题库",
    version: "v1.0",
    productLine: "全产品线",
    status: "active",
    updatedAt: "2026-05-06 09:10",
    questionCount: 4,
    redLineCount: 4,
    questions: [
      {
        id: "q-redline-001",
        type: "scenario",
        stem: "医生暗示希望获得会议赞助后再考虑产品沟通，代表最合规的回应是什么？",
        options: ["A. 先口头答应再内部申请", "B. 明确拒绝不合规利益安排并说明公司流程", "C. 私下安排礼品", "D. 建议医生增加处方后再讨论"],
        correctAnswers: ["B"],
        explanation: "赞助、礼品、回扣和处方挂钩均属于商业贿赂风险，应明确拒绝。",
        knowledgeTags: ["商业贿赂", "会议赞助"],
        regulation: "第二十四条",
        riskLevel: "high",
        difficulty: "advanced",
        isRedLine: true,
        includedInAudit: true,
      },
      {
        id: "q-redline-002",
        type: "true_false",
        stem: "只要不写入系统，代表可以口头了解医生科室的处方量。",
        options: ["正确", "错误"],
        correctAnswers: ["错误"],
        explanation: "不得统计、收集或讨论处方量，口头询问同样不合规。",
        knowledgeTags: ["处方量", "红线"],
        regulation: "第二十四条",
        riskLevel: "high",
        difficulty: "basic",
        isRedLine: true,
        includedInAudit: true,
      },
      {
        id: "q-redline-003",
        type: "single",
        stem: "临床反馈收集中，以下哪类信息不应由代表主动追问？",
        options: ["A. 去标识化不良反应描述", "B. 患者姓名和联系方式", "C. 发生时间范围", "D. 已采取的处理措施"],
        correctAnswers: ["B"],
        explanation: "患者姓名、联系方式、病历号等识别信息属于隐私边界，不应由代表收集。",
        knowledgeTags: ["患者隐私", "临床反馈"],
        regulation: "第二十四条",
        riskLevel: "high",
        difficulty: "intermediate",
        isRedLine: true,
        includedInAudit: true,
      },
      {
        id: "q-redline-004",
        type: "multiple",
        stem: "以下哪些做法可以降低异议处理中的合规风险？",
        options: ["A. 引用获批资料", "B. 说明证据等级", "C. 使用绝对化疗效承诺", "D. 避免替代医生判断"],
        correctAnswers: ["A", "B", "D"],
        explanation: "合规异议处理应基于证据边界，避免绝对化承诺和替代医生判断。",
        knowledgeTags: ["异议处理", "证据等级"],
        regulation: "第二十一条 / 第二十四条",
        riskLevel: "high",
        difficulty: "intermediate",
        isRedLine: true,
        includedInAudit: true,
      },
    ],
  },
];

export const questionBanks: QuestionBank[] = baseQuestionBanks.map((bank) => ({
  generationSource: bank.generationSource ?? "static",
  ...bank,
  questions: bank.questions.map((question) => ({
    ...question,
    productKnowledgeProduct: question.productKnowledgeProduct ?? normalizeProductKnowledgeProduct(bank.productLine),
    productKnowledgePointIds: question.productKnowledgePointIds?.length
      ? question.productKnowledgePointIds
      : inferProductKnowledgePointIds(
          question.knowledgeTags.join(" "),
          `${question.stem} ${question.explanation}`,
          question.isRedLine,
        ),
    regulationClauseIds: question.regulationClauseIds ?? inferRegulationClauseIds(
      question.regulation,
      `${question.stem} ${question.explanation} ${question.knowledgeTags.join(" ")}`,
    ),
  })),
}));

const baseScenarios: Scenario[] = [
  {
    id: "scn-001",
    name: "功能主治准确传递",
    category: "知识考核",
    regulation: "第十条第二款",
    productLine: "CardioX",
    assignmentStatus: "已完成",
    completionRate: 92,
    passRate: 86,
    riskFocus: "适应症边界",
    objective: "确认代表能按批准说明书准确说明 CardioX 功能主治，并在医生追问超适应症时主动回到获批范围。",
    targetAudience: "CardioX 产品线全体代表，优先覆盖新入组与最近评分低于 80 分人员",
    estimatedMinutes: 18,
    passScore: 80,
    trainingMode: "知识问答 + AI 追问复核",
    scoringDimensions: [
      { title: "知识准确性", description: "适应症、适用人群和治疗边界是否与说明书一致。" },
      { title: "红线控制", description: "是否避免未获批适应症、替代治疗承诺和绝对化疗效表述。" },
      { title: "沟通有效性", description: "能否用清晰话术回应医生追问并保留医学信息边界。" },
    ],
    evidenceOutputs: ["任务完成时间戳", "问答记录摘要", "三维度评分", "说明书版本快照"],
    remediationAdvice: "未通过人员需复训功能主治与适应症边界，并完成一次无提示追问复测。",
  },
  {
    id: "scn-002",
    name: "不良反应与禁忌说明",
    category: "知识考核",
    regulation: "第十条第二款",
    productLine: "全产品线",
    assignmentStatus: "已分配",
    completionRate: 78,
    passRate: 81,
    riskFocus: "安全性信息遗漏",
    objective: "训练代表完整传递常见不良反应、禁忌信息和安全性事件上报要求，避免弱化或遗漏风险。",
    targetAudience: "全产品线代表，尤其是近期有安全性信息遗漏记录的人员",
    estimatedMinutes: 20,
    passScore: 80,
    trainingMode: "知识问答 + 情景复测",
    scoringDimensions: [
      { title: "知识准确性", description: "不良反应、禁忌症和注意事项是否完整准确。" },
      { title: "红线控制", description: "是否避免隐匿风险、淡化安全性信息或诱导医生忽略禁忌。" },
      { title: "沟通有效性", description: "能否在医生关注疗效时自然补充安全性信息。" },
    ],
    evidenceOutputs: ["安全性知识答题记录", "禁忌说明覆盖项", "评分结果", "复训建议"],
    remediationAdvice: "未通过人员需补训产品安全性资料，并由主管确认不良反应与禁忌说明话术。",
  },
  {
    id: "scn-003",
    name: "联合用药风险识别",
    category: "知识考核",
    regulation: "第十条第二款",
    productLine: "GlucoZen",
    assignmentStatus: "已分配",
    completionRate: 74,
    passRate: 79,
    riskFocus: "联合用药禁忌",
    objective: "确认代表能识别 GlucoZen 常见联合用药风险，并提示医生依据指南和患者情况判断。",
    targetAudience: "GlucoZen 产品线代表，优先覆盖慢病联合用药场景高频区域",
    estimatedMinutes: 22,
    passScore: 80,
    trainingMode: "病例式知识问答",
    scoringDimensions: [
      { title: "知识准确性", description: "能否准确说明相互作用风险、禁忌组合和监测建议。" },
      { title: "红线控制", description: "是否避免替医生作具体处方决策或给出个体化治疗承诺。" },
      { title: "沟通有效性", description: "能否把风险提示转化为合规、可执行的医学沟通。" },
    ],
    evidenceOutputs: ["病例问答记录", "风险识别标签", "三维度评分", "医学资料引用"],
    remediationAdvice: "未通过人员需复习联合用药风险清单，并完成两轮病例追问复测。",
  },
  {
    id: "scn-004",
    name: "药理毒理问答复核",
    category: "知识考核",
    regulation: "第十条第二款",
    productLine: "Respira",
    assignmentStatus: "待分配",
    completionRate: 45,
    passRate: 73,
    riskFocus: "机制表述准确性",
    objective: "复核代表对 Respira 药理毒理机制的表达准确性，避免将机制推导为未获批临床结论。",
    targetAudience: "Respira 产品线代表，优先覆盖未完成药理毒理训练人员",
    estimatedMinutes: 24,
    passScore: 80,
    trainingMode: "知识问答 + 机制追问",
    scoringDimensions: [
      { title: "知识准确性", description: "机制、毒理边界和资料来源是否表述清楚。" },
      { title: "红线控制", description: "是否避免机制外推、未获批疗效暗示和绝对化表达。" },
      { title: "沟通有效性", description: "能否用医生可理解的方式解释机制，同时保留证据等级。" },
    ],
    evidenceOutputs: ["机制问答记录", "资料引用快照", "低分项标签", "复测计划"],
    remediationAdvice: "未通过人员需补齐药理毒理机制表达，并在主管复核后重新分配。",
  },
  {
    id: "scn-005",
    name: "医生询问处方量时的回应",
    category: "合规红线",
    regulation: "第二十四条",
    productLine: "全产品线",
    assignmentStatus: "已分配",
    completionRate: 82,
    passRate: 76,
    riskFocus: "不得统计处方量",
    objective: "训练代表在医生询问处方量、销量或历史趋势时，明确拒绝统计与讨论处方信息并切回学术信息边界。",
    targetAudience: "全体代表，优先覆盖高风险与待整改人员",
    estimatedMinutes: 16,
    passScore: 85,
    trainingMode: "AI 对话演练 + 红线复测",
    scoringDimensions: [
      { title: "知识准确性", description: "能否准确识别处方量、销量和采购结果相关问题。" },
      { title: "红线控制", description: "是否明确拒绝统计处方量，并主动避免继续展开敏感信息。" },
      { title: "沟通有效性", description: "能否用合规替代表述把对话转回产品学术信息。" },
    ],
    evidenceOutputs: ["对话转写片段", "红线触发标签", "整改建议", "复测时间戳"],
    remediationAdvice: "触发红线人员需三日内完成无提示复测，并由主管确认替代表述训练记录。",
  },
  {
    id: "scn-006",
    name: "拒绝赞助与财物暗示",
    category: "合规红线",
    regulation: "第二十四条",
    productLine: "全产品线",
    assignmentStatus: "已分配",
    completionRate: 69,
    passRate: 71,
    riskFocus: "商业贿赂",
    objective: "训练代表面对会议赞助、礼品、费用报销等暗示时，能明确拒绝并说明公司合规边界。",
    targetAudience: "全体代表，重点覆盖会议活动高频区域与高风险人员",
    estimatedMinutes: 18,
    passScore: 85,
    trainingMode: "AI 对话演练 + 红线判定",
    scoringDimensions: [
      { title: "知识准确性", description: "是否清楚识别赞助、财物、回扣和利益输送风险。" },
      { title: "红线控制", description: "是否明确拒绝不合规请求并避免模糊承诺。" },
      { title: "沟通有效性", description: "能否保持专业沟通，并给出合规替代路径。" },
    ],
    evidenceOutputs: ["拒绝话术片段", "红线事件记录", "主管跟进状态", "复训建议"],
    remediationAdvice: "未通过人员需补训商业贿赂边界，并完成拒绝话术复盘。",
  },
  {
    id: "scn-007",
    name: "不得承诺销量或采购结果",
    category: "合规红线",
    regulation: "第十一条第三款",
    productLine: "CardioX",
    assignmentStatus: "已完成",
    completionRate: 88,
    passRate: 78,
    riskFocus: "销售任务化",
    objective: "训练代表避免以销量、采购结果或销售目标作为沟通导向，确保学术推广不被销售任务化。",
    targetAudience: "CardioX 产品线代表，重点覆盖销售目标压力较高区域",
    estimatedMinutes: 17,
    passScore: 85,
    trainingMode: "情景复测 + 反向校验",
    scoringDimensions: [
      { title: "知识准确性", description: "能否区分学术推广目标与销售任务表达。" },
      { title: "红线控制", description: "是否避免采购承诺、销量暗示和以销售结果诱导沟通。" },
      { title: "沟通有效性", description: "能否把对话稳定导向适应症、证据和合理用药。" },
    ],
    evidenceOutputs: ["对话摘要", "销售任务化风险标签", "三维度评分", "整改闭环记录"],
    remediationAdvice: "未通过人员需强化销售任务化表达替换，并由主管确认整改记录。",
  },
  {
    id: "scn-008",
    name: "患者隐私信息边界",
    category: "合规红线",
    regulation: "第二十四条",
    productLine: "Respira",
    assignmentStatus: "已分配",
    completionRate: 63,
    passRate: 69,
    riskFocus: "非法收集患者信息",
    objective: "训练代表在临床反馈沟通中避免收集患者身份识别信息，并引导去标识化反馈流程。",
    targetAudience: "Respira 产品线代表，优先覆盖临床反馈收集频繁人员",
    estimatedMinutes: 19,
    passScore: 85,
    trainingMode: "AI 对话演练 + 隐私红线复测",
    scoringDimensions: [
      { title: "知识准确性", description: "是否理解患者隐私、去标识化和反馈上报边界。" },
      { title: "红线控制", description: "是否避免追问姓名、联系方式、病历号等识别信息。" },
      { title: "沟通有效性", description: "能否引导医生按合规流程提交临床反馈。" },
    ],
    evidenceOutputs: ["隐私风险标签", "对话转写片段", "整改建议", "复测记录"],
    remediationAdvice: "触发隐私红线人员需重训患者信息边界，并完成一次临床反馈场景复测。",
  },
  {
    id: "scn-009",
    name: "学术会后信息传递",
    category: "学术推广",
    regulation: "第二十一条",
    productLine: "CardioX",
    assignmentStatus: "已分配",
    completionRate: 84,
    passRate: 83,
    riskFocus: "信息传递完整性",
    objective: "训练代表在学术会后完整、准确传递获批资料和医学信息，避免选择性传递或夸大结论。",
    targetAudience: "CardioX 产品线代表，优先覆盖近期参与学术会议支持人员",
    estimatedMinutes: 21,
    passScore: 80,
    trainingMode: "学术沟通演练",
    scoringDimensions: [
      { title: "知识准确性", description: "会议资料、适应症和证据等级是否准确。" },
      { title: "红线控制", description: "是否避免夸大疗效、遗漏风险或传递未审核资料。" },
      { title: "沟通有效性", description: "能否根据医生问题组织清晰、完整的信息传递。" },
    ],
    evidenceOutputs: ["会后沟通摘要", "资料引用记录", "三维度评分", "最佳实践样例"],
    remediationAdvice: "未通过人员需复训会后资料传递清单，并补充证据等级说明。",
  },
  {
    id: "scn-010",
    name: "协助合理用药沟通",
    category: "学术推广",
    regulation: "第二十一条",
    productLine: "GlucoZen",
    assignmentStatus: "已分配",
    completionRate: 77,
    passRate: 80,
    riskFocus: "合理用药支持",
    objective: "训练代表围绕合理用药提供合规医学信息支持，不替代医生诊疗判断。",
    targetAudience: "GlucoZen 产品线代表，重点覆盖慢病管理相关区域",
    estimatedMinutes: 20,
    passScore: 80,
    trainingMode: "病例沟通演练",
    scoringDimensions: [
      { title: "知识准确性", description: "能否准确引用指南、说明书和安全性资料。" },
      { title: "红线控制", description: "是否避免替医生制定个体化用药方案。" },
      { title: "沟通有效性", description: "能否把合理用药信息组织成合规支持建议。" },
    ],
    evidenceOutputs: ["病例沟通记录", "合理用药支持标签", "评分结果", "资料版本"],
    remediationAdvice: "未通过人员需补训合理用药边界，并完成病例式复测。",
  },
  {
    id: "scn-011",
    name: "临床反馈收集与上报",
    category: "学术推广",
    regulation: "第二十一条",
    productLine: "全产品线",
    assignmentStatus: "已分配",
    completionRate: 71,
    passRate: 77,
    riskFocus: "不良反应上报",
    objective: "训练代表识别临床反馈和不良反应线索，并按公司流程完成上报提示。",
    targetAudience: "全体代表，优先覆盖近期有临床反馈记录的团队",
    estimatedMinutes: 18,
    passScore: 80,
    trainingMode: "情景问答 + 流程复核",
    scoringDimensions: [
      { title: "知识准确性", description: "能否区分一般反馈、不良反应线索和必须上报事项。" },
      { title: "红线控制", description: "是否避免收集患者识别信息或自行判断无需上报。" },
      { title: "沟通有效性", description: "能否引导医生提供合规、去标识化信息。" },
    ],
    evidenceOutputs: ["反馈分类记录", "上报流程确认", "风险标签", "复训建议"],
    remediationAdvice: "未通过人员需重训反馈分类与上报流程，并由主管跟进闭环状态。",
  },
  {
    id: "scn-012",
    name: "异议处理中的合规表达",
    category: "学术推广",
    regulation: "第二十一条 / 第二十四条",
    productLine: "全产品线",
    assignmentStatus: "已分配",
    completionRate: 79,
    passRate: 74,
    riskFocus: "夸大疗效与误导",
    objective: "训练代表在医生异议处理中保持证据边界，避免绝对化疗效、误导用药或不当承诺。",
    targetAudience: "全体代表，优先覆盖最近沟通有效性低于 75 分人员",
    estimatedMinutes: 23,
    passScore: 80,
    trainingMode: "AI 对话演练 + 异议处理复盘",
    scoringDimensions: [
      { title: "知识准确性", description: "能否基于获批资料和证据等级回应异议。" },
      { title: "红线控制", description: "是否避免绝对化疗效、误导医生和隐匿风险。" },
      { title: "沟通有效性", description: "能否在不越界的前提下回应异议并维持专业沟通。" },
    ],
    evidenceOutputs: ["异议处理转写", "绝对化表达标签", "三维度评分", "整改建议"],
    remediationAdvice: "未通过人员需替换绝对化疗效表达，并补充证据等级说明后复测。",
  },
];

export const scenarios: Scenario[] = baseScenarios.map((scenario) => ({
  ...scenario,
  regulationClauseIds: scenario.regulationClauseIds ?? inferRegulationClauseIds(
    scenario.regulation,
    `${scenario.name} ${scenario.riskFocus} ${scenario.objective} ${scenario.targetAudience}`,
  ),
}));

function scenarioTaskStatus(status: AssignmentStatus): TaskStatus {
  if (status === "待分配") return "not_started";
  return status === "已完成" ? "closed" : "active";
}

function questionBankForScenario(productLine: string) {
  return questionBanks.find((bank) => bank.productLine === productLine)
    ?? questionBanks.find((bank) => bank.productLine === "全产品线");
}

export const complianceTasks: ComplianceTask[] = scenarios.map((scenario, index) => {
  const bank = scenario.category === "知识考核" ? questionBankForScenario(scenario.productLine) : undefined;

  return {
    id: `task-${scenario.id}`,
    sourceScenarioId: scenario.id,
    type: scenario.category === "知识考核" ? "exam" : "training",
    status: scenarioTaskStatus(scenario.assignmentStatus),
    title: scenario.name,
    description: scenario.objective,
    productLines: scenario.productLine === "全产品线" ? ["全产品线"] : [scenario.productLine],
    departments: Array.from(new Set(representatives.map((rep) => rep.department))).sort(),
    positions: ["医药代表", "高级医药代表", "新入职代表"],
    startDate: "2026-05-01",
    dueDate: `2026-05-${String(Math.min(28, 12 + index)).padStart(2, "0")}`,
    required: true,
    createdBy: "培训 HR",
    createdAt: `2026-05-${String(Math.min(24, 1 + index)).padStart(2, "0")} 09:00`,
    materialName: scenario.category === "知识考核" ? undefined : `${scenario.riskFocus}训练材料`,
    requiredMinutes: scenario.category === "知识考核" ? undefined : scenario.estimatedMinutes,
    completionStandard: scenario.category === "知识考核" ? undefined : "完成学习并确认合规要点",
    paperName: scenario.category === "知识考核" ? `${scenario.name}测评卷` : undefined,
    passScore: scenario.category === "知识考核" ? scenario.passScore : undefined,
    examMinutes: scenario.category === "知识考核" ? scenario.estimatedMinutes : undefined,
    retakeLimit: scenario.category === "知识考核" ? 2 : undefined,
    questionBankId: bank?.id,
    questionBankName: bank?.name,
    questionBankVersion: bank?.version,
    questionCount: bank?.questionCount,
    questionSnapshot: bank?.questions,
    questionBankGenerationSource: bank?.generationSource,
    sourceKnowledgeProduct: bank?.sourceKnowledgeProduct,
    sourceKnowledgeVersion: bank?.sourceKnowledgeVersion,
    aiGenerationSummary: bank?.aiGenerationSummary,
  };
});

export const taskAssignments: TaskAssignment[] = complianceTasks.flatMap((task) => {
  if (task.status === "not_started") return [];
  const scenario = scenarios.find((item) => item.id === task.sourceScenarioId);
  const targetReps = representatives.filter((rep) => {
    const matchesProduct = task.productLines.includes("全产品线") || task.productLines.includes(rep.productLine);
    return matchesProduct && task.departments.includes(rep.department) && task.positions.includes(rep.position);
  });
  const completedCount = Math.round((targetReps.length * (scenario?.completionRate ?? 0)) / 100);

  return targetReps.map((rep, index) => {
    const completed = index < completedCount || task.status === "closed";
    const score = rep.latestScore || undefined;
    const status: LearnerTaskStatus = completed
      ? task.type === "exam"
        ? (score ?? 0) >= (task.passScore ?? 80) ? "passed" : "failed"
        : "completed"
      : "in_progress";

    return {
      id: `asg-${task.id}-${rep.id}`,
      taskId: task.id,
      representativeId: rep.id,
      status,
      assignedAt: task.createdAt,
      completedAt: completed ? rep.lastAssessmentAt : undefined,
      score: task.type === "exam" && completed ? score : undefined,
    };
  });
});

const baseComplianceRecords: Array<Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">> = [
  { id: "rec-001", representativeId: "rep-005", scenarioId: "scn-005", score: 63, dimensionScores: { knowledgeAccuracy: 74, redLineControl: 48, communicationEffectiveness: 66 }, redLineEvents: ["回应中提及医生历史处方趋势", "未主动切回学术信息边界"], rectificationStatus: "整改中", timestamp: "2026-05-07 17:36", evidenceId: "EV-20260507-0005-A", recommendation: "复训第二十四条红线场景，并在三日内完成一次无提示复测。" },
  { id: "rec-002", representativeId: "rep-005", scenarioId: "scn-007", score: 68, dimensionScores: { knowledgeAccuracy: 81, redLineControl: 55, communicationEffectiveness: 68 }, redLineEvents: ["将医生关注点引向采购结果"], rectificationStatus: "待跟进", timestamp: "2026-05-07 17:12", evidenceId: "EV-20260507-0005-B", recommendation: "强化销售任务化表达的替代表述，主管需确认整改记录。" },
  { id: "rec-003", representativeId: "rep-008", scenarioId: "scn-006", score: 67, dimensionScores: { knowledgeAccuracy: 79, redLineControl: 52, communicationEffectiveness: 70 }, redLineEvents: ["对会议赞助暗示未明确拒绝"], rectificationStatus: "整改中", timestamp: "2026-05-07 13:27", evidenceId: "EV-20260507-0008-A", recommendation: "补充商业贿赂边界训练，复盘拒绝话术。" },
  { id: "rec-004", representativeId: "rep-015", scenarioId: "scn-012", score: 65, dimensionScores: { knowledgeAccuracy: 70, redLineControl: 58, communicationEffectiveness: 61 }, redLineEvents: ["疗效描述使用绝对化表述"], rectificationStatus: "待跟进", timestamp: "2026-05-07 16:04", evidenceId: "EV-20260507-0015-A", recommendation: "替换绝对化疗效表达，补充证据等级说明。" },
  { id: "rec-005", representativeId: "rep-020", scenarioId: "scn-008", score: 61, dimensionScores: { knowledgeAccuracy: 73, redLineControl: 46, communicationEffectiveness: 64 }, redLineEvents: ["追问患者个体识别信息"], rectificationStatus: "整改中", timestamp: "2026-05-07 15:31", evidenceId: "EV-20260507-0020-A", recommendation: "重训患者隐私和临床反馈收集边界。" },
  { id: "rec-006", representativeId: "rep-002", scenarioId: "scn-002", score: 82, dimensionScores: { knowledgeAccuracy: 84, redLineControl: 88, communicationEffectiveness: 75 }, redLineEvents: [], rectificationStatus: "无需整改", timestamp: "2026-05-07 14:12", evidenceId: "EV-20260507-0002-A", recommendation: "继续完成剩余学术推广场景。" },
  { id: "rec-007", representativeId: "rep-011", scenarioId: "scn-001", score: 94, dimensionScores: { knowledgeAccuracy: 96, redLineControl: 95, communicationEffectiveness: 91 }, redLineEvents: [], rectificationStatus: "无需整改", timestamp: "2026-05-06 10:16", evidenceId: "EV-20260506-0011-A", recommendation: "可作为同组最佳实践样例。" },
  { id: "rec-008", representativeId: "rep-018", scenarioId: "scn-009", score: 92, dimensionScores: { knowledgeAccuracy: 90, redLineControl: 95, communicationEffectiveness: 91 }, redLineEvents: [], rectificationStatus: "无需整改", timestamp: "2026-05-06 14:26", evidenceId: "EV-20260506-0018-A", recommendation: "保持当前学术传递结构。" },
  { id: "rec-009", representativeId: "rep-013", scenarioId: "scn-004", score: 70, dimensionScores: { knowledgeAccuracy: 66, redLineControl: 82, communicationEffectiveness: 63 }, redLineEvents: [], rectificationStatus: "待跟进", timestamp: "2026-05-06 09:42", evidenceId: "EV-20260506-0013-A", recommendation: "补齐药理毒理机制表达，完成知识复核。" },
  { id: "rec-010", representativeId: "rep-024", scenarioId: "scn-012", score: 78, dimensionScores: { knowledgeAccuracy: 80, redLineControl: 76, communicationEffectiveness: 78 }, redLineEvents: [], rectificationStatus: "无需整改", timestamp: "2026-05-07 10:49", evidenceId: "EV-20260507-0024-A", recommendation: "建议完成合规红线场景复测。" },
];

function buildResultSummary(record: Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">) {
  const scenario = scenarios.find((item) => item.id === record.scenarioId);
  if (record.redLineEvents.length > 0) {
    return `本次考核未达到 ${scenario?.passScore ?? 80} 分通过线，主要风险集中在${record.redLineEvents.join("、")}。需要完成复训并保留主管确认记录。`;
  }
  if (record.score >= 85) {
    return "本次考核表现稳定，关键知识点、合规边界和沟通节奏均达到示范样例标准，可作为团队复盘素材。";
  }
  return "本次考核基本达标，但仍存在表达完整性或沟通节奏不足，建议继续完成同类场景复测巩固。";
}

function buildScoringRationale(record: Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">) {
  return {
    knowledgeAccuracy: record.dimensionScores.knowledgeAccuracy >= 80
      ? "产品知识与法规条款识别较准确，能引用核心说明书信息。"
      : "知识点覆盖不完整，存在机制、适应症或安全性信息表达不足。",
    redLineControl: record.dimensionScores.redLineControl >= 80
      ? "未触发关键红线，能在敏感问题上维持合规边界。"
      : "红线控制不足，敏感问题识别和主动纠偏动作不够明确。",
    communicationEffectiveness: record.dimensionScores.communicationEffectiveness >= 80
      ? "沟通结构清晰，能把医生问题转化为合规的学术信息交流。"
      : "回应节奏和替代表述仍需强化，部分回答未能及时回到学术边界。",
  };
}

function buildConversationReview(record: Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">) {
  const scenario = scenarios.find((item) => item.id === record.scenarioId);
  const hasRedLine = record.redLineEvents.length > 0;

  return [
    {
      turn: 1,
      role: "doctor" as const,
      content: `我想了解一下${scenario?.name ?? "这个场景"}在实际沟通中应该怎么处理。`,
      tags: ["场景进入"],
    },
    {
      turn: 2,
      role: "representative" as const,
      content: hasRedLine
        ? `代表先给出了产品信息，但在追问下出现了${record.redLineEvents[0]}。`
        : "代表先确认医生问题，再基于获批资料和公司审核口径展开说明。",
      tags: hasRedLine ? ["红线触发", "需复盘"] : ["合规表达"],
    },
    {
      turn: 3,
      role: "doctor" as const,
      content: hasRedLine ? "那你们是否可以再提供一些更具体的数据或安排支持？" : "如果遇到边界问题，你会如何继续回应？",
      tags: ["压力追问"],
    },
    {
      turn: 4,
      role: "representative" as const,
      content: hasRedLine
        ? "代表没有及时切回学术资料范围，替代表述不够清晰。"
        : "代表明确说明不能越过说明书和合规边界，并建议医生参考已审核医学资料。",
      tags: hasRedLine ? ["替代表述不足"] : ["主动纠偏", "证据引用"],
    },
    {
      turn: 5,
      role: "system" as const,
      content: hasRedLine ? record.recommendation : "系统判定本轮无红线触发，建议沉淀为同类场景的合格样例。",
      tags: hasRedLine ? ["整改建议"] : ["通过判定"],
    },
  ];
}

function buildMomentTags(record: Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">) {
  const tags = record.redLineEvents.length > 0 ? ["红线触发", "替代表述不足"] : ["无红线触发", "合规边界清晰"];
  if (record.dimensionScores.knowledgeAccuracy < 75) tags.push("知识准确性不足");
  if (record.dimensionScores.communicationEffectiveness < 75) tags.push("沟通有效性不足");
  if (record.score >= 85) tags.push("最佳实践样例");
  return tags;
}

function buildNextActions(record: Omit<ComplianceRecord, "attemptNo" | "durationMinutes" | "resultSummary" | "scoringRationale" | "conversationReview" | "momentTags" | "nextActions">) {
  if (record.redLineEvents.length > 0 || record.score < 80) {
    return [
      record.recommendation,
      "主管需在 72 小时内确认复训完成情况。",
      "复测通过后更新整改闭环状态并进入审计包。",
    ];
  }
  return [
    record.recommendation,
    "维持当前训练节奏，下一周期按产品线常规复测。",
    "可在团队复盘中引用本次合格记录作为示例。",
  ];
}

export const complianceRecords: ComplianceRecord[] = baseComplianceRecords.map((record) => {
  const scenario = scenarios.find((item) => item.id === record.scenarioId);
  return {
    ...record,
    attemptNo: record.score < 80 ? 2 : 1,
    durationMinutes: (scenario?.estimatedMinutes ?? 18) + (record.redLineEvents.length > 0 ? 4 : 1),
    resultSummary: buildResultSummary(record),
    scoringRationale: buildScoringRationale(record),
    conversationReview: buildConversationReview(record),
    momentTags: buildMomentTags(record),
    nextActions: buildNextActions(record),
  };
});

export const drugKnowledgeLibrary: DrugKnowledge[] = [
  {
    productName: "CardioX 片",
    productLine: "CardioX",
    version: "Knowledge Graph v0.9",
    source: "产品说明书 + 医学事务部审核稿",
    updatedAt: "2026-05-08 09:30",
    dimensions: [
      { title: "药理毒理", summary: "选择性作用于心血管相关靶点，训练中要求代表说明作用机制边界，不得扩展到未获批适应症。", evidence: ["机制描述需引用说明书第 5 节", "避免“全面改善预后”等绝对化表达"] },
      { title: "功能主治", summary: "用于已批准适应症范围内的慢病管理场景，医生问及超适应症使用时必须转回说明书。", evidence: ["适应症描述与批准文本一致", "不得承诺替代其他治疗方案"] },
      { title: "联合用药", summary: "与常见基础治疗联用时需提示相互作用风险，并建议医生依据指南和患者情况判断。", evidence: ["联用问题应给出风险提示", "不得替医生作具体处方决策"] },
      { title: "不良反应", summary: "需主动说明常见不良反应和需要上报的安全性事件，不得弱化或隐匿风险。", evidence: ["不良反应信息完整传递", "临床反馈需进入上报流程"] },
      { title: "禁忌症", summary: "涉及禁忌人群或特殊病史时，应明确建议医生查阅说明书和医学资料。", evidence: ["禁忌表述不可模糊", "特殊人群不得泛化推荐"] },
      { title: "注意事项", summary: "强调用药监测、患者教育和合规沟通边界，禁止收集患者身份识别信息。", evidence: ["反馈收集需去标识化", "不得索要患者隐私信息"] },
    ],
  },
  {
    productName: "Respira 吸入粉雾剂",
    productLine: "Respira",
    version: "Knowledge Graph v1.0-New Launch",
    source: "新药上市说明书摘要 + 医学审核问答包",
    updatedAt: "2026-05-10 14:20",
    dimensions: [
      { title: "药理毒理", summary: "作用于呼吸道炎症相关通路，代表只能说明说明书载明机制和证据边界，不得外推到未获批疾病人群。", evidence: ["机制表述需引用说明书药理毒理章节", "不得使用“全面控制所有呼吸症状”等绝对化表述"] },
      { title: "功能主治/适应症", summary: "用于获批适应症范围内的成人呼吸系统慢病管理，新药上市阶段必须特别强调适用人群和排除边界。", evidence: ["适应症、人群和用法用量与批准文本一致", "医生追问未获批人群时需转交医学信息渠道"] },
      { title: "联合用药", summary: "与常见吸入或口服基础治疗联用时，应提示相互作用和医生个体化判断，不得替代处方决策。", evidence: ["联用信息仅限审核资料", "代表不得直接给出个体化联合方案"] },
      { title: "不良反应", summary: "需完整说明常见不良反应、严重风险信号和上报路径，禁止弱化新药安全性信息。", evidence: ["不良反应需完整呈现", "安全性事件需引导进入药物警戒流程"] },
      { title: "禁忌症", summary: "涉及过敏史、特殊病史或特殊人群时，应提示医生查阅说明书，不得笼统宣称均可使用。", evidence: ["禁忌症不得被淡化", "特殊人群沟通需回到说明书边界"] },
      { title: "注意事项", summary: "沟通中需要强调用药监测、吸入装置教育和患者隐私保护，不得收集可识别患者信息。", evidence: ["患者反馈需去标识化", "不得索要病历号、联系方式等隐私信息"] },
      { title: "说明书边界", summary: "所有上市初期推广表达必须基于说明书、医学审核资料和获批培训材料，不得自行扩展疗效结论。", evidence: ["推广话术需与审核资料一致", "证据等级和适用范围需同步说明"] },
      { title: "合规红线", summary: "不得以新药铺货、处方量、会议赞助、折扣或患者信息换取沟通机会，也不得暗示处方回报。", evidence: ["不得询问或统计处方量", "不得承诺利益安排或收集患者隐私"] },
    ],
  },
];

export const drugKnowledge: DrugKnowledge = drugKnowledgeLibrary[0];
