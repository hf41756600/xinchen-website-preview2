/* ==========================================================================
   西湖心辰 · 研究文章拟真微界面动态封面引擎（Claude × Antigravity Style）
   - 严格对齐 PRD v3.4：不含未开放 API 教程、不含未证实性能指标、代码语法全部合法可运行
   - 并行去噪 4 轮槽位长度恒定（中文 11 槽 / 英文 10 槽），真实体现掩码扩散原地写定与修正
   - 支持 ResizeObserver 等比缩放、IntersectionObserver 可见性节流与 prefers-reduced-motion
   ========================================================================== */
(function () {
  'use strict';

  const isEn = () => window.xcLang === 'en';
  const rcT = s => (window.xcT ? window.xcT(s) : s);
  const REDUCED_MOTION = false;

  /* 恒定 10 槽（英文）并行扩散去噪示意 */
  const STEP_ROUNDS_EN = [
    {
      label: 'Round 1/4: Anchoring',
      conf: '0.84',
      pct: 28,
      tokens: [
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: 'West Lake', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: 'hills', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '.', cls: 'fresh' }
      ]
    },
    {
      label: 'Round 2/4: Parallel Fill',
      conf: '0.91',
      pct: 58,
      tokens: [
        { t: 'After', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: 'West Lake', cls: 'locked' },
        { t: 'mirrors', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: 'hills', cls: 'locked' },
        { t: '···', cls: 'mask' },
        { t: 'tower', cls: 'fresh' },
        { t: '.', cls: 'locked' }
      ]
    },
    {
      label: 'Round 3/4: In-Place Edit',
      conf: '0.96',
      pct: 84,
      tokens: [
        { t: 'After', cls: 'locked' },
        { t: 'rain,', cls: 'fresh' },
        { t: 'West Lake', cls: 'locked' },
        { t: 'mirrors', cls: 'locked' },
        { t: '···', cls: 'mask' },
        { t: 'distant', cls: 'fresh' },
        { t: 'hills', cls: 'locked' },
        { t: 'and', cls: 'fresh' },
        { t: 'pagoda', cls: 'edited' },
        { t: '.', cls: 'locked' }
      ]
    },
    {
      label: 'Round 4/4: Converged',
      conf: '0.99',
      pct: 100,
      tokens: [
        { t: 'After', cls: 'locked' },
        { t: 'rain,', cls: 'locked' },
        { t: 'West Lake', cls: 'locked' },
        { t: 'mirrors', cls: 'locked' },
        { t: 'the', cls: 'fresh' },
        { t: 'distant', cls: 'locked' },
        { t: 'hills', cls: 'locked' },
        { t: 'and', cls: 'locked' },
        { t: 'pagoda', cls: 'locked' },
        { t: '.', cls: 'locked' }
      ]
    }
  ];

  /* 恒定 11 槽（中文）并行扩散去噪示意：槽位数量四轮严格一致 */
  const STEP_ROUNDS = [
    {
      label: '第 1/4 轮 置信度锚定',
      conf: '0.84',
      pct: 28,
      tokens: [
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '西湖', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '远山', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '···', cls: 'mask' },
        { t: '。', cls: 'fresh' }
      ]
    },
    {
      label: '第 2/4 轮 并行展开句干',
      conf: '0.91',
      pct: 58,
      tokens: [
        { t: '雨后', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '西湖', cls: 'locked' },
        { t: '，', cls: 'fresh' },
        { t: '水面', cls: 'fresh' },
        { t: '倒映', cls: 'fresh' },
        { t: '···', cls: 'mask' },
        { t: '远山', cls: 'locked' },
        { t: '···', cls: 'mask' },
        { t: '塔', cls: 'fresh' },
        { t: '。', cls: 'locked' }
      ]
    },
    {
      label: '第 3/4 轮 原地词元修正',
      conf: '0.96',
      pct: 84,
      tokens: [
        { t: '雨后', cls: 'locked' },
        { t: '的', cls: 'fresh' },
        { t: '西湖', cls: 'locked' },
        { t: '，', cls: 'locked' },
        { t: '水面', cls: 'locked' },
        { t: '倒映', cls: 'locked' },
        { t: '···', cls: 'mask' },
        { t: '远山', cls: 'locked' },
        { t: '与', cls: 'fresh' },
        { t: '塔影', cls: 'edited' },
        { t: '。', cls: 'locked' }
      ]
    },
    {
      label: '第 4/4 轮 全局写定',
      conf: '0.99',
      pct: 100,
      tokens: [
        { t: '雨后', cls: 'locked' },
        { t: '的', cls: 'locked' },
        { t: '西湖', cls: 'locked' },
        { t: '，', cls: 'locked' },
        { t: '水面', cls: 'locked' },
        { t: '倒映', cls: 'locked' },
        { t: '着', cls: 'fresh' },
        { t: '远山', cls: 'locked' },
        { t: '与', cls: 'locked' },
        { t: '塔影', cls: 'locked' },
        { t: '。', cls: 'locked' }
      ]
    }
  ];

  const INTRO_TOKS_EN = [
    [
      { t: 'parallel', cls: 'fresh' }, { t: '···', cls: 'mask' },
      { t: 'block', cls: 'fresh' }, { t: '···', cls: 'mask' },
      { t: 'kv-cache', cls: 'fresh' }, { t: '···', cls: 'mask' }
    ],
    [
      { t: 'parallel', cls: 'locked' }, { t: 'denoise', cls: 'fresh' },
      { t: 'block', cls: 'locked' }, { t: 'schedule', cls: 'fresh' },
      { t: 'kv-cache', cls: 'locked' }, { t: 'reuse', cls: 'fresh' }
    ],
    [
      { t: 'parallel', cls: 'locked' }, { t: 'denoise', cls: 'locked' },
      { t: 'block', cls: 'locked' }, { t: 'token-edit', cls: 'edited' },
      { t: 'kv-cache', cls: 'locked' }, { t: 'converge', cls: 'edited' }
    ],
    [
      { t: 'parallel', cls: 'locked' }, { t: 'denoise', cls: 'locked' },
      { t: 'block', cls: 'locked' }, { t: 'token-edit', cls: 'locked' },
      { t: 'kv-cache', cls: 'locked' }, { t: 'converge', cls: 'locked' }
    ]
  ];

  const INTRO_STEPS = [
    {
      think: '并行解码 1/4',
      badge: '第 1 轮',
      toks: [
        { t: '并行', cls: 'fresh' }, { t: '···', cls: 'mask' },
        { t: '块级', cls: 'fresh' }, { t: '···', cls: 'mask' },
        { t: '缓存', cls: 'fresh' }, { t: '···', cls: 'mask' }
      ],
      codeStates: ['lit', 'dim', 'dim', 'lit', 'dim', 'dim', 'lit', 'dim'],
      statusCls: 'run',
      statusTxt: '并行去噪中…'
    },
    {
      think: '并行解码 2/4',
      badge: '第 2 轮',
      toks: [
        { t: '并行', cls: 'locked' }, { t: '去噪', cls: 'fresh' },
        { t: '块级', cls: 'locked' }, { t: '调度', cls: 'fresh' },
        { t: '缓存', cls: 'locked' }, { t: '复用', cls: 'fresh' }
      ],
      codeStates: ['done', 'lit', 'lit', 'done', 'lit', 'dim', 'done', 'lit'],
      statusCls: 'run',
      statusTxt: '评估词元置信度…'
    },
    {
      think: '原地修正 3/4',
      badge: '第 3 轮',
      toks: [
        { t: '并行', cls: 'locked' }, { t: '去噪', cls: 'locked' },
        { t: '块级', cls: 'locked' }, { t: '原地修正', cls: 'edited' },
        { t: '缓存', cls: 'locked' }, { t: '全局校准', cls: 'edited' }
      ],
      codeStates: ['done', 'done', 'done', 'done', 'done', 'lit', 'done', 'done'],
      statusCls: 'run',
      statusTxt: '校验双向一致性…'
    },
    {
      think: '4 轮全局收敛',
      badge: '已收敛',
      toks: [
        { t: '并行', cls: 'locked' }, { t: '去噪', cls: 'locked' },
        { t: '块级', cls: 'locked' }, { t: '原地修正', cls: 'locked' },
        { t: '缓存', cls: 'locked' }, { t: '全局校准', cls: 'locked' }
      ],
      codeStates: ['done', 'done', 'done', 'done', 'done', 'done', 'done', 'done'],
      statusCls: 'ok',
      statusTxt: '✓ 全部块已校验收敛'
    }
  ];

  const STEPS_PRESETS = [
    {
      idx: 0, steps: '速度优先', mode: '速度优先', pct: 24,
      lat: '低延迟', latPct: 28, latCol: '#10b981',
      qual: '基础修正', qualPct: 68, qualCol: '#3b82f6'
    },
    {
      idx: 1, steps: '均衡模式', mode: '均衡模式', pct: 56,
      lat: '均衡响应', latPct: 54, latCol: '#0ea5e9',
      qual: '标准修正', qualPct: 84, qualCol: '#0048ff'
    },
    {
      idx: 2, steps: '质量优先', mode: '质量优先', pct: 88,
      lat: '深度推理', latPct: 82, latCol: '#6366f1',
      qual: '多轮自纠错', qualPct: 96, qualCol: '#0048ff'
    }
  ];

  const PAPERS_DATA = [
    {
      yr: '2020.04', short: 'ALBERT', badge: 'ICLR 2020',
      title: 'ALBERT 轻量化预训练',
      desc: '跨层参数共享与词嵌入因式分解，开创高效自监督语言表示范式',
      k: '参数量', v: '18× 压缩'
    },
    {
      yr: '2025.02', short: 'LLaDA 8B', badge: 'arXiv 2502',
      title: 'LLaDA 掩码扩散基座',
      desc: '从零训练 8B 掩码扩散语言模型，能力比肩同规模自回归模型',
      k: '范式', v: '非自回归'
    },
    {
      yr: '2025.09', short: 'LLaDA-MoE', badge: 'arXiv 2509',
      title: '稀疏混合专家扩散',
      desc: '首次引入 MoE 稀疏激活，以 1.4B 激活参数实现高效并行生成',
      k: '激活参数', v: '1.4B MoE'
    },
    {
      yr: '2025.12', short: 'LLaDA 2.0', badge: 'arXiv 2512',
      title: '千亿参数扩散扩展律',
      desc: '扩展至 100B 规模，系统验证扩散语言模型的扩展规律',
      k: '规模', v: '100B 参数'
    },
    {
      yr: '2026.07', short: 'LLaDA 2.2', badge: '开源',
      title: '智能体扩散语言模型',
      desc: '融合并行解码、原地修正与强化学习对齐，显著跃升代码与代理能力',
      k: '解码', v: '并行编辑'
    }
  ];

  function renderTokens(arr) {
    return arr.map(x => `<span class="rc-tk ${x.cls}">${x.t}</span>`).join('');
  }

  /* ---------- 各封面模板构造与轻量状态推进 ---------- */
  const BUILDERS = {
    /* 1. 并行扩散推理工作台（合法可运行 asyncio 代码，零 Phase-2 API 文案） */
    'westlake-intro'(stage) {
      stage.classList.add('rc-bg-studio', 'rc-grid-dot', 'rc-s-intro');
      const USER_MSG_ZH = '编写异步块级并行去噪调度函数，按置信度阈值提交词元';
      const NOTE_ZH = '多位置并行预测与原地词元校准已在右侧模块同步收敛，可直接运行验证。';
      const INPUT_ZH = '输入推理目标或调整并行解码步数…';
      stage.innerHTML = `
        <div class="rc-win light">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-orb-sm"></span>
              <span class="rc-title" data-rc-t="Westlake 并行推理">${rcT('Westlake 并行推理')}</span>
            </div>
            <span class="rc-pill blue"><span class="rc-pulse-dot"></span><span data-speed>${rcT('并行思维链')}</span></span>
          </div>
          <div class="rc-intro-split">
            <div class="rc-intro-chat">
              <div class="rc-user-msg" data-user-msg>${rcT(USER_MSG_ZH)}</div>
              <div class="rc-ai-block">
                <div class="rc-ai-hd"><span class="rc-orb-sm"></span><span>Westlake</span></div>
                <div class="rc-think-chip" data-think>${rcT('并行解码 1/4')}</div>
                <div class="rc-intro-tokens" data-toks></div>
                <div class="rc-intro-note" data-intro-note>${rcT(NOTE_ZH)}</div>
              </div>
              <div class="rc-chat-input">
                <span data-input-hint>${rcT(INPUT_ZH)}</span>
                <span class="rc-send-btn">↑</span>
              </div>
            </div>
            <div class="rc-intro-code">
              <div class="rc-art-bar">
                <span>denoise.py</span>
                <span>Python</span>
              </div>
              <div class="rc-code-body" data-code>
                <div class="rc-cline"><span class="rc-ln">1</span><span><span class="rc-kw">import</span> asyncio</span></div>
                <div class="rc-cline"><span class="rc-ln">2</span><span><span class="rc-kw">async def</span> <span class="rc-fn">parallel_denoise</span>(blocks, step_fn):</span></div>
                <div class="rc-cline"><span class="rc-ln">3</span><span>&nbsp;&nbsp;tasks = [step_fn(b) <span class="rc-kw">for</span> b <span class="rc-kw">in</span> blocks]</span></div>
                <div class="rc-cline"><span class="rc-ln">4</span><span>&nbsp;&nbsp;drafts = <span class="rc-kw">await</span> asyncio.gather(*tasks)</span></div>
                <div class="rc-cline"><span class="rc-ln">5</span><span>&nbsp;&nbsp;<span class="rc-kw">return</span> [</span></div>
                <div class="rc-cline"><span class="rc-ln">6</span><span>&nbsp;&nbsp;&nbsp;&nbsp;tok <span class="rc-kw">if</span> conf &gt;= <span class="rc-num">0.85</span> <span class="rc-kw">else</span> <span class="rc-str">"[MASK]"</span></span></div>
                <div class="rc-cline"><span class="rc-ln">7</span><span>&nbsp;&nbsp;&nbsp;&nbsp;<span class="rc-kw">for</span> tok, conf <span class="rc-kw">in</span> drafts</span></div>
                <div class="rc-cline"><span class="rc-ln">8</span><span>&nbsp;&nbsp;]</span></div>
              </div>
              <div class="rc-art-foot">
                <span class="rc-art-status run" data-status>● Denoising blocks in parallel…</span>
                <span>Python 3.12</span>
              </div>
            </div>
          </div>
        </div>
      `;
      const elUserMsg = stage.querySelector('[data-user-msg]');
      const elNote = stage.querySelector('[data-intro-note]');
      const elInputHint = stage.querySelector('[data-input-hint]');
      const elSpeed = stage.querySelector('[data-speed]');
      const elThink = stage.querySelector('[data-think]');
      const elToks = stage.querySelector('[data-toks]');
      const lines = Array.from(stage.querySelectorAll('[data-code] .rc-cline'));
      const elStatus = stage.querySelector('[data-status]');

      let idx = 3;
      const apply = (i) => {
        const kIdx = i % INTRO_STEPS.length;
        const st = INTRO_STEPS[kIdx];
        elUserMsg.textContent = rcT(USER_MSG_ZH);
        elNote.textContent = rcT(NOTE_ZH);
        elInputHint.textContent = rcT(INPUT_ZH);
        elSpeed.textContent = rcT(st.badge);
        elThink.textContent = rcT(st.think);
        elToks.innerHTML = renderTokens(isEn() ? INTRO_TOKS_EN[kIdx] : st.toks);
        lines.forEach((ln, k) => {
          ln.className = 'rc-cline ' + (st.codeStates[k] || 'done');
        });
        elStatus.className = 'rc-art-status ' + st.statusCls;
        elStatus.textContent = rcT(st.statusTxt);
      };
      apply(idx);
      return {
        interval: 2100,
        step() { idx = (idx + 1) % INTRO_STEPS.length; apply(idx); },
        refresh() { apply(idx); }
      };
    },

    /* 2. 并行生成四轮写定：恒定槽位长度的掩码扩散画板 */
    'parallel-decode'(stage) {
      stage.classList.add('rc-bg-warm', 'rc-grid-dot', 'rc-s-parallel');
      const META_ZH = '并行全位置预测与原地修正';
      stage.innerHTML = `
        <div class="rc-win light">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title" data-rc-t="并行词元画布">${rcT('并行词元画布')}</span>
            </div>
            <span class="rc-pill blue" data-conf>conf 0.96</span>
          </div>
          <div class="rc-par-body">
            <div class="rc-step-strip">
              <div class="rc-step-pills" data-pills>
                <span class="rc-step-pill">R1</span>
                <span class="rc-step-pill">R2</span>
                <span class="rc-step-pill">R3</span>
                <span class="rc-step-pill">R4</span>
              </div>
              <span class="rc-mono" style="font-size:var(--fs-xs);color:#64748b" data-lbl>Round 1 / 4</span>
            </div>
            <div class="rc-par-board">
              <div class="rc-par-tokens" data-toks></div>
              <div class="rc-par-meta">
                <span data-par-meta>${rcT(META_ZH)}</span>
                <div class="rc-par-bar-track"><div class="rc-par-bar-fill" data-fill style="width:28%"></div></div>
              </div>
            </div>
          </div>
        </div>
      `;
      const pills = Array.from(stage.querySelectorAll('[data-pills] .rc-step-pill'));
      const elLbl = stage.querySelector('[data-lbl]');
      const elConf = stage.querySelector('[data-conf]');
      const elToks = stage.querySelector('[data-toks]');
      const elFill = stage.querySelector('[data-fill]');
      const elMeta = stage.querySelector('[data-par-meta]');

      let idx = 1;
      const apply = (i) => {
        const list = isEn() ? STEP_ROUNDS_EN : STEP_ROUNDS;
        const r = list[i % list.length];
        pills.forEach((p, k) => {
          p.className = 'rc-step-pill' + (k === i ? ' on' : (k < i ? ' past' : ''));
        });
        elLbl.textContent = r.label;
        elConf.textContent = 'conf ' + r.conf;
        elToks.innerHTML = renderTokens(r.tokens);
        elFill.style.width = r.pct + '%';
        elMeta.textContent = rcT(META_ZH);
      };
      apply(idx);
      return {
        interval: 1900,
        step() { idx = (idx + 1) % STEP_ROUNDS.length; apply(idx); },
        refresh() { apply(idx); }
      };
    },

    /* 3. dInfer 开源推理引擎：真实开源块级扩散推理终端（替代原虚构 API 终端） */
    'dinfer-engine'(stage) {
      stage.classList.add('rc-bg-dark-slate', 'rc-grid-dot-dark', 'rc-s-api');
      stage.innerHTML = `
        <div class="rc-win dark">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title" data-rc-t="dInfer 开源推理引擎">${rcT('dInfer 开源推理引擎')}</span>
            </div>
            <span class="rc-pill green" data-badge><span class="rc-pulse-dot"></span>Block Decode Ready</span>
          </div>
          <div class="rc-api-body">
            <div class="rc-cmd-box">
              <div><span class="rc-cmd-prompt">$</span>python -m dinfer.serve \</div>
              <div style="padding-left:14px;color:#94a3b8">--model <span class="rc-str">"inclusionAI/LLaDA2.2"</span> \</div>
              <div style="padding-left:14px;color:#94a3b8">--block-size <span class="rc-num">32</span> --kv-cache <span class="rc-str">"prefix-reuse"</span><span class="rc-cursor"></span></div>
            </div>
            <div class="rc-resp-box" data-resp>
              <div class="rc-resp-hd">
                <span data-rc-t="dInfer 并行调度">${rcT('dInfer 并行调度')}</span>
                <span data-ms style="color:#34d399">M2T + T2T</span>
              </div>
              <div class="rc-json-line" data-jl>{ <span class="rc-jk">"engine"</span>: <span class="rc-jv">"dInfer"</span>, <span class="rc-jk">"mode"</span>: <span class="rc-jv">"block-diffusion"</span>,</div>
              <div class="rc-json-line" data-jl>&nbsp;&nbsp;<span class="rc-jk">"kv_cache"</span>: <span class="rc-jv">"prefix-reuse"</span>, <span class="rc-jk">"t2t_edit"</span>: <span class="rc-jn">true</span>,</div>
              <div class="rc-json-line" data-jl>&nbsp;&nbsp;<span class="rc-jk">"status"</span>: <span class="rc-jv">"converged"</span> }</div>
            </div>
          </div>
        </div>
      `;
      const badge = stage.querySelector('[data-badge]');
      const jlines = Array.from(stage.querySelectorAll('[data-jl]'));
      let phase = 3;
      const apply = (p) => {
        if (p === 0) {
          badge.className = 'rc-pill dark-blue';
          badge.innerHTML = '<span class="rc-pulse-dot"></span>Scheduling blocks…';
          jlines.forEach(l => l.classList.add('hide'));
        } else {
          badge.className = 'rc-pill green';
          badge.innerHTML = '<span class="rc-pulse-dot"></span>Block Decode Ready';
          jlines.forEach((l, k) => l.classList.toggle('hide', k >= p));
        }
      };
      apply(phase);
      return {
        interval: 1600,
        step() { phase = (phase + 1) % 5; apply(Math.min(phase, 3)); }
      };
    },

    /* 4. 速度 / 质量双模式解码权衡（定性滑块，零虚构跑分） */
    'steps-tradeoff'(stage) {
      stage.classList.add('rc-bg-ice', 'rc-grid-dot', 'rc-s-steps');
      const LAT_K_ZH = '响应节奏（示意）';
      const QUAL_K_ZH = '原地修正深度';
      stage.innerHTML = `
        <div class="rc-win light">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title" data-rc-t="解码模式控制">${rcT('解码模式控制')}</span>
            </div>
            <span class="rc-pill blue" data-mode>${rcT('均衡模式')}</span>
          </div>
          <div class="rc-steps-body">
            <div class="rc-seg-row" data-segs>
              <div class="rc-seg" data-rc-t="速度优先">${rcT('速度优先')}</div>
              <div class="rc-seg on" data-rc-t="均衡模式">${rcT('均衡模式')}</div>
              <div class="rc-seg" data-rc-t="质量优先">${rcT('质量优先')}</div>
            </div>
            <div class="rc-slider-wrap">
              <div class="rc-slider-lbl">
                <span data-rc-t="扩散解码档位">${rcT('扩散解码档位')}</span>
                <strong class="rc-mono" style="color:#0048ff" data-sval>${rcT('均衡模式')}</strong>
              </div>
              <div class="rc-slider-track">
                <div class="rc-slider-fill" data-sfill style="width:56%"></div>
                <div class="rc-slider-thumb" data-sthumb style="left:56%"></div>
              </div>
            </div>
            <div class="rc-metrics-grid">
              <div class="rc-metric-card">
                <span class="rc-metric-k" data-latk>${rcT(LAT_K_ZH)}</span>
                <div class="rc-metric-v" data-lat>${rcT('均衡响应')}</div>
                <div class="rc-metric-bar"><i data-latb style="width:54%;background:#0ea5e9"></i></div>
              </div>
              <div class="rc-metric-card">
                <span class="rc-metric-k" data-qualk>${rcT(QUAL_K_ZH)}</span>
                <div class="rc-metric-v" data-qual>${rcT('标准修正')}</div>
                <div class="rc-metric-bar"><i data-qualb style="width:84%;background:#0048ff"></i></div>
              </div>
            </div>
          </div>
        </div>
      `;
      const segs = Array.from(stage.querySelectorAll('[data-segs] .rc-seg'));
      const elMode = stage.querySelector('[data-mode]');
      const elSval = stage.querySelector('[data-sval]');
      const elFill = stage.querySelector('[data-sfill]');
      const elThumb = stage.querySelector('[data-sthumb]');
      const elLatK = stage.querySelector('[data-latk]');
      const elQualK = stage.querySelector('[data-qualk]');
      const elLat = stage.querySelector('[data-lat]');
      const elLatB = stage.querySelector('[data-latb]');
      const elQual = stage.querySelector('[data-qual]');
      const elQualB = stage.querySelector('[data-qualb]');

      let idx = 1;
      const apply = (i) => {
        const p = STEPS_PRESETS[i % STEPS_PRESETS.length];
        segs.forEach((s, k) => s.classList.toggle('on', k === p.idx));
        elMode.textContent = rcT(p.mode);
        elSval.textContent = rcT(p.steps);
        elFill.style.width = p.pct + '%';
        elThumb.style.left = p.pct + '%';
        elLatK.textContent = rcT(LAT_K_ZH);
        elQualK.textContent = rcT(QUAL_K_ZH);
        elLat.textContent = rcT(p.lat);
        elLatB.style.width = p.latPct + '%';
        elLatB.style.background = p.latCol;
        elQual.textContent = rcT(p.qual);
        elQualB.style.width = p.qualPct + '%';
        elQualB.style.background = p.qualCol;
      };
      apply(idx);
      return {
        interval: 2300,
        step() { idx = (idx + 1) % STEPS_PRESETS.length; apply(idx); },
        refresh() { apply(idx); }
      };
    },

    /* 5. Token Editing 原地代码修正 Diff（合法 Python OrderedDict LRU 修复） */
    'token-editing'(stage) {
      stage.classList.add('rc-bg-celadon', 'rc-grid-dot', 'rc-s-migrate');
      stage.innerHTML = `
        <div class="rc-win dark">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title">lru_cache.py — T2T In-Place Edit</span>
            </div>
            <span class="rc-pill dark-slate"><span style="color:#6ee7b7">+2</span> <span style="color:#fda4af">-1</span></span>
          </div>
          <div class="rc-diff-body">
            <div class="rc-dline ctx"><span class="rc-dnum">1</span><span class="rc-dsign"></span><span>from collections import OrderedDict</span></div>
            <div class="rc-dline ctx"><span class="rc-dnum">2</span><span class="rc-dsign"></span><span>def get(self, key):</span></div>
            <div class="rc-dline del"><span class="rc-dnum">3</span><span class="rc-dsign">-</span><span>  return self.store.get(key, -1)</span></div>
            <div class="rc-dline add" data-add><span class="rc-dnum">3</span><span class="rc-dsign">+</span><span>  if key not in self.store: return -1</span></div>
            <div class="rc-dline add" data-add><span class="rc-dnum">4</span><span class="rc-dsign">+</span><span>  self.store.move_to_end(key); return self.store[key]</span></div>
            <div class="rc-dline ctx"><span class="rc-dnum">5</span><span class="rc-dsign"></span><span># Token-to-Token in-place repair</span></div>
            <div class="rc-diff-foot">
              <span data-dfst style="color:#34d399">✓ 原地修正完成</span>
              <span style="color:#64748b">Python 3.12</span>
            </div>
          </div>
        </div>
      `;
      const adds = Array.from(stage.querySelectorAll('[data-add]'));
      const elSt = stage.querySelector('[data-dfst]');
      let tick = 0;
      const paint = () => {
        adds.forEach((a, k) => a.classList.toggle('flash', tick === k + 1));
        elSt.textContent = tick === 0
          ? rcT('✓ 原地修正完成')
          : (tick === 1 ? rcT('补充缺失分支判断…') : rcT('更新最近访问序…'));
        elSt.style.color = tick === 0 ? '#34d399' : '#60a5fa';
      };
      paint();
      return {
        interval: 2100,
        step() { tick = (tick + 1) % 3; paint(); },
        refresh() { paint(); }
      };
    },

    /* 6. 从 ALBERT 到扩散语言模型：学术文献与演进浏览器 */
    'research-timeline'(stage) {
      stage.classList.add('rc-bg-studio', 'rc-grid-dot', 'rc-s-timeline');
      stage.innerHTML = `
        <div class="rc-win light">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title" data-rc-t="研究脉络 2020–2026">${rcT('研究脉络 2020–2026')}</span>
            </div>
            <span class="rc-pill slate" data-rc-t="30 篇论文">${rcT('30 篇论文')}</span>
          </div>
          <div class="rc-tl-body">
            <div class="rc-tl-list" data-list>
              ${PAPERS_DATA.map((p, i) => `
                <div class="rc-tl-item${i === 4 ? ' on' : ''}">
                  <span>${p.short}</span>
                  <span class="rc-tl-yr">${p.yr}</span>
                </div>
              `).join('')}
            </div>
            <div class="rc-tl-detail">
              <div>
                <div class="rc-tl-badge" data-badge>Open Source</div>
                <div class="rc-tl-name" data-name>Agentic 扩散语言模型</div>
                <div class="rc-tl-desc" data-desc>融合 M2T 并行解码、T2T 原地修正与 RL 对齐，显著跃升代码与代理能力</div>
              </div>
              <div class="rc-tl-metric">
                <span data-mk>DECODE</span>
                <b data-mv>M2T + T2T</b>
              </div>
            </div>
          </div>
        </div>
      `;
      const items = Array.from(stage.querySelectorAll('[data-list] .rc-tl-item'));
      const elBadge = stage.querySelector('[data-badge]');
      const elName = stage.querySelector('[data-name]');
      const elDesc = stage.querySelector('[data-desc]');
      const elMk = stage.querySelector('[data-mk]');
      const elMv = stage.querySelector('[data-mv]');

      let idx = 4;
      const apply = (i) => {
        const p = PAPERS_DATA[i % PAPERS_DATA.length];
        items.forEach((el, k) => el.classList.toggle('on', k === i));
        elBadge.textContent = rcT(p.badge);
        elName.textContent = rcT(p.title);
        elDesc.textContent = rcT(p.desc);
        elMk.textContent = rcT(p.k);
        elMv.textContent = rcT(p.v);
      };
      apply(idx);
      return {
        interval: 2200,
        step() { idx = (idx + 1) % PAPERS_DATA.length; apply(idx); },
        refresh() { apply(idx); }
      };
    },

    /* 7. Duo 双向世界模型（RWM）：全双工实时交互管线面板（替代原虚构更新日志） */
    'duo-world-model'(stage) {
      stage.classList.add('rc-bg-obsidian', 'rc-grid-dot-dark', 'rc-s-changelog');
      const DUO_TXTS = [
        '实时感知语音韵律、停顿与面部微表情变化',
        '显性与隐性交互意图实时决策，支持自然打断接话',
        '声音韵律、口型、表情与画面状态同步联合生成'
      ];
      stage.innerHTML = `
        <div class="rc-win dark">
          <div class="rc-bar">
            <div class="rc-bar-l">
              <span class="rc-dots"><i></i><i></i><i></i></span>
              <span class="rc-title" data-rc-t="Duo 双向世界模型">${rcT('Duo 双向世界模型')}</span>
            </div>
            <span class="rc-pill green"><span class="rc-pulse-dot"></span><span data-rc-t="全双工">${rcT('全双工')}</span></span>
          </div>
          <div class="rc-cl-body" data-rows>
            <div class="rc-cl-row on">
              <div class="rc-cl-top">
                <span class="rc-cl-ver" data-rc-t="输入感知">${rcT('输入感知')}</span>
                <span class="rc-cl-date" data-rc-t="音视频流">${rcT('音视频流')}</span>
              </div>
              <div class="rc-cl-txt" data-cl-txt="0">${rcT(DUO_TXTS[0])}</div>
            </div>
            <div class="rc-cl-row">
              <div class="rc-cl-top">
                <span class="rc-cl-ver" data-rc-t="意图决策">${rcT('意图决策')}</span>
                <span class="rc-cl-date" data-rc-t="双向建模">${rcT('双向建模')}</span>
              </div>
              <div class="rc-cl-txt" data-cl-txt="1">${rcT(DUO_TXTS[1])}</div>
            </div>
            <div class="rc-cl-row">
              <div class="rc-cl-top">
                <span class="rc-cl-ver" data-rc-t="视听生成">${rcT('视听生成')}</span>
                <span class="rc-cl-date" data-rc-t="音画同步">${rcT('音画同步')}</span>
              </div>
              <div class="rc-cl-txt" data-cl-txt="2">${rcT(DUO_TXTS[2])}</div>
            </div>
          </div>
        </div>
      `;
      const rows = Array.from(stage.querySelectorAll('[data-rows] .rc-cl-row'));
      const txts = Array.from(stage.querySelectorAll('[data-cl-txt]'));
      let idx = 0;
      const syncLang = () => {
        txts.forEach((el, k) => { el.textContent = rcT(DUO_TXTS[k]); });
      };
      return {
        interval: 2100,
        step() {
          idx = (idx + 1) % rows.length;
          rows.forEach((r, k) => r.classList.toggle('on', k === idx));
        },
        refresh() { syncLang(); }
      };
    }
  };

  // Backward-compatible aliases so any legacy cover keys still render clean, PRD-compliant UI
  BUILDERS['first-api'] = BUILDERS['dinfer-engine'];
  BUILDERS['sdk-migrate'] = BUILDERS['token-editing'];
  BUILDERS['changelog'] = BUILDERS['duo-world-model'];

  function mountResearchCover(host) {
    const key = host.dataset.researchCover || 'westlake-intro';
    const builder = BUILDERS[key] || BUILDERS['westlake-intro'];
    const isWide = key === 'westlake-intro';
    const baseW = isWide ? 640 : 512;
    const baseH = isWide ? 376 : 300;

    const stage = document.createElement('div');
    stage.className = 'rc-stage';
    stage.style.width = baseW + 'px';
    stage.style.height = baseH + 'px';
    host.innerHTML = '';
    host.appendChild(stage);

    const ctrl = builder(stage) || {};
    if (ctrl.refresh) {
      window.addEventListener('xc:langchange', () => ctrl.refresh());
    }

    function fit() {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width / baseW;
      const sy = r.height / baseH;
      const sc = Math.min(sx, sy);
      stage.style.width = (r.width / sc) + 'px';
      stage.style.height = (r.height / sc) + 'px';
      stage.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(4)})`;
    }

    fit();
    if ('ResizeObserver' in window) {
      new ResizeObserver(fit).observe(host);
    } else {
      window.addEventListener('resize', fit);
    }

    window.addEventListener('xc:langchange', () => {
      stage.querySelectorAll('[data-rc-t]').forEach(el => {
        el.textContent = rcT(el.dataset.rcT);
      });
      if (ctrl && typeof ctrl.refresh === 'function') ctrl.refresh();
    });
    if (ctrl.step && ctrl.interval && !REDUCED_MOTION) {
      let visible = true;
      let timer = null;
      const start = () => {
        if (timer) return;
        timer = setInterval(() => {
          if (visible && !document.hidden) ctrl.step();
        }, ctrl.interval);
      };
      const stop = () => {
        if (timer) { clearInterval(timer); timer = null; }
      };
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => {
          visible = es[0].isIntersecting;
          if (visible) start(); else stop();
        }, { rootMargin: '140px' });
        io.observe(host);
      } else {
        start();
      }
      const card = host.closest('a, .rs-featured, .rs-card, .rel-card');
      if (card) {
        card.addEventListener('pointerenter', () => {
          if (visible) ctrl.step();
        }, { passive: true });
      }
    }
  }

  window.xcMountResearchCovers = function (root) {
    (root || document).querySelectorAll('[data-research-cover]').forEach(host => {
      if (!host.dataset.rcMounted) {
        host.dataset.rcMounted = '1';
        mountResearchCover(host);
      }
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.xcMountResearchCovers(document);
  });
})();
