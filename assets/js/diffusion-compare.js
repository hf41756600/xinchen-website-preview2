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

  /* 非严格绑定的随机字符池：模拟真实离散词元从噪声态动态收束（非模糊马赛克） */
  const NOISE_ZH = '云水光影思流构度维码算析序行风澜清微知远明生合达境';
  const NOISE_CODE = 'abcdefghijklmnopqrstuvwxyz0123456789_()[]:.=+-<>';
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
      promptZh: '编写一个并发扩散块级并行解码函数',
      promptEn: 'Write a parallel block-diffusion decoding function'
    },
    {
      id: 'agents',
      zh: '智能体任务',
      en: 'Agents',
      icon: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2.4"/><path d="M6.5 9.2 8.5 11l-2 1.8M10.5 12.8h3"/></svg>',
      promptZh: '规划并执行多文件代码重构与测试验证',
      promptEn: 'Plan and execute multi-file refactor & unit test suite'
    },
    {
      id: 'sudoku',
      zh: '9×9 数独',
      en: '9×9 Sudoku',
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

  /* ---------- 1. 文本词块数据（参考 Inception 词块对比） ---------- */
  const WORD_ZH = ['雨后', '的', '西湖', '水面', '如镜', '，', '并行', '思考', '让', '整句', '同时', '成形'];
  const WORD_EN = ['West', 'Lake', 'mirrors', 'the', 'sky', 'as', 'every', 'token', 'emerges', 'in', 'parallel', '.'];

  /* ---------- 2. 代码对比数据（10 行标准 Python） ---------- */
  const CODE_LINES = [
    'def parallel_decode(model, prompt, max_steps=14):',
    '    tokens = init_masked_block(prompt, length=64)',
    '    for step in range(max_steps):',
    '        logits = model.forward_bidirectional(tokens)',
    '        probs, draft = logits.softmax(-1).max(-1)',
    '        commit = probs >= confidence_threshold(step)',
    '        tokens = where(commit, draft, tokens)',
    '        if all_committed(tokens):',
    '            break',
    '    return detokenize(tokens)'
  ];

  function highlightPy(raw) {
    return esc(raw)
      .replace(/\b(def|for|in|if|break|return)\b/g, '<span class="dc-kw">$1</span>')
      .replace(/\b(parallel_decode|init_masked_block|forward_bidirectional|softmax|max|confidence_threshold|where|all_committed|detokenize|range)\b/g, '<span class="dc-fn">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="dc-num">$1</span>');
  }

  /* ---------- 3. 智能体执行流对比数据 ---------- */
  const AGENT_ZH = [
    { tag: 'INIT', text: '启动多步代码重构智能体，载入项目依赖图 (18 个模块)' },
    { tag: 'PLAN', text: '并行拆解子任务：接口签名迁移、缓存锁重构、边界测试补全' },
    { tag: 'READ', text: '✓ 已同步索引 router.py / cache_pool.py / scheduler.py' },
    { tag: 'EDIT', text: '✓ 写入异步上下文锁与分片 TTL 淘汰逻辑 (+42 / -19 行)' },
    { tag: 'EDIT', text: '✓ 对齐 6 处下游调用签名，消除循环引用警告' },
    { tag: 'TEST', text: '✓ pytest 24/24 项单元测试全部通过，耗时 0.18s' },
    { tag: 'DONE', text: '全部重构与回归验证收敛完成，已生成变更摘要' }
  ];
  const AGENT_EN = [
    { tag: 'INIT', text: 'Starting multi-step refactor agent, loading dependency graph (18 modules)' },
    { tag: 'PLAN', text: 'Decomposing tasks in parallel: API migration, cache lock, edge-case tests' },
    { tag: 'READ', text: '✓ Indexed router.py / cache_pool.py / scheduler.py simultaneously' },
    { tag: 'EDIT', text: '✓ Applied async context lock & sharded TTL eviction (+42 / -19 lines)' },
    { tag: 'EDIT', text: '✓ Aligned 6 downstream call signatures, zero circular imports' },
    { tag: 'TEST', text: '✓ pytest 24/24 unit tests passed in 0.18s' },
    { tag: 'DONE', text: 'Refactor and regression verification converged cleanly' }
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

    function cancelLoops() {
      runId++;
      if (rafHandle) { cancelAnimationFrame(rafHandle); rafHandle = 0; }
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
          playCurrent();
        });
      });
      root.querySelector('#dcReplayBtn')?.addEventListener('click', () => playCurrent());
    }

    /* ==================== TAB 1: WORD（左右分栏：词块全句并行 vs. 逐词串行） ==================== */
    async function runWord(stage, myId) {
      const en = isEn();
      const words = en ? WORD_EN : WORD_ZH;
      const noisePool = en ? NOISE_CODE : NOISE_ZH;
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
              <span class="dc-pane-tag diff">${en ? 'Parallel Generation' : '全句并行生成'}</span>
            </div>
            <div class="dc-tokens" id="dcWToksL">
              ${words.map(() => `<span class="dc-tok noise">···</span>`).join('')}
            </div>
            <div class="dc-progress"><i class="diff" id="dcWBarL" style="width:0%"></i></div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note">${en ? 'All token positions predicted and refined simultaneously' : '全部位置同时预测，4 轮并行写定整句'}</span>
              <div class="dc-metric inline diff"><strong id="dcWStatL">0</strong><span>${en ? 'rounds' : '轮并行'}</span></div>
            </div>
          </div>

          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
              <span class="dc-pane-tag ar">${en ? 'Sequential Token-by-Token' : '逐字串行生成'}</span>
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

      // 每个词块对应的收敛轮次（非严格左到右，分散在 1..4 轮）
      const lockAt = words.map((_, i) => 1 + ((i * 5 + 2) % 4));

      // 并行启动左侧扩散（4 轮快速收敛 ~1.0s）与右侧自回归（12 步缓慢吐出 ~3.6s）
      const leftTask = (async () => {
        for (let round = 1; round <= 4; round++) {
          if (!ok()) return;
          // 每轮中非定稿词块做 3 帧动态字符跳变（非马赛克）
          for (let sub = 0; sub < 3; sub++) {
            if (!ok()) return;
            elsL.forEach((el, i) => {
              if (round > lockAt[i] || (round === lockAt[i] && sub === 2)) {
                el.textContent = words[i];
                el.className = 'dc-tok ' + (round === lockAt[i] ? 'fresh' : 'done');
              } else {
                const len = Math.max(1, words[i].length);
                let s = '';
                for (let k = 0; k < Math.min(len, 4); k++) s += pick(noisePool, i * 17 + round * 7 + sub * 11 + k * 5);
                el.textContent = s;
                el.className = 'dc-tok morph';
              }
            });
            await sleep(75);
          }
          if (!ok()) return;
          statL.textContent = String(round);
          barL.style.width = `${round * 25}%`;
          await sleep(60);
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
          await sleep(270);
        }
        if (!ok()) return;
        if (elsR.length) elsR[elsR.length - 1].className = 'dc-tok ar-done';
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 2: CODE（参考 Inception 图 1 左右分栏） ==================== */
    async function runCode(stage, myId) {
      const en = isEn();
      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
              <span class="dc-pane-tag diff">${en ? 'Parallel Block Denoising' : '全局并行去噪'}</span>
            </div>
            <pre class="dc-code" id="dcCodeL"></pre>
            <div class="dc-metric diff">
              <strong id="dcCodeNumL">0</strong>
              <span>${en ? 'iterations' : '轮迭代'}</span>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
              <span class="dc-pane-tag ar">${en ? 'Left-to-Right Decoding' : '逐词串行解码'}</span>
            </div>
            <pre class="dc-code" id="dcCodeR"></pre>
            <div class="dc-metric ar">
              <strong id="dcCodeNumR">0</strong>
              <span>${en ? 'iterations' : '轮迭代'}</span>
            </div>
          </div>
        </div>
      `;

      const elL = stage.querySelector('#dcCodeL');
      const elR = stage.querySelector('#dcCodeR');
      const numL = stage.querySelector('#dcCodeNumL');
      const numR = stage.querySelector('#dcCodeNumR');
      const ok = () => myId === runId;

      // 将 10 行拆成 token 片段用于非严格绑定动态扩散
      const tokenized = CODE_LINES.map((ln, li) => {
        const parts = ln.match(/\s+|[A-Za-z_]\w*|\d+|[^\sA-Za-z0-9_]/g) || [ln];
        return parts.map((p, pi) => ({
          text: p,
          ws: /^\s+$/.test(p),
          lockStep: 1 + ((li * 5 + pi * 7) % 14)
        }));
      });

      const leftTask = (async () => {
        for (let step = 1; step <= 14; step++) {
          if (!ok()) return;
          const html = tokenized.map((line, li) => {
            const inner = line.map((tk, pi) => {
              if (tk.ws) return tk.text;
              if (step > tk.lockStep) return highlightPy(tk.text);
              if (step === tk.lockStep) return `<span class="dc-fresh-tok">${esc(tk.text)}</span>`;
              // 非严格绑定动态字符（跳变随机符号/标识符，绝不是模糊马赛克）
              const len = Math.max(1, Math.min(tk.text.length, 6));
              let scr = '';
              for (let k = 0; k < len; k++) scr += pick(NOISE_CODE, li * 31 + pi * 13 + step * 19 + k * 7);
              return `<span class="dc-noise-tok">${esc(scr)}</span>`;
            }).join('');
            return `<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${inner}</span></div>`;
          }).join('');
          elL.innerHTML = html;
          numL.textContent = String(step);
          await sleep(85);
        }
        if (!ok()) return;
        elL.innerHTML = CODE_LINES.map((ln, li) => `<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${highlightPy(ln)}</span></div>`).join('');
      })();

      // 右侧自回归：逐 token 缓慢爬行，对应 87 次串行前向
      const allTokens = [];
      tokenized.forEach((line, li) => {
        line.forEach(tk => { if (!tk.ws) allTokens.push({ li, tk }); });
      });
      const flatText = CODE_LINES.join('\n');
      const totalChars = flatText.length;

      const rightTask = (async () => {
        const totalIters = 87;
        for (let it = 1; it <= totalIters; it++) {
          if (!ok()) return;
          const cut = Math.round((it / totalIters) * totalChars);
          const curLines = flatText.slice(0, cut).split('\n');
          elR.innerHTML = CODE_LINES.map((_, li) => {
            const txt = curLines[li] || '';
            const isCur = li === curLines.length - 1 && it < totalIters;
            return `<div class="dc-cl"><i class="dc-ln">${li + 1}</i><span>${highlightPy(txt)}${isCur ? '<span class="dc-caret"></span>' : ''}</span></div>`;
          }).join('');
          numR.textContent = String(it);
          await sleep(52);
        }
      })();

      await Promise.all([leftTask, rightTask]);
    }

    /* ==================== TAB 3: AGENTS（参考 Inception 图 3 左右分栏日志） ==================== */
    async function runAgents(stage, myId) {
      const en = isEn();
      const rows = en ? AGENT_EN : AGENT_ZH;
      const noisePool = en ? NOISE_CODE : NOISE_ZH;

      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion' : 'Westlake 扩散模型'}</b>
              <span class="dc-pane-tag diff">${en ? 'Parallel Tool Orchestration' : '多步并行调度'}</span>
            </div>
            <div class="dc-logs" id="dcLogL"></div>
            <div class="dc-metric diff">
              <strong id="dcAgTimeL">0.0s</strong>
              <span>${en ? 'elapsed' : '总耗时'}</span>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Model' : '传统自回归模型'}</b>
              <span class="dc-pane-tag ar">${en ? 'Sequential Execution' : '单步串行执行'}</span>
            </div>
            <div class="dc-logs" id="dcLogR"></div>
            <div class="dc-metric ar">
              <strong id="dcAgTimeR">0.0s</strong>
              <span>${en ? 'elapsed' : '总耗时'}</span>
            </div>
          </div>
        </div>
      `;

      const logL = stage.querySelector('#dcLogL');
      const logR = stage.querySelector('#dcLogR');
      const timeL = stage.querySelector('#dcAgTimeL');
      const timeR = stage.querySelector('#dcAgTimeR');
      const ok = () => myId === runId;

      // 左侧扩散：多步同步快速起草并在 7 个微步内全局收敛（展示 2.1s）
      const leftTask = (async () => {
        const steps = 7;
        for (let s = 1; s <= steps; s++) {
          if (!ok()) return;
          logL.innerHTML = rows.map((r, ri) => {
            const lockAt = 2 + Math.floor((ri * 5) / rows.length);
            const settled = s >= lockAt;
            let body = r.text;
            if (!settled) {
              const chars = Array.from(r.text);
              body = chars.map((ch, ci) => {
                if (/[\s✓/().\-+0-9]/.test(ch)) return ch;
                return (ci + s * 3) % 3 === 0 ? ch : pick(noisePool, ri * 17 + ci * 7 + s * 11);
              }).join('');
            }
            const cls = settled ? (ri === rows.length - 1 ? 'done hi' : 'done') : 'morph';
            return `<div class="dc-log-row ${cls}"><span class="dc-log-tag diff">${r.tag}</span><span>${esc(body)}</span></div>`;
          }).join('');
          timeL.textContent = (s * 0.3).toFixed(1) + 's';
          await sleep(170);
        }
        if (!ok()) return;
        logL.innerHTML = rows.map((r, ri) => `<div class="dc-log-row done${ri === rows.length - 1 ? ' hi' : ''}"><span class="dc-log-tag diff">${r.tag}</span><span>${esc(r.text)}</span></div>`).join('');
        timeL.textContent = '2.1s';
      })();

      // 右侧自回归：逐行逐字缓慢吐出（展示 11.8s）
      const rightTask = (async () => {
        const totalChars = rows.reduce((a, r) => a + r.text.length, 0);
        const ticks = 59;
        for (let tk = 1; tk <= ticks; tk++) {
          if (!ok()) return;
          let budget = Math.round((tk / ticks) * totalChars);
          const html = [];
          for (let ri = 0; ri < rows.length; ri++) {
            if (budget <= 0) break;
            const r = rows[ri];
            const slice = r.text.slice(0, budget);
            const isTyping = budget < r.text.length;
            budget -= r.text.length;
            html.push(`<div class="dc-log-row ar-done"><span class="dc-log-tag ar">${r.tag}</span><span>${esc(slice)}${isTyping ? '<span class="dc-caret"></span>' : ''}</span></div>`);
          }
          logR.innerHTML = html.join('');
          timeR.textContent = ((tk / ticks) * 11.8).toFixed(1) + 's';
          await sleep(75);
        }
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
              <span class="dc-pane-tag diff">${en ? 'All 51 Cells Updated Together' : '51 格同步并行修正'}</span>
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
              <span class="dc-pane-tag ar">${en ? 'Cell-by-Cell Backtracking' : '逐格串行试错回溯'}</span>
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

    /* ==================== TAB 5: EMBODIED（整段动作块平滑规划 vs. 逐帧串行停顿） ==================== */
    function runEmbodied(stage, myId) {
      const en = isEn();
      const buildSceneSvg = (prefix, color, isDiff) => `
        <svg class="dc-emb-svg" viewBox="0 0 420 225" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- 等轴桌面 -->
          <path d="M24 166 L195 108 L396 154 L222 214 Z" fill="#f8fafc" stroke="#dbe3ef" stroke-width="1.2"/>
          <path d="M24 166 L222 214 L222 221 L24 173 Z" fill="#eef2f8"/>
          <path d="M222 214 L396 154 L396 161 L222 221 Z" fill="#e2e8f0"/>
          <!-- 左侧起始底座 -->
          <ellipse cx="110" cy="156" rx="22" ry="11" fill="#f1f5f9" stroke="#cbd5e1" stroke-dasharray="3 2.5"/>
          <text x="110" y="182" text-anchor="middle" fill="#64748b" font-size="10">${en ? 'Start' : '起始位'}</text>
          <!-- 右侧目标托盘 -->
          <ellipse cx="304" cy="154" rx="34" ry="16" fill="${isDiff ? '#eef4ff' : '#f1f5f9'}" stroke="${color}" stroke-width="1.4"/>
          <ellipse cx="304" cy="154" rx="24" ry="11" fill="none" stroke="${color}" stroke-opacity="0.35" stroke-dasharray="3 2"/>
          <text x="304" y="184" text-anchor="middle" fill="${color}" font-size="10" font-weight="600">${en ? 'Target Tray' : '目标托盘'}</text>
          <!-- 预测轨迹线 -->
          <path id="${prefix}Path" d="${isDiff ? 'M110 144 C146 60, 268 56, 304 142' : 'M110 144 L140 112 L168 122 L202 88 L234 108 L266 96 L288 126 L304 142'}"
                stroke="${color}" stroke-width="${isDiff ? '2.2' : '1.6'}" stroke-dasharray="${isDiff ? '0' : '4 3'}" stroke-opacity="${isDiff ? '0.85' : '0.6'}" fill="none"/>
          <!-- 8 个动作块节点 -->
          <g id="${prefix}Dots"></g>
          <!-- 机械臂连杆与夹爪 -->
          <g id="${prefix}Arm">
            <rect x="34" y="128" width="26" height="14" rx="4" fill="#334155"/>
            <line id="${prefix}Link1" x1="47" y1="128" x2="88" y2="74" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
            <line id="${prefix}Link2" x1="88" y1="74" x2="110" y2="122" stroke="#64748b" stroke-width="4.5" stroke-linecap="round"/>
            <circle id="${prefix}Joint" cx="88" cy="74" r="5" fill="#fff" stroke="#334155" stroke-width="2"/>
            <path id="${prefix}Grip" d="M102 122 L102 132 M118 122 L118 132 M102 122 L118 122" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
          </g>
          <!-- 桌面杯子 -->
          <g id="${prefix}Cup" transform="translate(110, 144)">
            <ellipse cx="0" cy="7" rx="11" ry="5" fill="rgba(15,23,42,.12)"/>
            <path d="M-9 -12 L-7 6 C-7 9 7 9 7 6 L9 -12 Z" fill="#fff" stroke="${color}" stroke-width="1.5"/>
            <ellipse cx="0" cy="-12" rx="9" ry="4" fill="${isDiff ? '#dbeafe' : '#e2e8f0'}" stroke="${color}" stroke-width="1.4"/>
          </g>
        </svg>
      `;

      stage.innerHTML = `
        <div class="dc-split">
          <div class="dc-pane diff">
            <div class="dc-pane-hd">
              <span class="dc-dot diff"></span>
              <b>${en ? 'Westlake Diffusion Policy' : 'Westlake 扩散策略'}</b>
              <span class="dc-pane-tag diff">${en ? '8-Step Action Chunk' : '一次预测 8 步动作块'}</span>
            </div>
            ${buildSceneSvg('dcEmbL', '#0048ff', true)}
            <div class="dc-chunk-bars diff" id="dcBarsL">${'<i></i>'.repeat(8)}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note" id="dcEmbNoteL">${en ? 'Continuous smooth trajectory planned in 1 pass' : '整段平滑轨迹一次成型，零停顿落盘'}</span>
              <div class="dc-metric inline diff"><strong id="dcEmbNumL">1.4s</strong><span>${en ? '1 chunk plan' : '1 次整段规划'}</span></div>
            </div>
          </div>
          <div class="dc-pane ar">
            <div class="dc-pane-hd">
              <span class="dc-dot ar"></span>
              <b>${en ? 'Autoregressive Policy' : '传统自回归策略'}</b>
              <span class="dc-pane-tag ar">${en ? 'Myopic Step-by-Step' : '逐帧串行预测'}</span>
            </div>
            ${buildSceneSvg('dcEmbR', '#64748b', false)}
            <div class="dc-chunk-bars ar" id="dcBarsR">${'<i></i>'.repeat(8)}</div>
            <div class="dc-pane-foot">
              <span class="dc-foot-note" id="dcEmbNoteR">${en ? 'Pausing to re-predict after each micro-step…' : '每步需重新等待预测，轨迹停顿抖动'}</span>
              <div class="dc-metric inline ar"><strong id="dcEmbNumR">0.0s</strong><span>${en ? '8 serial steps' : '8 次串行预测'}</span></div>
            </div>
          </div>
        </div>
      `;

      const barsL = Array.from(stage.querySelectorAll('#dcBarsL i'));
      const barsR = Array.from(stage.querySelectorAll('#dcBarsR i'));
      const cupL = stage.querySelector('#dcEmbLCup');
      const cupR = stage.querySelector('#dcEmbRCup');
      const l1L = stage.querySelector('#dcEmbLLink1'), l2L = stage.querySelector('#dcEmbLLink2'), jL = stage.querySelector('#dcEmbLJoint'), gL = stage.querySelector('#dcEmbLGrip');
      const l1R = stage.querySelector('#dcEmbRLink1'), l2R = stage.querySelector('#dcEmbRLink2'), jR = stage.querySelector('#dcEmbRJoint'), gR = stage.querySelector('#dcEmbRGrip');
      const dotsL = stage.querySelector('#dcEmbLDots'), dotsR = stage.querySelector('#dcEmbRDots');
      const numL = stage.querySelector('#dcEmbNumL'), numR = stage.querySelector('#dcEmbNumR');

      // 8 步平滑贝塞尔采样（左侧扩散）
      const bez = (t) => {
        const u = 1 - t;
        const x = u*u*u*110 + 3*u*u*t*146 + 3*u*t*t*268 + t*t*t*304;
        const y = u*u*u*144 + 3*u*u*t*60 + 3*u*t*t*56 + t*t*t*142;
        return [x, y];
      };
      // 8 步折线抖动采样（右侧自回归）
      const arPts = [[110,144],[140,112],[168,122],[202,88],[234,108],[266,96],[288,126],[304,142]];

      // 左侧 8 个控制点在起始瞬间一次性点亮（整段规划）
      dotsL.innerHTML = Array.from({ length: 8 }, (_, i) => {
        const [x, y] = bez(i / 7);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#0048ff" fill-opacity="0.9"/>`;
      }).join('');

      function poseArm(l1, l2, jt, gp, x, y) {
        const bx = 47, by = 128;
        const gx = x, gy = y - 18;
        const mx = (bx + gx) * 0.5 - 12;
        const my = Math.min(by, gy) - 42;
        l1.setAttribute('x2', mx.toFixed(1)); l1.setAttribute('y2', my.toFixed(1));
        l2.setAttribute('x1', mx.toFixed(1)); l2.setAttribute('y1', my.toFixed(1));
        l2.setAttribute('x2', gx.toFixed(1)); l2.setAttribute('y2', gy.toFixed(1));
        jt.setAttribute('cx', mx.toFixed(1)); jt.setAttribute('cy', my.toFixed(1));
        gp.setAttribute('d', `M${(gx - 8).toFixed(1)} ${gy.toFixed(1)} L${(gx - 8).toFixed(1)} ${(gy + 10).toFixed(1)} M${(gx + 8).toFixed(1)} ${gy.toFixed(1)} L${(gx + 8).toFixed(1)} ${(gy + 10).toFixed(1)} M${(gx - 8).toFixed(1)} ${gy.toFixed(1)} L${(gx + 8).toFixed(1)} ${gy.toFixed(1)}`);
      }

      const startT = performance.now();
      const DUR_L = 1400;
      const DUR_R = 5200;

      function tick(now) {
        if (myId !== runId) return;
        const elap = now - startT;

        // 左侧扩散：丝滑单次缓动完成
        const pL = Math.min(1, elap / DUR_L);
        const eL = pL < 0.5 ? 2 * pL * pL : 1 - Math.pow(-2 * pL + 2, 2) / 2;
        const [xL, yL] = bez(eL);
        cupL.setAttribute('transform', `translate(${xL.toFixed(1)}, ${yL.toFixed(1)})`);
        poseArm(l1L, l2L, jL, gL, xL, yL);
        const doneL = Math.min(8, Math.max(1, Math.ceil(pL * 8)));
        barsL.forEach((b, i) => b.classList.toggle('on', i < doneL));
        numL.textContent = (pL * 1.4).toFixed(1) + 's';

        // 右侧自回归：每一步前进后强制停顿 45% 时长模拟串行推理等待
        const pR = Math.min(1, elap / DUR_R);
        const segFloat = pR * 7;
        const segIdx = Math.min(6, Math.floor(segFloat));
        const segFrac = segFloat - segIdx;
        // 前 45% 卡顿等待推理，后 55% 移动到下一点
        const moveFrac = segFrac < 0.45 ? 0 : (segFrac - 0.45) / 0.55;
        const a = arPts[segIdx], b = arPts[segIdx + 1];
        const xR = pR >= 1 ? arPts[7][0] : a[0] + (b[0] - a[0]) * moveFrac;
        const yR = pR >= 1 ? arPts[7][1] : a[1] + (b[1] - a[1]) * moveFrac;
        cupR.setAttribute('transform', `translate(${xR.toFixed(1)}, ${yR.toFixed(1)})`);
        poseArm(l1R, l2R, jR, gR, xR, yR);
        const doneR = Math.min(8, Math.floor(segFloat) + 1);
        barsR.forEach((bEl, i) => bEl.classList.toggle('on', i < doneR));
        dotsR.innerHTML = arPts.slice(0, doneR).map(pt => `<circle cx="${pt[0]}" cy="${pt[1]}" r="2.8" fill="#64748b"/>`).join('');
        numR.textContent = (pR * 5.8).toFixed(1) + 's';

        if (pR < 1) {
          rafHandle = requestAnimationFrame(tick);
        }
      }
      rafHandle = requestAnimationFrame(tick);
    }

    function playCurrent() {
      cancelLoops();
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

    // 首次进入视口自动播放
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible && !startedOnce) {
          startedOnce = true;
          playCurrent();
        }
      }, { threshold: 0.18 }).observe(root);
    } else {
      startedOnce = true;
      playCurrent();
    }

    // 先渲染首帧壳体（避免空白）
    renderShell();
    const initStage = root.querySelector('#dcStage');
    if (initStage && !startedOnce) {
      startedOnce = true;
      playCurrent();
    }

    window.addEventListener('xc:langchange', () => playCurrent());
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountCompare(document.getElementById('dcCompareMount'));
  });
})();
