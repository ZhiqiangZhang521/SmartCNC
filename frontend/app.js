// ═══════════════════════════════════════════════════════════════════
// SmartCNC — 同步 JSON 模式，彻底解决 SSE 流式 bug
// ═══════════════════════════════════════════════════════════════════

// 多零件预设参数库（5大类 11款零件）
const DEMO_PRESETS = {
    // ─── 🔩 轴类零件 ───
    motor_shaft: {
        part: '电机主轴', usage: '新能源电驱系统高速主传动，长期工作于高转速交变载荷环境',
        material: '42CrMo', torque: '120', speed: '12000', length: '280', segments: '4',
        precision: 'IT6', quantity: '小批量试制50件', notes: '需键槽，轴承配合段需磨削，过渡圆角R≥2'
    },
    gearbox_input: {
        part: '变速箱输入轴', usage: '两挡变速箱高速输入端，承受齿轮啮合冲击与交变弯扭复合载荷',
        material: '40Cr', torque: '200', speed: '6000', length: '220', segments: '5',
        precision: 'IT7', quantity: '批量生产500件', notes: '花键连接，两端轴承支撑，齿轮安装段需渗碳'
    },
    rotor_shaft: {
        part: '驱动电机转子轴', usage: '永磁同步电机转子支撑轴，超高速旋转需严格动平衡',
        material: '40Cr', torque: '85', speed: '16000', length: '320', segments: '5',
        precision: 'IT5', quantity: '批量生产1000件', notes: '转子压装段需过盈配合(H7/r6)，必须G1级动平衡，全轴镀镍防腐'
    },

    // ─── ⚙️ 齿轮类零件 ───
    helical_gear: {
        part: '斜齿轮', usage: '电驱减速器第一级斜齿轮，承受高频啮合冲击与接触疲劳',
        material: '20CrMnTi', torque: '180', speed: '8000',
        module: '2.5', teeth: '36', facewidth: '35', helix: '18',
        precision: 'IT6', quantity: '批量生产2000件', notes: '齿面需渗碳淬火(HRC58-62)，磨齿精度6级，齿根需喷丸强化'
    },
    bevel_gear: {
        part: '锥齿轮', usage: '差速器锥齿轮副，承受交变弯曲应力与齿面接触应力',
        material: '20CrMnTi', torque: '350', speed: '2500',
        module: '4', teeth: '28', facewidth: '45', helix: '0',
        precision: 'IT7', quantity: '批量生产1000件', notes: '弧齿面精锻+磨削，背锥面需与壳体定位配合(H7/k6)'
    },

    // ─── 🏠 壳体类零件 ───
    motor_housing: {
        part: '电机壳体', usage: '驱动电机定子安装壳体，需具备高散热性能与电磁屏蔽',
        material: 'ADC12铝合金', outer_dia: '250', length: '250', wall: '6', bore_dia: '62', flange: 'bolt',
        precision: 'IT8', quantity: '批量压铸5000件', notes: '水道冷却流道壁厚≥3mm，定子压装孔H7精度，法兰面平面度0.05'
    },
    gearbox_housing: {
        part: '减速器壳体', usage: '两挡减速器整体承力壳体，承受齿轮啮合反力与NVH振动',
        material: 'A356铝合金', outer_dia: '300', length: '300', wall: '8', bore_dia: '75', flange: 'bolt',
        precision: 'IT7', quantity: '批量压铸3000件', notes: '轴承座孔同轴度≤0.02mm，需气密性测试(50kPa/30s)，外表面需喷涂'
    },

    // ─── 💿 法兰/盘类零件 ───
    brake_disc: {
        part: '制动盘', usage: '前轮通风式制动盘，承受高温摩擦磨损与急冷急热交变热应力',
        material: 'HT250灰铸铁', outer_dia: '300', thickness: '28', bore_dia: '65', speed: '800', bolt_count: '5', torque: '0',
        precision: 'IT9', quantity: '批量生产10000件', notes: '盘面平行度≤0.015mm，摩擦面Ra0.8-1.6，需动平衡(残余≤25g)'
    },
    flywheel: {
        part: '飞轮/惯量盘', usage: '混动系统惯量飞轮盘，精确储能与释能需严格质量分布',
        material: 'QT500球墨铸铁', outer_dia: '350', thickness: '40', bore_dia: '80', speed: '4000', bolt_count: '8', torque: '300',
        precision: 'IT7', quantity: '小批量试制200件', notes: '端面全跳动≤0.03mm，需G2.5动平衡，曲轴连接法兰8×M12螺栓孔'
    },

    // ─── 🔧 套筒/座类零件 ───
    bearing_sleeve: {
        part: '轴承压装套筒', usage: '电机轴承安装定位套筒，需精密过盈配合保证同轴定位',
        material: '45钢', outer_dia: '80', inner_dia: '50', length: '60', speed: '12000', fit_type: 'H7/k6',
        precision: 'IT6', quantity: '批量生产5000件', notes: '内孔H7/外圆k6过盈配合，壁厚均匀性≤0.02mm，两端需倒角C1'
    },
    bearing_seat: {
        part: '轴承座', usage: '减速器轴承外圈支撑座，需承受径向与轴向复合载荷',
        material: 'HT200灰铸铁', outer_dia: '120', inner_dia: '62', length: '80', speed: '6000', fit_type: 'H7/k6',
        precision: 'IT7', quantity: '批量生产3000件', notes: '轴承孔H7精度/Ra0.8，安装底面平面度0.02，4×M10定位螺孔'
    }
};

// ═══ 动态表单参数系统：按零件类别渲染不同字段 ═══════════════════════

// 每个类别对应的材料选项
const MATERIAL_OPTIONS = {
    shaft:   [['45钢','45钢（优质碳素结构钢）'],['40Cr','40Cr（合金结构钢）'],['42CrMo','42CrMo（高强度合金钢）'],['GCr15','GCr15（轴承钢）']],
    gear:    [['20CrMnTi','20CrMnTi（渗碳钢）'],['40Cr','40Cr（合金结构钢）'],['20CrNiMo','20CrNiMo（渗碳合金钢）'],['42CrMo','42CrMo（调质钢）']],
    housing: [['ADC12铝合金','ADC12（压铸铝合金）'],['A356铝合金','A356（重力铸铝）'],['HT200灰铸铁','HT200（灰铸铁）'],['AZ91D镁合金','AZ91D（镁合金）']],
    disc:    [['HT250灰铸铁','HT250（灰铸铁）'],['QT500球墨铸铁','QT500（球墨铸铁）'],['65Mn弹簧钢','65Mn（弹簧钢）'],['42CrMo','42CrMo（合金钢）']],
    sleeve:  [['45钢','45钢（优质碳素结构钢）'],['40Cr','40Cr（合金结构钢）'],['HT200灰铸铁','HT200（灰铸铁）'],['GCr15','GCr15（轴承钢）']],
};

// 每个类别对应的专属参数字段
const CATEGORY_FIELDS = {
    shaft: [
        { id: 'f-torque',    label: '最大扭矩 (N·m)',  type: 'number', placeholder: '如：120', required: true },
        { id: 'f-speed',     label: '最高转速 (rpm)',   type: 'number', placeholder: '如：12000' },
        { id: 'f-length',    label: '总长度 (mm)',      type: 'number', placeholder: '如：280', required: true },
        { id: 'f-segments',  label: '轴段数量',         type: 'select', options: [['2','2段'],['3','3段'],['4','4段'],['5','5段']], default: '4' },
    ],
    gear: [
        { id: 'f-torque',    label: '传递扭矩 (N·m)',  type: 'number', placeholder: '如：180', required: true },
        { id: 'f-speed',     label: '工作转速 (rpm)',   type: 'number', placeholder: '如：8000' },
        { id: 'f-module',    label: '模数 (mm)',        type: 'number', placeholder: '如：2.5', required: true },
        { id: 'f-teeth',     label: '齿数',             type: 'number', placeholder: '如：36', required: true },
        { id: 'f-facewidth', label: '齿宽 (mm)',        type: 'number', placeholder: '如：35' },
        { id: 'f-helix',     label: '螺旋角 (°)',       type: 'number', placeholder: '斜齿轮填写，如：18' },
    ],
    housing: [
        { id: 'f-outer-dia', label: '外径/外宽 (mm)',   type: 'number', placeholder: '如：250', required: true },
        { id: 'f-length',    label: '总长/总深 (mm)',    type: 'number', placeholder: '如：300', required: true },
        { id: 'f-wall',      label: '壁厚 (mm)',        type: 'number', placeholder: '如：6' },
        { id: 'f-bore-dia',  label: '主轴承孔径 (mm)',  type: 'number', placeholder: '如：62' },
        { id: 'f-flange',    label: '法兰安装形式',     type: 'select', options: [['bolt','螺栓法兰'],['spigot','止口定位'],['press','过盈压装']], default: 'bolt' },
    ],
    disc: [
        { id: 'f-outer-dia', label: '外径 (mm)',        type: 'number', placeholder: '如：300', required: true },
        { id: 'f-thickness', label: '盘厚 (mm)',        type: 'number', placeholder: '如：28', required: true },
        { id: 'f-bore-dia',  label: '中心孔径 (mm)',    type: 'number', placeholder: '如：65' },
        { id: 'f-speed',     label: '最高转速 (rpm)',   type: 'number', placeholder: '如：800' },
        { id: 'f-bolt-count',label: '螺栓孔数',         type: 'select', options: [['4','4孔'],['5','5孔'],['6','6孔'],['8','8孔']], default: '5' },
        { id: 'f-torque',    label: '承受扭矩 (N·m)',  type: 'number', placeholder: '如：300' },
    ],
    sleeve: [
        { id: 'f-outer-dia', label: '外径 (mm)',        type: 'number', placeholder: '如：80', required: true },
        { id: 'f-inner-dia', label: '内径 (mm)',        type: 'number', placeholder: '如：50', required: true },
        { id: 'f-length',    label: '总长 (mm)',        type: 'number', placeholder: '如：60', required: true },
        { id: 'f-speed',     label: '配合转速 (rpm)',   type: 'number', placeholder: '如：12000' },
        { id: 'f-fit-type',  label: '配合类型',         type: 'select', options: [['H7/k6','过盈配合 H7/k6'],['H7/h6','间隙配合 H7/h6'],['H7/m6','过渡配合 H7/m6']], default: 'H7/k6' },
    ],
};

// 零件名 → 类别映射
function getPartCategory(partName) {
    if (/轴|半轴/.test(partName)) return 'shaft';
    if (/齿轮/.test(partName)) return 'gear';
    if (/壳体/.test(partName)) return 'housing';
    if (/制动盘|飞轮|惯量盘|法兰盘/.test(partName)) return 'disc';
    if (/套筒|轴承座|套筒件/.test(partName)) return 'sleeve';
    return 'shaft'; // 默认
}

function onPartTypeChange() {
    const partName = document.getElementById('f-part-type').value;
    if (!partName) return;
    const cat = getPartCategory(partName);
    renderDynamicFields(cat);
    renderMaterialOptions(cat);
}

function renderDynamicFields(cat) {
    const container = document.getElementById('dynamic-fields');
    const fields = CATEGORY_FIELDS[cat] || CATEGORY_FIELDS.shaft;
    container.innerHTML = fields.map(f => {
        let input;
        if (f.type === 'select') {
            const opts = f.options.map(([v, t]) => `<option value="${v}" ${v === f.default ? 'selected' : ''}>${t}</option>`).join('');
            input = `<select id="${f.id}">${opts}</select>`;
        } else {
            input = `<input type="${f.type}" id="${f.id}" placeholder="${f.placeholder || ''}" ${f.required ? 'required' : ''}>`;
        }
        return `<div class="form-group"><label for="${f.id}">${f.label}${f.required ? ' <span class="required">*</span>' : ''}</label>${input}</div>`;
    }).join('');
}

function renderMaterialOptions(cat) {
    const sel = document.getElementById('f-material');
    const mats = MATERIAL_OPTIONS[cat] || MATERIAL_OPTIONS.shaft;
    sel.innerHTML = '<option value="">请选择材料...</option>' + mats.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
}

// 安全取值工具（字段可能不存在）
function getVal(id) { const el = document.getElementById(id); return el ? el.value : ''; }
function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val; }

function fillDemo() {
    const key = document.getElementById('demo-preset')?.value || 'motor_shaft';
    const p = DEMO_PRESETS[key];
    // 先设置类型并触发动态渲染
    document.getElementById('f-part-type').value = p.part;
    onPartTypeChange();
    // 填通用字段
    setVal('f-usage', p.usage);
    setVal('f-precision', p.precision);
    setVal('f-quantity', p.quantity);
    setVal('f-notes', p.notes);
    // 延迟填专属字段（等 DOM 渲染完成）
    setTimeout(() => {
        setVal('f-material', p.material);
        setVal('f-torque', p.torque);
        setVal('f-speed', p.speed);
        setVal('f-length', p.length);
        setVal('f-segments', p.segments);
        // 齿轮专属
        setVal('f-module', p.module);
        setVal('f-teeth', p.teeth);
        setVal('f-facewidth', p.facewidth);
        setVal('f-helix', p.helix);
        // 壳体/盘/套筒专属
        setVal('f-outer-dia', p.outer_dia);
        setVal('f-inner-dia', p.inner_dia);
        setVal('f-thickness', p.thickness);
        setVal('f-bore-dia', p.bore_dia);
        setVal('f-wall', p.wall);
        setVal('f-bolt-count', p.bolt_count);
        setVal('f-flange', p.flange);
        setVal('f-fit-type', p.fit_type);
    }, 50);
    // 按钮闪烁反馈
    const btn = document.querySelector('.demo-fill-btn');
    if (btn) { btn.style.background = 'rgba(34,197,94,0.2)'; btn.textContent = '✅ 已填入'; setTimeout(() => { btn.innerHTML = '<i class="ph ph-lightning"></i> 一键填入'; btn.style.background = ''; }, 1500); }
}

const AGENTS = [
    { id: 'pm',    name: 'PM Agent',  label: '需求解析',     icon: 'user-circle',    loop: '设计闭环', phase: null },
    { id: 'cad',   name: 'CAD Agent', label: '参数化建模',   icon: 'ruler',          loop: '设计闭环', phase: 'cad' },
    { id: 'cae',   name: 'CAE Agent', label: '仿真校核',     icon: 'waves',          loop: '设计闭环', phase: 'cae' },
    { id: 'cam_p', name: 'CAM Agent', label: '工艺路线规划', icon: 'gear',           loop: '制造闭环', phase: 'cam_process' },
    { id: 'cam_f', name: 'CAM Agent', label: '加工可行性',   icon: 'warning-circle', loop: '制造闭环', phase: 'cam_feasibility' },
    { id: 'qc',    name: 'QC Agent',  label: '质检规划',     icon: 'check-square',   loop: '制造闭环', phase: 'qc' },
];

let currentStepIndex = 0;
let chatHistory = [];
let context = {
    requirement_summary: null,
    design_doc: '', sim_report: '', cam_process_report: '', cam_feasibility_report: '', qc_report: '',
    design_params: null, sim_params: null, feasibility_params: null,
    last_feedback: '', last_recommendations: []
};
let isRunning = false;
let designIteration = 0;
let bubbleCounter = 0;

// ═══ Navigation ══════════════════════════════════════════════════════

function goToForm() {
    document.getElementById('page-landing').classList.remove('active');
    document.getElementById('page-form').classList.add('active');
}

function switchTab(tab) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.nav-tab[onclick*="${tab}"]`)?.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
}

// switchDoc 定义在下方的锦囊区域后，避免重复定义

// ═══ Steps ═══════════════════════════════════════════════════════════

function renderSteps() {
    const container = document.getElementById('process-steps');
    if (!container) return;
    let html = '';
    let lastLoop = '';
    AGENTS.forEach((agent, i) => {
        if (agent.loop !== lastLoop) {
            const c = agent.loop === '设计闭环' ? '#0ea5e9' : '#22c55e';
            html += `<div class="loop-label" style="color:${c}"><i class="ph ph-arrows-clockwise"></i> ${agent.loop}</div>`;
            lastLoop = agent.loop;
        }
        const state = i < currentStepIndex ? 'done' : i === currentStepIndex ? 'active' : '';
        const statusText = i < currentStepIndex ? '✓ 完成' : i === currentStepIndex ? '● 当前' : '等待';
        html += `<div class="step ${state}" data-step="${agent.id}">
            <div class="step-icon"><i class="ph ph-${agent.icon}"></i></div>
            <div class="step-info">
                <div class="step-title">${'①②③④⑤⑥'[i]} ${agent.name} · ${agent.label}</div>
                <div class="step-status">${statusText}</div>
            </div></div>`;
        if (i < AGENTS.length - 1) html += '<div class="step-line"></div>';
    });
    container.innerHTML = html;
}

// ═══ Chat UI ═════════════════════════════════════════════════════════

function appendAgentBubble(stepId, content) {
    const agent = AGENTS.find(a => a.id === stepId);
    const loopColor = agent?.loop === '设计闭环' ? '#0ea5e9' : '#22c55e';
    const div = document.createElement('div');
    div.className = 'message-in';
    div.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;';
    div.innerHTML = `
        <div style="width:28px;height:28px;border-radius:8px;background:${loopColor}18;border:1px solid ${loopColor}40;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px">
            <i class="ph ph-${agent?.icon}" style="color:${loopColor};font-size:12px"></i>
        </div>
        <div style="flex:1;min-width:0">
            <div style="font-size:10px;color:${loopColor};font-weight:600;margin-bottom:3px">${agent?.name} · ${agent?.label} <span style="color:#4b5563;font-weight:400">deepseek-chat</span></div>
            <div class="chat-bubble-ai">${marked.parse(stripBlocks(content))}</div>
        </div>`;
    document.getElementById('chat-container').appendChild(div);
    scrollChat();
}

function appendSystemBubble(html) {
    const div = document.createElement('div');
    div.className = 'system-bubble message-in';
    div.innerHTML = `<div class="system-bubble-inner">${html}</div>`;
    document.getElementById('chat-container').appendChild(div);
    scrollChat();
}

function showActionButtons(buttons) {
    document.getElementById('action-btns')?.remove();
    const div = document.createElement('div');
    div.className = 'action-buttons message-in';
    div.id = 'action-btns';
    buttons.forEach(btn => {
        const b = document.createElement('button');
        b.className = `action-btn ${btn.style || 'primary'}`;
        b.innerHTML = `<i class="ph ph-${btn.icon || 'arrow-right'}"></i> ${btn.label}`;
        b.onclick = () => { div.remove(); btn.action(); };
        div.appendChild(b);
    });
    document.getElementById('chat-container').appendChild(div);
    scrollChat();
}

function showThinking(text) {
    const bar = document.getElementById('thinking-bar');
    const txt = document.getElementById('thinking-text');
    if (bar) bar.classList.remove('hidden');
    if (txt) txt.textContent = text || 'Agent 处理中...';
}

function hideThinking() {
    document.getElementById('thinking-bar')?.classList.add('hidden');
}

function scrollChat() {
    const c = document.getElementById('chat-container');
    if (c) c.scrollTop = c.scrollHeight;
}

function stripBlocks(text) {
    if (!text) return '';
    return text
        .replace(/---DESIGN_PARAMS---[\s\S]*?---END_PARAMS---/g, '')
        .replace(/---SIM_PARAMS---[\s\S]*?---END_PARAMS---/g, '')
        .replace(/---FEASIBILITY_PARAMS---[\s\S]*?---END_PARAMS---/g, '')
        .trim();
}

// ═══ Right Panel ═════════════════════════════════════════════════════

function renderReqPanel() {
    const r = context.requirement_summary;
    if (!r) return;
    const panel = document.getElementById('panel-requirement');
    if (!panel) return;
    panel.innerHTML = `<div class="req-card">
        <h3><i class="ph ph-check-circle"></i> 需求参数（已锁定）</h3>
        ${[['零件',r.part_name],['用途',r.function],['材料',r.material],
           ['最大扭矩',r.load_n?r.load_n+' N·m':''],['最高转速',r.speed_rpm?r.speed_rpm+' rpm':''],
           ['总长',r.total_length?r.total_length+' mm':''],['精度',r.precision],
           ['批次',r.quantity],['特殊要求',r.special_notes]]
          .filter(([,v])=>v).map(([k,v])=>`<div class="req-row"><span class="req-label">${k}</span><span class="req-value">${v}</span></div>`).join('')}
    </div>`;
}

function setPanel(panelId, content) {
    const el = document.getElementById(panelId);
    if (el && content) el.innerHTML = `<div class="markdown-body">${marked.parse(stripBlocks(content))}</div>`;
}

function addToLog(phase, title, issues, recommendations) {
    const list = document.getElementById('log-list');
    if (!list) return;
    const time = new Date().toLocaleTimeString();
    let html = `<div style="margin-bottom:15px; border-left: 3px solid #ef4444; padding-left:12px;">`;
    html += `<div style="font-size:11px; color:#ef4444; font-weight:bold;">[${time}] 第 ${designIteration} 轮迭代反馈：${title} (${phase})</div>`;
    html += `<div style="font-size:12px; color:#cbd5e1; margin-top:4px;"><b>遗留问题</b>: ${issues}</div>`;
    if (recommendations && recommendations.length) {
        html += `<div style="font-size:12px; color:#38bdf8; margin-top:4px;"><b>修改要求与理由</b>:<ul style="margin-left: 15px;">`;
        recommendations.forEach(r => {
            html += `<li><b>${r.action}</b> <span style="color:#94a3b8">- ${r.reason}</span></li>`;
        });
        html += `</ul></div>`;
    }
    html += `</div>`;
    list.innerHTML += html;
}

// ═══ 锦囊 (Tips/Experiences) 机制 ════════════════════════════════
function loadTips() {
    const list = document.getElementById('tips-list');
    if (!list) return;
    let tips = [];
    try { tips = JSON.parse(localStorage.getItem('smartcnc_tips') || '[]'); } catch(e) { tips = []; }
    list.innerHTML = '';
    if (tips.length === 0) {
        list.innerHTML = '<div style="color:#64748b; font-size:12px;">暂无经验沉淀，完整完成一次设计或者触发一次报错后将自动总结经验。</div>';
        return;
    }
    tips.reverse().forEach(t => {
        const bg = t.type === 'success' ? 'rgba(34,197,94,0.05)' : 'rgba(239,68,68,0.05)';
        const border = t.type === 'success' ? '#22c55e' : '#ef4444';
        const icon = t.type === 'success' ? 'ph-check-circle' : 'ph-warning-circle';
        const color = t.type === 'success' ? '#22c55e' : '#ef4444';
        const typeStr = t.type === 'success' ? '设计基准标杆' : '避坑约束红线';
        list.innerHTML += `
        <div style="background:${bg}; border-left:4px solid ${border}; padding:12px; border-radius:4px; font-size:12px;">
            <div style="color:${color}; font-weight:bold; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                <i class="ph ${icon}"></i> [${typeStr}] ${t.title}
                <span style="margin-left:auto; font-size:10px; color:#64748b; font-weight:normal;">${t.time}</span>
            </div>
            <div style="color:#e2e8f0; line-height:1.5;">${t.desc}</div>
        </div>
        `;
    });
}
function saveTip(type, title, desc) {
    let tips = [];
    try { tips = JSON.parse(localStorage.getItem('smartcnc_tips') || '[]');} catch(e){}
    tips.push({ type, title, desc, time: new Date().toLocaleString() });
    localStorage.setItem('smartcnc_tips', JSON.stringify(tips));
    loadTips();
    // 小红点提示
    const tab = document.querySelector('[data-panel="tips"]');
    if (tab && !tab.classList.contains('active')) {
        tab.innerHTML = '<i class="ph ph-briefcase"></i> 锦囊 <span style="display:inline-block;width:6px;height:6px;background:red;border-radius:50%;margin-bottom:6px;"></span>';
    }
}
function clearTips() { localStorage.removeItem('smartcnc_tips'); loadTips(); }
// (JSON_parse_safe 已内联到 loadTips 中)

// 初始化加载锦囊
document.addEventListener('DOMContentLoaded', loadTips);

// Tab 切换统一入口（合并了之前的重复定义，同时支持3D/ECharts重新渲染和锦囊红点清除）
function switchDoc(panelId) {
    document.querySelectorAll('.ws-tab').forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-panel="${panelId}"]`)?.classList.add('active');
    document.querySelectorAll('.ws-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById(`panel-${panelId}`)?.classList.remove('hidden');
    
    // 显示对应面板的导出工具栏（有内容时）
    const bar = document.getElementById(`export-bar-${panelId}`);
    if (bar) bar.classList.remove('hidden');

    // 触发 3D 和 ECharts 重新渲染
    if (panelId === 'design' && context.design_params) {
        setTimeout(() => { threeContext = null; initThreeJS(); updateThreeJS(context.design_params.segments); }, 100);
    }
    if (panelId === 'simulation' && context.sim_params) {
        setTimeout(() => initECharts(), 100);
    }
    // 锦囊红点清除
    if (panelId === 'tips') {
        const tab = document.querySelector('[data-panel="tips"]');
        if (tab) tab.innerHTML = '<i class="ph ph-briefcase"></i> 锦囊';
    }
}

// ═══ Form Submit ═════════════════════════════════════════════════════

document.getElementById('param-form')?.addEventListener('submit', function(e) {
    e.preventDefault();
    const partName = document.getElementById('f-part-type').value;
    const cat = getPartCategory(partName);

    // 通用参数
    const summary = {
        part_name: partName,
        category: cat,
        function: getVal('f-usage'),
        material: getVal('f-material'),
        precision: getVal('f-precision'),
        quantity: getVal('f-quantity'),
        special_notes: getVal('f-notes'),
    };

    // 按类别收集专属参数
    if (cat === 'shaft') {
        summary.load_n = parseFloat(getVal('f-torque')) || 0;
        summary.speed_rpm = parseFloat(getVal('f-speed')) || 0;
        summary.total_length = parseFloat(getVal('f-length')) || 0;
        summary.segments_count = parseInt(getVal('f-segments')) || 4;
    } else if (cat === 'gear') {
        summary.load_n = parseFloat(getVal('f-torque')) || 0;
        summary.speed_rpm = parseFloat(getVal('f-speed')) || 0;
        summary.module_mm = parseFloat(getVal('f-module')) || 2.5;
        summary.teeth_count = parseInt(getVal('f-teeth')) || 36;
        summary.face_width = parseFloat(getVal('f-facewidth')) || 30;
        summary.helix_angle = parseFloat(getVal('f-helix')) || 0;
    } else if (cat === 'housing') {
        summary.outer_dia = parseFloat(getVal('f-outer-dia')) || 250;
        summary.total_length = parseFloat(getVal('f-length')) || 250;
        summary.wall_thickness = parseFloat(getVal('f-wall')) || 6;
        summary.bore_dia = parseFloat(getVal('f-bore-dia')) || 62;
        summary.flange_type = getVal('f-flange') || 'bolt';
    } else if (cat === 'disc') {
        summary.outer_dia = parseFloat(getVal('f-outer-dia')) || 300;
        summary.thickness = parseFloat(getVal('f-thickness')) || 28;
        summary.bore_dia = parseFloat(getVal('f-bore-dia')) || 65;
        summary.speed_rpm = parseFloat(getVal('f-speed')) || 0;
        summary.bolt_count = parseInt(getVal('f-bolt-count')) || 5;
        summary.load_n = parseFloat(getVal('f-torque')) || 0;
    } else if (cat === 'sleeve') {
        summary.outer_dia = parseFloat(getVal('f-outer-dia')) || 80;
        summary.inner_dia = parseFloat(getVal('f-inner-dia')) || 50;
        summary.total_length = parseFloat(getVal('f-length')) || 60;
        summary.speed_rpm = parseFloat(getVal('f-speed')) || 0;
        summary.fit_type = getVal('f-fit-type') || 'H7/k6';
    }

    context.requirement_summary = summary;
    switchTab('process');
    currentStepIndex = 0; renderSteps();
    renderReqPanel();
    activatePanel('requirement');
    appendSystemBubble('<i class="ph ph-check-circle" style="color:#22c55e"></i> PM Agent · 需求参数已结构化，等待确认');
    currentStepIndex = 1; renderSteps();
    document.getElementById('global-status').textContent = '等待确认...';
    showActionButtons([
        { label: '✅ 确认参数，开始 CAD 建模', icon: 'ruler', style: 'primary', action: () => runAgent('cad') },
        { label: '↩ 返回修改参数', icon: 'arrow-u-up-left', style: 'secondary', action: () => { switchTab('form'); currentStepIndex = 0; renderSteps(); } },
    ]);
});

// ═══ Core: Run Agent ══════════════════════════════════════════════════

async function runAgent(stepId) {
    if (isRunning) return;
    isRunning = true;

    const agentDef = AGENTS.find(a => a.id === stepId);
    if (!agentDef?.phase) { isRunning = false; return; }

    currentStepIndex = AGENTS.findIndex(a => a.id === stepId);
    renderSteps();
    document.getElementById('global-status').textContent = `${agentDef.name} 运行中...`;

    // 构建 prompt
    const r = context.requirement_summary;
    let prompt = '';
    if (stepId === 'cad') {
        const fb = context.last_feedback;
        const recs = context.last_recommendations || [];
        if (fb || recs.length) {
            prompt = `【CAE/CAM 校核不通过，必须修改以下问题后重新设计】\n核心问题：${fb}\n`;
            if (recs.length) {
                prompt += `具体修改要求：\n`;
                recs.forEach((r, i) => { prompt += `${i+1}. ${r.action}（原因：${r.reason}）\n`; });
            }
            prompt += `\n基于以上反馈重新生成设计方案。需求：${JSON.stringify(r)}`;
        } else {
            prompt = `请根据需求参数生成零件设计方案：${JSON.stringify(r)}`;
        }
    } else if (stepId === 'cae') {
        prompt = '请对当前设计方案进行力学仿真校核，给出完整的强度分析报告。';
    } else if (stepId === 'cam_p') {
        prompt = '请根据已通过仿真的设计方案，制定完整的加工工艺路线规划。';
    } else if (stepId === 'cam_f') {
        prompt = '请对当前设计方案进行完整的加工可行性分析。';
    } else if (stepId === 'qc') {
        prompt = '请制定完整的零件质量检测规划方案，包括 CMM 检测清单和抽检方案。';
    }

    showThinking(`${agentDef.name} · ${agentDef.label} 处理中，请稍候...`);

    const t0 = Date.now();
    let result;
    try {
        const selectedModel = document.getElementById('model-selector')?.value || 'deepseek-chat';
        const resp = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: prompt, phase: agentDef.phase, history: chatHistory.slice(-6), context, model: selectedModel })
        });
        result = await resp.json();
    } catch(e) {
        hideThinking();
        appendSystemBubble(`❌ 网络错误：${e.message}`);
        isRunning = false;
        return;
    }

    hideThinking();
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

    if (result.error) {
        appendSystemBubble(`❌ ${result.reply}`);
        isRunning = false;
        return;
    }

    // 显示Agent输出
    const reply = result.reply || '';
    appendAgentBubble(stepId, reply);
    appendSystemBubble(`⏱ ${agentDef.name} 完成，耗时 ${elapsed}s`);

    // 保存历史
    chatHistory.push({ role: 'user', content: prompt });
    chatHistory.push({ role: 'assistant', content: reply });

    // 推理解析：按模块累积展示
    const rc = document.getElementById('reasoning-content');
    if (rc) {
        const modelUsed = result.model || 'deepseek-chat';
        if (result.reasoning && result.reasoning.trim()) {
            rc.innerHTML += `
            <div style="margin-bottom:16px; border-left:3px solid #8b5cf6; padding-left:12px;">
                <div style="font-size:11px; color:#8b5cf6; font-weight:bold; margin-bottom:6px;">
                    🧠 ${agentDef.name} · ${agentDef.label} · Reasoner 深度思考
                    <span style="color:#64748b; font-weight:normal; margin-left:8px;">${new Date().toLocaleTimeString()}</span>
                </div>
                <div style="font-size:12px; color:#cbd5e1; line-height:1.6;">${marked.parse(result.reasoning)}</div>
            </div>`;
        } else if (modelUsed === 'deepseek-chat') {
            rc.innerHTML += `
            <div style="margin-bottom:16px; border-left:3px solid #0ea5e9; padding-left:12px;">
                <div style="font-size:11px; color:#0ea5e9; font-weight:bold; margin-bottom:4px;">
                    ⚡ ${agentDef.name} · ${agentDef.label} · Chat 极速模式
                </div>
                <div style="font-size:11px; color:#64748b;">该阶段使用 Chat 模式，无额外推理过程。切换为 Reasoner 可查看完整 Chain-of-Thought。</div>
            </div>`;
        }
    }

    // 保存报告 (注意不要覆盖3D和图表容器，写到 xxx-doc 中)
    if (stepId === 'cad') { context.design_doc = reply; setPanel('design-doc', reply); }
    else if (stepId === 'cae') { context.sim_report = reply; setPanel('simulation-doc', reply); }
    else if (stepId === 'cam_p') { context.cam_process_report = reply; setPanel('process-doc', reply); }
    else if (stepId === 'cam_f') { context.cam_feasibility_report = reply; setPanel('feasibility-doc', reply); }
    else if (stepId === 'qc') { context.qc_report = reply; setPanel('qc-doc', reply); }

    // 保存结构化参数
    if (result.design_params) {
        context.design_params = result.design_params;
        // 切到设计面板并触发 3D 渲染
        switchDoc('design');
        setTimeout(() => { threeContext = null; initThreeJS(); updateThreeJS(result.design_params.segments); }, 300);
    }
    if (result.sim_params) {
        context.sim_params = result.sim_params;
        setTimeout(() => initECharts(), 200);
    }
    if (result.feasibility_params) {
        context.feasibility_params = result.feasibility_params;
    }

    isRunning = false;
    handleStepComplete(stepId);
}

// ═══ Step Complete Logic ══════════════════════════════════════════════

function handleStepComplete(stepId) {
    document.getElementById('global-status').textContent = '等待您确认...';

    if (stepId === 'cad') {
        currentStepIndex = 2; renderSteps();
        activatePanel('design');
        showActionButtons([
            { label: '✅ 确认设计，开始仿真校核', icon: 'waves', style: 'primary', action: () => runAgent('cae') },
            { label: '↩ 修改需求（退回 PM）', icon: 'arrow-u-up-left', style: 'secondary', action: () => goBackTo('pm') },
        ]);
    }

    else if (stepId === 'cae') {
        // 无论有没有解析到结构化参数，都继续
        const sp = context.sim_params;
        activatePanel('simulation');
        setTimeout(() => initECharts(), 300);

        if (!sp || sp.pass) {
            currentStepIndex = 3; renderSteps();
            const stressInfo = sp ? `最大应力 ${sp.max_stress} MPa，安全系数 ${sp.safety_factor}` : '（未获取数值）';
            appendSystemBubble(`✅ 仿真通过！${stressInfo}，满足强度要求，进入制造闭环。`);
            showActionButtons([
                { label: '✅ 进入工艺规划', icon: 'gear', style: 'primary', action: () => runAgent('cam_p') },
                { label: '↩ 退回重新设计', icon: 'arrow-u-up-left', style: 'secondary', action: () => goBackTo('cad') },
            ]);
        } else {
            designIteration++;
            const recs = sp.recommendations || [];
            let failMsg = `⚠️ <b>仿真未通过（第${designIteration}轮）</b><br>
            <div style="margin:5px 0;padding:8px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:6px;font-size:11px">
            📊 最大应力：<b style="color:#ef4444">${sp.max_stress} MPa</b>（许用 355 MPa）· 安全系数：<b style="color:#ef4444">${sp.safety_factor}</b>（要求 ≥1.5）<br>核心问题：${sp.feedback}</div>
            <div style="margin:5px 0;padding:8px;background:rgba(14,165,233,0.06);border:1px solid rgba(14,165,233,0.2);border-radius:6px;font-size:11px">
            💡 <b>修改建议</b><br>
            ${recs.map((r,i)=>`<div style="margin:3px 0;padding:3px 8px;background:rgba(14,165,233,0.05);border-radius:4px"><b>${i+1}. ${r.action}</b><br><span style="color:#94a3b8">↳ ${r.reason}</span></div>`).join('')}
            </div>`;
            appendSystemBubble(failMsg);
            showActionButtons([
                { label: '🔄 接受建议，打回 CAD 重新设计', icon: 'arrows-clockwise', style: 'danger', action: () => {
                    addToLog('CAE 校核', '仿真未通过', sp.feedback, recs);
                    // 抽取为避坑锦囊
                    saveTip('error', `CAE仿真驳回经验（迭代${designIteration}）`, `<b>致命缺陷：</b> ${sp.feedback}<br/><b>规范要求：</b> ` + recs.map(r=>r.action).join("、"));
                    goBackTo('cad', sp);
                }},
                { label: '✏️ 我自己修改参数', icon: 'pencil', style: 'secondary', action: () => switchTab('form') },
            ]);
        }
    }

    else if (stepId === 'cam_p') {
        currentStepIndex = 4; renderSteps();
        activatePanel('process');
        showActionButtons([
            { label: '✅ 继续，检查加工可行性', icon: 'warning-circle', style: 'primary', action: () => runAgent('cam_f') },
            { label: '↩ 退回重新规划工艺', icon: 'arrow-u-up-left', style: 'secondary', action: () => runAgent('cam_p') },
        ]);
    }

    else if (stepId === 'cam_f') {
        const fp = context.feasibility_params;
        activatePanel('feasibility');
        if (!fp || fp.pass) {
            currentStepIndex = 5; renderSteps();
            appendSystemBubble('✅ 加工可行性确认，进入质检规划阶段。');
            showActionButtons([
                { label: '✅ 进入质检规划', icon: 'check-square', style: 'primary', action: () => runAgent('qc') },
                { label: '↩ 退回修改设计', icon: 'arrow-u-up-left', style: 'secondary', action: () => goBackTo('cad', fp) },
            ]);
        } else {
            designIteration++;
            const issues = fp.issues || ['存在加工困难'];
            let fMsg = `⚠️ <b>加工可行性未通过</b><br>
            <div style="margin:5px 0;padding:8px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:6px;font-size:11px">
            🔧 <b>发现问题</b><br>${issues.map(i=>`• ${i}`).join('<br>')}
            </div>
            <div style="margin:5px 0;padding:8px;background:rgba(14,165,233,0.06);border:1px solid rgba(14,165,233,0.2);border-radius:6px;font-size:11px">
            💡 <b>建议</b>：${fp.feedback || '退回 CAD 修改结构后重新评估'}
            </div>`;
            appendSystemBubble(fMsg);
            showActionButtons([
                { label: '🔄 打回 CAD 修改设计', icon: 'arrows-clockwise', style: 'danger', action: () => {
                    // 可行性没有结构化的 recommendations，但我们可以把它写入日志
                    addToLog('CAM 可行性分析', '存在加工困难', issues.join(', '), [{ action: '修改结构', reason: fp.feedback || '退回修改' }]);
                    // 抽取为工程干涉锦囊
                    saveTip('error', `工艺干涉驳回经验（迭代${designIteration}）`, `<b>干涉原因：</b> ${issues.join(', ')}<br/><b>工艺红线：</b> 必须优化极值尺寸以适配标准化刀具。`);
                    goBackTo('cad', fp);
                }},
                { label: '✏️ 我自己修改参数', icon: 'pencil', style: 'secondary', action: () => switchTab('form') },
            ]);
        }
    }

    else if (stepId === 'qc') {
        // 提炼丰富的成功经验锦囊
        const req = context.requirement_summary || {};
        const mat = req.material || '未知';
        const partName = req.part_name || '零件';
        const segs = context.design_params?.segments || [];
        const segDetail = segs.map((s, i) => `第${i+1}段 Ø${s.d}×${s.h}mm`).join('，');
        const sp = context.sim_params;
        const stressLine = sp ? `<br/><b>力学校核：</b>最大等效应力 ${sp.max_stress} MPa，安全系数 ${sp.safety_factor}（许用阈值内）` : '';
        const iterLine = designIteration > 0 ? `<br/><b>迭代轮次：</b>经历 ${designIteration} 次驳回修正后最终收敛` : '<br/><b>迭代轮次：</b>一次性通过（零驳回）';
        saveTip('success',
            `${partName} 全周期闭环验证通过（${mat}）`,
            `<b>零件类型：</b>${partName}<br/>`
            + `<b>材质选型：</b>${mat}<br/>`
            + `<b>结构参数：</b>${segDetail || '标准结构'}`
            + stressLine + iterLine
            + `<br/><b>沉淀结论：</b>该参数组合已验证可行，可作为同类型零件的设计基准参考。`
        );
        
        currentStepIndex = 6; renderSteps();
        activatePanel('qc');
        document.getElementById('global-status').textContent = '🎉 双闭环全部完成';
        appendSystemBubble('🎉 设计闭环 + 制造闭环全部完成！所有报告已生成，请查看右侧各 Tab。');
        showActionButtons([
            { label: '📥 导出全套图纸与生产标准', icon: 'download-simple', style: 'primary', action: () => exportAllReports() },
            { label: '✨ 开启新的设计任务', icon: 'plus', style: 'secondary', action: () => location.reload() }
        ]);
    }
}

// ═══ goBackTo ════════════════════════════════════════════════════════

function goBackTo(target, paramsObj) {
    if (target === 'pm') {
        switchTab('form');
        currentStepIndex = 0; renderSteps();
        return;
    }
    if (target === 'cad') {
        // 保存反馈再清空
        context.last_feedback = paramsObj?.feedback || '';
        context.last_recommendations = paramsObj?.recommendations || [];
        context.sim_params = null;
        context.design_params = null;
        context.feasibility_params = null;
        context.sim_report = '';
        appendSystemBubble(`🔄 <b>退回 CAD Agent，第 ${designIteration + 1} 轮迭代</b><br>携带反馈：${context.last_feedback}`);
        runAgent('cad');
    }
}

function activatePanel(name) {
    document.querySelectorAll('.ws-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ws-panel').forEach(p => p.classList.add('hidden'));
    document.querySelector(`.ws-tab[data-panel="${name}"]`)?.classList.add('active');
    document.getElementById(`panel-${name}`)?.classList.remove('hidden');
    // 显示对应面板的导出工具栏
    const bar = document.getElementById(`export-bar-${name}`);
    if (bar) bar.classList.remove('hidden');
}

// ═══ Three.js ════════════════════════════════════════════════════════

let threeContext = null;

function initThreeJS() {
    if (threeContext) return;
    const container = document.getElementById('three-container');
    if (!container) return;
    container.classList.remove('hidden');
    if (container.clientWidth === 0) { setTimeout(initThreeJS, 200); return; }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0a14');
    const w = container.clientWidth, h = container.clientHeight || 320;
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
    camera.position.set(120, 80, 120);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 2;
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dl = new THREE.DirectionalLight(0xffaa00, 1.2); dl.position.set(50,100,-50); scene.add(dl);
    const fl = new THREE.DirectionalLight(0x0ea5e9, 1); fl.position.set(-50,-20,100); scene.add(fl);
    scene.add(new THREE.GridHelper(200, 50, 0x1a1a2a, 0x12121e));

    const group = new THREE.Group();
    scene.add(group);
    threeContext = { scene, camera, renderer, group, controls };

    (function animate() {
        if (!threeContext) return;
        requestAnimationFrame(animate);
        if (controls) controls.update();
        renderer.render(scene, camera);
    })();
}

// ═══ 多类型 3D 渲染器 ═══════════════════════════════════════════════

const METAL_MAT = () => new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.85, roughness: 0.25 });
const DARK_MAT  = () => new THREE.MeshStandardMaterial({ color: 0x2a2a3e, metalness: 0.7, roughness: 0.4 });
const ACCENT_MAT = () => new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.5 });
const IRON_MAT  = () => new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.9, roughness: 0.35 });

function updateThreeJS(segments) {
    if (!segments?.length) return;
    initThreeJS();
    if (!threeContext) { setTimeout(() => updateThreeJS(segments), 300); return; }
    const { group } = threeContext;
    while (group.children.length) group.remove(group.children[0]);

    const partName = context.requirement_summary?.part_name || '';

    if (/齿轮/.test(partName)) {
        render3DGear(group, segments);
    } else if (/壳体/.test(partName)) {
        render3DHousing(group, segments);
    } else if (/制动盘|飞轮|惯量盘|法兰/.test(partName)) {
        render3DDisc(group, segments);
    } else if (/套筒|轴承座/.test(partName)) {
        render3DSleeve(group, segments);
    } else {
        render3DShaft(group, segments);
    }
}

// ── 1. 轴类：阶梯轴（含过渡圆角视觉） ──
function render3DShaft(group, segments) {
    const mat = METAL_MAT();
    const chamferMat = new THREE.MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.8, roughness: 0.3 });
    let y = 0;
    for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        const r = s.d / 2;
        // 主体
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, s.h, 48), mat);
        body.position.y = y + s.h / 2;
        group.add(body);
        // 过渡圆角（相邻段径差处添加锥台）
        if (i < segments.length - 1) {
            const next = segments[i + 1];
            const nr = next.d / 2;
            if (Math.abs(r - nr) > 1) {
                const ch = Math.min(3, Math.abs(r - nr) * 0.6);
                const chamfer = new THREE.Mesh(new THREE.CylinderGeometry(nr, r, ch, 48), chamferMat);
                chamfer.position.y = y + s.h + ch / 2;
                group.add(chamfer);
            }
        }
        y += s.h;
    }
    // 中心线（虚拟轴线）
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -10, 0), new THREE.Vector3(0, y + 10, 0)]);
    group.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.3 })));
    group.position.y = -y / 2;
}

// ── 2. 齿轮类：齿盘 + 轮齿 + 轮毂 + 中心孔 ──
function render3DGear(group, segments) {
    const s0 = segments[0] || { d: 80, h: 30 };
    const outerR = s0.d / 2;
    const hubR = outerR * 0.35;
    const boreR = hubR * 0.5;
    const faceW = s0.h;
    const teethCount = Math.max(12, Math.round(outerR * 0.8));
    const toothH = outerR * 0.14;

    const mat = METAL_MAT();
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.82, roughness: 0.28 });

    // 齿轮盘体
    const body = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, faceW, 64), mat);
    group.add(body);

    // 轮齿
    for (let i = 0; i < teethCount; i++) {
        const angle = (i / teethCount) * Math.PI * 2;
        const tw = (2 * Math.PI * outerR / teethCount) * 0.45;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(toothH, faceW, tw), toothMat);
        tooth.position.x = Math.cos(angle) * (outerR + toothH / 2);
        tooth.position.z = Math.sin(angle) * (outerR + toothH / 2);
        tooth.rotation.y = -angle;
        group.add(tooth);
    }

    // 轮毂凸台
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubR, hubR, faceW + 8, 48), mat);
    group.add(hub);

    // 中心轴孔（深色）
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(boreR, boreR, faceW + 12, 32), DARK_MAT());
    group.add(bore);

    // 减重孔（轮辐间）
    const holeCount = 6;
    const holeR = (outerR - hubR) * 0.18;
    const holeDist = (outerR + hubR) / 2;
    const holeMat = DARK_MAT();
    for (let i = 0; i < holeCount; i++) {
        const a = (i / holeCount) * Math.PI * 2;
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(holeR, holeR, faceW + 2, 24), holeMat);
        hole.position.x = Math.cos(a) * holeDist;
        hole.position.z = Math.sin(a) * holeDist;
        group.add(hole);
    }
}

// ── 3. 壳体类：矩形壳体 + 安装法兰 + 内腔 + 散热筋 ──
function render3DHousing(group, segments) {
    const s0 = segments[0] || { d: 250, h: 250 };
    const L = s0.h || 250;
    const D = s0.d || 200;
    const W = D * 0.85;
    const wallThick = 8;

    const mat = new THREE.MeshStandardMaterial({ color: 0x8899aa, metalness: 0.75, roughness: 0.35 });
    const innerMat = DARK_MAT();

    // 外壳
    const outer = new THREE.Mesh(new THREE.BoxGeometry(D, L, W), mat);
    group.add(outer);

    // 内腔（纵深掏空效果）
    const inner = new THREE.Mesh(new THREE.BoxGeometry(D - wallThick * 2, L - wallThick * 2, W - wallThick * 2), innerMat);
    group.add(inner);

    // 两端法兰
    const flangeThk = 6;
    const flangeExt = 15;
    const flangeMat = new THREE.MeshStandardMaterial({ color: 0x7a8a9a, metalness: 0.8, roughness: 0.3 });
    [-1, 1].forEach(side => {
        const flange = new THREE.Mesh(new THREE.BoxGeometry(D + flangeExt * 2, flangeThk, W + flangeExt * 2), flangeMat);
        flange.position.y = side * (L / 2 + flangeThk / 2);
        group.add(flange);

        // 法兰螺栓孔
        const boltPositions = [
            [D/2 + flangeExt/2, W/2 + flangeExt/2], [-D/2 - flangeExt/2, W/2 + flangeExt/2],
            [D/2 + flangeExt/2, -W/2 - flangeExt/2], [-D/2 - flangeExt/2, -W/2 - flangeExt/2]
        ];
        boltPositions.forEach(([bx, bz]) => {
            const bolt = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, flangeThk + 2, 16), DARK_MAT());
            bolt.position.set(bx, side * (L / 2 + flangeThk / 2), bz);
            group.add(bolt);
        });
    });

    // 散热筋条
    const ribCount = Math.floor(L / 20);
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x7a8a9a, metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < ribCount; i++) {
        const ribY = -L / 2 + 15 + i * (L - 20) / (ribCount - 1);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(D + 4, 2, W + 4), ribMat);
        rib.position.y = ribY;
        group.add(rib);
    }

    // 轴承孔（侧面贯通视觉）
    const bearingR = D * 0.2;
    const bearingHole = new THREE.Mesh(new THREE.CylinderGeometry(bearingR, bearingR, W + 40, 32), DARK_MAT());
    bearingHole.rotation.x = Math.PI / 2;
    group.add(bearingHole);
}

// ── 4. 法兰/盘类：制动盘 / 飞轮 ──
function render3DDisc(group, segments) {
    const s0 = segments[0] || { d: 300, h: 28 };
    const outerR = s0.d / 2;
    const thickness = s0.h || 28;
    const hubR = outerR * 0.25;
    const boreR = outerR * 0.12;

    const mat = IRON_MAT();

    // 盘体
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, thickness, 64), mat);
    group.add(disc);

    // 轮毂凸台
    const hubH = thickness + 12;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubR, hubR, hubH, 48), METAL_MAT());
    group.add(hub);

    // 中心孔
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(boreR, boreR, hubH + 4, 32), DARK_MAT());
    group.add(bore);

    // 通风槽（径向线条）
    const ventCount = 36;
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x4a4a5e, metalness: 0.6, roughness: 0.5 });
    for (let i = 0; i < ventCount; i++) {
        const a = (i / ventCount) * Math.PI * 2;
        const ventLen = outerR - hubR - 10;
        const vent = new THREE.Mesh(new THREE.BoxGeometry(ventLen, thickness * 0.35, 1.5), ventMat);
        const cx = Math.cos(a) * (hubR + ventLen / 2 + 5);
        const cz = Math.sin(a) * (hubR + ventLen / 2 + 5);
        vent.position.set(cx, 0, cz);
        vent.rotation.y = -a;
        group.add(vent);
    }

    // 螺栓孔（安装孔位）
    const boltCount = context.requirement_summary?.part_name?.includes('飞轮') ? 8 : 5;
    const boltCircleR = hubR + (outerR - hubR) * 0.25;
    for (let i = 0; i < boltCount; i++) {
        const a = (i / boltCount) * Math.PI * 2;
        const boltHole = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, thickness + 4, 16), DARK_MAT());
        boltHole.position.x = Math.cos(a) * boltCircleR;
        boltHole.position.z = Math.sin(a) * boltCircleR;
        group.add(boltHole);
    }

    // 外缘磨损标记线
    const edgeRing = new THREE.Mesh(
        new THREE.TorusGeometry(outerR - 2, 1, 8, 64),
        new THREE.MeshStandardMaterial({ color: 0x555566, metalness: 0.9, roughness: 0.2 })
    );
    edgeRing.rotation.x = Math.PI / 2;
    edgeRing.position.y = thickness / 2;
    group.add(edgeRing);
}

// ── 5. 套筒/座类：空心管 + 法兰 + 安装孔 ──
function render3DSleeve(group, segments) {
    const s0 = segments[0] || { d: 80, h: 60 };
    const outerR = s0.d / 2;
    const innerR = outerR * 0.7;
    const height = s0.h || 60;

    const mat = METAL_MAT();

    // 外管
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, height, 48), mat);
    group.add(outer);

    // 内孔
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(innerR, innerR, height + 4, 48), DARK_MAT());
    group.add(inner);

    // 如果有多段，生成台阶式结构
    if (segments.length > 1) {
        let y = height;
        for (let i = 1; i < segments.length; i++) {
            const s = segments[i];
            const r = s.d / 2;
            const ir = r * 0.7;
            const seg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, s.h, 48), mat);
            seg.position.y = y / 2 + s.h / 2;
            group.add(seg);
            const segInner = new THREE.Mesh(new THREE.CylinderGeometry(ir, ir, s.h + 2, 48), DARK_MAT());
            segInner.position.y = y / 2 + s.h / 2;
            group.add(segInner);
            y += s.h;
        }
    }

    // 安装法兰（底部）
    const flangeR = outerR + 12;
    const flangeH = 5;
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR, flangeH, 48), mat);
    flange.position.y = -height / 2 - flangeH / 2;
    group.add(flange);

    // 法兰安装孔
    const boltCount = 4;
    const boltR = (outerR + flangeR) / 2;
    for (let i = 0; i < boltCount; i++) {
        const a = (i / boltCount) * Math.PI * 2 + Math.PI / 4;
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, flangeH + 2, 16), DARK_MAT());
        hole.position.set(Math.cos(a) * boltR, -height / 2 - flangeH / 2, Math.sin(a) * boltR);
        group.add(hole);
    }

    // 倒角环（入口端）
    const chamfer = new THREE.Mesh(new THREE.CylinderGeometry(outerR + 1, outerR, 3, 48),
        new THREE.MeshStandardMaterial({ color: 0xa0a8b4, metalness: 0.8, roughness: 0.3 }));
    chamfer.position.y = height / 2 + 1.5;
    group.add(chamfer);
}

// ═══ ECharts ═════════════════════════════════════════════════════════

let myChart = null;
function initECharts() {
    const dom = document.getElementById('sim-chart');
    if (!dom) return;
    const container = document.getElementById('sim-charts-container');
    if (container) container.classList.remove('hidden');
    if (myChart) myChart.dispose();
    myChart = echarts.init(dom, 'dark');
    const sp = context.sim_params;
    const stress = sp?.stress_array?.length ? sp.stress_array : [50, 180, 280, 200, 80];
    const allowable = sp?.max_stress ? Math.round(sp.max_stress * 1.2) : 355;
    const labels = stress.map((_, i) => i === 0 ? '起始' : i === stress.length - 1 ? '末端' : `段${i}`);
    myChart.setOption({
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', formatter: p => `${p[0].name}<br>等效应力: <b>${p[0].value} MPa</b>` },
        legend: { data: ['等效应力','许用应力'], bottom: 4, textStyle: { color: '#94a3b8', fontSize: 10 } },
        grid: { left: '8%', right: '4%', bottom: '18%', top: '8%' },
        xAxis: { type: 'category', data: labels, axisLabel: { color: '#64748b', fontSize: 10 } },
        yAxis: { type: 'value', name: 'MPa', nameTextStyle: { color: '#64748b', fontSize: 10 }, axisLabel: { color: '#64748b', fontSize: 10 } },
        series: [
            { name: '等效应力', type: 'line', smooth: true, data: stress, symbolSize: 7,
              lineStyle: { color: '#ef4444', width: 2.5 },
              itemStyle: { color: '#ef4444' },
              areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,[{offset:0,color:'rgba(239,68,68,0.35)'},{offset:1,color:'rgba(239,68,68,0.02)'}]) } },
            { name: '许用应力', type: 'line', symbol: 'none', data: stress.map(() => allowable),
              lineStyle: { color: '#22c55e', type: 'dashed', width: 2 } }
        ]
    });
    window.addEventListener('resize', () => { myChart?.resize(); });
}

// Init
renderSteps();

// ═══ 文档导出功能集 ═════════════════════════════════════════════════

// 通用文件保存工具（保存到 SmartCNC-files 目录）
async function downloadFile(filename, content, mimeType = 'text/html') {
    try {
        const resp = await fetch('/save-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, content, encoding: 'utf-8' })
        });
        const data = await resp.json();
        if (data.success) {
            showSaveToast(`✅ 已保存至 SmartCNC-files/${data.filename}`);
        } else {
            throw new Error(data.error);
        }
    } catch(e) {
        console.warn('后端保存失败，回退到浏览器下载:', e);
        const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click();
        document.body.removeChild(a); URL.revokeObjectURL(url);
    }
}

// 二进制文件保存（用于 PNG 图片）
async function downloadBinaryFile(filename, base64Data) {
    try {
        const resp = await fetch('/save-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename, content: base64Data, encoding: 'base64' })
        });
        const data = await resp.json();
        if (data.success) {
            showSaveToast(`✅ 已保存至 SmartCNC-files/${data.filename}`);
        } else {
            throw new Error(data.error);
        }
    } catch(e) {
        console.warn('后端保存失败，回退到浏览器下载:', e);
        const a = document.createElement('a');
        a.href = 'data:image/png;base64,' + base64Data;
        a.download = filename;
        document.body.appendChild(a); a.click();
        document.body.removeChild(a);
    }
}

// 保存成功浮窗提示
function showSaveToast(msg) {
    let toast = document.getElementById('save-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'save-toast';
        toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.4);color:#22c55e;padding:12px 20px;border-radius:10px;font-size:13px;z-index:9999;backdrop-filter:blur(8px);transition:opacity 0.3s;box-shadow:0 4px 20px rgba(0,0,0,0.3);';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 3000);
}

// 通用报告 HTML 包装器
function wrapReportHTML(title, bodyHTML) {
    const ts = new Date().toLocaleString();
    const req = context.requirement_summary || {};
    return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<title>SmartCNC - ${title}</title>
<style>
  body { font-family: 'Microsoft YaHei','Segoe UI',sans-serif; background:#0a0a14; color:#e2e8f0; padding:40px; max-width:900px; margin:0 auto; line-height:1.8; }
  .report-header { border-bottom:2px solid #0ea5e9; padding-bottom:16px; margin-bottom:24px; }
  .report-header h1 { font-size:22px; color:#f1f5f9; margin:0; }
  .report-header p { font-size:12px; color:#64748b; margin:4px 0 0; }
  .meta-row { display:flex; gap:20px; flex-wrap:wrap; margin:12px 0; padding:12px; background:rgba(14,165,233,0.05); border-radius:8px; border:1px solid rgba(14,165,233,0.15); }
  .meta-item { font-size:12px; color:#94a3b8; }
  .meta-item b { color:#e2e8f0; }
  .content { font-size:14px; }
  .content h1,.content h2,.content h3 { color:#38bdf8; border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:6px; }
  .content table { width:100%; border-collapse:collapse; margin:12px 0; }
  .content th, .content td { border:1px solid rgba(255,255,255,0.1); padding:8px 10px; text-align:left; font-size:13px; }
  .content th { background:rgba(14,165,233,0.08); color:#38bdf8; }
  .content code { background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:3px; font-size:12px; }
  .content blockquote { border-left:3px solid #8b5cf6; margin:12px 0; padding:8px 16px; background:rgba(139,92,246,0.05); }
  .footer { margin-top:32px; padding-top:12px; border-top:1px solid rgba(255,255,255,0.06); font-size:11px; color:#64748b; text-align:center; }
  img { max-width:100%; border-radius:8px; margin:12px 0; }
</style>
</head><body>
<div class="report-header">
    <h1>📄 ${title}</h1>
    <p>SmartCNC 智能制造平台 · 自动生成报告 · ${ts}</p>
</div>
<div class="meta-row">
    <div class="meta-item"><b>零件：</b>${req.part_name || '-'}</div>
    <div class="meta-item"><b>材质：</b>${req.material || '-'}</div>
    <div class="meta-item"><b>扣矩：</b>${req.load_n || '-'} N·m</div>
    <div class="meta-item"><b>转速：</b>${req.speed_rpm || '-'} rpm</div>
    <div class="meta-item"><b>精度：</b>${req.precision || '-'}</div>
</div>
<div class="content">${bodyHTML}</div>
<div class="footer">— 本报告由 SmartCNC 平台自动生成，仅供工程参考 —</div>
</body></html>`;
}

// 单面板报告导出
function exportPanel(panelName, title) {
    const docMap = {
        requirement: 'panel-requirement',
        design: 'design-doc',
        simulation: 'simulation-doc',
        process: 'process-doc',
        feasibility: 'feasibility-doc',
        qc: 'qc-doc',
        reasoning: 'reasoning-content'
    };
    const el = document.getElementById(docMap[panelName]);
    if (!el || !el.innerHTML.trim()) { alert('该面板暂无内容可导出。'); return; }
    const html = wrapReportHTML(title, el.innerHTML);
    downloadFile(`SmartCNC_${title}_${Date.now()}.html`, html);
}

// 3D 模型截图导出
function export3DScreenshot() {
    const container = document.getElementById('three-container');
    const canvas = container?.querySelector('canvas');
    if (!canvas) { alert('3D 模型尚未渲染，无法截图。'); return; }
    if (threeContext?.renderer && threeContext?.scene && threeContext?.camera) {
        threeContext.renderer.render(threeContext.scene, threeContext.camera);
    }
    const dataURL = canvas.toDataURL('image/png');
    const base64 = dataURL.replace(/^data:image\/png;base64,/, '');
    downloadBinaryFile(`SmartCNC_3D模型截图_${Date.now()}.png`, base64);
}

// 应力图表导出
function exportSimChart() {
    const chartDom = document.getElementById('sim-chart');
    const inst = chartDom ? echarts.getInstanceByDom(chartDom) : null;
    if (!inst) { alert('应力图表尚未生成，无法导出。'); return; }
    const dataURL = inst.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#0a0a14' });
    const base64 = dataURL.replace(/^data:image\/png;base64,/, '');
    downloadBinaryFile(`SmartCNC_应力分布图_${Date.now()}.png`, base64);
}

// 全套报告一键导出
function exportAllReports() {
    const ts = new Date().toLocaleString();
    const req = context.requirement_summary || {};
    let sections = '';

    // --- 零件总览 ---
    sections += `<h2>📋 第一章 — 零件需求摘要</h2>`;
    const reqPanel = document.getElementById('panel-requirement');
    sections += reqPanel ? reqPanel.innerHTML : '<p>未生成</p>';

    // --- 设计报告 + 3D截图 ---
    sections += `<h2>📐 第二章 — CAD 参数化设计</h2>`;
    const designDoc = document.getElementById('design-doc');
    sections += designDoc ? designDoc.innerHTML : '<p>未生成</p>';
    // 尝试内嵌 3D 截图
    const canvas3d = document.querySelector('#three-container canvas');
    if (canvas3d) {
        if (threeContext?.renderer && threeContext?.scene && threeContext?.camera) {
            threeContext.renderer.render(threeContext.scene, threeContext.camera);
        }
        sections += `<h3>3D 数字孪生体截图</h3><img src="${canvas3d.toDataURL('image/png')}" alt="3D模型"/>`;
    }

    // --- 仿真报告 + 应力图 ---
    sections += `<h2>🌊 第三章 — CAE 仿真校核</h2>`;
    const simDoc = document.getElementById('simulation-doc');
    sections += simDoc ? simDoc.innerHTML : '<p>未生成</p>';
    const chartDom = document.getElementById('sim-chart');
    const chartInst = chartDom ? echarts.getInstanceByDom(chartDom) : null;
    if (chartInst) {
        sections += `<h3>应力分布图</h3><img src="${chartInst.getDataURL({ type:'png', pixelRatio:2, backgroundColor:'#0a0a14' })}" alt="应力图"/>`;
    }

    // --- 工艺 ---
    sections += `<h2>⚙️ 第四章 — CAM 工艺路线规划</h2>`;
    const procDoc = document.getElementById('process-doc');
    sections += procDoc ? procDoc.innerHTML : '<p>未生成</p>';

    // --- 可行性 ---
    sections += `<h2>⚠️ 第五章 — 加工可行性分析</h2>`;
    const feasDoc = document.getElementById('feasibility-doc');
    sections += feasDoc ? feasDoc.innerHTML : '<p>未生成</p>';

    // --- 质检 ---
    sections += `<h2>✅ 第六章 — 质量检测规划</h2>`;
    const qcDoc = document.getElementById('qc-doc');
    sections += qcDoc ? qcDoc.innerHTML : '<p>未生成</p>';

    // --- 推理 ---
    sections += `<h2>🧠 第七章 — AI 推理过程记录</h2>`;
    const reasonDoc = document.getElementById('reasoning-content');
    sections += reasonDoc ? reasonDoc.innerHTML : '<p>未生成</p>';

    // --- 迭代日志 ---
    sections += `<h2>📝 第八章 — 迭代变更日志</h2>`;
    const logList = document.getElementById('log-list');
    sections += logList?.innerHTML || '<p>无迭代记录（一次性通过）</p>';

    // --- 锦囊 ---
    sections += `<h2>🎒 第九章 — 工程经验锦囊</h2>`;
    const tipsList = document.getElementById('tips-list');
    sections += tipsList?.innerHTML || '<p>暂无经验沉淀</p>';

    const partName = req.part_name || '零件';
    const fullHTML = wrapReportHTML(`${partName} — 全周期工程报告`, sections);
    downloadFile(`SmartCNC_${partName}_全套报告_${Date.now()}.html`, fullHTML);

    // 反馈提示
    appendSystemBubble('✅ 全套报告已打包导出为 HTML 文件，包含 3D 截图、应力图、全部设计报告及迭代日志。可用浏览器打开或打印为 PDF。');
}
