/* ==========================================================================
   西湖心辰 · 重点研究站内深度解读（Kimi Research Blog 标准富文本）
   - 严格使用标准 CMS HTML 标签（h2 / h3 / p / ul / ol / blockquote / table / figure），
     不依赖定制前端组件，后续接入管理后台可直接沿用同一套富文本编辑器。
   - 内容基于对应已公开论文/技术报告、官方发布稿与 CC BY 4.0 配图整理，
     均注明实验与评测口径，不编造未公开指标。
   - 仅覆盖西湖心辰/西湖大学核心主导及联研核心发布，规避第三方/前东家职务论文风险。
   ========================================================================== */
(function () {
  'use strict';

  window.XC_RESEARCH_BLOGS = {
    /* 1. Duo — Reciprocal World Model (arXiv:2611.15131, 2026.11) */
    P002: {
      zh: `
        <h2>为什么要提出「双向世界模型」？</h2>
        <p>过去几年里，世界模型（World Models）大多聚焦于模拟外部物理环境的演化，往往把「推理」与「交互决策」当作挂在模型外部的控制模块，而非世界本身的组成部分。与此同时，大多数对话与多模态系统仍然沿用「听完再想、想完再说」的半双工（half-duplex）轮替流水线，在面对真实世界连续不断的视听输入时，很难做出自然打断、边听边回应或实时协同等交互行为。</p>
        <blockquote>在双向世界模型（Reciprocal World Model, RWM）的公式化视角下，<strong>智能体自身的认知意图</strong>与<strong>外部物理世界的视听演化</strong>同等基础，共同构成可交互的世界。</blockquote>
        <p>基于这一范式，西湖心辰与蚂蚁技术研究院于 2026 年 11 月联合提出 <strong>Duo v1</strong>——一个面向全双工实时交互的双向世界模型，在持续感知用户语音与视频流的同时，实时推理参与时机并同步生成连贯的音视频回应。</p>

        <h2>核心双模块架构：Intent × Realization</h2>
        <p>RWM 将真实世界中的全双工视听交互拆解为两个彼此耦合、同等核心的能力模块，并在统一的时间线上协同运转：</p>
        <h3>1. Intent 模块（持续认知与交互决策）</h3>
        <p>Intent 模块基于多模态大语言模型架构，承担高层认知推理与持续交互决策职责。它不同于传统仅把 LLM 用作扩散模型「静态指令解析器」的做法，而是在连续输入流中逐块（chunk-by-chunk）推理当前语境与用户行为，实时决定此刻应当<strong>继续倾听、顺势接话、主动插话引导还是保持静默</strong>。</p>
        <h3>2. Realization 模块（因果音视频联合生成）</h3>
        <p>Realization 模块采用基于流匹配（Flow Matching）训练的因果音视频扩散 Transformer（Causal Audiovisual Diffusion Transformer）。它以 Intent 模块持续输出的隐状态与同步控制词元为条件，实时合成高保真的声音韵律、口型、微表情与连续视频画面，确保认知意图与视听行为在时间轴上严丝合缝。</p>

        <h2>Duo v1 的三项关键技术设计</h2>
        <p>要在低延迟全双工流式场景下让自回归认知与扩散视听生成稳定协同，核心难点在于<strong>严格因果对齐</strong>与<strong>长程自滚动分布偏移</strong>。Duo v1 通过三项关键设计系统化解上述难题：</p>
        <table>
          <thead>
            <tr><th>核心机制</th><th>技术实现细节</th><th>解决的关键瓶颈</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>自回归 Intent 持续决策</strong></td>
              <td>将自回归建模扩展至全流程的持续交互推理与参与时机判断，而不仅限于给扩散模型解析单条静态指令</td>
              <td>让智能体在开放视听流中具备主动判断介入时机、自然打断与情绪承接的认知能力</td>
            </tr>
            <tr>
              <td><strong>统一时间线与分块因果同步</strong></td>
              <td>把视听流划分为同步时间块（例如 24fps 下 17 帧，约 0.71 秒连续视听块），构造块级条件（chunk-specific conditions）在同一时间线上对齐 Intent 与 Realization 词元，并通过模块专属与跨模块注意力掩码严格执行块内与跨块因果约束</td>
              <td>彻底杜绝模块窥探未来帧的信息泄漏，保证全双工流式生成过程中的低延迟因果同步与跨模态一致性</td>
            </tr>
            <tr>
              <td><strong>双路滚动蒸馏（Dual Rollout Distillation）</strong></td>
              <td>在自回归实时生成的 Intent 词元序列与 Realization 合成的音视频历史轨迹上联合开展双路滚动蒸馏训练</td>
              <td>缓解「训练用真值历史、推理用自生成历史」在两个模块间叠加放大的分布偏移（distribution shift）</td>
            </tr>
          </tbody>
        </table>

        <h2>全双工真实评测与能力边界</h2>
        <p>由于 Duo 面向的是自由、实时、双向的开放视听交互（例如用户实时向镜头展示物理物品、即时修改计划、协同视觉设计、玩视听互动游戏或在模型说话中途随时打断），传统的静态离线基准难以衡量真实交互质量。研究团队设计了面向真实双工体验的人工评测体系：</p>
        <ul>
          <li><strong>真实双工人工评测</strong>：围绕 <strong>30 场实时全双工真人交互会话</strong>，由人工评审基于 <strong>6 项二元评估准则</strong>对模型回复表现进行逐项打分。</li>
          <li><strong>已验证的核心表现</strong>：在语言结构完整性、语音清晰度、视觉身份一致性以及音画跨模态行为对齐等生成保真度维度上表现稳健；能够在实际会话中响应突发打断、同步处理视听流并动态调整交互姿态，无需键盘或鼠标介入。</li>
          <li><strong>典型交互场景</strong>：涵盖实时视觉引导、方案动态修改、协同创作、社交情绪陪伴与实时辅导等连续交互形态。</li>
          <li><strong>坦诚的能力边界与后续空间</strong>：评测同时指出，<strong>复杂快速打断下的内容语义响应度（Content Responsiveness）</strong>仍是当前最主要的提升空间——当用户语速突变、频繁抢话且画面信息剧烈变化时，实时语义追踪与意图切换偶发滞后。</li>
        </ul>

        <h2>开源资源与研究展望</h2>
        <p>研究团队已围绕 Duo 开放因果基座与蒸馏 Realization 权重及流式推理管线，为社区复现全双工音视频世界模型提供基础。通过将感知、意图决策与多模态生成整合进同一条因果时间线，Duo 为实时情感伴侣、多模态智能体与具身实时协作探索了一条区别于传统半双工流水线的新范式。</p>
      `,
      en: `
        <h2>Why a Reciprocal World Model?</h2>
        <p>Most existing world models concentrate on simulating external physical dynamics while leaving reasoning and interaction decisions to external control modules bolted outside the simulator. At the same time, mainstream conversational systems remain locked in half-duplex, turn-by-turn pipelines ("listen completely, think, then speak"), making spontaneous interruption and fluid live audiovisual collaboration difficult to achieve.</p>
        <blockquote>In the <strong>Reciprocal World Model (RWM)</strong> formulation, intelligence and physical reality are equally fundamental to what constitutes an interactive world.</blockquote>
        <p>Grounded in this perspective, Westlake Xinchen and Ant Research introduced <strong>Duo v1</strong> in November 2026—a full-duplex world model that continuously perceives live audiovisual streams while deciding when and how to respond in real time.</p>

        <h2>Dual-Module Architecture: Intent × Realization</h2>
        <p>RWM decomposes continuous full-duplex interaction into two tightly coupled, equally fundamental modules operating along a single timeline:</p>
        <h3>1. The Intent Module (Continuous Cognition &amp; Participation)</h3>
        <p>Built on a multimodal large language model backbone, the Intent Module handles high-level interaction cognition. Rather than acting merely as a static instruction parser for a downstream video generator, it reasons continuously chunk by chunk—deciding whether to <strong>keep listening, respond, naturally barge in, or remain silent</strong> as live audiovisual cues unfold.</p>
        <h3>2. The Realization Module (Causal Audiovisual Synthesis)</h3>
        <p>The Realization Module is a causal audiovisual diffusion transformer trained with Flow Matching. Conditioned on the hidden states and synchronization tokens emitted by Intent, it continuously generates coherent speech prosody, lip motion, facial expressions, and video dynamics aligned to the interaction state.</p>

        <h2>Three Key Technical Designs in Duo v1</h2>
        <p>Synchronizing autoregressive cognition with streaming audiovisual diffusion introduces two hard systems challenges: strict real-time causality and compounding distribution shift during rollouts. Duo v1 addresses both through three core mechanisms:</p>
        <table>
          <thead>
            <tr><th>Design</th><th>Technical Mechanism</th><th>Problem Addressed</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Continuous Autoregressive Intent</strong></td>
              <td>Applies autoregressive modeling directly to ongoing interaction reasoning and participation decisions instead of limiting it to prompt understanding</td>
              <td>Enables proactive turn-taking, live interruption handling, and affective responsiveness</td>
            </tr>
            <tr>
              <td><strong>Unified Timeline &amp; Chunk Synchronization</strong></td>
              <td>Segments streams into synchronized chunks (e.g., 17-frame chunks at 24 fps, ~0.71 s of motion/audio), builds chunk-specific conditions aligning Intent and Realization tokens on one timeline, and enforces module-specific causal attention masks both within and across chunks</td>
              <td>Prevents look-ahead leakage and preserves tight causal audiovisual synchronization under full-duplex streaming</td>
            </tr>
            <tr>
              <td><strong>Dual Rollout Distillation</strong></td>
              <td>Trains both modules jointly on autoregressively generated Intent tokens and synthesized audiovisual histories produced by Realization</td>
              <td>Mitigates compounding distribution shift across both modules over extended live rollouts</td>
            </tr>
          </tbody>
        </table>

        <h2>Live Full-Duplex Evaluation &amp; Current Headroom</h2>
        <p>Because Duo targets free-form bidirectional interaction—such as showing physical objects to the camera, revising plans mid-sentence, co-designing visuals, or interrupting spontaneously—static offline benchmarks fail to capture live responsiveness. The study therefore evaluates Duo through live interactive protocols:</p>
        <ul>
          <li><strong>Human Duplex Evaluation</strong>: Assessed across <strong>30 live real-time full-duplex sessions</strong> scored by human judges along <strong>six binary criteria</strong>.</li>
          <li><strong>Verified Strengths</strong>: Strong generation fidelity in linguistic structure, speech intelligibility, visual identity consistency, and cross-modal behavior alignment; reliably handles spontaneous interruptions while simultaneously processing live audio and video without mouse or keyboard input.</li>
          <li><strong>Qualitative Scenarios</strong>: Demonstrated across real-time plan revision, visual guidance, collaborative design, social support, and interactive coaching.</li>
          <li><strong>Identified Headroom</strong>: <strong>Content responsiveness</strong> under rapid, chaotic interruptions remains the primary challenge—tracking abrupt shifts in user intent across simultaneous speech and fast-changing visual streams can still lag occasionally.</li>
        </ul>

        <h2>Open Weights &amp; Research Direction</h2>
        <p>The team released causal base and distilled Realization checkpoints along with streaming inference pipelines so the community can study and extend full-duplex world modeling. By placing perception, continuous intent reasoning, and audiovisual generation on one causal timeline, Duo points toward more natural real-time companions and embodied interactive agents.</p>
      `
    },

    /* 2. LLaDA2.2 — Agentic dLLM via Levenshtein Editing (Technical Report, 2026.07) */
    P022: {
      zh: `
        <h2>从固定槽位走向自由长度的 Agentic 编辑</h2>
        <p>离散扩散语言模型（dLLM）通过迭代并行去噪打破了自回归逐字生成的速度天花板。但在迈向真实多轮代理（Agentic）任务与复杂软件工程场景时，此前两代机制仍面临明显瓶颈：标准 Mask-to-Token（M2T）只能在固定长度画布上填词，而 LLaDA 2.1 的 Token-to-Token（T2T）虽然支持原地替换，却依然受限于<strong>等长序列约束</strong>——当代码重构需要插入新分支、删除冗余逻辑或动态伸缩工具调用参数时，固定长度槽位会成为表达与纠错的硬瓶颈。</p>
        <blockquote><strong>LLaDA2.2</strong> 将经典的 <strong>Levenshtein 编辑原语</strong>引入离散扩散解码器，使模型在保持高吞吐并行生成的同时，能够在任意位置动态执行插入、删除与局部重写。</blockquote>

        <h2>Levenshtein 四原语编辑与 LCS 监督对齐</h2>
        <p>LLaDA2.2 在扩散词表中显式引入 <code>DELETE</code> 与 <code>INSERT</code> 控制词元，把一次并行扩散步扩展为完整的四类原子编辑操作：</p>
        <ul>
          <li><strong>KEEP（保留）</strong>：锁定中间草稿中已逻辑正确、无需变动的词元片段，避免重复改写；</li>
          <li><strong>SUBSTITUTE（替换）</strong>：对存在语义、语法或逻辑瑕疵的局部位置执行原地修正；</li>
          <li><strong>DELETE（删除）</strong>：直接消除重复、冗余或错误片段，动态压缩序列长度；</li>
          <li><strong>INSERT（插入）</strong>：在草稿任意位置开辟新槽位并补充细节、条件分支或函数调用参数，彻底解除定长画布限制。</li>
        </ul>
        <p>为了让扩散模型在训练期高效学会「什么时候该删、哪里该插」，团队基于<strong>最长公共子序列（Longest Common Subsequence, LCS）对齐</strong>，在中间生成草稿与目标真值序列之间自动推导出最小编辑路径作为监督标签，让草稿起草与结构编辑在统一训练目标下自然收敛。</p>

        <h2>128K 长上下文、Block Routing 与 L-EBPO 强化学习</h2>
        <p>围绕真实长程代理与代码库级任务，LLaDA2.2 同步推进了底层 MoE 架构与后训练强化学习的系统升级（开源发布 <code>LLaDA2.2-mini</code> 与 <code>LLaDA2.2-flash</code>）：</p>
        <ul>
          <li><strong>128K 渐进式长上下文预训练</strong>：通过渐进长上下文持续预训练将窗口扩展至 <strong>128K tokens</strong>，覆盖长程多轮工具调用、大型代码仓检索与跨文件编辑上下文。</li>
          <li><strong>Block Routing 块级专家路由</strong>：针对块级扩散解码中 MoE 专家激活开销偏高的问题，引入块级路由机制，在扩散块粒度上精准调控专家计算负载。</li>
          <li><strong>L-EBPO 代理强化学习</strong>：提出 <em>Levenshtein Editing ELBO-based Block-level Policy Optimization</em>，直接基于真实环境反馈奖励优化变长编辑轨迹，显著提升多步工具使用与代码修复成功率。</li>
        </ul>

        <h2>公开基准评测与并行吞吐表现</h2>
        <p>在 128K 上下文与标准代理脚手架（如 Claude Code 等）评测口径下，<strong>LLaDA2.2-flash</strong> 在软件工程修复、工具调用与复杂代理评测中展现出与主流自回归模型同台竞技的能力，同时保持块级并行解码的显著速度优势：</p>
        <table>
          <thead>
            <tr><th>评测维度</th><th>基准名称</th><th>LLaDA2.2-flash 公开表现</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>软件工程代码修复</strong></td><td>SWE-bench Verified</td><td><strong>49.28</strong></td></tr>
            <tr><td><strong>高难度软件工程</strong></td><td>SWE-bench Pro / Multilingual</td><td><strong>30.10</strong> / <strong>25.00</strong></td></tr>
            <tr><td><strong>多轮代理与工具交互</strong></td><td>τ²-Bench / PinchBench</td><td><strong>80.33</strong> / <strong>81.66</strong></td></tr>
            <tr><td><strong>综合代理执行</strong></td><td>Claw-Eval / MCP-Atlas</td><td><strong>64.22</strong> / <strong>46.21</strong></td></tr>
            <tr><td><strong>函数调用能力</strong></td><td>BFCL-V4</td><td><strong>60.78</strong>（mini 版 47.68）</td></tr>
            <tr><td><strong>并行解码吞吐</strong></td><td>SWE-bench / BFCL 等代理任务</td><td><strong>450 – 700+ TPS</strong></td></tr>
          </tbody>
        </table>

        <h2>在 LLaDA 演进脉络中的意义</h2>
        <p>从 LLaDA 8B 证明扩散范式可行、LLaDA-MoE 引入稀疏激活、LLaDA 2.0 扩展至 100B、LLaDA 2.1 引入等长 T2T 修正，到 LLaDA 2.2 落地变长 Levenshtein 编辑与 128K 代理强化学习，离散扩散语言模型正式从「高速文本生成器」演进为可承担真实多轮编程与工具协同的 Agentic 基础模型。</p>
      `,
      en: `
        <h2>From Fixed-Length Denoising to Variable-Length Agentic Editing</h2>
        <p>Discrete diffusion language models (dLLMs) unlock non-autoregressive parallel decoding, yet earlier generations faced a structural constraint in long-horizon agentic coding and tool use: Mask-to-Token (M2T) unmasking operates on a fixed-length canvas, and even LLaDA2.1's Token-to-Token (T2T) substitution cannot expand or shrink sequence length. Real code refactoring and multi-turn tool calling routinely require inserting new logic, pruning redundant fragments, and reshaping output structure mid-generation.</p>
        <blockquote><strong>LLaDA2.2</strong> integrates full <strong>Levenshtein editing</strong> directly into discrete diffusion decoding, allowing the model to dynamically alter both sequence length and structure while retaining parallel throughput.</blockquote>

        <h2>Four Primitive Edit Operations &amp; LCS Alignment</h2>
        <p>By introducing explicit <code>DELETE</code> and <code>INSERT</code> control tokens into the diffusion vocabulary, LLaDA2.2 unifies parallel drafting and variable-length editing into four atomic operations:</p>
        <ul>
          <li><strong>KEEP</strong>: Preserves already accurate draft tokens without unnecessary recomputation;</li>
          <li><strong>SUBSTITUTE</strong>: Repairs local semantic, logical, or syntactic flaws in place;</li>
          <li><strong>DELETE</strong>: Strips redundant, repetitive, or erroneous spans dynamically;</li>
          <li><strong>INSERT</strong>: Opens new token slots at arbitrary positions to add branches, explanations, or structured tool arguments.</li>
        </ul>
        <p>During training, supervision labels are automatically derived via <strong>Longest Common Subsequence (LCS)</strong> alignment between intermediate model drafts and ground-truth sequences, teaching the decoder minimal, accurate edit trajectories.</p>

        <h2>128K Long Context, Block Routing &amp; L-EBPO</h2>
        <p>Released across <code>LLaDA2.2-mini</code> and <code>LLaDA2.2-flash</code> MoE backbones, LLaDA2.2 pairs Levenshtein editing with three systems and post-training upgrades:</p>
        <ul>
          <li><strong>128K Context Extension</strong>: Progressive long-context continual pretraining extends the window to <strong>128K tokens</strong> for repository-scale editing and long-horizon multi-turn workflows.</li>
          <li><strong>Block Routing</strong>: Introduces diffusion block-level MoE routing to regulate expert computation overhead efficiently during parallel block decoding.</li>
          <li><strong>L-EBPO Agentic RL</strong>: Introduces <em>Levenshtein Editing ELBO-based Block-level Policy Optimization</em> to optimize variable-length editing policies directly from environmental rewards.</li>
        </ul>

        <h2>Published Benchmarks &amp; Parallel Throughput</h2>
        <p>Evaluated at 128K context with agentic scaffolds (including Claude Code), <strong>LLaDA2.2-flash</strong> delivers competitive software engineering and tool-use performance alongside high block-parallel decoding throughput:</p>
        <table>
          <thead>
            <tr><th>Category</th><th>Benchmark</th><th>LLaDA2.2-flash Reported Score</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Software Engineering</strong></td><td>SWE-bench Verified</td><td><strong>49.28</strong></td></tr>
            <tr><td><strong>Hard / Multilingual SWE</strong></td><td>SWE-bench Pro / Multilingual</td><td><strong>30.10</strong> / <strong>25.00</strong></td></tr>
            <tr><td><strong>Multi-Turn Agentic</strong></td><td>τ²-Bench / PinchBench</td><td><strong>80.33</strong> / <strong>81.66</strong></td></tr>
            <tr><td><strong>Tool &amp; Agent Execution</strong></td><td>Claw-Eval / MCP-Atlas</td><td><strong>64.22</strong> / <strong>46.21</strong></td></tr>
            <tr><td><strong>Function Calling</strong></td><td>BFCL-V4</td><td><strong>60.78</strong> (mini: 47.68)</td></tr>
            <tr><td><strong>Parallel Throughput</strong></td><td>SWE-bench / BFCL workloads</td><td><strong>450 – 700+ TPS</strong></td></tr>
          </tbody>
        </table>

        <h2>Significance in the LLaDA Lineage</h2>
        <p>Building sequentially on LLaDA 8B, LLaDA-MoE, 100B-scale LLaDA2.0, and T2T-enabled LLaDA2.1, LLaDA2.2 marks the transition of discrete diffusion models from fast parallel generators into capable, variable-length agentic reasoning and coding backbones.</p>
      `
    },

    /* 3. PsyCLIENT — Client Simulation via Conversational Trajectory Modeling (EMNLP 2026, CC BY 4.0) */
    P016: {
      zh: `
        <h2>为什么心理咨询需要「行为可控的来访者模拟」？</h2>
        <p>基于大语言模型的来访者模拟（Client Simulation），在新手心理咨询师临床练习、高质量咨询对话合成以及自动心理支持模型交互评测中都扮演着关键角色。但在真实落地中，现有模拟系统普遍存在三类瓶颈：</p>
        <ul>
          <li><strong>画像维度与多样性不足</strong>：多数方法只提供简短背景设定，覆盖议题窄、缺乏临床结构，难以反映真实来访者错综复杂的成长与关系背景；</li>
          <li><strong>行为落地薄弱</strong>：让通用大模型仅凭静态人设自由对话，模型往往过度配合、过早敞开心扉，缺少真实咨询中常见的防御（Defending）、困惑（Expressing Confusion）、确认与渐进自我暴露等动态交互行为；</li>
          <li><strong>中文高质量开放资源匮乏</strong>：学术界缺乏面向中文心理咨询场景的系统化来访者画像数据集。</li>
        </ul>

        <h2>核心框架：三元条件与对话轨迹建模</h2>
        <blockquote><strong>PsyCLIENT</strong> 的核心思想在于：不再让大模型对着静态人设即兴发挥，而是引入来自真实咨询的<strong>逐轮行为与内容轨迹</strong>，将静态人物画像转化为动态展开、行为可落地的来访者交互。</blockquote>
        <p>整个框架包含三个有机环节：（1）构建结构化来访者画像库 <strong>PsyCLIENT-CP</strong>；（2）从真实中文心理咨询语料中抽取带行为标注的对话轨迹；（3）在每轮生成中，将<strong>来访者画像 + 历史对话上下文 + 当前轮对话轨迹（目标行为标签与去敏参考内容）</strong>联合注入模拟模型。</p>
        <figure>
          <img src="assets/data/paper_img/psyclient/framework.png" alt="PsyCLIENT 三阶段自动来访者模拟框架示意图" loading="lazy">
          <figcaption>图 1 · Qiu 等，PsyCLIENT，EMNLP 2026（CC BY 4.0）：从画像构建、12 类来访者行为轨迹抽取到逐轮受控模拟的完整框架。</figcaption>
        </figure>
        <p>在轨迹抽取环节，团队基于真实中文咨询对话语料（原 550 段对话），筛选出对话轮次<strong>超过 30 轮</strong>的长程会话，去除了全部个人身份隐私信息后提炼出 <strong>324 条真实对话轨迹</strong>，并保留 <strong>12 类细粒度来访者行为标签</strong>（包括信息提供 <code>pi</code>、确认 <code>co</code>、表达困惑 <code>ec</code>、防御阻抗 <code>de</code> 等）。</p>

        <h2>PsyCLIENT-CP：120 份临床级中文来访者画像</h2>
        <p>为了保证画像的专业深度，团队综合了心理咨询临床常用记录与个案概念化体系——包括 <strong>SOAP 病程记录、咨询报告、初诊摄入表（Intake Forms）与个案概念化框架（Case Conceptualization）</strong>——邀请两位专业心理咨询师精心撰写了 <strong>120 份中文来访者画像</strong>，覆盖择偶、家庭冲突、情绪困扰、自杀意念等 <strong>60 类心理咨询议题</strong>。</p>
        <ul>
          <li>每份画像系统包含基本信息、诊断状态、症状表现、性格特质、外貌与日常习惯、成长环境、过往经历、人际关系与当前核心困扰；</li>
          <li>单份画像长度介于 <strong>1,421 至 7,740 字</strong>之间，平均长度 <strong>3,930 字</strong>（标准差 2,002 字），其中 <strong>89 份（74%）超过 2,000 中文字符</strong>，远超常规短提示人设。</li>
        </ul>
        <figure>
          <img src="assets/data/paper_img/psyclient/topics.png" alt="PsyCLIENT-CP 60 类咨询议题分布图" loading="lazy">
          <figcaption>图 2 · Qiu 等，PsyCLIENT，EMNLP 2026（CC BY 4.0）：PsyCLIENT-CP 在 60 类心理咨询议题上的画像分布（单份画像可涵盖多个议题）。</figcaption>
        </figure>

        <h2>专业咨询师评测与消融发现</h2>
        <p>研究围绕三个核心问题展开评估：<strong>真实感（RQ1）</strong>、<strong>30 轮长对话中专业咨询师能否分辨真人与 AI 来访者（RQ2）</strong>，以及<strong>对咨询师技能训练的实用价值（RQ3）</strong>。实验共有 <strong>24 位专业心理咨询师</strong>参与多维度评估，并在统一中文评测协议下采用拉丁方设计与 4 个代表性基线系统（AnnaAgent、ConsistentMI、Patient-Ψ、Roleplay-doh）进行严格盲测对照。</p>
        <table>
          <thead>
            <tr><th>模拟系统</th><th>流畅度 (↑)</th><th>情感表达 (↑)</th><th>连贯性 (↑)</th><th>语境恰当性 (↑)</th><th>整体真实感 (↑)</th></tr>
          </thead>
          <tbody>
            <tr><td>AnnaAgent</td><td>6.00</td><td>6.25</td><td>4.75</td><td>5.25</td><td>4.75</td></tr>
            <tr><td>ConsistentMI</td><td>4.50</td><td>5.00</td><td>3.50</td><td>3.75</td><td>3.50</td></tr>
            <tr><td>Patient-Ψ</td><td>6.00</td><td>4.75</td><td>5.25</td><td>5.25</td><td>4.25</td></tr>
            <tr><td>Roleplay-doh</td><td>4.75</td><td>5.00</td><td>4.50</td><td>5.00</td><td>4.75</td></tr>
            <tr><td><strong>PsyCLIENT（本文）</strong></td><td><strong>6.25</strong></td><td><strong>6.25</strong></td><td><strong>5.75</strong></td><td><strong>6.00</strong></td><td><strong>6.00</strong></td></tr>
          </tbody>
        </table>
        <ul>
          <li><strong>全面领先的真实感与训练价值</strong>：PsyCLIENT 在流畅度、连贯性、语境恰当性与整体真实感均获最高分（情感表达并列最高），并获得更高的咨询师训练实用性评价；</li>
          <li><strong>更高的「类人」盲测混淆率</strong>：在独立来源辨识任务中（见页面顶部图 3），PsyCLIENT 生成的对话相比全部基线更频繁地被专业咨询师判定为真实人类来访者交互；</li>
          <li><strong>消融实验结论</strong>：对比纯画像（<code>profile</code>）、追加参考内容（<code>+content</code>）与追加行为标签（<code>+behavior</code>）三个变体后发现，<strong>逐轮行为条件约束是真实感提升的最主要驱动力</strong>，而参考内容提供了有效的互补信息支撑。</li>
        </ul>

        <h2>研究局限与后续方向</h2>
        <p>论文同时客观指出，当前工作聚焦于<strong>单次咨询会谈</strong>内的来访者模拟，而真实的心理咨询往往跨越数周甚至数月的多会谈演进过程。将对话轨迹建模进一步拓展到跨会谈记忆、长期治疗联盟演化与多阶段咨询模拟，是团队后续推进的重点方向。</p>
      `,
      en: `
        <h2>Why Behavior-Grounded Client Simulation Matters</h2>
        <p>LLM-based client simulation enables scalable novice counselor training, high-quality counseling dialogue synthesis, and interactive evaluation of automated mental health systems. However, prior approaches face three core limitations:</p>
        <ul>
          <li><strong>Limited profile diversity</strong>: Short static prompts rarely reflect the rich life histories and clinical complexity of real counseling clients;</li>
          <li><strong>Weak behavioral grounding</strong>: Unconstrained role-play LLMs tend to be overly cooperative and articulate, missing realistic turn-by-turn behaviors such as hesitation, defending, or gradual disclosure;</li>
          <li><strong>Scarcity of open Chinese resources</strong>: Few open, clinically grounded Chinese client-profile benchmarks exist.</li>
        </ul>

        <h2>Framework: Conversational Trajectory Modeling</h2>
        <blockquote><strong>PsyCLIENT</strong> turns static client profiles into behavior-guided, dynamically unfolding counseling interactions by conditioning every turn on real-world conversational trajectories.</blockquote>
        <p>The framework comprises three components: (1) the structured <strong>PsyCLIENT-CP</strong> profile dataset, (2) real-world behavior-annotated conversational trajectories, and (3) an LLM simulator jointly conditioned on the <strong>client profile, dialogue history, and turn-level trajectory</strong> (target behavior labels plus de-identified reference content).</p>
        <figure>
          <img src="assets/data/paper_img/psyclient/framework.png" alt="Illustration of the PsyCLIENT conversational trajectory simulation framework" loading="lazy">
          <figcaption>Figure 1 · Qiu et al., PsyCLIENT, EMNLP 2026 (CC BY 4.0): Three-step client simulation pipeline from profile construction and 12-class behavior trajectory extraction to turn-by-turn conditioned simulation.</figcaption>
        </figure>
        <p>To build realistic trajectories, the authors filter dialogues exceeding <strong>30 turns</strong> from a 550-dialogue Chinese counseling corpus, strip personally identifiable information, and extract <strong>324 real-world conversational trajectories</strong> annotated with <strong>12 client behavior labels</strong> (such as <code>pi: Providing Information</code>, <code>co: Confirming</code>, <code>ec: Expressing Confusion</code>, and <code>de: Defending</code>).</p>

        <h2>PsyCLIENT-CP: 120 Clinically Grounded Chinese Profiles</h2>
        <p>Synthesizing clinical documentation schemas—including <strong>SOAP notes, counseling reports, intake forms, and case conceptualization</strong>—two professional counselors authored <strong>120 detailed Chinese client profiles</strong> spanning <strong>60 counseling topics</strong> (such as family conflict, relationships, and suicidal ideation).</p>
        <ul>
          <li>Each profile details demographics, diagnostic status, symptoms, personality traits, habits, developmental history, interpersonal relationships, and presenting concerns;</li>
          <li>Profiles span <strong>1,421 to 7,740 characters</strong> (mean <strong>3,930</strong>, SD 2,002), with <strong>89 of 120 (74%) exceeding 2,000 Chinese characters</strong>.</li>
        </ul>
        <figure>
          <img src="assets/data/paper_img/psyclient/topics.png" alt="Distribution of 60 counseling topics across PsyCLIENT-CP profiles" loading="lazy">
          <figcaption>Figure 2 · Qiu et al., PsyCLIENT, EMNLP 2026 (CC BY 4.0): Topic distribution across the 120 client profiles in PsyCLIENT-CP.</figcaption>
        </figure>

        <h2>Counselor Evaluations &amp; Ablation Insights</h2>
        <p>Evaluations involving <strong>24 professional counselors</strong> examine perceived authenticity (RQ1), expert human-vs-LLM source discrimination over 30-turn segments (RQ2), and counselor training utility (RQ3). Under an identical Chinese evaluation rubric with a Latin-square design, PsyCLIENT outperforms four adapted baselines—AnnaAgent, ConsistentMI, Patient-Ψ, and Roleplay-doh:</p>
        <table>
          <thead>
            <tr><th>Client Simulator</th><th>Fluency (↑)</th><th>Emotion (↑)</th><th>Coherence (↑)</th><th>Contextual Appropriateness (↑)</th><th>Overall Authenticity (↑)</th></tr>
          </thead>
          <tbody>
            <tr><td>AnnaAgent</td><td>6.00</td><td>6.25</td><td>4.75</td><td>5.25</td><td>4.75</td></tr>
            <tr><td>ConsistentMI</td><td>4.50</td><td>5.00</td><td>3.50</td><td>3.75</td><td>3.50</td></tr>
            <tr><td>Patient-Ψ</td><td>6.00</td><td>4.75</td><td>5.25</td><td>5.25</td><td>4.25</td></tr>
            <tr><td>Roleplay-doh</td><td>4.75</td><td>5.00</td><td>4.50</td><td>5.00</td><td>4.75</td></tr>
            <tr><td><strong>PsyCLIENT (Ours)</strong></td><td><strong>6.25</strong></td><td><strong>6.25</strong></td><td><strong>5.75</strong></td><td><strong>6.00</strong></td><td><strong>6.00</strong></td></tr>
          </tbody>
        </table>
        <ul>
          <li><strong>Higher Authenticity &amp; Utility</strong>: Achieves the highest mean scores in Fluency, Coherence, Contextual Appropriateness, and Overall Authenticity (tying the top baseline on Emotional Expressiveness), alongside higher training utility ratings;</li>
          <li><strong>Expert Source Discrimination</strong>: As illustrated in Figure 3 at the top of this page, PsyCLIENT dialogues are more frequently classified as genuine human-client interactions than all baseline methods;</li>
          <li><strong>Ablation Takeaway</strong>: Comparing <code>profile</code>, <code>+content</code>, and <code>+behavior</code> variants shows that <strong>turn-level behavior conditioning delivers the primary gain</strong>, while reference content provides complementary grounding.</li>
        </ul>

        <h2>Limitations &amp; Future Work</h2>
        <p>The current study focuses on simulating a single counseling session, whereas real-world psychotherapy unfolds across multiple sessions over time. Extending trajectory modeling to longitudinal multi-session memory and evolving therapeutic alliances remains an important next step.</p>
      `
    },

    /* 4. LLaDA2.1 — Speeding Up Text Diffusion via Token Editing (arXiv:2602.08676, 2026.02) */
    P011: {
      zh: `
        <h2>扩散语言模型的「速度—质量」经典权衡</h2>
        <p>在 LLaDA2.0 证明千亿参数级块级扩散模型的可扩展性后，社区在真实推理部署中很快遇到了核心矛盾：传统的掩码扩散仅依赖 <strong>Mask-to-Token（M2T）</strong>单向解掩码——一旦某个词元在早期轮次被写定，就无法再反悔修正。这迫使推理策略陷入两难：调低置信度阈值可以一次吐出更多词元、大幅提速，但容易固化局部错误；调高阈值能稳住质量，却大幅损失并行加速红利。</p>
        <blockquote><strong>LLaDA2.1</strong> 引入「起草即编辑（Draft-and-Edit）」范式，将 <strong>Token-to-Token（T2T）词元原地编辑</strong>无缝织入 M2T 解码流程，首次允许扩散模型在生成过程中主动重写已落定词元。</blockquote>

        <h2>M2T × T2T 联合阈值解码与双模式形态</h2>
        <p>通过将 M2T 填充阈值与 T2T 修正阈值统一为可配置解码机制，同一个 LLaDA2.1 模型无需重新训练即可按业务场景在两种鲜明形态间切换（开源提供 <strong>LLaDA2.1-Mini 16B</strong> 与 <strong>LLaDA2.1-Flash 100B</strong> 两个 MoE 版本）：</p>
        <table>
          <thead>
            <tr><th>解码模式</th><th>核心阈值策略</th><th>机制特点与典型场景</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Speedy Mode（S 模式）</strong></td>
              <td>激进降低 M2T 填充阈值，同时开启 T2T 后置精修</td>
              <td>先以极高并行度快速起草整块文本，再依靠 T2T 实时捕捉并修复低置信度错字与语法偏差，面向高吞吐实时代码与对话场景</td>
            </tr>
            <tr>
              <td><strong>Quality Mode（Q 模式）</strong></td>
              <td>采用更保守的高精度 M2T 阈值并配合 T2T 校准</td>
              <td>在保持显著并行加速的前提下，优先保障复杂逻辑推理、数学与指令遵循的基准准确率</td>
            </tr>
          </tbody>
        </table>

        <h2>首个面向 dLLM 的大规模强化学习框架（EBPO）</h2>
        <p>自回归模型已广泛受益于 RL 后训练对齐，但在离散扩散语言模型上做大规模强化学习一直面临梯度估计不稳定的难题。LLaDA2.1 在扩展上下文窗口基础上，首次实现了专为 dLLM 设计的 <strong>EBPO（ELBO-based Block-level Policy Optimization）</strong> 大规模强化学习框架：</p>
        <ul>
          <li>基于证据下界（ELBO）构造块级策略梯度估计，解决多步并行去噪轨迹上的方差与稳定性问题；</li>
          <li>将强化学习信号直接对齐到长程逻辑推理、代码正确性与复杂指令遵循保真度上，显著缩小 dLLM 与同规模自回归模型在强推理任务上的差距。</li>
        </ul>

        <h2>33 项基准评测与极致代码生成吞吐</h2>
        <p>团队在涵盖知识、数学、推理、编程与代理的 <strong>33 项基准</strong>上系统评测了 LLaDA2.1。凭借块级并行架构与 S 模式「快速起草 + T2T 精修」机制，<strong>100B 规模的 LLaDA2.1-Flash</strong> 在复杂代码生成基准上展现出突破性的推理吞吐：</p>
        <table>
          <thead>
            <tr><th>代码评测基准</th><th>LLaDA2.1-Flash (100B) 公开吞吐表现</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>HumanEval+</strong></td><td>约 <strong>892 TPS</strong></td></tr>
            <tr><td><strong>BigCodeBench</strong></td><td>约 <strong>801 TPS</strong></td></tr>
            <tr><td><strong>LiveCodeBench</strong></td><td>约 <strong>663 TPS</strong></td></tr>
          </tbody>
        </table>
        <p>这些结果表明，一旦赋予扩散解码器「容错并原地改错」的能力，并行解码就可以安全地放宽激进阈值，在不牺牲代码可用性的前提下把非自回归架构的速度优势真正释放出来。</p>
      `,
      en: `
        <h2>Breaking the Speed–Quality Trade-Off in Diffusion Decoding</h2>
        <p>While LLaDA2.0 proved that block-diffusion language models scale cleanly to 100B parameters, conventional Mask-to-Token (M2T) unmasking leaves a structural bottleneck: once a token is committed, it cannot be revised. Aggressive thresholds unlock speed at the cost of compounding errors, whereas conservative thresholds protect quality by sacrificing parallelism.</p>
        <blockquote><strong>LLaDA2.1</strong> introduces a <strong>Draft-and-Edit</strong> paradigm that weaves <strong>Token-to-Token (T2T)</strong> in-place editing directly into M2T unmasking—allowing the model to catch and rewrite committed tokens dynamically.</blockquote>

        <h2>Joint Threshold Decoding &amp; Dual Operating Modes</h2>
        <p>Released in two open-source MoE sizes—<strong>LLaDA2.1-Mini (16B)</strong> and <strong>LLaDA2.1-Flash (100B)</strong>—LLaDA2.1 exposes a configurable M2T + T2T threshold interface yielding two distinct decoding personas from the same weights:</p>
        <table>
          <thead>
            <tr><th>Mode</th><th>Threshold Strategy</th><th>Behavior &amp; Ideal Use Cases</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Speedy Mode (S Mode)</strong></td>
              <td>Aggressively lowers M2T unmasking thresholds while relying on T2T editing downstream</td>
              <td>Drafts whole blocks at peak parallelism and lets T2T repair local slips in place—built for throughput-critical coding and live interaction</td>
            </tr>
            <tr>
              <td><strong>Quality Mode (Q Mode)</strong></td>
              <td>Applies conservative M2T thresholds alongside T2T refinement</td>
              <td>Maximizes benchmark accuracy on reasoning, math, and instruction following while preserving strong parallel efficiency</td>
            </tr>
          </tbody>
        </table>

        <h2>First Large-Scale RL Framework for dLLMs (EBPO)</h2>
        <p>Extending reinforcement learning post-training to discrete diffusion models requires stable gradient estimators across multi-step parallel trajectories. Underpinned by an expanded context window, LLaDA2.1 introduces <strong>EBPO (ELBO-based Block-level Policy Optimization)</strong>:</p>
        <ul>
          <li>Provides stable block-level gradient estimation grounded in diffusion ELBO bounds;</li>
          <li>Directly sharpens multi-step reasoning precision and instruction-following fidelity across complex tasks.</li>
        </ul>

        <h2>33-Benchmark Evaluation &amp; Peak Coding Throughput</h2>
        <p>Evaluated across <strong>33 benchmarks</strong> spanning knowledge, math, reasoning, and code, <strong>LLaDA2.1-Flash (100B)</strong> demonstrates substantial parallel token-per-second (TPS) throughput in Speedy Mode on coding workloads:</p>
        <table>
          <thead>
            <tr><th>Coding Benchmark</th><th>LLaDA2.1-Flash (100B) Reported Throughput</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>HumanEval+</strong></td><td>~<strong>892 TPS</strong></td></tr>
            <tr><td><strong>BigCodeBench</strong></td><td>~<strong>801 TPS</strong></td></tr>
            <tr><td><strong>LiveCodeBench</strong></td><td>~<strong>663 TPS</strong></td></tr>
          </tbody>
        </table>
        <p>By pairing fast parallel drafting with in-place self-correction, LLaDA2.1 shows that diffusion LLMs can safely push aggressive parallelism without trading away practical code reliability.</p>
      `
    },

    /* 5. LLaDA2.0 — Scaling Up Diffusion Language Models to 100B (arXiv:2512.15745, 2025.12) */
    P025: {
      zh: `
        <h2>为什么选择「AR 到 dLLM 系统转换」通向千亿规模？</h2>
        <p>自回归（AR）大语言模型长期受限于从左到右逐字生成的串行推理瓶颈。离散扩散语言模型（dLLM）虽然天然具备并行解码与双向上下文建模优势，但此前开源规模多停留在数亿至数十亿参数——如果从零随机初始化预训练一个 100B 级别的扩散模型，算力成本极高且难以复用多年积累的预训练知识生态。</p>
        <blockquote><strong>LLaDA2.0</strong> 提出以<strong>知识继承、渐进适配、效率优先</strong>为核心的系统化转换范式，将成熟预训练自回归模型平稳升级为 <strong>100B 总参数</strong>离散扩散语言模型。</blockquote>

        <h2>三阶段块级 WSD 转换训练方案</h2>
        <p>直接把单向因果掩码粗暴切换为全序列双向掩码会破坏预训练表示空间。为此，LLaDA2.0 设计了全新的<strong>三阶段块级 WSD（Warm-up / Stable / Decay）</strong>训练调度：</p>
        <table>
          <thead>
            <tr><th>训练阶段</th><th>块级扩散配置</th><th>核心目标</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. Warm-up（渐进扩块）</strong></td>
              <td>从 AR 权重出发，逐步放大块扩散尺寸（如 <code>1 → 4 → 32 → 64 → 4096</code>）</td>
              <td>在最大程度保留原有语言与世界知识的前提下，让注意力分布平滑适应块内双向去噪目标</td>
            </tr>
            <tr>
              <td><strong>2. Stable（全序列稳定训练）</strong></td>
              <td>开展大规模全序列离散扩散训练</td>
              <td>充分释放全局双向上下文建模与长程语义照应能力，夯实模型泛化上限</td>
            </tr>
            <tr>
              <td><strong>3. Decay（紧凑块收敛）</strong></td>
              <td>回落至紧凑尺寸的块级扩散设置</td>
              <td>精准对齐实际推理时的低延迟块级并行解码结构与 KV 缓存复用特性</td>
            </tr>
          </tbody>
        </table>

        <h2>后训练对齐与开源 MoE 双版本</h2>
        <p>在完成 WSD 预训练转换后，团队进一步通过 <strong>SFT（有监督微调）</strong> 与 <strong>DPO（直接偏好优化）</strong> 完成对话与指令对齐，面向开源社区发布两款实用化稀疏混合专家（MoE）扩散模型：</p>
        <ul>
          <li><strong>LLaDA2.0-mini（16B）</strong>：面向轻量部署与边缘/高并发推理的紧凑 MoE 扩散底座，也被进一步拓展至视觉语言 GUI Agent 等多模态下游研究（如 LLaDA-UI）；</li>
          <li><strong>LLaDA2.0-flash（100B）</strong>：千亿总参数规模开源扩散旗舰，系统验证离散扩散语言模型在前沿参数量下的 Scaling 可行性。</li>
        </ul>

        <h2>能力对标与置信度感知并行解码（CAP）</h2>
        <p>在涵盖通用知识、数学推理、代码生成（HumanEval / MBPP）与工具调用（BFCL）的综合评测中，<strong>LLaDA2.0-flash</strong> 展现出与同量级主流自回归指令模型相竞争的综合表现，在结构化语法与代码生成任务上尤为亮眼。配合团队提出的<strong>置信度感知并行解码（Confidence-Aware Parallel, CAP）</strong>策略，<code>LLaDA2.0-flash-CAP</code> 在不同硬件与解码配置下可实现高达约 <strong>2.1× 推理加速</strong>（吞吐突破 <strong>535+ TPS</strong>），为后续 LLaDA2.1 的词元编辑与 LLaDA2.2 的变长代理能力奠定了坚实的千亿底座。</p>
      `,
      en: `
        <h2>Scaling Discrete Diffusion LLMs to 100B via Systematic Conversion</h2>
        <p>Autoregressive (AR) LLMs face inherent left-to-right sequential decoding bottlenecks, yet training a 100B-parameter discrete diffusion LLM (dLLM) from scratch is computationally prohibitive. Guided by three principles—<strong>knowledge inheritance, progressive adaptation, and efficiency-aware design</strong>—<strong>LLaDA2.0</strong> systematically converts pre-trained AR models into frontier-scale diffusion language models.</p>
        <blockquote><strong>LLaDA2.0</strong> scales open-source discrete diffusion language models up to <strong>100B total parameters</strong>, bridging frontier-scale world knowledge with parallel block-diffusion decoding.</blockquote>

        <h2>Three-Phase Block-Level WSD Training Scheme</h2>
        <p>Abruptly switching a causal AR checkpoint to full-sequence bidirectional masking disrupts pre-trained representations. LLaDA2.0 solves this with a progressive 3-phase block-level Warmup–Stable–Decay (WSD) schedule:</p>
        <table>
          <thead>
            <tr><th>Phase</th><th>Block-Diffusion Schedule</th><th>Objective</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. Warm-up</strong></td>
              <td>Gradually expands block size from AR initialization (e.g., <code>1 → 4 → 32 → 64 → 4096</code>)</td>
              <td>Transitions attention smoothly into bidirectional denoising while preserving pre-trained AR knowledge</td>
            </tr>
            <tr>
              <td><strong>2. Stable</strong></td>
              <td>Large-scale full-sequence discrete diffusion training</td>
              <td>Unlocks global bidirectional context modeling and deep representation quality across sequences</td>
            </tr>
            <tr>
              <td><strong>3. Decay</strong></td>
              <td>Reverts to compact block-diffusion windows</td>
              <td>Aligns the converged model tightly with low-latency block-parallel inference</td>
            </tr>
          </tbody>
        </table>

        <h2>Post-Training Alignment &amp; Open MoE Variants</h2>
        <p>Following SFT and DPO post-training alignment, two instruction-tuned sparse Mixture-of-Experts (MoE) variants were open-sourced for practical deployment:</p>
        <ul>
          <li><strong>LLaDA2.0-mini (16B)</strong>: Lightweight sparse MoE diffusion variant suited for efficient deployment and multimodal extensions (such as vision-language GUI agents);</li>
          <li><strong>LLaDA2.0-flash (100B)</strong>: Frontier-scale 100B-parameter sparse MoE diffusion backbone validating dLLM scaling laws.</li>
        </ul>

        <h2>Evaluation &amp; Confidence-Aware Parallel (CAP) Decoding</h2>
        <p>Across general knowledge, reasoning, mathematics, code generation (HumanEval, MBPP), and agentic tool use (BFCL), <strong>LLaDA2.0-flash</strong> achieves performance competitive with comparable mainstream AR instruction models. Paired with <strong>Confidence-Aware Parallel (CAP)</strong> decoding, <code>LLaDA2.0-flash-CAP</code> delivers up to roughly <strong>2.1× generation speedup</strong> (scaling past <strong>535+ TPS</strong> depending on setup)—laying the 100B foundation directly extended by LLaDA2.1 and LLaDA2.2.</p>
      `
    },

    /* 6. dInfer — Efficient Inference Framework for dLLMs (arXiv:2510.08666, 2025.10) */
    P029: {
      zh: `
        <h2>打破扩散语言模型的「推理速度悖论」</h2>
        <p>理论上，扩散语言模型（dLLM）每轮可同时预测多个位置的词元，推理速度理应显著快于逐字生成的自回归（AR）模型。但现实中长期存在一个尴尬的「速度悖论」：自回归生态已有 vLLM、SGLang 等高度打磨的系统引擎，而 dLLM 缺少标准化、针对双向迭代去噪定制的推理框架，导致实测吞吐反而落后于成熟 AR 引擎。</p>
        <blockquote><strong>dInfer</strong> 是专为离散扩散语言模型打造的开源可扩展推理框架，将<strong>解码算法创新</strong>与<strong>底层 GPU 系统优化</strong>深度协同，首次把 dLLM 的理论并行度转化为远超同级自回归引擎的实测吞吐。</blockquote>

        <h2>四层模块化管线架构</h2>
        <p>dInfer 将扩散语言模型的完整推理生命周期清晰拆解为四个可独立扩展的核心模块，原生适配 LLaDA、LLaDA-MoE 及 LLaDA2 系列块级扩散模型：</p>
        <ul>
          <li><strong>Model（模型执行层）</strong>：封装密集模型与稀疏 MoE 扩散底座的前向计算，内置张量并行（TP）与专家并行（EP）等分布式加速支持；</li>
          <li><strong>Diffusion Iteration Manager（扩散迭代管理器）</strong>：统一编排多步去噪迭代与块级生成生命周期；</li>
          <li><strong>Decoding Strategy（解码策略层）</strong>：抽象词元置信度评估、掩码更新与并行接收策略，支持算法研究即插即用；</li>
          <li><strong>KV-Cache Manager（KV 缓存管理器）</strong>：针对双向扩散迭代中上下文局部演化特性设计专用缓存管理机制，消除冗余重算。</li>
        </ul>

        <h2>算法与系统协同优化要点</h2>
        <table>
          <thead>
            <tr><th>优化层级</th><th>核心技术</th><th>工程与质量收益</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>并行解码算法</strong></td>
              <td>分层解码（Hierarchical Decoding）与信用解码（Credit-based Decoding）</td>
              <td>缓解条件独立假设下一次性并行提交多个词元带来的语义耦合误差，兼顾高并行度与输出质量</td>
            </tr>
            <tr>
              <td><strong>双向缓存管理</strong></td>
              <td>邻域刷新 KV 缓存复用（Vicinity Refresh）</td>
              <td>针对迭代去噪导致的缓存陈旧问题执行精准局部刷新，既大幅复用历史计算又不损伤双向注意精度</td>
            </tr>
            <tr>
              <td><strong>GPU 系统执行</strong></td>
              <td>CUDA Graphs、PyTorch 编译优化（<code>torch.compile</code>）与循环展开（Loop Unrolling）</td>
              <td>大幅压缩多轮迭代下的 Python 调度开销与内核启动延迟，消除 CUDA 流气泡，充分榨干 H800 等集群算力</td>
            </tr>
          </tbody>
        </table>

        <h2>8× H800 实测性能基准</h2>
        <p>在 <strong>8× H800 GPU</strong>、<strong>LLaDA-MoE（batch size = 1）</strong> 的论文公开评测条件下，dInfer 在保持输出质量的前提下交出了突破性的吞吐表现：</p>
        <table>
          <thead>
            <tr><th>评测口径与对照</th><th>公开实测结果</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>HumanEval 单请求生成速度</strong></td><td>突破 <strong>1,100 tokens/s</strong></td></tr>
            <tr><td><strong>6 项标准基准平均吞吐</strong></td><td>平均超过 <strong>800 tokens/s</strong></td></tr>
            <tr><td><strong>对比既有 dLLM 加速方案（Fast-dLLM）</strong></td><td>实现约 <strong>10×</strong> 端到端加速且不掉点</td></tr>
            <tr><td><strong>对比同激活规模 vLLM 优化自回归模型（如 Qwen2.5-3B 级别）</strong></td><td>实现 <strong>2–3×</strong> 实测速度优势</td></tr>
          </tbody>
        </table>
        <p>作为面向 dLLM 的标准化开源推理引擎，dInfer 为社区验证新并行解码算法、部署大规模扩散语言模型提供了统一的工程基座。</p>
      `,
      en: `
        <h2>Solving the dLLM "Inference Speed Paradox"</h2>
        <p>In principle, diffusion large language models (dLLMs) decode multiple tokens per iteration and should outpace sequential autoregressive (AR) models. In practice, however, mature serving engines such as vLLM gave AR models a huge systems advantage while dLLMs lacked a dedicated inference stack—leaving non-autoregressive models paradoxically slower in wall-clock throughput.</p>
        <blockquote><strong>dInfer</strong> is an open-source, extensible inference framework built specifically for dLLMs—co-designing parallel decoding algorithms with low-level GPU systems optimizations to turn theoretical parallelism into real throughput.</blockquote>

        <h2>Four Modular Pipeline Components</h2>
        <p>dInfer cleanly separates diffusion LLM serving into four extensible modules supporting LLaDA, LLaDA-MoE, and LLaDA2 block-diffusion backbones:</p>
        <ul>
          <li><strong>Model</strong>: Runs dense and sparse MoE diffusion backbones with Tensor Parallelism (TP) and Expert Parallelism (EP);</li>
          <li><strong>Diffusion Iteration Manager</strong>: Coordinates multi-step denoising iterations and block-level execution loops;</li>
          <li><strong>Decoding Strategy</strong>: Encapsulates token selection, mask updates, and acceptance rules for pluggable algorithmic research;</li>
          <li><strong>KV-Cache Manager</strong>: Implements diffusion-aware caching to eliminate redundant computation across bidirectional denoising steps.</li>
        </ul>

        <h2>Algorithm–Systems Co-Design</h2>
        <table>
          <thead>
            <tr><th>Layer</th><th>Core Technique</th><th>Impact</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Decoding Algorithms</strong></td>
              <td>Hierarchical &amp; Credit-based parallel decoding</td>
              <td>Counteracts quality degradation under conditional-independence assumptions when committing multiple tokens in parallel</td>
            </tr>
            <tr>
              <td><strong>KV-Cache Management</strong></td>
              <td>Vicinity Refresh cache reuse</td>
              <td>Addresses bidirectional KV staleness during iterative updates via targeted local refresh without sacrificing fidelity</td>
            </tr>
            <tr>
              <td><strong>GPU Runtime</strong></td>
              <td>CUDA Graphs, <code>torch.compile</code> &amp; loop unrolling</td>
              <td>Eliminates framework overhead, kernel launch latency, and CUDA stream bubbles across iterative denoising steps</td>
            </tr>
          </tbody>
        </table>

        <h2>Reported Throughput Benchmarks (8× H800)</h2>
        <p>Evaluated in the paper on <strong>LLaDA-MoE at batch size 1</strong> on <strong>8× H800 GPUs</strong>:</p>
        <table>
          <thead>
            <tr><th>Benchmark / Baseline</th><th>Reported Performance</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>HumanEval Single-Request Throughput</strong></td><td>Surpasses <strong>1,100 tokens/s</strong></td></tr>
            <tr><td><strong>Average Across Six Benchmarks</strong></td><td>Over <strong>800 tokens/s</strong></td></tr>
            <tr><td><strong>vs. Fast-dLLM</strong></td><td>~<strong>10× speedup</strong> without quality degradation</td></tr>
            <tr><td><strong>vs. Comparable vLLM-Optimized AR Models (e.g., Qwen2.5-3B tier)</strong></td><td><strong>2–3× speedup</strong></td></tr>
          </tbody>
        </table>
        <p>By standardizing diffusion inference infrastructure, dInfer gives both researchers and production engineers a fast, modular platform for deploying open-source dLLMs.</p>
      `
    },

    /* 7. Value Residual Learning — ResFormer & SVFormer (ACL 2025, CC BY 4.0) */
    P040: {
      zh: `
        <h2>深层 Transformer 的注意力集中与词元信息衰减</h2>
        <p>标准 Transformer 架构长期依赖隐藏状态（Hidden States）上的残差连接来支撑深层网络训练。然而随着网络深度不断增加，多层自注意力反复混合会导致<strong>注意力集中（attention concentration）与过度平滑（over-smoothing）</strong>——最底层承载精细词义与位置特征的初始词元信息在深层中逐渐被稀释。</p>
        <p>学术界曾尝试引入全跨层注意力（Cross-Layer Attention, CLA）来让深层直接读取浅层特征，但跨层注意力的显存与计算代价过高。本文提出了一种极为轻量的替代思路：</p>
        <blockquote><strong>Value Residual Learning</strong> 不必昂贵地重算跨层注意力，只需在标准隐藏状态残差之外，直接把第一层的 <strong>Value 向量</strong>以残差形式贯通到后续每一层，即可高效近似跨层信息直通。</blockquote>

        <h2>核心机制与公式：ResFormer 与 SVFormer</h2>
        <p>如上方图 1（五种 Transformer 结构对比，ACL 2025 CC BY 4.0）所示，在标准 Transformer 第 <code>n</code> 层中，注意力 Value 矩阵完全由当前层隐藏状态线性映射得到：<code>Vₙ = Hₙ W_V</code>。团队基于 Value 残差思想提出两种极简架构变体：</p>
        <h3>1. ResFormer（Value Residual Transformer）</h3>
        <p>在每一层计算 Value 向量时，将当前层映射结果与首层初始 Value 特征 <code>V₁</code> 加权融合：</p>
        <blockquote><code>Vₙ = λₙ,₁ · V₁ + λₙ,₂ · (Hₙ W_V)</code><br>其中 <code>V₁</code> 为第一层计算得到的初始 Value 向量，<code>λₙ,₁</code> 与 <code>λₙ,₂</code> 用于平衡底层初始词元信息与当前深层语义特征的贡献比例。</blockquote>
        <h3>2. SVFormer（Shared / Single-Layer Value Transformer）</h3>
        <p>在显存受限的长上下文推理场景下，论文进一步提出极致精简变体 <strong>SVFormer</strong>：让网络中<strong>所有层直接共享第一层的 Value 嵌入</strong>（<code>Vₙ = V₁</code>），从而省去深层全部独立 Value 状态的重复存储。</p>

        <h2>ACL 2025 核心实验结论</h2>
        <p>团队在语言建模扩展实验与下游 NLP 基准上，将 ResFormer、SVFormer 与标准 Transformer、DenseFormer 等代表架构进行了系统对比：</p>
        <table>
          <thead>
            <tr><th>架构变体</th><th>相对标准 Transformer 的核心收益</th><th>显存与工程部署特性</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>ResFormer</strong></td>
              <td>达到同等验证集损失时，<strong>参数量减少 16.11%</strong>，<strong>训练数据量减少 20.3%</strong></td>
              <td>训练期显存占用与计算开销与标准 Transformer 基本持平，零复杂架构侵入</td>
            </tr>
            <tr>
              <td><strong>SVFormer</strong></td>
              <td><strong>KV Cache 体积缩减接近一半（~50%）</strong>，仅伴随极小性能代价</td>
              <td>与 GQA 等主流 KV 压缩方法完全正交，可叠加进一步压降长上下文推理显存（收益受序列长度与累计学习率影响）</td>
            </tr>
          </tbody>
        </table>

        <h2>研究意义与启发</h2>
        <p>Value Residual Learning 以极简的改动揭示了一个常被忽视的底层事实：深层 Transformer 的瓶颈往往不在于隐藏状态维度不够宽，而在于<strong>原始词元级 Value 信号在深层注意力混合中的过早流失</strong>。ResFormer 在预训练数据/参数效率上的增益与 SVFormer 近乎腰斩 KV Cache 的特性，为下一代高效率长上下文基础架构提供了低成本、易落地的结构改进方案。</p>
      `,
      en: `
        <h2>Over-Smoothing &amp; Token Information Loss in Deep Transformers</h2>
        <p>Standard Transformers rely exclusively on residual connections over hidden states to train deep stacks. As depth grows, however, repeated self-attention mixing induces <strong>attention concentration and over-smoothing</strong>, gradually washing out fine-grained initial token-level information in deeper layers.</p>
        <p>While full Cross-Layer Attention (CLA) can route early representations upward, it incurs substantial compute and memory overhead. This paper introduces a remarkably lightweight alternative:</p>
        <blockquote><strong>Value Residual Learning</strong> approximates cross-layer information flow cheaply by adding residual connections directly from the first layer's <strong>Value vectors</strong> into every subsequent attention layer alongside standard hidden-state residuals.</blockquote>

        <h2>Core Formulations: ResFormer &amp; SVFormer</h2>
        <p>As illustrated in Figure 1 above (comparing five Transformer variants, ACL 2025 CC BY 4.0), a standard Transformer layer <code>n</code> computes its value matrix purely from the current hidden state: <code>Vₙ = Hₙ W_V</code>. Value Residual Learning introduces two clean architectural variants:</p>
        <h3>1. ResFormer (Value Residual Transformer)</h3>
        <p>Each deeper layer blends its locally projected value states with the first layer's initial value embedding <code>V₁</code>:</p>
        <blockquote><code>Vₙ = λₙ,₁ · V₁ + λₙ,₂ · (Hₙ W_V)</code><br>where <code>V₁</code> is the value vector computed at layer 1 and <code>λₙ,₁</code>, <code>λₙ,₂</code> balance early token-level value fidelity against deeper contextual semantics.</blockquote>
        <h3>2. SVFormer (Single-Layer Value Transformer)</h3>
        <p>Targeting memory-constrained inference, <strong>SVFormer</strong> pushes sharing to the extreme: <strong>every layer shares the first layer's value embedding directly</strong> (<code>Vₙ = V₁</code>), eliminating redundant per-layer value caches across deep decoder stacks.</p>

        <h2>Key Empirical Findings (ACL 2025)</h2>
        <p>Evaluated across language-modeling scaling runs and downstream NLP benchmarks against standard Transformers, DenseFormer, and multi-layer baselines:</p>
        <table>
          <thead>
            <tr><th>Architecture</th><th>Reported Gain vs. Standard Transformer</th><th>Memory &amp; Systems Profile</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>ResFormer</strong></td>
              <td>Matches validation loss with <strong>16.11% fewer parameters</strong> and <strong>20.3% less training data</strong></td>
              <td>Maintains comparable training memory footprint and compute cost with minimal code change</td>
            </tr>
            <tr>
              <td><strong>SVFormer</strong></td>
              <td>Reduces <strong>KV cache size by nearly half (~50%)</strong> with only a small performance trade-off</td>
              <td>Composes orthogonally with GQA and other KV-efficient methods for compounded long-context memory savings</td>
            </tr>
          </tbody>
        </table>

        <h2>Architectural Takeaways</h2>
        <p>With a minimal change to the attention block, Value Residual Learning highlights that deep Transformer efficiency is often bounded by how well initial token-level value signals survive propagation. Both ResFormer's data/parameter efficiency and SVFormer's near-50% KV-cache compression offer practical, drop-in primitives for next-generation long-context foundation models.</p>
      `
    }
  };
})();
