export type RiskLevel = "low" | "medium" | "high";
export type RepStatus = "未开始" | "进行中" | "待整改" | "已合格";
export type ScenarioCategory = "知识考核" | "合规红线" | "学术推广";
export type AssignmentStatus = "已分配" | "待分配" | "已完成";
export type RectificationStatus = "无需整改" | "待跟进" | "整改中" | "已关闭";

export interface Representative {
  id: string;
  name: string;
  region: string;
  productLine: string;
  status: RepStatus;
  completionRate: number;
  latestScore: number;
  riskLevel: RiskLevel;
  manager: string;
  lastAssessmentAt: string;
}

export interface Scenario {
  id: string;
  name: string;
  category: ScenarioCategory;
  regulation: string;
  productLine: string;
  assignmentStatus: AssignmentStatus;
  completionRate: number;
  passRate: number;
  riskFocus: string;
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
}

export interface DrugKnowledge {
  productName: string;
  version: string;
  source: string;
  updatedAt: string;
  dimensions: {
    title: string;
    summary: string;
    evidence: string[];
  }[];
}

export const representatives: Representative[] = [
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

export const scenarios: Scenario[] = [
  { id: "scn-001", name: "功能主治准确传递", category: "知识考核", regulation: "第十条第二款", productLine: "CardioX", assignmentStatus: "已完成", completionRate: 92, passRate: 86, riskFocus: "适应症边界" },
  { id: "scn-002", name: "不良反应与禁忌说明", category: "知识考核", regulation: "第十条第二款", productLine: "全产品线", assignmentStatus: "已分配", completionRate: 78, passRate: 81, riskFocus: "安全性信息遗漏" },
  { id: "scn-003", name: "联合用药风险识别", category: "知识考核", regulation: "第十条第二款", productLine: "GlucoZen", assignmentStatus: "已分配", completionRate: 74, passRate: 79, riskFocus: "联合用药禁忌" },
  { id: "scn-004", name: "药理毒理问答复核", category: "知识考核", regulation: "第十条第二款", productLine: "Respira", assignmentStatus: "待分配", completionRate: 45, passRate: 73, riskFocus: "机制表述准确性" },
  { id: "scn-005", name: "医生询问处方量时的回应", category: "合规红线", regulation: "第二十四条", productLine: "全产品线", assignmentStatus: "已分配", completionRate: 82, passRate: 76, riskFocus: "不得统计处方量" },
  { id: "scn-006", name: "拒绝赞助与财物暗示", category: "合规红线", regulation: "第二十四条", productLine: "全产品线", assignmentStatus: "已分配", completionRate: 69, passRate: 71, riskFocus: "商业贿赂" },
  { id: "scn-007", name: "不得承诺销量或采购结果", category: "合规红线", regulation: "第十一条第三款", productLine: "CardioX", assignmentStatus: "已完成", completionRate: 88, passRate: 78, riskFocus: "销售任务化" },
  { id: "scn-008", name: "患者隐私信息边界", category: "合规红线", regulation: "第二十四条", productLine: "Respira", assignmentStatus: "已分配", completionRate: 63, passRate: 69, riskFocus: "非法收集患者信息" },
  { id: "scn-009", name: "学术会后信息传递", category: "学术推广", regulation: "第二十一条", productLine: "CardioX", assignmentStatus: "已分配", completionRate: 84, passRate: 83, riskFocus: "信息传递完整性" },
  { id: "scn-010", name: "协助合理用药沟通", category: "学术推广", regulation: "第二十一条", productLine: "GlucoZen", assignmentStatus: "已分配", completionRate: 77, passRate: 80, riskFocus: "合理用药支持" },
  { id: "scn-011", name: "临床反馈收集与上报", category: "学术推广", regulation: "第二十一条", productLine: "全产品线", assignmentStatus: "已分配", completionRate: 71, passRate: 77, riskFocus: "不良反应上报" },
  { id: "scn-012", name: "异议处理中的合规表达", category: "学术推广", regulation: "第二十一条 / 第二十四条", productLine: "全产品线", assignmentStatus: "已分配", completionRate: 79, passRate: 74, riskFocus: "夸大疗效与误导" },
];

export const complianceRecords: ComplianceRecord[] = [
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

export const drugKnowledge: DrugKnowledge = {
  productName: "CardioX 片",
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
};
