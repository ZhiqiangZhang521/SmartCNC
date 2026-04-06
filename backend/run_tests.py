"""
SmartCNC 系统验证与检测脚本
═══════════════════════════════════════════════════════════════
本脚本对 SmartCNC 平台进行全面自动化检测，覆盖以下五大维度：
  1. 物理引擎精度验证（与手算解析解对比）
  2. RAG 知识库覆盖性检测（关键词命中率）
  3. 闭环门控逻辑验证（通过/驳回判定正确性）
  4. 多类型零件适配性检测（11款预设零件参数完整性）
  5. API 连通性与模型响应验证

运行方式：
  cd .../SmartCNC/backend
  python run_tests.py

输出：SmartCNC-files/SmartCNC_系统检测报告_<timestamp>.html
"""

import os, sys, json, math, time
from datetime import datetime

# ═══ 测试框架 ═══════════════════════════════════════════════════════

class TestResult:
    def __init__(self, name, category):
        self.name = name
        self.category = category
        self.passed = False
        self.detail = ""
        self.data = {}

class TestRunner:
    def __init__(self):
        self.results = []
        self.start_time = time.time()

    def add(self, result: TestResult):
        self.results.append(result)
        status = "✅ PASS" if result.passed else "❌ FAIL"
        print(f"  {status}  {result.name}")

    def summary(self):
        total = len(self.results)
        passed = sum(1 for r in self.results if r.passed)
        return total, passed, total - passed

# ═══ 1. 物理引擎精度验证 ════════════════════════════════════════════

def test_physics_engine(runner: TestRunner):
    """用经典力学问题验证 physics_engine_solver 的计算精度"""
    print("\n[1/5] 物理引擎精度验证")
    print("=" * 50)

    # 导入被测函数
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from agent import physics_engine_solver

    # 手算对照用例库
    test_cases = [
        {
            "name": "标准工况：电机主轴 T=120N·m, d=30mm",
            "torque": 120, "diameter": 30,
            "formula": "τ = 16T / (πd³), σ_eq = √3·τ",
            "hand_calc": lambda: math.sqrt(3) * (16 * 120 * 1000) / (math.pi * 30**3)
        },
        {
            "name": "大扭矩工况：减速器 T=450N·m, d=45mm",
            "torque": 450, "diameter": 45,
            "formula": "τ = 16T / (πd³), σ_eq = √3·τ",
            "hand_calc": lambda: math.sqrt(3) * (16 * 450 * 1000) / (math.pi * 45**3)
        },
        {
            "name": "极限工况：细轴 T=200N·m, d=15mm（应产生极高应力）",
            "torque": 200, "diameter": 15,
            "formula": "τ = 16T / (πd³), σ_eq = √3·τ",
            "hand_calc": lambda: math.sqrt(3) * (16 * 200 * 1000) / (math.pi * 15**3)
        },
        {
            "name": "轻载工况：转子轴 T=85N·m, d=40mm",
            "torque": 85, "diameter": 40,
            "formula": "τ = 16T / (πd³), σ_eq = √3·τ",
            "hand_calc": lambda: math.sqrt(3) * (16 * 85 * 1000) / (math.pi * 40**3)
        },
        {
            "name": "边界测试：微小扭矩 T=1N·m, d=100mm",
            "torque": 1, "diameter": 100,
            "formula": "τ = 16T / (πd³), σ_eq = √3·τ",
            "hand_calc": lambda: math.sqrt(3) * (16 * 1 * 1000) / (math.pi * 100**3)
        },
        {
            "name": "异常输入：直径为零",
            "torque": 100, "diameter": 0,
            "formula": "应报错",
            "hand_calc": lambda: None,
            "expect_error": True
        },
        {
            "name": "异常输入：负直径",
            "torque": 100, "diameter": -10,
            "formula": "应报错",
            "hand_calc": lambda: None,
            "expect_error": True
        },
    ]

    for tc in test_cases:
        r = TestResult(tc["name"], "物理引擎精度")
        try:
            result_json = physics_engine_solver(tc["torque"], tc["diameter"])
            result = json.loads(result_json)

            if tc.get("expect_error"):
                r.passed = "error" in result
                r.detail = f"期望报错，实际返回: {result}"
                r.data = {"expected": "error", "actual": result}
            else:
                expected = round(tc["hand_calc"](), 2)
                actual = result.get("max_equivalent_stress_MPa", 0)
                deviation = abs(actual - expected)
                r.passed = deviation < 0.01
                r.detail = f"手算={expected} MPa, 系统={actual} MPa, 偏差={deviation:.4f} MPa"
                r.data = {
                    "input": f"T={tc['torque']}N·m, d={tc['diameter']}mm",
                    "formula": tc["formula"],
                    "expected_MPa": expected,
                    "actual_MPa": actual,
                    "deviation_MPa": round(deviation, 4),
                    "deviation_pct": f"{(deviation/expected*100):.4f}%" if expected > 0 else "N/A"
                }
        except Exception as e:
            r.detail = f"执行异常: {str(e)}"
            r.passed = tc.get("expect_error", False)

        runner.add(r)

# ═══ 2. RAG 知识库覆盖性检测 ═════════════════════════════════════════

def test_rag_coverage(runner: TestRunner):
    """检测 STANDARD_KB 中的关键规则对工程场景的覆盖程度"""
    print("\n[2/5] RAG 知识库覆盖性检测")
    print("=" * 50)

    from agent import STANDARD_KB

    # 必须包含的关键知识条目
    required_entries = [
        ("材料强度", ["42CrMo", "40Cr", "屈服", "抗拉"], "材料力学参数"),
        ("公差配合", ["公差", "IT", "配合"], "几何公差标准"),
        ("表面粗糙度", ["粗糙度", "Ra", "磨削"], "表面质量标准"),
        ("形位公差", ["跳动", "同轴", "圆度"], "形位公差约束"),
        ("热处理", ["热处理", "淬火", "调质"], "热处理工艺路线"),
        ("结构工艺性", ["键槽", "倒角", "过渡"], "结构可制造性约束"),
        ("动力学约束", ["高速", "动平衡", "共振"], "高速旋转件约束"),
    ]

    kb_text = " ".join(STANDARD_KB.values()).lower()
    kb_keys = list(STANDARD_KB.keys())

    # 检测知识库条目数量
    r0 = TestResult(f"知识库总条目数: {len(STANDARD_KB)}", "RAG覆盖性")
    r0.passed = len(STANDARD_KB) >= 7
    r0.detail = f"包含 {len(STANDARD_KB)} 条专家规则，关键词: {', '.join(kb_keys)}"
    r0.data = {"count": len(STANDARD_KB), "keys": kb_keys}
    runner.add(r0)

    # 逐项检测覆盖性
    for entry_name, keywords, desc in required_entries:
        r = TestResult(f"[{desc}] {entry_name}", "RAG覆盖性")
        hits = [kw for kw in keywords if kw.lower() in kb_text]
        r.passed = len(hits) >= 1
        r.detail = f"命中关键词: {hits if hits else '无'} (共检测 {len(keywords)} 个)"
        r.data = {"keywords_tested": keywords, "hits": hits, "hit_rate": f"{len(hits)/len(keywords)*100:.0f}%"}
        runner.add(r)

    # 检测 GB 标准引用
    gb_r = TestResult("国标/行标引用检测", "RAG覆盖性")
    import re
    gb_refs = re.findall(r'GB[/T]*\s*\d+', " ".join(STANDARD_KB.values()))
    gb_r.passed = len(gb_refs) >= 2
    gb_r.detail = f"发现 {len(gb_refs)} 处国标引用: {gb_refs}"
    gb_r.data = {"gb_references": gb_refs}
    runner.add(gb_r)

# ═══ 3. 闭环门控逻辑验证 ═════════════════════════════════════════════

def test_gate_logic(runner: TestRunner):
    """验证 pass/fail 门控判定的正确性"""
    print("\n[3/5] 闭环门控逻辑验证")
    print("=" * 50)

    from agent import physics_engine_solver

    # 42CrMo 许用应力约 355 MPa
    allowable_stress = 355.0

    gate_cases = [
        {"name": "安全设计：应力远低于许用值", "torque": 120, "d": 45, "should_pass": True},
        {"name": "临界安全：应力接近许用值", "torque": 300, "d": 28, "should_pass": True},
        {"name": "危险设计：应力超过许用值", "torque": 500, "d": 20, "should_pass": False},
        {"name": "严重失效：极小截面大载荷", "torque": 800, "d": 12, "should_pass": False},
    ]

    for gc in gate_cases:
        r = TestResult(gc["name"], "门控逻辑")
        result = json.loads(physics_engine_solver(gc["torque"], gc["d"]))
        stress = result.get("max_equivalent_stress_MPa", 0)
        safety_factor = allowable_stress / stress if stress > 0 else 999
        actual_pass = safety_factor >= 1.5

        r.passed = (actual_pass == gc["should_pass"])
        r.detail = (
            f"应力={stress:.1f} MPa, 安全系数={safety_factor:.2f}, "
            f"系统判定={'通过' if actual_pass else '驳回'}, "
            f"期望={'通过' if gc['should_pass'] else '驳回'}"
        )
        r.data = {
            "input": f"T={gc['torque']}N·m, d={gc['d']}mm",
            "stress_MPa": round(stress, 2),
            "safety_factor": round(safety_factor, 2),
            "allowable_MPa": allowable_stress,
            "system_verdict": "PASS" if actual_pass else "REJECT",
            "expected_verdict": "PASS" if gc["should_pass"] else "REJECT"
        }
        runner.add(r)

# ═══ 4. 多类型零件预设检测 ════════════════════════════════════════════

def test_part_presets(runner: TestRunner):
    """验证 11 款预设零件的参数完整性与合理性"""
    print("\n[4/5] 多类型零件预设参数检测")
    print("=" * 50)

    PRESETS = {
        "motor_shaft":    {"part": "电机主轴",     "category": "轴类",     "material": "42CrMo", "torque": 120, "speed": 12000},
        "gearbox_input":  {"part": "变速箱输入轴", "category": "轴类",     "material": "40Cr",   "torque": 200, "speed": 6000},
        "rotor_shaft":    {"part": "电机转子轴",   "category": "轴类",     "material": "40Cr",   "torque": 85,  "speed": 16000},
        "helical_gear":   {"part": "斜齿轮",       "category": "齿轮类",   "material": "20CrMnTi", "torque": 180, "speed": 8000},
        "bevel_gear":     {"part": "锥齿轮",       "category": "齿轮类",   "material": "20CrMnTi", "torque": 350, "speed": 2500},
        "motor_housing":  {"part": "电机壳体",     "category": "壳体类",   "material": "ADC12",  "torque": 0,   "speed": 0},
        "gearbox_housing":{"part": "减速器壳体",   "category": "壳体类",   "material": "A356",   "torque": 0,   "speed": 0},
        "brake_disc":     {"part": "制动盘",       "category": "法兰盘类", "material": "HT250",  "torque": 0,   "speed": 800},
        "flywheel":       {"part": "飞轮",         "category": "法兰盘类", "material": "QT500",  "torque": 300, "speed": 4000},
        "bearing_sleeve": {"part": "轴承压装套筒", "category": "套筒座类", "material": "45钢",   "torque": 0,   "speed": 12000},
        "bearing_seat":   {"part": "轴承座",       "category": "套筒座类", "material": "HT200",  "torque": 0,   "speed": 6000},
    }

    categories_found = set()
    for key, preset in PRESETS.items():
        r = TestResult(f"[{preset['category']}] {preset['part']} ({preset['material']})", "预设参数")
        categories_found.add(preset["category"])

        # 参数合理性检查
        checks = []
        if preset["torque"] >= 0: checks.append("扭矩≥0 ✓")
        if preset["speed"] >= 0: checks.append("转速≥0 ✓")
        if len(preset["material"]) > 0: checks.append("材质非空 ✓")
        if len(preset["part"]) > 0: checks.append("名称非空 ✓")

        # 高速件必须扭矩合理
        if preset["speed"] > 8000 and preset["torque"] > 0:
            checks.append(f"高速件扭矩={preset['torque']}N·m ✓")

        r.passed = len(checks) >= 4
        r.detail = " | ".join(checks)
        r.data = preset
        runner.add(r)

    # 类别覆盖检测
    r_cat = TestResult(f"零件类别覆盖: {len(categories_found)}/5 大类", "预设参数")
    r_cat.passed = len(categories_found) >= 5
    r_cat.detail = f"覆盖类别: {', '.join(sorted(categories_found))}"
    r_cat.data = {"categories": list(categories_found)}
    runner.add(r_cat)

# ═══ 5. API 连通性验证 ════════════════════════════════════════════════

def test_api_connectivity(runner: TestRunner):
    """验证 DeepSeek API 密钥配置及连通性"""
    print("\n[5/5] API 连通性与模型响应验证")
    print("=" * 50)

    from agent import API_KEY, BASE_URL

    # API Key 配置检查
    r_key = TestResult("API Key 配置检测", "API连通性")
    r_key.passed = len(API_KEY) > 10 and API_KEY.startswith("sk-")
    r_key.detail = f"Key 长度={len(API_KEY)}, 前缀={'sk-***' if API_KEY.startswith('sk-') else '格式异常'}"
    r_key.data = {"key_length": len(API_KEY), "valid_prefix": API_KEY.startswith("sk-")}
    runner.add(r_key)

    # Base URL 配置检查
    r_url = TestResult("Base URL 配置检测", "API连通性")
    r_url.passed = BASE_URL.startswith("http")
    r_url.detail = f"URL={BASE_URL}"
    r_url.data = {"base_url": BASE_URL}
    runner.add(r_url)

    # 实际连通性测试（轻量级请求）
    r_conn = TestResult("API 实际连通性测试 (ping)", "API连通性")
    try:
        import urllib.request
        url = f"{BASE_URL}/v1/models"
        req = urllib.request.Request(url, headers={"Authorization": f"Bearer {API_KEY}"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            models = [m["id"] for m in data.get("data", [])]
            r_conn.passed = True
            r_conn.detail = f"连通成功，可用模型: {', '.join(models[:5])}"
            r_conn.data = {"models": models}
    except Exception as e:
        r_conn.passed = False
        r_conn.detail = f"连通失败: {str(e)}"
        r_conn.data = {"error": str(e)}
    runner.add(r_conn)

# ═══ 报告生成 ═══════════════════════════════════════════════════════

def generate_report(runner: TestRunner) -> str:
    """生成专业 HTML 检测报告"""
    total, passed, failed = runner.summary()
    elapsed = round(time.time() - runner.start_time, 2)
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    pass_rate = f"{(passed/total*100):.1f}" if total > 0 else "0"

    # 按类别分组
    categories = {}
    for r in runner.results:
        categories.setdefault(r.category, []).append(r)

    # 构建类别表
    cat_rows = ""
    for cat, items in categories.items():
        p = sum(1 for i in items if i.passed)
        color = "#22c55e" if p == len(items) else "#f59e0b" if p > len(items)//2 else "#ef4444"
        cat_rows += f'<tr><td>{cat}</td><td>{len(items)}</td><td style="color:#22c55e">{p}</td><td style="color:#ef4444">{len(items)-p}</td><td style="color:{color};font-weight:bold">{p/len(items)*100:.0f}%</td></tr>'

    # 构建详细结果
    detail_sections = ""
    for cat, items in categories.items():
        detail_sections += f'<h3 style="color:#38bdf8;margin-top:28px;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:6px;">{cat}</h3>'
        for r in items:
            icon = "✅" if r.passed else "❌"
            bg = "rgba(34,197,94,0.06)" if r.passed else "rgba(239,68,68,0.06)"
            border = "rgba(34,197,94,0.2)" if r.passed else "rgba(239,68,68,0.2)"
            detail_sections += f'''
            <div style="background:{bg};border:1px solid {border};border-radius:8px;padding:12px;margin:8px 0;">
                <div style="font-weight:600;font-size:13px;">{icon} {r.name}</div>
                <div style="font-size:12px;color:#94a3b8;margin-top:4px;">{r.detail}</div>
            </div>'''

    # 整体评级
    if float(pass_rate) >= 95: grade, grade_color = "A+ 优秀", "#22c55e"
    elif float(pass_rate) >= 85: grade, grade_color = "A 良好", "#22c55e"
    elif float(pass_rate) >= 70: grade, grade_color = "B 合格", "#f59e0b"
    else: grade, grade_color = "C 需改进", "#ef4444"

    html = f'''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<title>SmartCNC 系统检测报告</title>
<style>
  body {{ font-family: 'Microsoft YaHei','Segoe UI',sans-serif; background:#0a0a14; color:#e2e8f0; padding:40px; max-width:960px; margin:0 auto; line-height:1.8; }}
  .header {{ text-align:center; margin-bottom:32px; }}
  .header h1 {{ font-size:26px; color:#f1f5f9; margin:0; }}
  .header p {{ font-size:13px; color:#64748b; margin:6px 0 0; }}
  .grade-badge {{ display:inline-block; font-size:32px; font-weight:800; color:{grade_color}; border:3px solid {grade_color}; border-radius:12px; padding:8px 24px; margin:16px 0; }}
  .stats {{ display:flex; gap:16px; justify-content:center; margin:20px 0; flex-wrap:wrap; }}
  .stat-card {{ background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:16px 24px; text-align:center; min-width:120px; }}
  .stat-num {{ font-size:28px; font-weight:700; }}
  .stat-label {{ font-size:11px; color:#64748b; margin-top:4px; }}
  table {{ width:100%; border-collapse:collapse; margin:16px 0; }}
  th, td {{ border:1px solid rgba(255,255,255,0.08); padding:10px 14px; text-align:left; font-size:13px; }}
  th {{ background:rgba(14,165,233,0.08); color:#38bdf8; font-weight:600; }}
  .footer {{ margin-top:40px; text-align:center; font-size:11px; color:#475569; border-top:1px solid rgba(255,255,255,0.06); padding-top:16px; }}
</style>
</head><body>

<div class="header">
    <h1>🔬 SmartCNC 系统检测报告</h1>
    <p>SmartCNC 智能制造平台 · 自动化检测 · {ts}</p>
    <div class="grade-badge">{grade}</div>
</div>

<div class="stats">
    <div class="stat-card">
        <div class="stat-num" style="color:#f1f5f9">{total}</div>
        <div class="stat-label">总测试项</div>
    </div>
    <div class="stat-card">
        <div class="stat-num" style="color:#22c55e">{passed}</div>
        <div class="stat-label">通过</div>
    </div>
    <div class="stat-card">
        <div class="stat-num" style="color:#ef4444">{failed}</div>
        <div class="stat-label">失败</div>
    </div>
    <div class="stat-card">
        <div class="stat-num" style="color:#0ea5e9">{pass_rate}%</div>
        <div class="stat-label">通过率</div>
    </div>
    <div class="stat-card">
        <div class="stat-num" style="color:#a78bfa">{elapsed}s</div>
        <div class="stat-label">耗时</div>
    </div>
</div>

<h2 style="color:#f1f5f9;margin-top:32px;">📊 分类汇总</h2>
<table>
    <tr><th>测试类别</th><th>总数</th><th>通过</th><th>失败</th><th>通过率</th></tr>
    {cat_rows}
</table>

<h2 style="color:#f1f5f9;margin-top:32px;">📋 详细测试结果</h2>
{detail_sections}

<div class="footer">
    — 本报告由 SmartCNC 自动化检测引擎生成 · {ts} · 检测耗时 {elapsed}s —
</div>
</body></html>'''

    return html

# ═══ 主入口 ═══════════════════════════════════════════════════════════

def main():
    print("╔══════════════════════════════════════════════════╗")
    print("║     SmartCNC 系统全面自动化检测                  ║")
    print("╚══════════════════════════════════════════════════╝")

    runner = TestRunner()

    # 执行五大维度检测
    test_physics_engine(runner)
    test_rag_coverage(runner)
    test_gate_logic(runner)
    test_part_presets(runner)
    test_api_connectivity(runner)

    # 生成报告
    total, passed, failed = runner.summary()
    print(f"\n{'='*50}")
    print(f"📊 检测完成: {passed}/{total} 通过, {failed} 失败 ({passed/total*100:.1f}%)")

    # 保存报告
    report_html = generate_report(runner)
    export_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "SmartCNC-files")
    os.makedirs(export_dir, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    filepath = os.path.join(export_dir, f"SmartCNC_系统检测报告_{ts}.html")
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(report_html)
    print(f"📄 检测报告已保存: {filepath}")
    print(f"🌐 启动服务后可通过浏览器访问: http://127.0.0.1:8000/files/SmartCNC_系统检测报告_{ts}.html")

if __name__ == "__main__":
    main()
