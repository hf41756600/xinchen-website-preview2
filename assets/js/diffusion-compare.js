/* ==========================================================================
   西湖心辰官网 — 首页统一「扩散 vs. 自回归」5 场景对比交互引擎
   场景：
   1. word     文本生成（词块并行收束 vs. 逐词串行输出）
   2. code     代码生成（非马赛克动态字符/词元扩散 vs. 逐 token 串行输出）
   3. agents   智能体任务（多步日志并行收敛 vs. 逐行串行执行）
   4. sudoku   9×9 数独（全盘并行更新与全局冲突修正 vs. 逐格串行回溯）
   5. embodied 具身动作（整段动作块平滑规划 vs. 逐帧串行停顿预测）
   ========================================================================== */
(function () {
  'use strict';

  const isEn = () => window.xcLang === 'en';
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* 变长候选词池：模拟真实离散扩散中不同长度词元的动态演化 */
  const DRAFT_ZH = [
    '模型', '架构', '并行推理', '西湖', '研究', '前沿', '基础', '算法',
    '范式', '深度', '实验室', '突破', '演进', '智能', '系统', '边界',
    '扩散', '理论', '真实', '交互', '新世代', '能力', '探索', '计算'
  ];
  const DRAFT_EN = [
    'model', 'next', 'AI', 'parallel', 'research', 'paradigm', 'foundation',
    'deep', 'lab', 'beyond', 'diffusion', 'system', 'scale', 'token',
    'world', 'theory', 'fast', 'global', 'context', 'real'
  ];
  const DRAFT_CODE_TOKS = [
    'x', 't', 'ctx', 'seq', 'pad', 'mask', 'logits_t', 'hidden', 'probs',
    'step_k', 'torch', 'dim=-1', 'attn_mask', 'batch_tokens', 'float32',
    'is_causal', 'unmask_idx', 'score', 'buf', 'k', 'n_steps', 'device',
    'model_out', 'pred_ids', 'threshold', 'seq_len', 'draft', 'mask_id',
    'keep_mask', 'q_val', 'tensor', 'idx'
  ];
  const DRAFT_COMMENT_WORDS = [
    'parallel', 'decode', 'tokens', 'global', 'context', 'mask', 'step',
    'bidirectional', 'refine', 'confidence', 'tensor', 'sequence', 'update',
    'sample', 'unmask', 'latent', 'block', 'batch', 'forward'
  ];
  const DRAFT_EXTRA_LINES = [
    '    # Iteratively refine uncertain masked positions across batch',
    '    mask_ratio = max(0.0, 1.0 - (step + 1) / steps)',
    '    return tokens.squeeze(0)'
  ];
  const pick = (pool, seed) => pool[Math.abs(Math.floor(seed)) % pool.length];

  const TABS = [
    {
      id: 'word',
      zh: '文本生成',
      en: 'Text',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h12M10 5.5v9M7 14.5h6"/></svg>',
      promptZh: '并行词元生成与传统逐词生成的直观对比',
      promptEn: 'Parallel token diffusion vs. left-to-right sequential generation'
    },
    {
      id: 'code',
      zh: '代码生成',
      en: 'Code',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 6.5 3.2 10l3.6 3.5M13.2 6.5 16.8 10l-3.6 3.5M11.2 4.8l-2.4 10.4"/></svg>',
      promptZh: '编写一个并行扩散文本生成解码函数',
      promptEn: 'Write a parallel diffusion text generation function'
    },
    {
      id: 'agents',
      zh: '智能体任务',
      en: 'Agents',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2.4"/><path d="M6.5 9.2 8.5 11l-2 1.8M10.5 12.8h3"/></svg>',
      promptZh: '为一家创意工作室设计并构建完整官网',
      promptEn: 'Design and build a website for a creative studio'
    },
    {
      id: 'sudoku',
      zh: '逻辑推理',
      en: 'Reasoning',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7.7 3v14M12.3 3v14M3 7.7h14M3 12.3h14"/></svg>',
      promptZh: '求解 9×9 标准数独：全局并行收敛 vs. 逐格串行回溯',
      promptEn: 'Solve a 9×9 Sudoku: global parallel convergence vs. sequential backtracking'
    },
    {
      id: 'embodied',
      zh: '具身动作',
      en: 'Embodied',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="4.8" cy="14.5" r="2"/><circle cx="10.2" cy="7.2" r="2"/><circle cx="15.8" cy="11.2" r="1.8"/><path d="M6.2 12.9 9 8.8M11.8 8.4l2.6 1.8"/></svg>',
      promptZh: '指令：把桌上的杯子平稳放到右侧托盘中',
      promptEn: 'Task: Pick up the cup on the table and place it smoothly onto the tray'
    }
  ];

  /* ---------- 1. 文本词块最终确认文案 ---------- */
  const WORD_ZH = [
    '西湖心辰', '是一家', '专注', '下一代', '基础模型', '范式', '的', '人工智能', '研究公司', '，',
    '脱胎于', '西湖大学', '深度学习', '实验室', '，',
    '心辰', '持续努力', '突破', '自回归模型', '的', '既有边界', '，',
    '推动', '新一代', '基础架构', '从理论', '走向', '真实交互', '。'
  ];
  const WORD_EN = [
    'Westlake', 'Xinchen', 'is', 'an', 'AI', 'research', 'company', 'focused', 'on',
    'next-gen', 'foundation', 'model', 'paradigms,', 'born', 'from', 'Westlake',
    'University’s', 'Deep', 'Learning', 'Lab,', 'pushing', 'beyond', 'autoregressive',
    'limits', 'to', 'bring', 'new', 'architectures', 'to', 'life.'
  ];

  /* ---------- 2. 代码对比最终确认代码（11 行标准 PyTorch 扩散解码） ---------- */
  const CODE_LINES = [
    '@torch.inference_mode()',
    'def diffusion_text_generate(model, seq_len=64, steps=16):',
    '    # Initialize entire sequence with [MASK] upfront',
    '    tokens = torch.full((1, seq_len), model.mask_id, device=model.device)',
    '    for step in range(steps):',
    '        logits = model(tokens, is_causal=False)  # Bidirectional global context',
    '        probs, preds = logits.softmax(dim=-1).max(dim=-1)',
    '        # Unmask high-confidence tokens across the sequence in parallel',
    '        keep = probs >= torch.quantile(probs.float(), 1 - (step + 1) / steps)',
    '        tokens = torch.where(keep, preds, model.mask_id)',
    '    return tokens'
  ];

  function highlightPyCodePart(raw) {
    return esc(raw)
      .replace(/(@torch\.inference_mode)/g, '<span class="dc-dec">$1</span>')
      .replace(/\b(def|for|in|if|break|return|False|True|None)\b/g, '<span class="dc-kw">$1</span>')
      .replace(/\b(diffusion_text_generate|full|range|softmax|max|quantile|float|where)\b/g, '<span class="dc-fn">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="dc-num">$1</span>');
  }

  function highlightPy(raw) {
    const hashIdx = raw.indexOf('#');
    if (hashIdx === -1) return highlightPyCodePart(raw);
    return highlightPyCodePart(raw.slice(0, hashIdx)) + `<span class="dc-cm">${esc(raw.slice(hashIdx))}</span>`;
  }

  /* ---------- 3. 智能体真实终端执行流（启动日志 + 多阶段并行扩散去噪 vs. 逐字串行流式） ---------- */
  const NOISE_GLYPHS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ0123456789!@#$%^&*_+=~?';
  const AGENT_DIFF_ZH = [
    { ts: true, kind: 'info', boot: true, text: '正在启动 WebDesignAgent v3.2.1' },
    { ts: true, kind: 'info', boot: true, text: '已载入配置：studio_design_config.yaml' },
    { ts: true, kind: 'info', boot: true, text: '当前推理引擎：westlake-diffusion' },
    { kind: 'blank', boot: true },
    { kind: 'div', boot: true, text: '========== 任务初始化 ==========' },
    { ts: true, kind: 'info', text: '正在并行规划创意工作室 4 页信息架构与设计令牌...' },
    { ts: true, kind: 'ok', text: '已生成站点拓扑：index.html / works.html / about.html / contact.html' },
    { ts: true, kind: 'ok', text: '输出目录就绪：./dist/studio-web/' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: '并行生成 HTML、Tailwind CSS 与交互模块...' },
    { ts: true, kind: 'ok', text: '4 个响应式页面骨架生成完成（语义化结构 + SEO 元数据）' },
    { kind: 'sub', ok: true, text: '自定义主题配置已写入（色彩、字体层级、栅格间距）' },
    { kind: 'sub', ok: true, text: '核心交互脚本已并行输出：' },
    { kind: 'sub2', text: '- 精选作品轮播控制（自动播放、触控滑动）' },
    { kind: 'sub2', text: '- 作品集分类筛选与高清灯箱预览器' },
    { kind: 'sub2', text: '- 项目合作表单校验与提交状态反馈' },
    { kind: 'sub2', text: '- 响应式导航抽屉与首屏入场动效' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: '生成工程配置与构建验证脚本：' },
    { kind: 'sub', ok: true, text: 'package.json (tailwindcss, postcss, autoprefixer)' },
    { kind: 'sub', ok: true, text: 'postcss.config.js & vite.config.ts' },
    { kind: 'sub', ok: true, text: '生产构建校验通过 (npm run build, 0 warnings)' },
    { kind: 'sub', ok: true, text: 'Lighthouse 性能与无障碍检测通过 (98 / 100)' },
    { kind: 'blank' },
    { kind: 'div', text: '========== 智能体执行完成 ==========' },
    { ts: true, kind: 'info', text: '产物已保存至：./dist/studio-web/' },
    { ts: true, kind: 'info', text: '沙箱资源已释放，可立即预览交付。' }
  ];

  const AGENT_AR_ZH = [
    { ts: true, kind: 'info', boot: true, text: '正在启动 WebDesignAgent v3.2.1' },
    { ts: true, kind: 'info', boot: true, text: '已载入配置：studio_design_config.yaml' },
    { ts: true, kind: 'info', boot: true, text: '当前推理引擎：autoregressive-llm' },
    { kind: 'blank', boot: true },
    { kind: 'div', boot: true, text: '========== 任务初始化 ==========' },
    { ts: true, kind: 'info', text: '正在读取工作室官网需求并规划单步执行序列...' },
    { kind: 'sub', arr: true, text: '步骤 1：梳理页面结构与栅格规范' },
    { kind: 'sub', arr: true, text: '步骤 2：逐页编写 HTML 文档骨架' },
    { ts: true, kind: 'ok', text: '已完成 index.html 品牌首页结构' },
    { ts: true, kind: 'ok', text: '已完成 works.html 与 about.html' },
    { ts: true, kind: 'ok', text: '已完成 contact.html 合作表单区域' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: '正在顺序生成样式系统...' },
    { kind: 'sub', arr: true, text: '编写基础样式与字体层级规范' },
    { kind: 'sub', arr: true, text: '编写移动端优先媒体查询断点' },
    { kind: 'sub', arr: true, text: '提取首屏关键 CSS 内联以减少阻塞' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: '逐个生成 JavaScript 功能模块：' },
    { kind: 'sub', arr: true, text: '作品集分类筛选与排序交互逻辑' },
    { kind: 'sub', arr: true, text: '案例画廊缩放与懒加载监听' },
    { kind: 'sub', arr: true, text: '合作表单字段逐项校验与错误提示' },
    { kind: 'sub', arr: true, text: '移动端菜单折叠切换逻辑' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: '正在补充工程与打包配置文件：' },
    { kind: 'sub', ok: true, text: 'Tailwind CSS 主题配置文件' },
    { kind: 'sub', ok: true, text: 'PostCSS 与 Vite 编译配置' },
    { kind: 'sub', ok: true, text: 'ESLint 与 Prettier 格式规则' },
    { kind: 'sub', ok: true, text: '生产构建打包与资源压缩配置' },
    { kind: 'blank' },
    { kind: 'div', text: '========== 智能体执行完成 ==========' },
    { ts: true, kind: 'info', text: '产物已保存至：./dist/studio-web/' },
    { ts: true, kind: 'info', text: '沙箱资源已释放。' }
  ];

  const AGENT_DIFF_EN = [
    { ts: true, kind: 'info', boot: true, text: 'Starting WebDesignAgent v3.2.1' },
    { ts: true, kind: 'info', boot: true, text: 'Configuration loaded: studio_design_config.yaml' },
    { ts: true, kind: 'info', boot: true, text: 'Selected engine: westlake-diffusion' },
    { kind: 'blank', boot: true },
    { kind: 'div', boot: true, text: '========== TASK INITIALIZATION ==========' },
    { ts: true, kind: 'info', text: 'Planning 4-page creative studio architecture & design tokens in parallel...' },
    { ts: true, kind: 'ok', text: 'Sitemap ready: index.html / works.html / about.html / contact.html' },
    { ts: true, kind: 'ok', text: 'Output directory initialized: ./dist/studio-web/' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: 'Generating HTML, Tailwind CSS, and interactive modules...' },
    { ts: true, kind: 'ok', text: '4 responsive page layouts generated in parallel (semantic HTML + SEO)' },
    { kind: 'sub', ok: true, text: 'Custom theme config written (palette, typography scale, grid tokens)' },
    { kind: 'sub', ok: true, text: 'Interactive JavaScript modules emitted in parallel:' },
    { kind: 'sub2', text: '- Featured work carousel (auto-play & touch swipe)' },
    { kind: 'sub2', text: '- Portfolio category filter & lightbox viewer' },
    { kind: 'sub2', text: '- Inquiry form validation & submit state feedback' },
    { kind: 'sub2', text: '- Responsive navigation drawer & entrance motion' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: 'Project configuration & build verification:' },
    { kind: 'sub', ok: true, text: 'package.json (tailwindcss, postcss, autoprefixer)' },
    { kind: 'sub', ok: true, text: 'postcss.config.js & vite.config.ts' },
    { kind: 'sub', ok: true, text: 'Production build verified (npm run build, 0 warnings)' },
    { kind: 'sub', ok: true, text: 'Lighthouse performance & a11y audit passed (98 / 100)' },
    { kind: 'blank' },
    { kind: 'div', text: '========== TASK COMPLETED ==========' },
    { ts: true, kind: 'info', text: 'Artifacts saved to: ./dist/studio-web/' },
    { ts: true, kind: 'info', text: 'Sandbox released. Ready for preview.' }
  ];

  const AGENT_AR_EN = [
    { ts: true, kind: 'info', boot: true, text: 'Starting WebDesignAgent v3.2.1' },
    { ts: true, kind: 'info', boot: true, text: 'Configuration loaded: studio_design_config.yaml' },
    { ts: true, kind: 'info', boot: true, text: 'Selected engine: autoregressive-llm' },
    { kind: 'blank', boot: true },
    { kind: 'div', boot: true, text: '========== TASK INITIALIZATION ==========' },
    { ts: true, kind: 'info', text: 'Reading creative studio brief and planning sequential steps...' },
    { kind: 'sub', arr: true, text: 'Step 1: Outlining page hierarchy & grid breakpoints' },
    { kind: 'sub', arr: true, text: 'Step 2: Authoring HTML skeletons page by page' },
    { ts: true, kind: 'ok', text: 'Generated index.html landing layout' },
    { ts: true, kind: 'ok', text: 'Generated works.html & about.html' },
    { ts: true, kind: 'ok', text: 'Generated contact.html inquiry form' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: 'Writing stylesheet architecture sequentially...' },
    { kind: 'sub', arr: true, text: 'Base typography scale & design variables' },
    { kind: 'sub', arr: true, text: 'Mobile-first responsive media queries' },
    { kind: 'sub', arr: true, text: 'Critical above-the-fold CSS inlining' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: 'Generating JavaScript modules one by one:' },
    { kind: 'sub', arr: true, text: 'Portfolio category filter & sort interaction' },
    { kind: 'sub', arr: true, text: 'Case-study gallery zoom & lazy loading' },
    { kind: 'sub', arr: true, text: 'Inquiry form field validation handler' },
    { kind: 'sub', arr: true, text: 'Mobile navigation drawer toggle script' },
    { kind: 'blank' },
    { ts: true, kind: 'info', text: 'Writing build & tooling configuration files:' },
    { kind: 'sub', ok: true, text: 'Tailwind CSS custom theme configuration' },
    { kind: 'sub', ok: true, text: 'PostCSS & Vite build pipeline config' },
    { kind: 'sub', ok: true, text: 'ESLint & Prettier formatting rules' },
    { kind: 'sub', ok: true, text: 'Production bundle & asset minification setup' },
    { kind: 'blank' },
    { kind: 'div', text: '========== TASK COMPLETED ==========' },
    { ts: true, kind: 'info', text: 'Artifacts saved to: ./dist/studio-web/' },
    { ts: true, kind: 'info', text: 'Sandbox released.' }
  ];

  /* ---------- 4. 经典唯一解 9×9 数独（30 已知数 + 51 待填格） ---------- */
  const SUDOKU_GIVEN = [
    5,3,0, 0,7,0, 0,0,0,
    6,0,0, 1,9,5, 0,0,0,
    0,9,8, 0,0,0, 0,6,0,
    8,0,0, 0,6,0, 0,0,3,
    4,0,0, 8,0,3, 0,0,1,
    7,0,0, 0,2,0, 0,0,6,
    0,6,0, 0,0,0, 2,8,0,
    0,0,0, 4,1,9, 0,0,5,
    0,0,0, 0,8,0, 0,7,9
  ];
  const SUDOKU_SOL = [
    5,3,4, 6,7,8, 9,1,2,
    6,7,2, 1,9,5, 3,4,8,
    1,9,8, 3,4,2, 5,6,7,
    8,5,9, 7,6,1, 4,2,3,
    4,2,6, 8,5,3, 7,9,1,
    7,1,3, 9,2,4, 8,5,6,
    9,6,1, 5,3,7, 2,8,4,
    2,8,7, 4,1,9, 6,3,5,
    3,4,5, 2,8,6, 1,7,9
  ];
  const OPEN_CELLS = [];
  SUDOKU_GIVEN.forEach((v, idx) => { if (v === 0) OPEN_CELLS.push(idx); });

  function mountCompare(root) {
    if (!root) return;
    root.setAttribute('data-i18n-managed', '1');

    const initQ = new URLSearchParams(window.location.search).get('tab');
    let curTab = TABS.some(t => t.id === initQ) ? initQ : 'word';
    let runId = 0;
    let visible = false;
    let startedOnce = false;
    let rafHandle = 0;
    let onTabHide = null;
    let onTabShow = null;

    function cancelLoops() {
      runId++;
      if (rafHandle) { cancelAnimationFrame(rafHandle); rafHandle = 0; }
      onTabHide = null;
      onTabShow = null;
    }

    function renderShell() {
      const en = isEn();
      const tabObj = TABS.find(t => t.id === curTab) || TABS[0];
      root.innerHTML = `
        <div class="dc-tabs" role="tablist" aria-label="${en ? 'Comparison scenarios' : '对比场景切换'}">
          ${TABS.map(t => `
            <button type="button" class="dc-tab${t.id === curTab ? ' on' : ''}" data-dctab="${t.id}" role="tab" aria-selected="${t.id === curTab}">
              <span class="dc-tab-ico" aria-hidden="true">${t.icon}</span>
              <span>${en ? t.en : t.zh}</span>
            </button>
          `).join('')}
        </div>
        <div class="dc-card">
          <div class="dc-topbar">
            <span class="dc-prompt">${esc(en ? tabObj.promptEn : tabObj.promptZh)}</span>
            <button type="button" class="dc-replay" id="dcReplayBtn">${en ? '↻ Replay' : '↻ 重播对比'}</button>
          </div>
          <div class="dc-stage" id="dcStage"></div>
        </div>
      `;
      root.querySelectorAll('[data-dctab]').forEach(btn => {
        btn.addEventListener('click', () => {
          curTab = btn.dataset.dctab;
          visible = true;
          playCurrent();
        });
      });
      root.querySelector('#dcReplayBtn')?.addEventListener('click', () => {
        visible = true;
        playCurrent();
      });
    }

    /* ==================== TAB 1: WORD（左右分栏：变长词块并行收敛 vs. 逐词串行） ==================== */
    async function runWord(stage, myId) {
      const en = isEn();
      const words = en ? WORD_EN : WORD_ZH;
      const draftPool = en ? DRAFT_EN : DRAFT_ZH;
      const rounds = 6;
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
            </div>
            <div class="dc-tokens" id="dcWToksL">
              ${words.map((_, i) => `<span class="dc-tok noise">${esc(pick(draftPool, i * 3 + 1))}</span>`).join('')}
            </div>
            <div class="dc-progress"><i class="diff" id="dcWBarL" style="width:0%"></i></div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'All token positions predicted and refined in parallel' : '全部位置同时预测，6 轮并行收束整段文本'}</span>
              <div class="dc-metric inline diff"><strong id="dcWStatL">0</strong><span>${en ? 'rounds' : '轮并行'}</span></div>
            </div>
          </div>

          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
            </div>
            <div class="dc-tokens" id="dcWToksR">
              ${words.map(() => `<span class="dc-tok idle">&nbsp;</span>`).join('')}
            </div>
            <div class="dc-progress"><i class="ar" id="dcWBarR" style="width:0%"></i></div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Generates strictly one token after another from left to right' : '必须等待前一个词输出后才能预测下一个词'}</span>
              <div class="dc-metric inline ar"><strong id="dcWStatR">0</strong><span>${en ? 'steps' : '步串行'}</span></div>
            </div>
          </div>
        </div>
      `;

      const elsL = Array.from(stage.querySelectorAll('#dcWToksL .dc-tok'));
      const elsR = Array.from(stage.querySelectorAll('#dcWToksR .dc-tok'));
      const statL = stage.querySelector('#dcWStatL');
      const statR = stage.querySelector('#dcWStatR');
      const barL = stage.querySelector('#dcWBarL');
      const barR = stage.querySelector('#dcWBarR');
      const ok = () => myId === runId;

      // 每个词块对应的收敛轮次（全局分散在 1..6 轮，非从左到右）
      const lockAt = words.map((_, i) => 1 + ((i * 7 + 3) % rounds));

      const leftTask = (async () => {
        for (let round = 1; round <= rounds; round++) {
          if (!ok()) return;
          for (let sub = 0; sub < 2; sub++) {
            if (!ok()) return;
            elsL.forEach((el, i) => {
              if (round > lockAt[i] || (round === lockAt[i] && sub === 1)) {
                el.textContent = words[i];
                el.className = 'dc-tok ' + (round === lockAt[i] ? 'fresh' : 'done');
              } else {
                // 使用变长真实候选词，宽度随去噪动态伸缩
                el.textContent = pick(draftPool, i * 13 + round * 19 + sub * 7);
                el.className = 'dc-tok morph';
              }
            });
            await sleep(110);
          }
          if (!ok()) return;
          statL.textContent = String(round);
          barL.style.width = `${Math.round((round / rounds) * 100)}%`;
          await sleep(65);
        }
        if (!ok()) return;
        elsL.forEach((el, i) => { el.textContent = words[i]; el.className = 'dc-tok done'; });
      })();

      const rightTask = (async () => {
        for (let i = 0; i < words.length; i++) {
          if (!ok()) return;
          elsR[i].textContent = words[i];
          elsR[i].className = 'dc-tok ar-active';
          if (i > 0) elsR[i - 1].className = 'dc-tok ar-done';
          statR.textContent = String(i + 1);
          barR.style.width = `${Math.round(((i + 1) / words.length) * 100)}%`;
          await sleep(170);
        }
        if (!ok()) return;
        if (elsR.length) elsR[elsR.length - 1].className = 'dc-tok ar-done';
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 2: CODE（真实变长 BPE 扩散：行数与行长动态伸缩收敛） ==================== */
    async function runCode(stage, myId) {
      const en = isEn();
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
            </div>
            <pre class="dc-code" id="dcCodeL"></pre>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Line count & token lengths refine in parallel across 14 passes' : '整段行数与词元长度同步演进，14 轮并行收束'}</span>
              <div class="dc-metric inline diff"><strong id="dcCodeNumL">0</strong><span>${en ? 'iterations' : '轮迭代'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
            </div>
            <pre class="dc-code" id="dcCodeR"></pre>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Appends one token after another strictly from line 1 downward' : '从首行逐词串行推进，迭代步数随长度线性增长'}</span>
              <div class="dc-metric inline ar"><strong id="dcCodeNumR">0</strong><span>${en ? 'iterations' : '轮迭代'}</span></div>
            </div>
          </div>
        </div>
      `;

      const elL = stage.querySelector('#dcCodeL');
      const elR = stage.querySelector('#dcCodeR');
      const numL = stage.querySelector('#dcCodeNumL');
      const numR = stage.querySelector('#dcCodeNumR');
      const ok = () => myId === runId;

      // 将 11 行拆分到语义 token（保留缩进与注释区分）
      const tokenized = CODE_LINES.map((ln, li) => {
        const hashIdx = ln.indexOf('#');
        const codePart = hashIdx === -1 ? ln : ln.slice(0, hashIdx);
        const cmPart = hashIdx === -1 ? '' : ln.slice(hashIdx);
        const rawParts = [];
        const codeMatches = codePart.match(/\s+|@?[A-Za-z_]\w*|\d+|[^\sA-Za-z0-9_]/g) || [];
        codeMatches.forEach(p => rawParts.push({ text: p, ws: /^\s+$/.test(p), isCm: false }));
        if (cmPart) {
          const cmMatches = cmPart.match(/\s+|#|\[MASK\]|[A-Za-z0-9_-]+|[^\sA-Za-z0-9_#-]/g) || [];
          cmMatches.forEach(p => rawParts.push({ text: p, ws: /^\s+$/.test(p), isCm: true }));
        }
        return rawParts.map((tk, pi) => ({
          ...tk,
          lockStep: 1 + ((li * 5 + pi * 11 + (tk.isCm ? 3 : 0)) % 14)
        }));
      });

      // 每一轮总行数动态呼吸：从 8 行起草 → 扩展到 13 行 → 剪枝收缩到精准 11 行
      const linePlan = [8, 12, 13, 12, 13, 12, 11, 11, 11, 11, 11, 11, 11, 11];

      const leftTask = (async () => {
        for (let step = 1; step <= 14; step++) {
          if (!ok()) return;
          const targetCount = linePlan[step - 1];
          const htmlRows = [];

          for (let li = 0; li < targetCount; li++) {
            if (li < tokenized.length) {
              const line = tokenized[li];
              let out = '';
              let visCols = 0;
              const shrinkTail = step <= 5 && ((li + step) % 3 === 0);
              const maxTok = shrinkTail ? Math.max(4, Math.floor(line.length * (0.58 + step * 0.07))) : line.length;

              for (let pi = 0; pi < maxTok; pi++) {
                const tk = line[pi];
                if (tk.ws) {
                  out += tk.text;
                  visCols += tk.text.length;
                } else if (step > tk.lockStep) {
                  out += tk.isCm ? `<span class="dc-cm">${esc(tk.text)}</span>` : highlightPyCodePart(tk.text);
                  visCols += tk.text.length;
                } else if (step === tk.lockStep) {
                  out += `<span class="dc-fresh-tok">${esc(tk.text)}</span>`;
                  visCols += tk.text.length;
                } else {
                  const h = li * 41 + pi * 19 + step * 29;
                  const draft = pick(tk.isCm ? DRAFT_COMMENT_WORDS : DRAFT_CODE_TOKS, h);
                  // 控制草稿总列宽在 76 字符内，既能呈现真实行长伸缩又绝不触发横向滚动条闪烁
                  const capped = visCols + draft.length > 74 ? draft.slice(0, Math.max(1, 74 - visCols)) : draft;
                  if (capped) {
                    out += `<span class="dc-noise-tok">${esc(capped)}</span>`;
                    visCols += capped.length;
                  }
                }
              }

              if (step <= 6 && !shrinkTail && visCols < 64 && ((li * 3 + step) % 4 === 1)) {
                const extra = pick(DRAFT_CODE_TOKS, li * 17 + step * 13);
                if (visCols + extra.length + 1 <= 75) {
                  out += ` <span class="dc-noise-tok">${esc(extra)}</span>`;
                }
              }

              htmlRows.push(`<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${out}</span></div>`);
            } else {
              const draftLn = DRAFT_EXTRA_LINES[(li - tokenized.length + step) % DRAFT_EXTRA_LINES.length];
              htmlRows.push(`<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span class="dc-noise-tok">${esc(draftLn)}</span></div>`);
            }
          }

          elL.innerHTML = htmlRows.join('');
          numL.textContent = String(step);
          await sleep(115);
        }
        if (!ok()) return;
        elL.innerHTML = CODE_LINES.map((ln, li) => `<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${highlightPy(ln)}</span></div>`).join('');
      })();

      // 右侧自回归：按真实词元（前导空白归入下一词元，与 BPE 行为一致）逐 token 串行推进
      const arSteps = [];
      CODE_LINES.forEach((ln, li) => {
        const toks = ln.match(/\s+|@?[A-Za-z_]\w*|\d+|[^\sA-Za-z0-9_]/g) || [ln];
        let pendingWs = '';
        toks.forEach(t => {
          if (/^\s+$/.test(t)) {
            pendingWs += t;
          } else {
            arSteps.push({ li, text: pendingWs + t });
            pendingWs = '';
          }
        });
        if (pendingWs) arSteps.push({ li, text: pendingWs });
      });
      const totalIters = arSteps.length;
      const stepMs = Math.max(24, Math.round(5260 / Math.max(1, totalIters)));

      const rightTask = (async () => {
        const built = [];
        for (let it = 1; it <= totalIters; it++) {
          if (!ok()) return;
          const p = arSteps[it - 1];
          built[p.li] = (built[p.li] || '') + p.text;
          const lastLi = Math.max(0, built.length - 1);
          elR.innerHTML = built.map((txt, li) => {
            const isCur = li === lastLi && it < totalIters;
            return `<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${highlightPy(txt || '')}${isCur ? '<span class="dc-caret"></span>' : ''}</span></div>`;
          }).join('');
          numR.textContent = String(it);
          await sleep(stepMs);
        }
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 3: AGENTS（与其余 Tab 统一 UI 结构 + 真实块级离散扩散终端） ==================== */
    async function runAgents(stage, myId) {
      const en = isEn();
      const diffLines = en ? AGENT_DIFF_EN : AGENT_DIFF_ZH;
      const arLines = en ? AGENT_AR_EN : AGENT_AR_ZH;

      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
            </div>
            <div class="dc-term-wrap">
              <div class="dc-term" id="dcTermL"></div>
            </div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note" id="dcAgNoteL">${en ? 'Multi-line tool calls & files denoised in parallel blocks' : '多行工具调用与文件配置整块并行扩散生成'}</span>
              <div class="dc-metric inline diff"><strong id="dcAgTimeL">0.0s</strong><span id="dcAgUnitL">${en ? 'elapsed' : '总耗时'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
            </div>
            <div class="dc-term-wrap">
              <div class="dc-term" id="dcTermR"></div>
            </div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Streams every log & file sequentially one step at a time' : '逐行逐字串行等待输出，链路耗时线性累积'}</span>
              <div class="dc-metric inline ar"><strong id="dcAgTimeR">0.0s</strong><span>${en ? 'elapsed' : '总耗时'}</span></div>
            </div>
          </div>
        </div>
      `;

      const termL = stage.querySelector('#dcTermL');
      const termR = stage.querySelector('#dcTermR');
      const timeL = stage.querySelector('#dcAgTimeL');
      const timeR = stage.querySelector('#dcAgTimeR');
      const unitL = stage.querySelector('#dcAgUnitL');
      const ok = () => myId === runId;

      const fmtSec = sec => sec.toFixed(1) + 's';
      const fmtLogTs = sec => {
        const s = Math.max(0, sec);
        const mins = Math.floor(s / 60);
        const rem = (s - mins * 60).toFixed(1).padStart(4, '0');
        return `${String(mins).padStart(2, '0')}:${rem}`;
      };

      // 双栏共用可见态同步时钟：切后台或离屏时暂停累计与 rAF，避免后台计时漂移
      let activeMs = 0;
      let lastClockTs = performance.now();
      let clockPaused = document.hidden;
      let leftDoneAt = null;
      let rightDoneAt = null;
      const resumeWaiters = new Set();

      function getElapsedSec() {
        if (!clockPaused) {
          const now = performance.now();
          activeMs += Math.min(120, Math.max(0, now - lastClockTs));
          lastClockTs = now;
        }
        return activeMs / 1000;
      }

      function waitActive(ms) {
        return new Promise(resolve => {
          let remaining = ms;
          let startedAt = 0;
          let tid = 0;
          const finish = () => {
            resumeWaiters.delete(onResume);
            if (tid) { clearTimeout(tid); tid = 0; }
            resolve();
          };
          const arm = () => {
            if (!ok()) return finish();
            if (clockPaused) {
              resumeWaiters.add(onResume);
              return;
            }
            startedAt = performance.now();
            tid = setTimeout(() => {
              tid = 0;
              if (!ok()) return finish();
              if (clockPaused) {
                remaining = Math.max(0, remaining - Math.min(remaining, performance.now() - startedAt));
                resumeWaiters.add(onResume);
                return;
              }
              finish();
            }, Math.max(0, remaining));
          };
          const onResume = () => {
            resumeWaiters.delete(onResume);
            arm();
          };
          arm();
        });
      }

      function updateSpeedup() {
        if (leftDoneAt === null || rightDoneAt === null || !unitL) return;
        const dispL = Number(leftDoneAt.toFixed(1));
        const dispR = Number(rightDoneAt.toFixed(1));
        const ratio = (dispR / Math.max(0.1, dispL)).toFixed(1);
        unitL.textContent = en ? `total · ${ratio}× faster` : `总耗时（快 ${ratio} 倍）`;
      }
      function tickClock() {
        if (!ok() || clockPaused) { rafHandle = 0; return; }
        const sec = getElapsedSec();
        if (leftDoneAt === null) timeL.textContent = fmtSec(sec);
        if (rightDoneAt === null) timeR.textContent = fmtSec(sec);
        if (leftDoneAt === null || rightDoneAt === null) {
          rafHandle = requestAnimationFrame(tickClock);
        } else {
          rafHandle = 0;
        }
      }
      onTabHide = () => {
        if (!ok()) return;
        getElapsedSec();
        clockPaused = true;
        if (rafHandle) { cancelAnimationFrame(rafHandle); rafHandle = 0; }
      };
      onTabShow = () => {
        if (!ok()) return;
        if (!clockPaused) return;
        clockPaused = false;
        lastClockTs = performance.now();
        Array.from(resumeWaiters).forEach(fn => fn());
        if ((leftDoneAt === null || rightDoneAt === null) && !rafHandle) {
          rafHandle = requestAnimationFrame(tickClock);
        }
      };
      if (!clockPaused) rafHandle = requestAnimationFrame(tickClock);

      function buildRowShell(item, isDiff) {
        const el = document.createElement('div');
        if (item.kind === 'blank') {
          el.className = 'dc-tline blank';
          return { el, tsHtml: '', prefix: '' };
        }
        const cls = item.kind === 'div'
          ? (isDiff ? 'div' : 'div-ar')
          : (item.kind === 'sub2' ? 'sub2' : (item.kind === 'sub' ? 'sub' : (item.kind === 'ok' ? (isDiff ? 'ok' : 'ok-ar') : '')));
        el.className = 'dc-tline ' + cls;
        const tsHtml = item.ts ? `<span class="dc-ts">[${fmtLogTs(getElapsedSec())}]</span>` : '';
        const prefix = item.kind === 'div' ? '' : ((item.kind === 'ok' || item.ok)
          ? `<span class="${isDiff ? 'dc-chk' : 'dc-chk-ar'}">✓</span>`
          : (item.arr ? '<span class="dc-arr">→</span>' : ''));
        return { el, tsHtml, prefix };
      }

      // 将单行文案按词/片段拆分并按给定去噪步渲染：纯噪声乱码 -> 并行钴蓝亮起 -> 清晰定稿
      function renderDiffusedBody(text, step, totalSteps, rowSeed) {
        if (step >= totalSteps) return esc(text);
        const tokens = text.match(/\s+|[A-Za-z0-9_./:-]+|[\u4e00-\u9fff]{1,2}|[^\s]/g) || [text];
        const activeCount = step <= 2
          ? Math.max(2, Math.round(tokens.length * (0.78 + step * 0.14)))
          : tokens.length;
        const lim = Math.min(tokens.length, activeCount);
        let html = '';
        for (let ti = 0; ti < lim; ti++) {
          const tok = tokens[ti];
          if (/^\s+$/.test(tok)) { html += tok; continue; }
          const lockStep = 2 + ((rowSeed * 7 + ti * 13) % (totalSteps - 2));
          if (step > lockStep) {
            html += esc(tok);
          } else if (step === lockStep) {
            html += `<span class="dc-tcommit">${esc(tok)}</span>`;
          } else {
            const isCjk = /[\u4e00-\u9fff]/.test(tok);
            const rawLen = isCjk ? tok.length * 2 : tok.length;
            const vary = ((rowSeed + ti + step) % 3) - 1;
            const nLen = Math.max(1, Math.min(10, rawLen + vary));
            let scr = '';
            for (let k = 0; k < nLen; k++) {
              scr += pick(NOISE_GLYPHS, rowSeed * 37 + ti * 19 + step * 29 + k * 11);
            }
            html += `<span class="dc-tnoise">${esc(scr)}</span>`;
          }
        }
        return html;
      }

      // 左侧扩散智能体：先快速打印系统启动行，随后每个任务阶段整块同时进入离散噪声 -> 并行去噪收束！
      const leftTask = (async () => {
        const blocks = [];
        let cur = [];
        let curBoot = !!diffLines[0]?.boot;
        for (const item of diffLines) {
          const isB = !!item.boot;
          if (isB !== curBoot) {
            if (cur.length) blocks.push({ boot: curBoot, items: cur });
            cur = [item];
            curBoot = isB;
          } else if (!isB && item.kind === 'blank') {
            if (cur.length) blocks.push({ boot: false, items: cur });
            blocks.push({ boot: true, items: [item] });
            cur = [];
          } else {
            cur.push(item);
          }
        }
        if (cur.length) blocks.push({ boot: curBoot, items: cur });

        let globalRow = 0;
        for (const blk of blocks) {
          if (!ok()) return;
          if (blk.boot) {
            for (const item of blk.items) {
              if (!ok()) return;
              const { el, tsHtml, prefix } = buildRowShell(item, true);
              if (item.kind !== 'blank') el.innerHTML = `${tsHtml}${prefix}${esc(item.text || '')}`;
              termL.appendChild(el);
              termL.scrollTop = termL.scrollHeight;
              globalRow++;
              if (item.kind !== 'blank') await waitActive(85);
            }
          } else {
            const mounted = blk.items.map((item, bi) => {
              const shell = buildRowShell(item, true);
              termL.appendChild(shell.el);
              return { item, shell, seed: globalRow + bi + 1 };
            });
            globalRow += blk.items.length;

            const DENOISE_STEPS = 8;
            for (let s = 1; s <= DENOISE_STEPS; s++) {
              if (!ok()) return;
              mounted.forEach(({ item, shell, seed }) => {
                if (item.kind === 'blank') return;
                const bodyHtml = renderDiffusedBody(item.text || '', s, DENOISE_STEPS, seed);
                const preHtml = s <= 2 ? `<span class="dc-tnoise">${shell.prefix ? '· ' : ''}</span>` : shell.prefix;
                shell.el.innerHTML = `${shell.tsHtml}${preHtml}${bodyHtml}`;
              });
              termL.scrollTop = termL.scrollHeight;
              await waitActive(s === 1 ? 95 : 68);
            }
            await waitActive(75);
          }
        }
        if (!ok()) return;
        leftDoneAt = getElapsedSec();
        timeL.textContent = fmtSec(leftDoneAt);
        if (unitL) unitL.textContent = en ? 'done · waiting AR' : '已完成 · 等待自回归';
        updateSpeedup();
      })();

      // 右侧自回归智能体：同等启动后，按时间归一化步调逐行逐字串行流式输出（中英文耗时一致）
      const rightTask = (async () => {
        for (let i = 0; i < arLines.length; i++) {
          if (!ok()) return;
          const item = arLines[i];
          if (item.kind === 'blank') {
            termR.insertAdjacentHTML('beforeend', '<div class="dc-tline blank"></div>');
            await waitActive(70);
            continue;
          }
          const { el, tsHtml, prefix } = buildRowShell(item, false);
          termR.appendChild(el);
          if (item.boot) {
            el.innerHTML = `${tsHtml}${prefix}${esc(item.text || '')}`;
            termR.scrollTop = termR.scrollHeight;
            await waitActive(85);
            continue;
          }
          const full = item.text || '';
          const steps = 6;
          const stepDelay = item.kind === 'div' ? 38 : 48;
          for (let s = 1; s <= steps; s++) {
            if (!ok()) return;
            const cut = Math.round((s / steps) * full.length);
            el.innerHTML = `${tsHtml}${prefix}${esc(full.slice(0, cut))}${s < steps ? '<span class="dc-caret"></span>' : ''}`;
            termR.scrollTop = termR.scrollHeight;
            if (s < steps) await waitActive(stepDelay);
          }
          await waitActive(item.ts ? 115 : 55);
        }
        if (!ok()) return;
        rightDoneAt = getElapsedSec();
        timeR.textContent = fmtSec(rightDoneAt);
        updateSpeedup();
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 4: 9×9 SUDOKU（全局并行修正 vs. 逐格回溯） ==================== */
    async function runSudoku(stage, myId) {
      const en = isEn();
      const buildGridHtml = (id) => {
        let cells = '';
        for (let i = 0; i < 81; i++) {
          const r = Math.floor(i / 9), c = i % 9;
          const fixed = SUDOKU_GIVEN[i] !== 0;
          const cls = ['dc-sc', fixed ? 'fixed' : 'open'];
          if (c === 2 || c === 5) cls.push('br');
          if (r === 2 || r === 5) cls.push('bb');
          cells += `<span class="${cls.join(' ')}" data-si="${i}">${fixed ? SUDOKU_GIVEN[i] : ''}</span>`;
        }
        return `<div class="dc-sgrid" id="${id}">${cells}</div>`;
      };

      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
            </div>
            <div class="dc-sgrid-wrap">${buildGridHtml('dcSdkL')}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note" id="dcSdkNoteL">${en ? 'Updating all open cells in parallel…' : '全盘空格同步预测与冲突消解…'}</span>
              <div class="dc-metric inline diff"><strong id="dcSdkNumL">0</strong><span>${en ? 'rounds' : '轮收敛'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
            </div>
            <div class="dc-sgrid-wrap">${buildGridHtml('dcSdkR')}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note" id="dcSdkNoteR">${en ? 'Scanning top-left to bottom-right…' : '按行列顺序逐格尝试…'}</span>
              <div class="dc-metric inline ar"><strong id="dcSdkNumR">0</strong><span>${en ? 'steps' : '步推演'}</span></div>
            </div>
          </div>
        </div>
      `;

      const cellsL = Array.from(stage.querySelectorAll('#dcSdkL .dc-sc'));
      const cellsR = Array.from(stage.querySelectorAll('#dcSdkR .dc-sc'));
      const numL = stage.querySelector('#dcSdkNumL');
      const numR = stage.querySelector('#dcSdkNumR');
      const noteL = stage.querySelector('#dcSdkNoteL');
      const noteR = stage.querySelector('#dcSdkNoteR');
      const ok = () => myId === runId;

      // 每个空格在扩散轮次 1..6 中锁定；前几轮故意出现少量冲突数字再全局原地修正
      const lockRound = OPEN_CELLS.map((idx, k) => 2 + ((idx * 7 + k * 3) % 5)); // 2..6

      const leftTask = (async () => {
        for (let round = 1; round <= 6; round++) {
          if (!ok()) return;
          OPEN_CELLS.forEach((cellIdx, k) => {
            const el = cellsL[cellIdx];
            const lr = lockRound[k];
            const baseCls = el.className.replace(/\b(draft|conflict|fresh|solved)\b/g, '').trim();
            if (round >= lr) {
              el.textContent = String(SUDOKU_SOL[cellIdx]);
              el.className = baseCls + (round === lr ? ' fresh' : ' solved');
            } else if (round === lr - 1 && k % 4 === 0) {
              // 冲突候选，下一轮原地修正
              const wrong = (SUDOKU_SOL[cellIdx] % 9) + 1;
              el.textContent = String(wrong);
              el.className = baseCls + ' conflict';
            } else {
              const cand = ((SUDOKU_SOL[cellIdx] + round * 3 + k) % 9) + 1;
              el.textContent = String(cand);
              el.className = baseCls + ' draft';
            }
          });
          numL.textContent = String(round);
          if (round < 4) noteL.textContent = en ? `Round ${round}/6: parallel draft & conflict detection` : `第 ${round}/6 轮：全盘并行填数并检测冲突`;
          else if (round < 6) noteL.textContent = en ? `Round ${round}/6: resolving global conflicts in place` : `第 ${round}/6 轮：原地修正冲突格`;
          else noteL.textContent = en ? 'All 9 rows, columns & 3×3 boxes verified' : '全部行列与 3×3 宫校验无冲突';
          await sleep(270);
        }
        if (!ok()) return;
        OPEN_CELLS.forEach(cellIdx => {
          const el = cellsL[cellIdx];
          el.textContent = String(SUDOKU_SOL[cellIdx]);
          el.className = el.className.replace(/\b(draft|conflict|fresh|solved)\b/g, '').trim() + ' solved';
        });
      })();

      // 右侧自回归：逐格填数，中途演示 2 次冲突回溯
      const rightTask = (async () => {
        let steps = 0;
        const backtrackPoints = new Set([14, 31]);
        for (let k = 0; k < OPEN_CELLS.length; k++) {
          if (!ok()) return;
          const cellIdx = OPEN_CELLS[k];
          const el = cellsR[cellIdx];
          const baseCls = el.className.replace(/\b(ar-cur|ar-done|conflict)\b/g, '').trim();

          if (backtrackPoints.has(k)) {
            // 演示死胡同冲突 + 回溯 2 格
            el.textContent = String((SUDOKU_SOL[cellIdx] % 9) + 1);
            el.className = baseCls + ' conflict';
            noteR.textContent = en ? 'Dead-end conflict detected, backtracking…' : '局部冲突无法继续，触发回溯重试…';
            await sleep(240);
            if (!ok()) return;
            el.textContent = '';
            el.className = baseCls;
            await sleep(110);
          }

          steps++;
          el.textContent = String(SUDOKU_SOL[cellIdx]);
          el.className = baseCls + ' ar-cur';
          if (k > 0) {
            const prev = cellsR[OPEN_CELLS[k - 1]];
            prev.className = prev.className.replace(/\b(ar-cur|ar-done|conflict)\b/g, '').trim() + ' ar-done';
          }
          numR.textContent = String(steps);
          noteR.textContent = steps < OPEN_CELLS.length
            ? (en ? `Filling cell ${steps}/${OPEN_CELLS.length} sequentially…` : `正在逐格推演第 ${steps}/${OPEN_CELLS.length} 格…`)
            : (en ? 'Completed after sequential backtracking' : '完成 51 格逐一推演');
          await sleep(82);
        }
        if (!ok()) return;
        const last = cellsR[OPEN_CELLS[OPEN_CELLS.length - 1]];
        last.className = last.className.replace(/\bar-cur\b/g, '').trim() + ' ar-done';
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 5: EMBODIED（双栏 1:1 Figma 原版 3D 6-DOF CAD 机械臂对比） ==================== */
    function mountCadArmInstance(hostEl, prefix, isDiff, en) {
      if (!hostEl || !window.XC_DEMO_SVGS || !window.XC_DEMO_SVGS.embodied) return null;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const lerp = (a, b, k) => a + (b - a) * k;
      const quint = x => { x = clamp(x, 0, 1); return x * x * x * (10 + x * (-15 + 6 * x)); };

      // 独立命名空间重写 SVG 内所有 id 与 url(#id)，保证左右两台 3D 机械臂零 ID 冲突
      let raw = window.XC_DEMO_SVGS.embodied
        .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}${id}"`)
        .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}${id})`);
      if (!isDiff) {
        // 右侧传统自回归整体切换为冷静灰蓝金属系，突出左侧 Westlake 钴蓝主视觉
        raw = raw
          .replace(/#0048FF/gi, '#64748B')
          .replace(/#49A9F7/gi, '#94A3B8')
          .replace(/#93C5FD/gi, '#CBD5E1')
          .replace(/#D6EBFF/gi, '#E2E8F0')
          .replace(/#EFF6FF/gi, '#F1F5F9')
          .replace(/#EFF7FF/gi, '#F1F5F9');
      }
      hostEl.innerHTML = raw;

      const svg = hostEl.querySelector('svg');
      if (!svg) return null;
      if (en) {
        svg.querySelectorAll('tspan').forEach(ts => {
          const txt = (ts.textContent || '').trim();
          if (txt === '起始位') ts.textContent = 'Start';
          else if (txt === '目标托盘') ts.textContent = 'Target Tray';
        });
      }
      const qid = id => svg.querySelector('#' + prefix + id);
      const ns = 'http://www.w3.org/2000/svg';
      const elNS = (tag, attrs = {}) => {
        const el = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        return el;
      };

      const cad = qid('cad-bezier-6dof-arm-coaxial');
      if (!cad) return null;
      const defs = svg.querySelector('defs') || svg.insertBefore(elNS('defs'), svg.firstChild);
      const accent = isDiff ? '#0048FF' : '#64748B';

      const dynGrads = document.createElementNS(ns, 'g');
      dynGrads.innerHTML = `
        <linearGradient id="${prefix}CadSide" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F8FAFC"/><stop offset="55%" stop-color="#E6ECF3"/><stop offset="100%" stop-color="#CFD8E3"/>
        </linearGradient>
        <linearGradient id="${prefix}CadFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFFFF"/><stop offset="78%" stop-color="#F6F9FC"/><stop offset="100%" stop-color="#EAEFF5"/>
        </linearGradient>
        <linearGradient id="${prefix}CadDrum" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F8FAFC"/><stop offset="52%" stop-color="#E2E8F0"/><stop offset="100%" stop-color="#CBD5E1"/>
        </linearGradient>`;
      while (dynGrads.firstChild) defs.appendChild(dynGrads.firstChild);

      const startGhost = qid('Group_2');
      const shadowGrp = qid('Vector_37');
      ['Vector_38', 'Vector_39', 'Vector_40', 'Group_17', 'Group_18', 'Group_19', 'Group_20', 'Group_21'].forEach(id => qid(id)?.remove());

      const leaderDot = qid('Vector_127');
      const leaderLine = qid('Vector_128');
      const callout = qid('callout-active');
      const calloutTspan = callout?.querySelector('tspan');
      const calloutRects = callout ? Array.from(callout.querySelectorAll('rect')) : [];
      const pillW = en ? 96 : (isDiff ? 82 : 90);
      calloutRects.forEach(r => r.setAttribute('width', String(pillW)));
      const wpDots = [qid('Vector_32'), qid('Vector_34'), qid('Vector_36')];

      // 右侧自回归：隐藏整段平滑预规划虚线弧，改为「逐帧逐步生成的折线轨迹 + 仅 1 步短程前瞻」
      let arTrailPast = null, arTrailNext = null, arKnotsGrp = null;
      const origArc = qid('Vector_30');
      if (!isDiff && origArc) {
        origArc.setAttribute('opacity', '0');
        wpDots.forEach(d => d && d.setAttribute('opacity', '0'));
        const arTrajGrp = elNS('g', { 'pointer-events': 'none' });
        arTrailPast = elNS('path', { fill: 'none', stroke: '#64748B', 'stroke-width': '1.05', 'stroke-dasharray': '2.4 1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        arTrailNext = elNS('path', { fill: 'none', stroke: '#94A3B8', 'stroke-width': '0.9', 'stroke-dasharray': '1.4 2.2', 'stroke-linecap': 'round', opacity: '0.85' });
        arKnotsGrp = elNS('g');
        arTrajGrp.append(arTrailPast, arTrailNext, arKnotsGrp);
        cad.insertBefore(arTrajGrp, origArc);
      }

      const dropLinesGrp = elNS('g', { 'pointer-events': 'none' });
      const armBackGrp = elNS('g');
      const jawLeftGrp = elNS('g');
      const cupUnitGrp = elNS('g');
      const jawRightGrp = elNS('g');
      const wristHeadGrp = elNS('g');
      const armFrontGrp = elNS('g');

      const insertRef = qid('Group_4') || leaderDot;
      [dropLinesGrp, armBackGrp, jawLeftGrp, cupUnitGrp, jawRightGrp, wristHeadGrp, armFrontGrp].forEach(g => cad.insertBefore(g, insertRef));

      ['Group_4', 'Group_5', 'Group_6'].forEach(id => { const el = qid(id); if (el) jawLeftGrp.appendChild(el); });
      ['Group_7', 'Group_8'].forEach(id => { const el = qid(id); if (el) cupUnitGrp.appendChild(el); });
      ['Group_9', 'Group_10', 'Group_11', 'Vector_63', 'Vector_64'].forEach(id => { const el = qid(id); if (el) jawRightGrp.appendChild(el); });
      ['Group_12', 'Group_13', 'Vector_74', 'Group_14', 'Vector_78', 'Group_15', 'Vector_89', 'Group_16', 'Vector_91'].forEach(id => { const el = qid(id); if (el) wristHeadGrp.appendChild(el); });

      const dLineL = elNS('line', { stroke: '#94A3B8', 'stroke-width': '0.38', 'stroke-dasharray': '1.6 1.5' });
      const dLineC = elNS('line', { stroke: accent, 'stroke-width': '0.42', 'stroke-dasharray': '1.7 1.5', opacity: '0.52' });
      const dLineR = elNS('line', { stroke: '#94A3B8', 'stroke-width': '0.38', 'stroke-dasharray': '1.6 1.5' });
      dropLinesGrp.append(dLineL, dLineC, dLineR);

      if (isDiff && shadowGrp) {
        const fx = elNS('g', { 'pointer-events': 'none' });
        fx.innerHTML = `<ellipse cx="229.2" cy="181.2" rx="10" ry="5.8" fill="none" stroke="${accent}" stroke-width="0.9" class="emb-pulse-ring"/>`;
        cad.insertBefore(fx, shadowGrp);
      }

      // 原版 3D ISO 30° 投影与固定基座 6-DOF 逆运动学
      const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
      const OX = 135.35, OY = 147.08;
      const proj = p => [OX + (p[0] - p[1]) * C30, OY + (p[0] + p[1]) * S30 - p[2]];
      const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
      const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const norm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
      const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

      const BASE = [-130, -90, 155], L1 = 125, L2 = 150, WRIST_DZ = 59.17;
      const REF_CUP_X = 161.63, REF_CUP_Y = 123.46, REF_SHAD_X = 161.63, REF_SHAD_Y = 157.92;
      const TX = 92.88, TY = -15.48, TRAY_Z = 4.73;

      function solveIK3D(W) {
        const dx = W[0] - BASE[0], dy = W[1] - BASE[1], dz = W[2] - BASE[2];
        const yaw = Math.atan2(dy, dx);
        const r = Math.hypot(dx, dy);
        const d = clamp(Math.hypot(r, dz), Math.abs(L1 - L2) + 2, L1 + L2 - 1);
        const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
        const phi = Math.atan2(dz, r);
        const th1 = phi - Math.acos(cosA);
        const er = L1 * Math.cos(th1), ez = L1 * Math.sin(th1);
        const cyw = Math.cos(yaw), syw = Math.sin(yaw);
        const E = [BASE[0] + er * cyw, BASE[1] + er * syw, BASE[2] + ez];
        const th12 = Math.atan2(dz - ez, r - er);
        return { E, W, th1, th12, ax: [-syw, cyw, 0], e1: [cyw, syw, 0], e2: [0, 0, 1] };
      }

      const polyStr = pts => 'M' + pts.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L') + 'Z';
      function extrudedSidePath(ptsB, ptsF) {
        const n = ptsF.length, ex = ptsF[0][0] - ptsB[0][0], ey = ptsF[0][1] - ptsB[0][1], px = -ey, py = ex;
        let iMin = 0, iMax = 0, vMin = Infinity, vMax = -Infinity;
        for (let i = 0; i < n; i++) {
          const v = ptsF[i][0] * px + ptsF[i][1] * py;
          if (v < vMin) { vMin = v; iMin = i; }
          if (v > vMax) { vMax = v; iMax = i; }
        }
        const walk = (from, to) => { const arr = []; for (let i = from; ; i = (i + 1) % n) { arr.push(i); if (i === to) break; } return arr; };
        const arcA = walk(iMin, iMax), arcB = walk(iMax, iMin);
        const mA = arcA[arcA.length >> 1], mB = arcB[arcB.length >> 1];
        const backArc = (ptsF[mA][0] * ex + ptsF[mA][1] * ey) < (ptsF[mB][0] * ex + ptsF[mB][1] * ey) ? arcA : arcB;
        const out = [];
        for (let k = 0; k < backArc.length; k++) out.push(ptsB[backArc[k]]);
        for (let k = backArc.length - 1; k >= 0; k--) out.push(ptsF[backArc[k]]);
        return polyStr(out);
      }

      // 预建可复用 SVG 图元节点，彻底消除 60fps 帧循环中的 innerHTML 销毁/重建
      function createLinkNodes(parent) {
        const side = elNS('path', { fill: `url(#${prefix}CadSide)`, stroke: '#334155', 'stroke-width': '0.4', 'stroke-linejoin': 'round' });
        const face = elNS('path', { fill: `url(#${prefix}CadFace)`, stroke: '#334155', 'stroke-width': '0.4', 'stroke-linejoin': 'round' });
        const inner = elNS('path', { fill: 'none', stroke: '#94A3B8', 'stroke-width': '0.28' });
        parent.append(side, face, inner);
        return {
          update(P0, P1, rad, ax, offBack, offFront) {
            const u = norm3(sub3(P1, P0)), v = norm3(cross3(ax, u)), seg = 11, pts3 = [], ptsIn = [];
            for (let i = 0; i <= seg; i++) {
              const a = -Math.PI * 0.5 + (Math.PI * i) / seg, ca = Math.cos(a), sa = Math.sin(a);
              pts3.push(add3(add3(P1, u, ca * rad), v, sa * rad));
              ptsIn.push(add3(add3(P1, u, ca * rad * 0.72), v, sa * rad * 0.72));
            }
            for (let i = 0; i <= seg; i++) {
              const a = Math.PI * 0.5 + (Math.PI * i) / seg, ca = Math.cos(a), sa = Math.sin(a);
              pts3.push(add3(add3(P0, u, ca * rad), v, sa * rad));
              ptsIn.push(add3(add3(P0, u, ca * rad * 0.72), v, sa * rad * 0.72));
            }
            const ptsB = pts3.map(p => proj(add3(p, ax, offBack)));
            const ptsF = pts3.map(p => proj(add3(p, ax, offFront)));
            const ptsFI = ptsIn.map(p => proj(add3(p, ax, offFront)));
            side.setAttribute('d', extrudedSidePath(ptsB, ptsF));
            face.setAttribute('d', polyStr(ptsF));
            inner.setAttribute('d', polyStr(ptsFI));
          }
        };
      }

      function createServoDrumNodes(parent, R, nBolts, showDetails = true) {
        const side = elNS('path', { fill: `url(#${prefix}CadDrum)`, stroke: '#334155', 'stroke-width': '0.4', 'stroke-linejoin': 'round' });
        const seam = elNS('path', { fill: 'none', stroke: '#94A3B8', 'stroke-width': '0.24', opacity: '0.65' });
        const face = elNS('path', { fill: '#FFFFFF', stroke: '#334155', 'stroke-width': '0.4', 'stroke-linejoin': 'round' });
        parent.append(side, seam, face);
        let r85 = null, r56 = null, r28 = null, tickLine = null, bolts = [];
        if (showDetails) {
          r85 = elNS('path', { fill: 'none', stroke: '#94A3B8', 'stroke-width': '0.28' });
          r56 = elNS('path', { fill: '#F1F5F9', stroke: '#64748B', 'stroke-width': '0.32' });
          r28 = elNS('path', { fill: '#334155', stroke: '#1E293B', 'stroke-width': '0.32' });
          tickLine = elNS('line', { stroke: accent, 'stroke-width': '0.7', 'stroke-linecap': 'round' });
          parent.append(r85, r56, r28, tickLine);
          const boltR = (R * 0.072).toFixed(2);
          for (let k = 0; k < nBolts; k++) {
            const c = elNS('circle', { r: boltR, fill: '#FFFFFF', stroke: '#64748B', 'stroke-width': '0.28' });
            parent.appendChild(c);
            bolts.push(c);
          }
        }
        return {
          update(C, ax, e1, e2, offBack, offFront, rotAngle) {
            const seg = 24;
            const ring = (rad, off) => {
              const arr = [];
              for (let i = 0; i < seg; i++) {
                const a = (Math.PI * 2 * i) / seg;
                arr.push(proj(add3(add3(add3(C, e1, Math.cos(a) * rad), e2, Math.sin(a) * rad), ax, off)));
              }
              return arr;
            };
            const outerB = ring(R, offBack), outerF = ring(R, offFront), midSeam = ring(R, (offBack + offFront) * 0.5);
            side.setAttribute('d', extrudedSidePath(outerB, outerF));
            seam.setAttribute('d', polyStr(midSeam));
            face.setAttribute('d', polyStr(outerF));
            if (!showDetails) return;
            r85.setAttribute('d', polyStr(ring(R * 0.85, offFront)));
            r56.setAttribute('d', polyStr(ring(R * 0.56, offFront)));
            r28.setAttribute('d', polyStr(ring(R * 0.28, offFront)));
            const pTick0 = proj(add3(add3(add3(C, e1, Math.cos(rotAngle) * R * 0.08), e2, Math.sin(rotAngle) * R * 0.08), ax, offFront));
            const pTick1 = proj(add3(add3(add3(C, e1, Math.cos(rotAngle) * R * 0.50), e2, Math.sin(rotAngle) * R * 0.50), ax, offFront));
            tickLine.setAttribute('x1', pTick0[0].toFixed(2));
            tickLine.setAttribute('y1', pTick0[1].toFixed(2));
            tickLine.setAttribute('x2', pTick1[0].toFixed(2));
            tickLine.setAttribute('y2', pTick1[1].toFixed(2));
            const bRad = R * 0.71;
            for (let k = 0; k < nBolts; k++) {
              const a = rotAngle + (Math.PI * 2 * k) / nBolts;
              const bp = proj(add3(add3(add3(C, e1, Math.cos(a) * bRad), e2, Math.sin(a) * bRad), ax, offFront));
              bolts[k].setAttribute('cx', bp[0].toFixed(2));
              bolts[k].setAttribute('cy', bp[1].toFixed(2));
            }
          }
        };
      }

      const link1Nodes = createLinkNodes(armBackGrp);
      const drumENodes = createServoDrumNodes(armBackGrp, 9.6, 8, true);
      const drumWBackNodes = createServoDrumNodes(armBackGrp, 7.0, 6, false);
      const link2Nodes = createLinkNodes(armFrontGrp);
      const drumWFrontNodes = createServoDrumNodes(armFrontGrp, 6.5, 6, true);
      const arKnotNodes = [];
      if (arKnotsGrp) {
        for (let k = 0; k < 6; k++) {
          const dot = elNS('circle', { r: '1.6', fill: '#FFFFFF', stroke: '#64748B', 'stroke-width': '0.75', opacity: '0' });
          arKnotsGrp.appendChild(dot);
          arKnotNodes.push(dot);
        }
      }

      const ARC_KEYS = [[0.00, 0.00], [0.28, 34.46], [0.55, 56.26], [0.78, 42.28], [1.00, 16.00]];
      function sampleArcZ(s) {
        s = clamp(s, 0, 1);
        let i = 0;
        while (i < ARC_KEYS.length - 2 && s > ARC_KEYS[i + 1][0]) i++;
        const p0 = ARC_KEYS[Math.max(0, i - 1)], p1 = ARC_KEYS[i], p2 = ARC_KEYS[i + 1], p3 = ARC_KEYS[Math.min(ARC_KEYS.length - 1, i + 2)];
        const h = p2[0] - p1[0], t = clamp((s - p1[0]) / h, 0, 1);
        const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * h;
        const t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
      }

      function evalPlan(u, jitterZ = 0) {
        u = clamp(u, 0, 8);
        let cup = [0, 0, 0], grip = [0, 0, 23], jaw = 4.6, ghostOp = 0;
        if (u < 1.2) {
          const f = quint(u / 1.2);
          grip = [lerp(12, 0, f), lerp(-2, 0, f), lerp(34, 22, f)];
        } else if (u < 2.0) {
          const f = quint((u - 1.2) / 0.8);
          grip = [0, 0, lerp(22, 0, f)];
        } else if (u < 2.5) {
          const f = quint((u - 2.0) / 0.5);
          grip = [0, 0, 0]; jaw = lerp(4.6, 0, f);
        } else if (u < 3.4) {
          const f = quint((u - 2.5) / 0.9), s = f * 0.28, z = sampleArcZ(s) + jitterZ;
          cup = [TX * s, TY * s, z]; grip = cup; jaw = 0; ghostOp = clamp(f * 1.4, 0, 0.65);
        } else if (u < 6.4) {
          const f = quint((u - 3.4) / 3.0), s = 0.28 + f * 0.72, z = sampleArcZ(s) + jitterZ;
          cup = [TX * s, TY * s, z]; grip = cup; jaw = 0; ghostOp = 0.65;
        } else if (u < 7.1) {
          const f = quint((u - 6.4) / 0.7), z = lerp(16.0, TRAY_Z, f);
          cup = [TX, TY, z]; grip = cup; jaw = 0; ghostOp = 0.65;
        } else if (u < 7.5) {
          const f = quint((u - 7.1) / 0.4);
          cup = [TX, TY, TRAY_Z]; grip = [TX, TY, TRAY_Z]; jaw = lerp(0, 4.6, f); ghostOp = 0.65;
        } else {
          const f = quint((u - 7.5) / 0.5);
          cup = [TX, TY, TRAY_Z]; grip = [TX, TY, lerp(TRAY_Z, 23.0, f)]; jaw = 4.6; ghostOp = 0.65;
        }
        return { cup, grip, jaw, ghostOp };
      }

      return function renderPose(u, labelText, jitterZ = 0) {
        const { cup, grip, jaw, ghostOp } = evalPlan(u, jitterZ);
        const cupScr = proj(cup), gripScr = proj(grip), groundScr = proj([cup[0], cup[1], 0]);
        const ik = solveIK3D([grip[0], grip[1], grip[2] + WRIST_DZ]);

        link1Nodes.update(BASE, ik.E, 7.6, ik.ax, -9.8, -2.6);
        drumENodes.update(ik.E, ik.ax, ik.e1, ik.e2, -2.8, 5.2, ik.th1);
        drumWBackNodes.update(ik.W, ik.ax, ik.e1, ik.e2, -2.5, 5.2, ik.th12);
        link2Nodes.update(ik.E, ik.W, 6.2, ik.ax, 5.2, 11.8);
        drumWFrontNodes.update(ik.W, ik.ax, ik.e1, ik.e2, 11.8, 14.2, ik.th12);

        const wdx = gripScr[0] - REF_CUP_X, wdy = gripScr[1] - REF_CUP_Y;
        const jx = jaw * C30, jy = jaw * S30;
        wristHeadGrp.setAttribute('transform', `translate(${wdx.toFixed(2)},${wdy.toFixed(2)})`);
        jawLeftGrp.setAttribute('transform', `translate(${(wdx - jx).toFixed(2)},${(wdy - jy).toFixed(2)})`);
        jawRightGrp.setAttribute('transform', `translate(${(wdx + jx).toFixed(2)},${(wdy + jy).toFixed(2)})`);

        const cdx = cupScr[0] - REF_CUP_X, cdy = cupScr[1] - REF_CUP_Y;
        cupUnitGrp.setAttribute('transform', `translate(${cdx.toFixed(2)},${cdy.toFixed(2)})`);
        if (startGhost) startGhost.setAttribute('opacity', ghostOp.toFixed(2));

        const liftH = Math.max(0, groundScr[1] - cupScr[1]);
        if (shadowGrp) {
          shadowGrp.setAttribute('transform', `translate(${(groundScr[0] - REF_SHAD_X).toFixed(2)},${(groundScr[1] - REF_SHAD_Y).toFixed(2)})`);
          shadowGrp.setAttribute('opacity', liftH < 1.5 ? '0' : clamp(liftH / 14, 0.2, 1).toFixed(2));
        }
        if (liftH > 2.2) {
          dropLinesGrp.setAttribute('opacity', clamp((liftH - 2) / 10, 0, 1).toFixed(2));
          dLineL.setAttribute('x1', (cupScr[0] - 6.7).toFixed(1)); dLineL.setAttribute('y1', (cupScr[1] - 3.9).toFixed(1));
          dLineL.setAttribute('x2', (groundScr[0] - 6.7).toFixed(1)); dLineL.setAttribute('y2', (groundScr[1] - 3.9).toFixed(1));
          dLineC.setAttribute('x1', cupScr[0].toFixed(1)); dLineC.setAttribute('y1', cupScr[1].toFixed(1));
          dLineC.setAttribute('x2', groundScr[0].toFixed(1)); dLineC.setAttribute('y2', groundScr[1].toFixed(1));
          dLineR.setAttribute('x1', (cupScr[0] + 6.7).toFixed(1)); dLineR.setAttribute('y1', (cupScr[1] + 3.9).toFixed(1));
          dLineR.setAttribute('x2', (groundScr[0] + 6.7).toFixed(1)); dLineR.setAttribute('y2', (groundScr[1] + 3.9).toFixed(1));
        } else {
          dropLinesGrp.setAttribute('opacity', '0');
        }

        const progS = clamp(cup[0] / TX, 0, 1);
        if (isDiff) {
          wpDots.forEach((d, i) => {
            if (d) d.setAttribute('fill', progS >= [0.54, 0.77, 0.98][i] ? accent : 'white');
          });
        } else if (arTrailPast && arTrailNext && arKnotsGrp) {
          // 逐帧生成的离散折线节点（带轻微高度偏差，体现无全局规划的局部贪心预测）
          const arSteps = [0.0, 0.16, 0.34, 0.52, 0.68, 0.84, 1.0];
          const arOffZ = [0, 7.5, -6.0, 8.2, -5.5, 6.2, 0];
          const knotPt = (idx) => {
            const s = arSteps[idx];
            const z = s === 1 ? TRAY_Z : sampleArcZ(s) + arOffZ[idx];
            const p = proj([TX * s, TY * s, z]);
            return [p[0], p[1] - 11.2];
          };
          const curMid = [cupScr[0], cupScr[1] - 11.2];
          if (u < 2.55) {
            arTrailPast.setAttribute('d', '');
            const k1 = knotPt(1);
            arTrailNext.setAttribute('d', `M${curMid[0].toFixed(1)} ${curMid[1].toFixed(1)}L${k1[0].toFixed(1)} ${k1[1].toFixed(1)}`);
            for (let k = 0; k < arKnotNodes.length; k++) arKnotNodes[k].setAttribute('opacity', '0');
          } else {
            const pts = [knotPt(0)];
            let nextIdx = arSteps.length - 1;
            for (let i = 1; i < arSteps.length; i++) {
              if (progS >= arSteps[i]) pts.push(knotPt(i));
              else { nextIdx = i; break; }
            }
            const pastD = 'M' + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L') + `L${curMid[0].toFixed(1)} ${curMid[1].toFixed(1)}`;
            arTrailPast.setAttribute('d', pastD);
            if (progS < 0.99) {
              const kn = knotPt(nextIdx);
              arTrailNext.setAttribute('d', `M${curMid[0].toFixed(1)} ${curMid[1].toFixed(1)}L${kn[0].toFixed(1)} ${kn[1].toFixed(1)}`);
            } else {
              arTrailNext.setAttribute('d', '');
            }
            const shown = pts.slice(1);
            for (let k = 0; k < arKnotNodes.length; k++) {
              if (k < shown.length) {
                arKnotNodes[k].setAttribute('cx', shown[k][0].toFixed(1));
                arKnotNodes[k].setAttribute('cy', shown[k][1].toFixed(1));
                arKnotNodes[k].setAttribute('opacity', '1');
              } else {
                arKnotNodes[k].setAttribute('opacity', '0');
              }
            }
          }
        }

        const axDot = gripScr[0] + 12.8, ayDot = gripScr[1] - 8.1;
        const maxPillX = 346 - pillW;
        const pillX = clamp(axDot + 24, 198, maxPillX), pillY = clamp(ayDot - 24, 24, 118);
        if (leaderDot) leaderDot.setAttribute('transform', `translate(${(axDot - 174.44).toFixed(2)},${(ayDot - 115.38).toFixed(2)})`);
        if (leaderLine) leaderLine.setAttribute('d', `M${(axDot + 1.8).toFixed(1)} ${ayDot.toFixed(1)}L${(pillX - 10).toFixed(1)} ${(pillY + 9.8).toFixed(1)}H${(pillX - 2).toFixed(1)}`);
        if (callout) callout.setAttribute('transform', `translate(${(pillX - 210.375).toFixed(2)},${(pillY - 94.375).toFixed(2)})`);
        if (calloutTspan && labelText) calloutTspan.textContent = labelText;
      };
    }

    function runEmbodied(stage, myId) {
      const en = isEn();
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion Policy' : 'Westlake 扩散策略'}</b>
            </div>
            <div class="dc-emb-host" id="dcCadL"></div>
            <div class="dc-chunk-bars diff" id="dcBarsL">${'<i></i>'.repeat(8)}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Continuous smooth 6-DOF trajectory planned in 1 pass' : '一次规划整段连续轨迹，平滑无停顿落盘'}</span>
              <div class="dc-metric inline diff"><strong id="dcEmbNumL">0.0s</strong><span>${en ? '1 chunk plan' : '1 次整段规划'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Policy' : '传统自回归策略'}</b>
            </div>
            <div class="dc-emb-host" id="dcCadR"></div>
            <div class="dc-chunk-bars ar" id="dcBarsR">${'<i></i>'.repeat(8)}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Pauses to predict every frame with trajectory jitter' : '每步需停顿等待预测，轨迹不连贯'}</span>
              <div class="dc-metric inline ar"><strong id="dcEmbNumR">0.0s</strong><span>${en ? '8 serial steps' : '8 次串行预测'}</span></div>
            </div>
          </div>
        </div>
      `;

      const poseL = mountCadArmInstance(stage.querySelector('#dcCadL'), 'dcL_', true, en);
      const poseR = mountCadArmInstance(stage.querySelector('#dcCadR'), 'dcR_', false, en);
      const barsL = Array.from(stage.querySelectorAll('#dcBarsL i'));
      const barsR = Array.from(stage.querySelectorAll('#dcBarsR i'));
      const numL = stage.querySelector('#dcEmbNumL');
      const numR = stage.querySelector('#dcEmbNumR');

      const stageLbl = (u) => {
        const step = Math.max(1, Math.min(8, Math.round(u) || 1));
        if (en) return (u < 1.35 ? 'Detecting' : u < 3.45 ? 'Grasping' : u < 6.45 ? 'Moving' : 'Placed') + ` t=${step}`;
        return (u < 1.35 ? '识别中' : u < 3.45 ? '抓取中' : u < 6.45 ? '移动中' : '已放置') + ` t=${step}`;
      };

      const DUR_L = 2600;   // 左侧扩散：真实 2.6s 连续完成整段 8 拍动作块
      const DUR_R = 6800;   // 右侧自回归：真实 6.8s 逐帧停顿完成
      const HOLD_END = 1800;
      const RESET_DUR = 900;
      const CYCLE = DUR_R + HOLD_END + RESET_DUR;

      let accumMs = 0;
      let lastTickNow = null;
      const quint = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (10 + x * (-15 + 6 * x)); };

      // 立即绘制首帧，绝不空白
      if (poseL) poseL(0, stageLbl(0), 0);
      if (poseR) poseR(0, stageLbl(0), 0);

      function tick(now) {
        rafHandle = 0;
        if (myId !== runId) return;
        if (!visible || document.hidden) {
          lastTickNow = null;
          return;
        }
        if (lastTickNow !== null) {
          accumMs = (accumMs + Math.min(80, Math.max(0, now - lastTickNow))) % CYCLE;
        }
        lastTickNow = now;
        const elap = accumMs;

        let uL = 0, uR = 0, waitR = false, jitterR = 0, resetting = false;
        let dispL = 0, dispR = 0;

        if (elap <= DUR_R + HOLD_END) {
          // 左侧扩散策略：平滑连续推进 0 -> 8（显示真实耗时 0.0s -> 2.6s）
          const pL = Math.min(1, elap / DUR_L);
          uL = pL * 8;
          dispL = Math.min(DUR_L, elap) / 1000;

          // 右侧自回归策略：每一步前 42% 冻结等待推理预测，后 58% 伴随微抖动推进（显示真实耗时 0.0s -> 6.8s）
          const pR = Math.min(1, elap / DUR_R);
          dispR = Math.min(DUR_R, elap) / 1000;
          if (pR >= 1) {
            uR = 8;
          } else {
            const segF = pR * 8;
            const segI = Math.min(7, Math.floor(segF));
            const frac = segF - segI;
            waitR = frac < 0.42;
            const move = waitR ? 0 : quint((frac - 0.42) / 0.58);
            uR = segI + move;
            jitterR = waitR ? 0 : Math.sin(move * Math.PI) * (segI % 2 === 0 ? 5.2 : -4.2);
          }
        } else {
          // 平滑复位准备下一轮循环：计时器同步回零
          resetting = true;
          const rf = quint((elap - DUR_R - HOLD_END) / RESET_DUR);
          uL = 8 * (1 - rf);
          uR = 8 * (1 - rf);
          dispL = (DUR_L / 1000) * (1 - rf);
          dispR = (DUR_R / 1000) * (1 - rf);
        }

        const doneL = resetting ? Math.floor(uL) : Math.max(1, Math.min(8, Math.ceil(uL || 0.01)));
        const doneR = resetting ? Math.floor(uR) : Math.max(1, Math.min(8, Math.ceil(uR || 0.01)));
        barsL.forEach((b, i) => b.classList.toggle('on', i < doneL));
        barsR.forEach((b, i) => b.classList.toggle('on', i < doneR));
        numL.textContent = dispL.toFixed(1) + 's';
        numR.textContent = dispR.toFixed(1) + 's';

        if (poseL) poseL(uL, resetting ? (en ? 'Resetting…' : '复位中…') : stageLbl(uL), 0);
        if (poseR) {
          const rLbl = resetting
            ? (en ? 'Resetting…' : '复位中…')
            : (waitR ? (en ? `Predicting t=${doneR}…` : `等待预测 t=${doneR}…`) : stageLbl(uR));
          poseR(uR, rLbl, jitterR);
        }

        rafHandle = requestAnimationFrame(tick);
      }

      resumeEmbodied = () => {
        if (myId !== runId || rafHandle || !visible || document.hidden) return;
        lastTickNow = null;
        rafHandle = requestAnimationFrame(tick);
      };
      resumeEmbodied();
    }

    let resumeEmbodied = null;

    function renderIdlePreview() {
      renderShell();
      const stage = root.querySelector('#dcStage');
      if (!stage) return;
      const en = isEn();
      const words = en ? WORD_EN : WORD_ZH;
      const draftPool = en ? DRAFT_EN : DRAFT_ZH;
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
            </div>
            <div class="dc-tokens">
              ${words.map((_, i) => `<span class="dc-tok noise">${esc(pick(draftPool, i * 3 + 1))}</span>`).join('')}
            </div>
            <div class="dc-progress"><i class="diff" style="width:0%"></i></div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'All token positions predicted and refined in parallel' : '全部位置同时预测，6 轮并行收束整段文本'}</span>
              <div class="dc-metric inline diff"><strong>0</strong><span>${en ? 'rounds' : '轮并行'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
            </div>
            <div class="dc-tokens">
              ${words.map(() => `<span class="dc-tok idle">&nbsp;</span>`).join('')}
            </div>
            <div class="dc-progress"><i class="ar" style="width:0%"></i></div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'Generates strictly one token after another from left to right' : '必须等待前一个词输出后才能预测下一个词'}</span>
              <div class="dc-metric inline ar"><strong>0</strong><span>${en ? 'steps' : '步串行'}</span></div>
            </div>
          </div>
        </div>
      `;
    }

    function playCurrent() {
      cancelLoops();
      resumeEmbodied = null;
      startedOnce = true;
      const myId = runId;
      renderShell();
      const stage = root.querySelector('#dcStage');
      if (!stage) return;
      if (curTab === 'word') runWord(stage, myId);
      else if (curTab === 'code') runCode(stage, myId);
      else if (curTab === 'agents') runAgents(stage, myId);
      else if (curTab === 'sudoku') runSudoku(stage, myId);
      else if (curTab === 'embodied') runEmbodied(stage, myId);
    }

    // 先渲染静态初始帧以锁定模块高度（防布局抖动），绝不在用户滚到之前偷跑动画
    renderIdlePreview();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible && !startedOnce) {
          playCurrent();
        } else if (visible && curTab === 'embodied' && resumeEmbodied) {
          resumeEmbodied();
        } else if (visible && onTabShow) {
          onTabShow();
        } else if (!visible && curTab === 'embodied' && rafHandle) {
          cancelAnimationFrame(rafHandle);
          rafHandle = 0;
        } else if (!visible && onTabHide) {
          onTabHide();
        }
      }, { threshold: 0.16 }).observe(root);
    } else {
      visible = true;
      playCurrent();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (curTab === 'embodied' && rafHandle) {
          cancelAnimationFrame(rafHandle);
          rafHandle = 0;
        }
        if (onTabHide) onTabHide();
      } else if (visible) {
        if (curTab === 'embodied' && resumeEmbodied) {
          resumeEmbodied();
        }
        if (onTabShow) onTabShow();
      }
    });

    window.addEventListener('xc:langchange', () => {
      if (startedOnce) playCurrent();
      else renderIdlePreview();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountCompare(document.getElementById('dcCompareMount'));
  });
})();
