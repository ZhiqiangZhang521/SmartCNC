# SmartCNC 智能制造与工程设计平台

![SmartCNC Platform](https://img.shields.io/badge/Status-Active-success) ![Python](https://img.shields.io/badge/Python-3.9+-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green) ![DeepSeek](https://img.shields.io/badge/Model-DeepSeek-purple)

SmartCNC 是一个专为新能源汽车核心传动部件（如电机主轴、减速器齿轮轴等）设计的**人机协同智能工程平台**。本平台基于大语言模型（LLM）的多智能体（Multi-Agent）协作架构，首创了**“设计-制造双闭环”**机制，致力于解决传统CAD/CAM生成过程中的“黑盒化”问题，实现全流程的**透明可信（XAI）、物理可约束、以及经验可沉淀**。

## ✨ 核心特性

- **一平台双闭环架构**：
  - **设计闭环 (CAD + CAE)**：智能生成三维参数，挂载后置物理受力引擎（PINN）进行强度与安全系数校核，不合格自动打回重构。
  - **制造闭环 (CAM + QC)**：智能规划数控加工路线（车削、铣削、磨削），进行工艺干涉分析，生成质检红线标准。
- **透明可解释 AI (XAI) & 双模式切换**：
  - **多模式推理支持**：前端支持无缝切换 `Chat（极速模式）` 与 `Reasoner（深度思考模式）`。
  - **推理显性化**：每个 Agent 的 Chain-of-Thought（思考链）会在 UI 以独立模块的形式进行留痕与显式展示。
- **工业知识库增强 (IE-RAG)**：
  - 动态扫描零部件关键变量，注入口径、粗糙度、形位公差等专家规则与工程红线约束。
- **数字孪生零代码渲染**：
  - 实时根据生成的特征参数，在网页端在线解算并免插件渲染 3D 模型与应力云图（基于 Three.js 和 Apache ECharts）。
- **工程经验沉淀库（锦囊）**：
  - “零驳回”成功闭环的参数基准与试错迭代的异常原因，将自动提炼并沉淀至锦囊库，供研发团队永久查阅复用。

## 🌟 版本更新说明 (v2.0)

v2.0 版本重点强化了架构的工程落地性与端到端数据管理能力：
1. **交互界面重构 (UI/UX)**：全面优化视觉系统，使用 Orbitron 与定制化背景重建科技感操作平台，提升人机协同作业的可视化体验。
2. **多模态动态参数引擎**：系统现已支持 5 大核心工业部件分类（轴类、齿轮类、壳体类、盘类、套筒类）。前端表单支持依据零件种类，动态挂载关联的工程特征项（如齿轮模数、壳体壁厚）与专用工业材料库。
3. **工程产出持久化模块**：新增完整的数据落盘功能。设计与制造闭环产生的 Markdown 报告、3D Canvas 渲染图纸及 ECharts 仿真矩阵，可通过一键导出接口，自动持久化存储至本地 `SmartCNC-files` 资源池。
4. **自动化评测基准 (Benchmark)**：集成 `run_benchmark.py` 分析脚本。支持无头化(Headless)全流程压测，自动计算可解释性(XAI)得分与截断率，并自动聚合生成标准 CSV 结构化日志，为系统有效性分析提供硬性数据支撑。

## 🛠️ 技术栈

- **前端**：Vanilla HTML5 / CSS3 / JavaScript (现代化毛玻璃暗黑赛博风格 UI)
- **可视化引擎**：Three.js (轻量级 3D 渲染), ECharts.js (应力数值图表)
- **后端**：Python, FastAPI, Uvicorn (静态文件路由服务与异步大语言模型会话)
- **大模型**：DeepSeek API (`deepseek-chat` / `deepseek-reasoner`)
- **知识库编排**：内置轻量级专家规则库与正则增强注入框架

## 📦 环境需求与部署步骤

### 1. 基础环境
- **操作系统**：Windows / Linux / macOS
- **Python 环境**：Python 3.8+ (推荐 Python 3.10)

### 2. 获取代码与依赖安装
```bash
# 1. 切换到您的后端目录：
cd .../SmartCNC/backend

# 2. 建议创建并激活虚拟环境 (可选)
python -m venv .venv
source .venv/bin/activate  # Windows 下用 .venv\Scripts\activate

# 3. 安装核心依赖
pip install fastapi uvicorn pydantic requests
```

### 3. 配置 API 密钥
在 `agent.py` 最开头直接修改 `API_KEY` 变量，或者配置你系统的环境变量：
```python
API_KEY = "sk-xxxxxxxxxxxxxxxxxxxxxxxx"
BASE_URL = "https://api.deepseek.com"
```

### 4. 自动化基准测试（提取论文数据用）
在 `backend` 目录下直接运行：
```bash
python run_benchmark.py
```
这将会自动进行全链路仿真数据测试，并将各项专业指标（XAI 可解释性得分、物理引擎拦截率等）打印，报告保存在 `SmartCNC-files/` 目录。

### 5. 启动前端平台服务界面
在 `backend` 目录下运行 FastAPI 服务：
```bash
# 使用 python 执行入口文件（包含了静态图片/CSS映射）
python main.py
```

### 6. 访问系统
- **本机访问**：只需打开电脑浏览器访问 [http://127.0.0.1:8000](http://127.0.0.1:8000)

## 💡 使用指南

1. **输入参数**：在首页选择预设零件类别（支持多款典型零件一键填充），或手动录入零件专属参数。
2. **选择模式**：在页面右上角选择“Chat 极速模式”或“Reasoner 深度推理（慢但包含思维链）”。
3. **启动闭环**：点击提交后，左侧对话框显示 Agent 思维与会话，右侧面板将依次点亮并渲染【需求 -> 设计图纸 -> 仿真 3D -> 工艺 -> 可行性 -> 质检】流水线。
4. **人工介入**：若物理引擎判定（或者加工工艺存在干涉）不合格，系统将提示干涉原因要求退回修改，实现真实的双闭环迭代。
5. **本地留存导出**：所有流程完毕后，一键点击【导出全套图纸与生产标准】，完整的研发成果自动落地保存为本地数据。

## 📄 许可证

本项目基于 2025 年 4C 中国大学生计算机设计大赛（AI 面向专业应用场景）赛事构建。
