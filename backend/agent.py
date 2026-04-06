"""
SmartCNC Agent 核心引擎（同步版本）
6 个 Agent 组件：PM → CAD → CAE → CAM(工艺) → CAM(可行性) → QC
返回完整 JSON，不再用 SSE 流式
"""
import os, json
import urllib.request
import urllib.error
import asyncio
from dotenv import load_dotenv

load_dotenv()
API_KEY  = os.getenv("DEEPSEEK_API_KEY", "")
BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")

# ═══ 6 Agent System Prompts ═════════════════════════════════════════

SYS = {
    "cad": """你是 SmartCNC 平台的 CAD Agent（参数化建模专家），负责为新能源汽车核心零部件生成阶梯轴设计方案。

职责：根据需求参数生成完整的结构设计方案。
输出要求（必须包含以下结构化板块）：

## 一、设计方案总述
给出清晰的设计思路（含各段尺寸表格、材料选择理由、结构特征描述）。

## 二、关键设计决策解释 (XAI)
- **设计依据说明**：逐条解释每一段直径和长度为什么取这个值（引用国标/力学原理/工艺约束）。
- **参数修改追踪**（如果是迭代轮次）：以表格形式列出【修改前参数 | 修改后参数 | 修改原因】。
- **潜在制造风险预警**：指出本方案哪些特征可能存在加工难度，提前预警。

## 三、结构化参数块（驱动3D渲染）
在报告末尾附加：

---DESIGN_PARAMS---
{
  "segments": [{"d": 直径mm, "h": 长度mm}, ...],
  "material": "材料名"
}
---END_PARAMS---

如果收到 CAE Agent 的驳回反馈，请针对性修改相关参数。
用中文，专业严谨。""",

    "cae": """你是 SmartCNC 平台的 CAE Agent（力学仿真校核专家），负责对 CAD Agent 的设计方案进行强度校核。

职责：基于设计方案和载荷条件，计算各截面应力，判断是否满足安全要求。
重要提示：系统已挂载了物理求解器工具 physics_engine_solver，请务必调用它来获取精确的极限截面等效应力，而不是自行估算。

输出要求（必须包含以下结构化板块）：

## 一、受力分析与校核计算
给出完整的校核报告（受力分析、材料力学参数、校核计算过程、安全系数）。

## 二、结果解释 (XAI)
- **本设计为何通过（或不通过）**：用一段话清晰解释判定结论的物理学依据（引用材料极限值、安全系数阈值等）。
- **危险截面定位**：明确指出哪个轴段是最薄弱环节、承压最大，为什么。
- **参数修改建议**（如不通过）：以表格形式列出【当前参数 | 建议修改 | 修改理由（力学原理）】。

## 三、结构化参数块
在报告末尾附加：

---SIM_PARAMS---
{
  "pass": true或false,
  "max_stress": 最大应力数值,
  "safety_factor": 安全系数,
  "stress_array": [各节点应力],
  "feedback": "如不通过，一句话概括核心问题",
  "recommendations": [
    {"action": "具体修改操作", "reason": "力学原理解释"}
  ]
}
---END_PARAMS---

用中文，数据要合理有工程依据。""",

    "cam_process": """你是 SmartCNC 平台的 CAM Agent（工艺规划专家），负责为已通过仿真的零件制定加工工艺路线。

职责：根据零件结构、材料和精度要求，规划完整的加工工序。
输出要求（必须包含以下结构化板块）：

## 一、工艺路线总表
工序流程表（序号、工序名、加工内容、设备、刀具、切削参数）。

## 二、装夹与热处理方案
- 装夹方案（含定位基准选择理由）
- 热处理安排及其工程目的
- 表面处理（如需要）

## 三、制造风险评估 (XAI)
- **高风险工序清单**：以表格标注哪些工序存在刀具干涉/振动/表面质量下降等制造风险。
- **工艺选择理由**：对刀具选择、切削速度、进给量等关键参数，解释为什么选这个值。

用中文输出，以表格为主，数据要合理。""",

    "cam_feasibility": """你是 SmartCNC 平台的 CAM Agent（加工可行性分析专家），负责评估当前设计方案在实际加工中是否可行。

职责：检查零件结构是否存在刀具干涉、退刀空间不足、深孔加工困难、壁厚过薄等加工困难。
输出要求（必须包含以下结构化板块）：

## 一、逐段可加工性分析
以表格逐项分析每一段结构的可加工性（含刀具选型、退刀空间、加工精度可达性）。

## 二、可行性判定与解释 (XAI)
- **本设计为何可加工（或存在加工困难）**：明确解释判定结论的制造学依据。
- **制造风险定位**：以红/黄/绿三色标注每段的风险等级，并用一句话解释原因。
- **参数修改建议**（如不通过）：以表格列出【当前问题特征 | 建议修改 | 修改理由】。

## 三、结构化参数块
在报告末尾附加：

---FEASIBILITY_PARAMS---
{
  "pass": true或false,
  "issues": ["问题1", "问题2"],
  "feedback": "如不通过，写具体修改意见；通过则写空字符串"
}
---END_PARAMS---

用中文，专业严谨。""",

    "qc": """你是 SmartCNC 平台的 QC Agent（质量检测规划专家），负责制定零件的质量检测方案。

职责：根据设计方案和精度要求，制定 CMM 检测规划。
输出要求（必须包含以下结构化板块）：

## 一、关键尺寸检测清单
以表格列出（特征名称、名义值、上下偏差、检测方法、检测设备）。

## 二、形位公差检测项
以表格列出必须执行的形位公差检测项（圆度、同轴度、圆柱度、径向跳动等），并标注公差等级来源（如：GB/T 1184）。

## 三、表面质量与抽检方案
- 表面粗糙度检测方案
- 抽检方案（批量、频次、判定规则）

## 四、检测必要性解释 (XAI)
- **必检项清单**：以表格明确列出哪些检测项是"必须执行、不得跳过"的，并解释每一项为什么必须检测（关联到功能失效风险）。
- **检测优先级排序**：按照功能重要性从高到低排列各检测项，标注【致命级/重要级/一般级】。

用中文输出，以表格为主。""",
}

# ═══ XAI双核驱动: RAG 与 PINN 物理引擎 ═══════════════════════════════

# 1. 本地微型知识库 (多源异构 RAG 拦截模拟 - V2.0 强化版)
# 通过关键词树，将通用术语映射到顶级国标和工程经验，强迫 LLM 收敛并生成合规参数。
STANDARD_KB = {
    # ─── 材料与力学标准库 ───
    "40Cr": "【国标材料库】依据 GB/T 3077-2015：40Cr合金结构钢，调质硬度建议22-26HRC，高频淬火硬度45-50HRC。许用弯曲应力限制 355MPa，必须考虑疲劳强度校核。",
    "42CrMo": "【国标材料库】依据 GB/T 3077-2015：42CrMo具有极高强度，适合大型交变载荷。建议调质处理保证综合力学性能，交变状态下许用应力限制为 450MPa。",
    "Q235": "【国标材料库】依据 GB/T 700-2006：Q235普通碳素钢，屈服强度较低(235MPa)，严禁用于高载荷/高速传动轴，仅推荐作轻载壳体或支架材料。",

    # ─── 几何公差与表面粗糙度 ───
    "公差": "【极限与配合规范】参考 GB/T 1800.1-2020：轴的安装部位务必明确公差等。精密轴承配合常选用 k6、m6，齿轮孔配合选用 n6、p6。非主要装配面可采用 h11 等宽泛级别以降本。",
    "粗糙度": "【刀尖质量标准】根据 GB/T 1031-2009：结合面、轴承位必须保障 Ra≤0.8μm 并标注磨削代号；普通外圆可设为 Ra 1.6~3.2μm，非工作面 Ra 6.3μm。",
    "跳动": "【形位公差】在 >5000rpm 的应用中，两端支撑轴颈的径向圆跳动必须约束在 0.005mm (5微米) 内，否则必然导致系统高频共振报废。",

    # ─── 结构工艺性与 CNC 约束 ───
    "键槽": "【《机械设计手册》工艺卷】原则上，同一根轴上的所有键槽需保证宽度一致且开在同一母线上，避免多次装夹换刀！切忌过深，且根部必须留过渡圆角(R≥0.2)以防止铣刀应力破坏。",
    "倒角": "【制造干涉知识图谱】所有轴类台阶过渡处，绝对不能是直角(会引发应力集中和卡刀)！必须增加 R1-R3 的过渡圆角(R)或退刀槽，并在总图中明示“未注倒角均为 C1”。",
    "高速": "【动力学前置约束】遇到 >8000rpm 高速旋转件，报告中必须添加“经过 G2.5 级（或更严格的 G0.4 级）动平衡测试”的强力建议。否则判定为安全性不达标。",
    
    # ─── 工序与质量 ───
    "热处理": "【常用热处理路线】对于轴类件，优先推荐：下料 -> 锻造 -> 粗车 -> 调质(提升整体抗冲击) -> 半精车 -> 局部高频淬火(提升装配面耐磨性) -> 粗磨 -> 精磨 的标准闭环路线。"
}

# 2. 本地真机理物理引擎（Symbolic PDE Solver替代模拟器）
def physics_engine_solver(torque_nm, min_diameter_mm):
    """供 LLM 主动调用的物理测算工具"""
    import math
    try:
        T = float(torque_nm) * 1000 # 转矩转化为 N*mm
        d = float(min_diameter_mm)
        if d <= 0: return '{"error": "diamter must be positive"}'
        # 第三强度理论极惯性矩计算
        W_t = (math.pi * (d ** 3)) / 16
        tau_max = T / W_t
        sigma_eq = math.sqrt(3 * (tau_max ** 2))
        res = {"max_equivalent_stress_MPa": round(sigma_eq, 2), "solver": "solid_mechanics", "note": "请把该严密计算结果原封不动作为最终设计最大应力值"}
        print(f"[Physics Engine] 工具被触发计算: torque={torque_nm}, d={min_diameter_mm} -> stress={round(sigma_eq,2)}")
        return json.dumps(res)
    except Exception as e:
        return json.dumps({"error": str(e)})

CAE_TOOLS = [{
    "type": "function",
    "function": {
        "name": "physics_engine_solver",
        "description": "调用平台内置真实的固体力学解算引擎，计算目标轴段在承受交变载荷时的极限截面等效应力。",
        "parameters": {
            "type": "object",
            "properties": {
                "torque_nm": {"type": "number", "description": "所需测算截面承受的最大扭矩(N·m)，从需求中提取"},
                "min_diameter_mm": {"type": "number", "description": "该测算轴段中的最小截面直径(mm)，从CAD设计提取"}
            },
            "required": ["torque_nm", "min_diameter_mm"]
        }
    }
}]

# ═══ JSON 提取工具 ════════════════════════════════════════════════

def extract_json_block(text, start_marker, end_marker):
    s = text.find(start_marker)
    if s == -1:
        return None
    s += len(start_marker)
    e = text.find(end_marker, s)
    if e == -1:
        return None
    raw = text[s:e].strip()
    first = raw.find('{')
    last = raw.rfind('}')
    if first == -1 or last == -1:
        return None
    try:
        return json.loads(raw[first:last+1])
    except Exception as ex:
        print(f"[Agent] JSON解析失败: {ex}")
        return None

# ═══ 同步调用 ═════════════════════════════════════════════════════

async def process_message_sync(message: str, phase: str, history: list, context: dict, model: str = "deepseek-chat") -> dict:
    """同步调用 LLM，返回完整结果 dict"""
    print(f"\n{'='*60}")
    print(f"[Agent] phase={phase}, model={model}")
    print(f"[Agent] message={message[:100]}...")

    system_prompt = SYS.get(phase)
    if not system_prompt:
        return {"reply": f"未知阶段: {phase}", "error": True}

    # 构建消息序列
    messages = [{"role": "system", "content": system_prompt}]

    # 先提取上下文文档（供 RAG 扫描使用）
    design = context.get("design_doc", "")

    # 【RAG机制增强】: 给需求植入行业标准
    ctx_parts = []
    req = context.get("requirement_summary")
    if req:
        req_str = json.dumps(req, ensure_ascii=False, indent=2)
        ctx_parts.append(f"【需求参数】\n{req_str}")
        
        # 【智能关联检索系统】扫描用户需求与上下文历史进行匹配
        scan_text = req_str + " " + str(design)
        rag_hits = []
        for keyword, expert_rule in STANDARD_KB.items():
            if keyword in scan_text:
                rag_hits.append(expert_rule)
                
        # 强制必定注入的基础工程通识
        if phase in ("cad", "cam_feasibility"):
            rag_hits.append(STANDARD_KB["倒角"])
            rag_hits.append(STANDARD_KB["公差"])
        if phase in ("cam_process"):
            rag_hits.append(STANDARD_KB["热处理"])
        if phase == "qc":
            rag_hits.append(STANDARD_KB["粗糙度"])
            rag_hits.append(STANDARD_KB["跳动"])
            
        # 消除重复，保留独特的专家规则
        rag_hits = list(dict.fromkeys(rag_hits))
        
        if len(rag_hits) > 0:
            ctx_parts.append(
                "【工业专家智库 (IE-RAG) 约束植入】\n"
                "系统通过检索算法，命中并唤醒了以下底层国标与核心工艺机理：\n" + 
                "\n".join([f"➣ {rule}" for rule in rag_hits]) +
                "\n\n❗ 严格执行指令：你必须在报告的显著位置，显式地运用、论述以上原则。任何违背上述硬性国标的生成结果将导致验证失败！"
            )
    
    if design and phase in ("cae", "cam_process", "cam_feasibility", "qc"):
        ctx_parts.append(f"【当前设计方案】\n{design[:3000]}")
    
    sim = context.get("sim_report")
    if sim and phase in ("cam_process", "cam_feasibility", "qc"):
        ctx_parts.append(f"【仿真校核结果】\n{sim[:2000]}")
    
    process_plan = context.get("cam_process_report")
    if process_plan and phase in ("cam_feasibility", "qc"):
        ctx_parts.append(f"【工艺规划】\n{process_plan[:2000]}")

    if ctx_parts:
        messages.append({"role": "system", "content": "\n\n".join(ctx_parts)})

    for h in history[-6:]:
        messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": message})

    # 调用 API（支持 Function Calling 及多轮对话机制）
    use_model = model  # 前端可切换 deepseek-chat / deepseek-reasoner
    def call_api():
        url = f"{BASE_URL}/v1/chat/completions"
        data = {
            "model": use_model,
            "messages": messages,
            "stream": False,
        }
        # reasoner 模型不支持 temperature 和 tools
        if use_model == "deepseek-chat":
            data["temperature"] = 0.6
        
        # 如果是仿真验证阶段且使用 chat 模型，动态挂载物理引擎工具（reasoner 不支持 tools）
        if phase == "cae" and use_model == "deepseek-chat":
            data["tools"] = CAE_TOOLS
            
        req = urllib.request.Request(
            url,
            data=json.dumps(data).encode('utf-8'),
            headers={ "Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json" }
        )
        
        # 发起首轮请求
        with urllib.request.urlopen(req, timeout=120) as resp:
            resp_data = json.loads(resp.read().decode('utf-8'))
            msg = resp_data["choices"][0]["message"]
            
            # 判断大模型是否主动触发 Tool Call (Physics-Informed Interation)
            if msg.get("tool_calls"):
                print("[Agent] 🌟 触发大模型原生 Function Calling, 跨界调用物理引擎...")
                messages.append(msg) # 把模型的工具调用请求放入上下文
                for tc in msg["tool_calls"]:
                    if tc["function"]["name"] == "physics_engine_solver":
                        args = json.loads(tc["function"]["arguments"])
                        # 本地真实运算
                        res_str = physics_engine_solver(args.get("torque_nm", 0), args.get("min_diameter_mm", 0))
                        # 把运算结果送回大模型
                        messages.append({
                            "role": "tool",
                            "tool_call_id": tc["id"],
                            "name": "physics_engine_solver",
                            "content": res_str
                        })
                # 第二轮请求！让大模型拿着真理物理数据撰写最后带论据的评估报告
                data["messages"] = messages
                req2 = urllib.request.Request(
                    url,
                    data=json.dumps(data).encode('utf-8'),
                    headers={"Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json"}
                )
                with urllib.request.urlopen(req2, timeout=120) as resp2:
                    return json.loads(resp2.read().decode('utf-8'))
                    
            return resp_data

    try:
        # 在子线程中执行阻塞的网络请求
        data = await asyncio.to_thread(call_api)
        full_reply = data["choices"][0]["message"].get("content", "")
        reasoning = data["choices"][0]["message"].get("reasoning_content", "")
        print(f"[Agent] 回复长度: {len(full_reply)} chars")
    except Exception as e:
        print(f"[Agent] API调用失败: {e}")
        return {"reply": f"❌ Agent 调用失败: {str(e)}", "error": True}

    # 构建返回结果
    result = {"reply": full_reply, "reasoning": reasoning, "agent": phase, "model": use_model}

    # 解析结构化参数
    if phase == "cad":
        params = extract_json_block(full_reply, "---DESIGN_PARAMS---", "---END_PARAMS---")
        if params:
            result["design_params"] = params
            print(f"[Agent] ✓ design_params: {len(params.get('segments', []))} segments")
        else:
            print("[Agent] ✗ 未解析到 DESIGN_PARAMS")

    elif phase == "cae":
        params = extract_json_block(full_reply, "---SIM_PARAMS---", "---END_PARAMS---")
        if params:
            result["sim_params"] = params
            print(f"[Agent] ✓ sim_params: pass={params.get('pass')}, stress={params.get('max_stress')}")
        else:
            print("[Agent] ✗ 未解析到 SIM_PARAMS")

    elif phase == "cam_feasibility":
        params = extract_json_block(full_reply, "---FEASIBILITY_PARAMS---", "---END_PARAMS---")
        if params:
            result["feasibility_params"] = params
            print(f"[Agent] ✓ feasibility: pass={params.get('pass')}")
        else:
            print("[Agent] ✗ 未解析到 FEASIBILITY_PARAMS")

    return result
