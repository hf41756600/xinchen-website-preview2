/* ==========================================================================
   Westlake Xinchen (西湖心辰) · Full-Site Bilingual Engine (ZH ↔ EN)
   - 100% file:// compatible (no fetch; inlined dictionary + pattern rules)
   - Triple persistence: ?lang=en|zh + window.name + localStorage
   - Lossless round-trip DOM switching via WeakMap original caches
   - Auto-syncs relative internal .html links for seamless file:// navigation
   - Exposes window.xcLang, window.xcT, window.__kvT, window.xcSetLang
   ========================================================================== */
(function () {
  'use strict';

  const DICT = {
    /* ---------- Brand / Navigation / Footer / Common UI (shared.js) ---------- */
    '西湖心辰': 'Westlake Xinchen',
    '主导航': 'Primary Navigation',
    '展开菜单': 'Toggle Menu',
    '关闭菜单': 'Close Menu',
    '模型': 'Models',
    '研究': 'Research',
    '新闻': 'News',
    '关于我们': 'About',
    '加入我们': 'Careers',
    '申请 API': 'Get API',
    '开发文档': 'Docs',
    '中文': 'EN',
    '切换语言': 'Switch language',
    '模型导航': 'Models Menu',
    '移动端导航': 'Mobile Navigation',
    '新闻动态': 'News',
    'LLaDA 系列 · 与蚂蚁集团联合研发': 'LLaDA Series · Co-developed with Ant Group',
    'Westlake 系列 · 西湖心辰自研': 'Westlake Series · Built by Westlake Xinchen',
    '世界模型 · 与蚂蚁技术研究院联合研发': 'World Model · Co-developed with Ant Research',
    '世界模型 · 与蚂蚁技术研究院共同发布': 'World Model · Co-released with Ant Research',
    '从 8B 到 100B 千亿规模与 Levenshtein 编辑的开源扩散模型家族（含 dInfer 推理框架）': 'Open-source diffusion LLM family from 8B to 100B MoE and Levenshtein editing (with dInfer)',
    '与蚂蚁集团联合研发 · 开源扩散模型家族': 'Co-developed with Ant Group · Open Diffusion LLM Family',
    '大规模 Agentic 扩散语言模型（含 8B 至 2.2 演进与 dInfer 推理框架）': 'Large-scale agentic diffusion LLM (8B to 2.2 evolution & dInfer inference framework)',
    '首个大规模 Agentic 扩散语言模型（含 8B 至 2.2 演进与 dInfer 推理引擎）': 'First large-scale agentic diffusion LLM (8B to 2.2 evolution & dInfer engine)',
    '查看全部模型': 'View all models',
    '与蚂蚁技术研究院联合研发 · 全双工视听': 'Co-developed with Ant Research · Full-Duplex AV',
    '将意图理解、情感感知与视听生成融入同一时间线，实现边听、边看、边回应的全双工实时交互': 'Unifying intent understanding, affective perception, and audiovisual generation on one timeline for real-time full-duplex interaction.',
    '将意图理解与视听生成融入同一时间线，实现边听、边看、边回应的全双工实时交互': 'Unifying intent understanding and audiovisual generation on one timeline for real-time full-duplex interaction.',
    '并行思维链扩散语言模型，兼顾深度推理与高并发结构化生成': 'Parallel chain-of-thought diffusion LLM for deep reasoning and high-concurrency structured generation',
    '面向全双工实时交互的双向世界模型，实现意图理解与视听生成的深度协同': 'Reciprocal world model for full-duplex real-time interaction, unifying intent understanding and audiovisual generation',
    'LLaDA 2.2（开源扩散基座）': 'LLaDA 2.2 (Open Diffusion Foundation)',
    'Westlake（并行思维链模型）': 'Westlake (Parallel CoT Model)',
    'Duo（双向世界模型）': 'Duo (Reciprocal World Model)',
    '西湖心辰(杭州)科技有限公司': 'Westlake Xinchen (Hangzhou) Technology Co., Ltd.',
    '版权所有 © 2021–2026 西湖心辰，保留所有权利': '© 2021–2026 Westlake Xinchen. All rights reserved.',
    '模型与研究': 'Models & Research',
    'Westlake 系列': 'Westlake Series',
    'LLaDA 系列': 'LLaDA Series',
    'Duo 世界模型': 'Duo World Model',
    '能力演示': 'Capabilities',
    '研究成果': 'Research',
    '公司': 'Company',
    '联系与条款': 'Contact & Legal',
    '商务合作': 'Business Inquiries',
    '服务与支持': 'Support & Service',
    '媒体联系': 'Press & Media',
    '服务条款': 'Terms of Service',
    '隐私政策': 'Privacy Policy',
    '联系我们': 'Contact Us',
    '联系人': 'Contact',
    '联系电话': 'Phone',
    '商务邮箱': 'Email',
    '售后服务': 'Support',
    '工作时间': 'Hours',
    '9:00-18:00（工作日）': '9:00–18:00 (Weekdays, UTC+8)',
    '公司地址': 'Address',
    '浙江省杭州市西湖区云创镓谷研发中心6号楼6楼604室': 'Room 604, 6F, Building 6, Yunchuang Jiagu R&D Center, Xihu District, Hangzhou, Zhejiang',
    '已复制联系电话': 'Phone number copied',
    '已复制售后电话': 'Support number copied',
    '已复制公司地址': 'Office address copied',
    '已切换为简体中文视图': 'Switched to Simplified Chinese',
    '已复制到剪贴板': 'Copied to clipboard',
    '已复制当前页面链接': 'Page link copied',
    '已复制分享链接，可在微信中直接粘贴发送给好友': 'Share link copied — paste in WeChat to share',
    '已复制分享链接': 'Share link copied',
    '关闭': 'Close',
    '取消': 'Cancel',
    '分享': 'Share',
    '复制': 'Copy',
    '复制链接': 'Copy Link',
    '分享到微信': 'Share to WeChat',
    '分享到 X': 'Share on X',
    '阅读全文': 'Read more',
    '阅读详情': 'Read details',
    '全部': 'All',
    '← 返回研究列表': '← Back to Research',
    '← 返回新闻列表': '← Back to News',
    '← 返回加入我们': '← Back to Careers',

    /* ---------- Page Titles ---------- */
    '西湖心辰 · 让信息，在心灵之海中涌现': 'Westlake Xinchen · Where Intelligence Emerges in Parallel',
    'Westlake 扩散语言模型 · 西湖心辰自研': 'Westlake Diffusion LLM · Built by Westlake Xinchen',
    'LLaDA 系列 · 西湖心辰开源扩散语言模型': 'LLaDA Series · Open-Source Diffusion LLMs · Westlake Xinchen',
    'LLaDA 2.2 · 西湖心辰开源扩散语言模型': 'LLaDA 2.2 · Open-Source Diffusion LLM · Westlake Xinchen',
    'Duo 双向世界模型 · 西湖心辰 × 蚂蚁技术研究院': 'Duo Reciprocal World Model · Westlake Xinchen × Ant Research',
    '研究 · 语言模型与扩散生成 · 西湖心辰': 'Research · Language Models & Diffusion · Westlake Xinchen',
    '研究详情 · 西湖心辰': 'Research Detail · Westlake Xinchen',
    '新闻 · 最新动态与发布 · 西湖心辰': 'News · Announcements & Releases · Westlake Xinchen',
    '新闻详情 · 西湖心辰': 'News Detail · Westlake Xinchen',
    '关于我们 · 西湖心辰': 'About · Westlake Xinchen',
    '加入我们 · 西湖心辰': 'Careers · Westlake Xinchen',
    '职位详情 · 加入西湖心辰': 'Role Details · Careers at Westlake Xinchen',
    '隐私政策 · 西湖心辰': 'Privacy Policy · Westlake Xinchen',

    /* ---------- West Lake WebGL / Canvas HUD Landmarks ---------- */
    '天竺山': 'Tianzhu Peak',
    '北高峰': 'North Peak',
    '南高峰': 'South Peak',
    '玉皇山': 'Yuhuang Hill',
    '宝石山': 'Baoshi Hill',
    '夕照山': 'Xizhao Hill',
    '南屏山': 'Nanping Hill',
    '凤凰山': 'Fenghuang Hill',
    '吴山': 'Wushan Hill',
    '三潭印月 · 石塔': 'Three Pools · Stone Lantern',
    '水下山体': 'Submerged Ridge',
    '雷峰塔 · 夕照山顶': 'Leifeng Pagoda · Xizhao Summit',
    '5 层': '5-tier',
    '孤山远岫': 'Solitary Hill',
    '南屏山麓': 'Nanping Foothills',
    '苏堤北岭': 'North Su Ridge',
    '苏堤春晓 · 摇橹轻舟': 'Su Causeway · Sculling Boat',
    '苏堤春晓 · 双柳浅滩': 'Su Causeway · Twin Willows',
    '苏堤垂柳 · 烟柳画桥': 'Su Causeway · Weeping Willows',
    '栖霞岭': 'Qixia Ridge',
    '岳湖远岫': 'Yuehu Hills',
    '孤山西麓': 'West Solitary Hill',
    '曲院风荷 · 湛碧楼': 'Lotus Breeze · Zhanbi Pavilion',
    '曲院风荷 · 左岸莲池': 'Lotus Breeze · West Pond',
    '曲院风荷 · 右岸清荷': 'Lotus Breeze · East Lotus',
    '栖霞远山': 'Distant Qixia Ridge',
    '北山远岫': 'North Hills',
    '孤山雪岭': 'Snowy Solitary Ridge',
    '保俶塔': 'Baochu Pagoda',
    '保俶塔 · 宝石山巅': 'Baochu Pagoda · Baoshi Summit',
    '断桥残雪 · 白堤东端': 'Broken Bridge · East Bai Causeway',
    '苏堤春晓 · 研究首屏': 'Spring Dawn at Su Causeway · Research Hero',
    '曲院风荷 · 新闻首屏': 'Breeze-Ruffled Lotus · News Hero',
    '断桥残雪 · 关于我们首屏': 'Melting Snow on Broken Bridge · About Hero',
    '首屏': 'Hero',

    /* ---------- index.html ---------- */
    '让信息，在心灵之海中涌现': 'Where Intelligence Emerges in Parallel',
    '以扩散范式，重构语言推理与实时世界交互': 'Reimagining language reasoning and real-time interaction through diffusion.',
    '了解模型': 'Our Models',
    '探索研究': 'Explore Research',
    '探索模型': 'Explore Models',
    '阅读研究': 'Read Research',
    '30.2455°N 120.1440°E · 西湖': '30.2455°N 120.1440°E · West Lake',
    '当前浏览器不支持 WebGL 2，已自动切换为静态水墨视图。': 'WebGL 2 is unavailable; displaying static West Lake ink view.',
    '语言生成的另一种方式，': 'Another way to generate language, ',
    '扩散让整句同时成形': 'diffusion shapes the whole sequence at once',
    '不同于自回归模型逐字接龙，扩散语言模型每轮对所有位置并行预测，结合上下文边写边改，几轮之内整段成形。': 'Unlike autoregressive models that write one token at a time, diffusion language models predict every position in parallel, refining in place with full context to form complete passages in just a few steps.',
    '自回归模型从左到右，每一步只写一个词元。扩散语言模型从一整段被遮蔽的序列出发，每一轮对所有位置同时预测，先写定把握最大的部分，再用前后文补全其余，几轮之内写完整句。': 'Autoregressive models write one token at a time from left to right. Diffusion language models start from a fully masked sequence, predict every position in parallel each round, lock in the highest-confidence tokens first, and refine the rest with bidirectional context in just a few steps.',
    '并行生成': 'Parallel Generation',
    '每一轮同时预测所有位置，步数不再随长度线性增长': 'Predicts every position simultaneously each step—decoding rounds no longer scale linearly with length.',
    '双向建模': 'Bidirectional Modeling',
    '写每个词时，同时参考它的前文与后文': 'Conditions every token on both preceding and following context at once.',
    '迭代修正': 'Iterative Refinement',
    '把握不足的词不急着定下，留到后面几轮重写': 'Low-confidence tokens are revisited and rewritten in place across subsequent steps.',
    '模型矩阵，': 'Model Matrix, ',
    '扩散范式全线布局': 'Full-Stack Diffusion Architecture',
    '覆盖开源语言基座、自研并行推理与全双工世界模型，贯通文本、代码与实时视听交互': 'Spanning open-source foundation models, proprietary parallel reasoning, and full-duplex world models across text, code, and live audiovisual interaction.',
    '与蚂蚁集团联合研发': 'Co-developed with Ant Group',
    '开源': 'Open Source',
    '开源模型系列': 'Open-Source Series',
    '从 8B 稠密模型到 MoE 架构与 Token Editing，持续验证扩散语言模型的可扩展性与修正能力': 'From an 8B dense model to sparse MoE and Token Editing, systematically proving the scalability and self-correction of diffusion LLMs.',
    'Levenshtein 编辑 · 128K Agentic': 'Levenshtein Editing · 128K Agentic',
    'Token Editing · 词元原地修正': 'Token Editing · In-Place Refinement',
    '100B 稀疏 MoE · 扩展至千亿规模': '100B Sparse MoE · 100B-Scale Diffusion',
    '7B / 1.4B MoE · 稀疏专家架构': '7B / 1.4B MoE · Sparse Expert Architecture',
    '8B 稠密架构 · 从零预训练验证': '8B Dense · Pretrained from Scratch',
    '8B 稠密 · 从零训练': '8B Dense · Trained from Scratch',
    '7B 总参 / 1.4B 激活 · MoE': '7B Total / 1.4B Active · MoE',
    'Agentic 与代码编辑能力跃升': 'Leap in Agentic & Code Editing',
    '技术报告': 'Technical Report',
    '了解 LLaDA 全系演进': 'Explore LLaDA Series',
    '了解 LLaDA 2.2 详情': 'Explore LLaDA 2.2',
    '西湖心辰自研': 'Built by Westlake Xinchen',
    'Westlake 扩散语言模型': 'Westlake Diffusion LLM',
    '西湖心辰自研并行思维链扩散语言模型，兼顾深度推理与高并发结构化生成': 'Westlake Xinchen’s proprietary Parallel CoT diffusion LLM, balancing deep reasoning with high-concurrency structured generation.',
    '并行思考如何兼顾速度与准确？': 'How does parallel thinking balance speed and accuracy?',
    '用一句话写西湖的倒影': 'Describe West Lake’s reflection in one sentence',
    'MASK · 全遮蔽': 'MASK · Fully Masked',
    '点击可切换扩散进度': 'Click to scrub diffusion step',
    'Parallel CoT · 链间并行思维链推理': 'Parallel CoT · Multi-path parallel reasoning',
    '核心能力': 'Core',
    '长上下文双向全局建模': 'Long-Context Bidirectional Modeling',
    '基础架构': 'Architecture',
    '长上下文建模': 'Long-Context',
    '具身动作生成 / 世界模型状态预测': 'Embodied action chunks / World-state rollout',
    '研究探索': 'Research Preview',
    '了解 Westlake 详情': 'Explore Westlake',
    '世界模型': 'World Model',
    '与蚂蚁技术研究院联合研发': 'Co-developed with Ant Research',
    '与蚂蚁技术研究院共同发布 · 2026-11': 'Co-released with Ant Research · 2026-11',
    'Duo 双向世界模型': 'Duo Reciprocal World Model',
    '了解 Duo 详情': 'Explore Duo',
    '全双工边听边看边回应': 'Full-duplex listen, see & respond',
    '交互意图实时决策': 'Real-time intent decisioning',
    '多模态视听联合生成': 'Joint audiovisual generation',
    '同一个模型，': 'One Architecture, ',
    '四种任务形态': 'Four Task Modalities',
    '基于统一扩散架构，跨越代码生成与修正、约束求解、具身动作规划与未来状态预测': 'A unified diffusion backbone spanning code synthesis & repair, constraint solving, embodied motion planning, and future state prediction.',
    '演示目录': 'Demo Navigation',
    '代码生成': 'Code Generation',
    '数独求解': 'Sudoku Solving',
    '具身动作': 'Embodied Action',
    '未来状态预测': 'Future State Prediction',
    '交互示意': 'Interactive Demo',
    '录制实测': 'Recorded Benchmark',
    '一条需求，逐轮补全与修改，直到测试通过': 'From one spec, draft and refine in place until every test passes',
    '并行补全核心函数逻辑，并在多轮迭代中自动定位、原地修正逻辑错误，最终完整通过单元测试': 'Completes core function logic in parallel, locates logic bugs across iterations, edits tokens in place, and passes the full unit test suite.',
    '并行补全核心函数逻辑，并在多轮迭代中自动定位、原地修正边界错误，最终完整通过单元测试': 'Completes core function logic in parallel, locates boundary bugs across iterations, edits tokens in place, and passes the full unit test suite.',
    '需求': 'Spec',
    '起草': 'Draft',
    '修正': 'Refine',
    '校验': 'Verify',
    '查看相关研究': 'View Related Research',
    '实现 sort_by_distance(points, origin)：按到原点距离升序返回，并通过 4 个固定测试用例': 'Implement sort_by_distance(points, origin): sort ascending by distance to origin and pass 4 unit tests',
    '运行结果': 'Test Output',
    'pytest · 真实执行后显示': 'pytest · live execution output',
    '并行起草主体骨架': 'Parallel draft of core skeleton',
    'Token Editing 原地修正': 'In-Place Token Editing',
    '补全 3 行 · 修正 1 处 · 校验通过': '3 lines filled · 1 edit · all tests pass',
    '第 2 轮 · 并行补全 dist() 骨架，待校验运算符置信度': 'Step 2 · Drafted dist() in parallel; operator confidence pending',
    '第 4 轮 · Token 修正：p[0] + ox 改为 p[0] - ox': 'Step 4 · Token edit: changed p[0] + ox → p[0] - ox',
    '原理示意': 'Conceptual Demo',
    '所有空格同时更新，冲突留到下一轮修正': 'All empty cells update together; conflicts resolve on the next step',
    '固定已知数字约束，所有待填格在每轮去噪中并行更新；实时检测行列宫冲突并在下轮全局重写直至收敛': 'Given clues stay fixed while all masked cells denoise in parallel each round; row, column, and box conflicts trigger global rewrites until convergence.',
    '识别盘面': 'Parse Grid',
    '并行填入': 'Parallel Fill',
    '冲突检查': 'Conflict Check',
    '收敛验证': 'Converged',
    '题面': 'Puzzle',
    '4×4 数独 · 同一道题：已知数字保持不变，待填格按轮次同时更新': '4×4 Sudoku · Fixed clues remain locked while open cells update in parallel each step',
    '初始题面': 'Initial Grid',
    '轮次': 'Step',
    '已知': 'Given',
    '本轮写入': 'Filled',
    '冲突': 'Conflict',
    '待预测': 'Masked',
    '约束校验': 'Constraints',
    '⚠ 行约束': '⚠ Row Check',
    '✓ 行约束': '✓ Row Check',
    '⚠ 列约束': '⚠ Col Check',
    '✓ 列约束': '✓ Col Check',
    '✓ 宫约束': '✓ Box Check',
    '第 3 行重复 4': 'Duplicate 4 in Row 3',
    '第 1 列重复 4': 'Duplicate 4 in Col 1',
    '最终解': 'Solution',
    '已验证唯一解': 'Unique solution verified',
    '行、列、宫全部通过后显示': 'Shown once row, col & box checks pass',
    '轮次 1：锁定 6 个已知约束数字，准备全盘并行去噪': 'Step 1: Locked 6 given clues; ready for full-board parallel denoising',
    '⚠ 冲突：第 3 行、第 1 列重复出现 4，下一轮重写': '⚠ Conflict: duplicate 4 in Row 3 & Col 1 — rewriting next step',
    '轮次 3：原地重写冲突格为 2，剩 1 格末轮收敛': 'Step 3: Rewrote conflict cell in place to 2; 1 cell left to converge',
    '✓ 收敛完成：行、列、2×2 宫全部通过约束校验': '✓ Converged: all row, column, and 2×2 box constraints satisfied',
    '指令': 'Prompt',
    '把桌上的杯子放到托盘': 'Place the cup on the table onto the tray',
    '动作块 · 一次预测 8 个控制时刻': 'Action Chunk · 8 control steps predicted at once',
    '动作序列': 'Action Sequence',
    '识别': 'Perceive',
    '杯子与托盘位置已确定': 'Cup & tray poses localized',
    '抓取': 'Grasp',
    '夹爪闭合，确认抓稳': 'Gripper closed; stable contact confirmed',
    '移动': 'Move',
    '沿轨迹平移至托盘上方': 'Translate smoothly above the tray',
    '放置': 'Place',
    '下降并松开': 'Lower and release',
    '识别中': 'Perceiving',
    '抓取中': 'Grasping',
    '移动中': 'Moving',
    '已放置': 'Placed',
    '起始位': 'Start',
    '托盘 · 目标位': 'Tray · Target',
    '当前 t': 'Now t',
    '识别、抓取、移动、放置，一次规划整段动作': 'Perceive, grasp, move, and place—planned in one coherent chunk',
    '以「把杯子移至托盘」为例，扩散策略一次预测整段连续动作块，兼顾空间避障与末端平滑控制': 'For "move the cup onto the tray," diffusion policy predicts a full continuous action chunk at once, balancing obstacle clearance and smooth end-effector control.',
    '以「把杯子移至托盘」为例，扩散策略一次预测整段连续动作块，兼顾空间避障与末端平滑抓取': 'For "move the cup onto the tray," diffusion policy predicts a full continuous action chunk at once, balancing obstacle clearance and smooth end-effector control.',
    '当前场景': 'Current Scene',
    '杯子在桌边，下一步怎么做？选择一种候选动作查看预测': 'The cup sits near the edge. Select a candidate action to inspect its rollout.',
    '候选动作': 'Candidate Actions',
    '先抓取，再平移': 'Grasp first, then lift across',
    '直接推向托盘': 'Slide straight toward tray',
    '贴边低弧切入': 'Low-arc edge cut',
    '低弧斜切进入托盘': 'Low-arc cut into tray',
    '抬高后越过边缘': 'Lift high over tray rim',
    '动作 A · 状态演进推演': 'Action A · State Rollout',
    '动作 B · 桌面直推推演': 'Action B · Direct Slide Rollout',
    '动作 C · 低弧切入推演': 'Action C · Low-Arc Rollout',
    '动作 C · 抬高越缘推演': 'Action C · High-Arc Rollout',
    '● A 成功': '● A Success',
    '● B 偏移': '● B Drift',
    '● C 碰撞': '● C Collision',
    't+3 偏移': 't+3 drift',
    't+3 边缘碰撞': 't+3 rim hit',
    '预测结果': 'Predicted Outcomes',
    '动作 A · 成功': 'Action A · Success',
    't+3 落入托盘中心': 'Lands centered in tray at t+3',
    '动作 B · 偏移': 'Action B · Drift',
    '停在托盘外侧': 'Stops short outside the tray',
    '动作 C · 碰撞': 'Action C · Collision',
    '路径碰到托盘边缘': 'Trajectory clips the tray rim',
    '研究探索 · 预测': 'Research Preview · Rollout',
    '先看当前场景，再比较三种动作的可能结果': 'Observe the scene first, then compare three predicted rollouts',
    '切换不同候选动作即可推演 t+1 至 t+3 的物理轨迹演进，在真实执行前预判落点稳定性与碰撞风险': 'Switch between candidate actions to simulate physical trajectories from t+1 to t+3, anticipating landing stability and collision risks before execution.',
    '预测 t+1..3': 'Rollout t+1..3',
    '对比结果': 'Compare',
    '快，来自并行；': 'Speed from parallelism; ',
    '准，来自反复修正': 'precision from refinement',
    '并行生成带来低延迟吞吐，多轮双向修正保障复杂推理与长文一致性': 'Parallel generation delivers low-latency throughput, while multi-step bidirectional editing maintains coherence in complex reasoning and long documents.',
    '长文本生成速度': 'Long-Form Speedup',
    '并行写出整段': 'Generate whole passages in parallel',
    '相对同规模自回归模型，输出越长，优势越明显': 'Compared with parameter-matched autoregressive models, the advantage widens as output grows.',
    '每秒输出词元': 'Tokens per Second',
    'dInfer 专用引擎加速': 'Accelerated by dInfer engine',
    '结合专用扩散并行解码调度与 KV 缓存复用，单请求高速吐字': 'Purpose-built parallel diffusion scheduling and KV-cache reuse for ultra-fast single-request throughput.',
    '上下文长度': 'Context Window',
    '长文档全局照应': 'Global long-document coherence',
    '双向注意力贯穿整段长文本，任意位置均可与全篇保持逻辑一致': 'Bidirectional attention spans the entire sequence so every token stays consistent with the whole document.',
    '输出越长，差距越大': 'Longer outputs widen the gap',
    '自回归模型每写一个词元都要完整推理一次，耗时随长度线性增加；扩散模型的轮次基本固定，长度翻倍时耗时只缓慢上升': 'Autoregressive models run a full forward pass per token, scaling latency linearly with length. Diffusion models use nearly constant steps, so latency rises slowly even when length doubles.',
    '扩散语言模型': 'Diffusion Language Models',
    '同规模自回归模型': 'Matched Autoregressive Model',
    '扩散模型与自回归模型耗时对比': 'Latency comparison: Diffusion vs Autoregressive',
    '耗时（秒）': 'Latency (s)',
    '输出长度（词元）': 'Output Length (tokens)',
    '自回归 14.4 秒': 'AR 14.4s',
    '扩散 2.9 秒': 'Diffusion 2.9s',
    '从 ALBERT 到 LLaDA，': 'From ALBERT to LLaDA, ',
    '持续研究语言模型': 'continuous language model research',
    '探索并行扩散推理、世界建模与人类情感的深度对齐': 'Advancing parallel diffusion reasoning, world modeling, and deep human alignment.',
    '查看全部研究': 'View all research',
    'ICLR 2020 · 语言理解': 'ICLR 2020 · Language Understanding',
    '从语言理解到语言生成': 'From language understanding to generation',
    '扩散式语言生成': 'Diffusion Language Generation',
    '可左右拖动旋转地球': 'Drag horizontally to rotate the globe',
    '按住左右拖动可旋转点阵地球': 'Drag horizontally to rotate the dot-matrix globe',
    '蓝振忠': 'Zhenzhong Lan',
    '蓝振忠 Danny': 'Zhenzhong Lan (Danny)',
    '西湖心辰创始人 · ALBERT 第一作者 · 语言与扩散模型': 'Founder of Westlake Xinchen · First Author of ALBERT · Language & Diffusion Models',
    '简介与研究主页': 'Bio & Research Profile',
    '团队研究者': 'Research Team',
    '深耕预训练、扩散生成与多模态交互的研究者与工程师': 'Researchers and engineers advancing pretraining, diffusion generation, and multimodal interaction',
    '查看团队': 'Meet the team',
    '最新动态，': 'Latest Updates, ',
    '持续更新': 'Continuously Evolving',
    '模型发布、学术交流与公司进展': 'Model releases, academic talks, and company updates',
    '西湖心辰的最新动态、重要发布与行业声音': 'Latest announcements, releases, and industry perspectives from Westlake Xinchen',
    '查看全部新闻': 'View all news',
    '模型与产品': 'Models & Products',
    '与蚂蚁技术研究院共同发布 Duo 双向世界模型': 'Co-releasing Duo Reciprocal World Model with Ant Research',
    '西湖心辰发布自研 Westlake 扩散语言模型': 'Introducing Westlake, Our Proprietary Diffusion Language Model',
    '技术动态': 'Engineering',
    '联合蚂蚁集团发布 LLaDA 2.2 大规模 Agentic 扩散语言模型': 'Releasing LLaDA 2.2 Large-Scale Agentic Diffusion LLM with Ant Group',
    '首个大规模 Agentic 扩散语言模型，实现并行生成与复杂代码编辑能力跃升': 'The first large-scale agentic diffusion LLM, delivering major gains in parallel generation and complex code editing.',
    '和我们一起，': 'Join Us in ',
    '重写语言与世界的生成方式': 'Rewriting How Language and Worlds Are Generated',
    '以并行思考、全局修正与实时视听交互，探索更接近人类直觉的通用智能': 'Exploring more intuitive general intelligence through parallel reasoning, global refinement, and real-time audiovisual interaction.',

    /* ---------- models-westlake.html ---------- */
    '体验并行推理演示': 'Try Parallel CoT Demo',
    '探索相关研究': 'Explore Related Research',
    '阅读相关研究': 'Read Related Research',
    '查看首页能力演示': 'View Live Demos',
    '链间并行思维链推理': 'Parallel Chain-of-Thought Reasoning',
    '支持多路径并行思考与全局双向修正': 'Multi-path parallel thinking with global bidirectional refinement',
    '前后文联合建模与全局校准': 'Joint past-and-future context modeling with global calibration',
    '多轮并行生成与原地修正': 'Multi-step parallel generation with in-place refinement',
    '兼容主流接口协议': 'OpenAI-Compatible Protocol',
    'API 服务将于二期开放': 'API opening in Phase 2',
    '并行思维链（Parallel CoT）核心机制': 'How Parallel Chain-of-Thought Works',
    '并行思维链（Parallel CoT）核心理念': 'Inside Parallel Chain-of-Thought (Parallel CoT)',
    '打破自回归模型从左到右逐字推理的串行瓶颈，在同一生成轮次中并行展开多条推理路径并结合双向全局上下文实时校准，在长程推理与结构化输出中保持清晰逻辑': 'Breaking the left-to-right bottleneck of autoregressive reasoning, Westlake expands multiple reasoning paths simultaneously in each round and calibrates them against global bidirectional context.',
    '多路径同步展开': 'Simultaneous Multi-Path Expansion',
    '在同一去噪轮次内并行推演多条候选思路，不再受限于单链串行赌注，结构化输出一步成型': 'Explores multiple candidate reasoning paths in parallel each step—eliminating single-chain fragility while shaping structured outputs jointly.',
    '跨链双向注意力校准': 'Cross-Path Bidirectional Calibration',
    '各推理路径共享完整前文与后文视野，实时对照前提与结论，在生成过程中提前消除逻辑冲突': 'Paths share full past-and-future attention, cross-checking premises against conclusions to catch contradictions early.',
    '低置信度原地收敛': 'In-Place Convergence on Uncertain Steps',
    '仅对存疑推理步骤进行多轮重采样与原地重写，在代码、JSON 与多约束求解中兼顾深度与效率': 'Resamples and rewrites only uncertain steps in place across rounds, balancing reasoning depth and throughput for code, JSON, and constraints.',
    '围绕真实开发、逻辑推理、长文本写作与复杂任务规划四类核心场景持续打磨，发挥非自回归并行生成与双向建模优势。': 'Continuously refined across software engineering, logic constraints, long-form writing, and multi-step planning to harness parallel bidirectional generation.',
    '展示 Westlake 扩散语言模型在典型任务中的多轮并行生成过程，点击不同场景可即时触发 3 路 Parallel CoT 全句同步去噪推演': 'Explore multi-step parallel diffusion across real workloads. Switch scenarios to trigger a 3-path Parallel CoT rollout.',
    '已同步收敛 3 条推理路径：返回 O(N) 哈希映射方案并附带 4 项边界单元测试。': 'Converged 3 parallel paths: returned an O(N) hash-map solution with 4 edge-case unit tests.',
    '已同步收敛 4 站逆时针无折返路线（总步程 6.2 km），所有时间窗零冲突。': 'Converged a 4-stop counterclockwise zero-backtrack route (6.2 km total) with zero schedule conflicts.',
    '从 8B 稠密基座与稀疏 MoE 到 100B 千亿扩展、Token Editing 与 128K Agentic 的开源扩散模型家族': 'Open-source diffusion LLM family spanning 8B dense, sparse MoE, 100B scaling, Token Editing, and 128K agentic editing',
    '双向全局建模': 'Global Bidirectional Modeling',
    '生成每个词元时同时参考完整前文与后文，全局一致性显著优于单向预测': 'Attends to both full past and future context at every token for stronger global consistency.',
    '多轮迭代修正': 'Multi-Step Refinement',
    '把握不足的推理步骤留待后续轮次原地重写，逐步收敛至更稳健的答案': 'Uncertain reasoning steps are rewritten in place on later rounds, converging to robust answers.',
    '高并发结构化生成': 'High-Concurrency Structured Output',
    '适合代码、JSON、表格与约束求解等结构明确的任务形态': 'Ideal for code, JSON schemas, tables, and structured constraint satisfaction.',
    '四大典型能力展示': 'Four Core Capability Domains',
    '原理示意 / 录制实测 / 研究探索': 'Conceptual / Recorded / Research Preview',
    '围绕真实开发、逻辑推理、长文本写作与复杂任务规划四类核心场景持续打磨，具体演示标注素材性质': 'Continuously refined across software development, logic, long-form writing, and multi-step planning.',
    '按需求逐轮补全并原地修正语法与逻辑错误，结合单元测试校验': 'Drafts and repairs syntax and logic in place across rounds, verified against unit tests.',
    '逻辑约束': 'Constraint Reasoning',
    '如数独与多约束满足问题，所有空格并行更新并在下轮消除冲突': 'Updates all open variables in parallel and resolves conflicts globally on the next step.',
    '结构化长文': 'Structured Long-Form',
    '面向报告、方案与长文写作，保持段落结构与前后文严密呼应': 'Maintains tight structural hierarchy and cross-section coherence across lengthy reports.',
    '任务规划': 'Task Planning',
    '一次性规划多步骤任务序列，减少长链路规划中的误差累积': 'Plans complete multi-step sequences jointly to curb compounding long-horizon error.',
    '能力演示与并行思维链交互台': 'Parallel CoT Interactive Playground',
    '录制实测 / 原理示意': 'Recorded / Conceptual',
    '展示 Westlake 扩散语言模型在典型任务中的多轮并行生成过程，点击不同场景可即时触发 3 路 Parallel CoT 并行扩散推演': 'Explore multi-step parallel diffusion across real workloads. Switch scenarios to trigger a 3-path Parallel CoT rollout.',
    '算法复杂度优化': 'Algorithm Optimization',
    '多约束行程规划': 'Constrained Itinerary',
    'JSON 结构化抽取': 'Structured JSON Extraction',
    'Round 1 / 4 · 并行展开': 'Round 1 / 4 · Parallel Expansion',
    'CONVERGED OUTPUT · 双向校准定稿': 'CONVERGED OUTPUT · Bidirectionally Calibrated',
    '↻ 重播并行推理': '↻ Replay Parallel CoT',
    'PATH A · 空间换时间': 'PATH A · Time-Space Tradeoff',
    '构建哈希索引表，将嵌套循环 O(N²) 降为单次线性扫描 O(N)，辅助空间 O(N)。': 'Build a hash index to reduce nested O(N²) scans to a single O(N) pass with O(N) auxiliary space.',
    'PATH B · 边界条件校验': 'PATH B · Edge-Case Checks',
    '验证空数组、重复键与极端负数输入，确保原地更新无越界访问。': 'Verify empty arrays, duplicate keys, and negative extremes to guarantee bounds-safe updates.',
    'PATH C · 并行向量化': 'PATH C · Vectorized Implementation',
    '检查循环间数据独立性，输出可直接运行且通过全部 pytest 用例的 Python 实现。': 'Check loop independence and emit runnable Python passing every pytest case.',
    '已同步收敛 3 条推理路径：返回 O(N) 哈希映射方案并附带 4 项边界单元测试，总耗时 0.44 秒。': 'Converged 3 parallel paths: returned O(N) hash-map solution with 4 edge-case unit tests in 0.44s.',
    'PATH A · 起终点锚定': 'PATH A · Endpoint Anchoring',
    '同时锁定 08:30 断桥出发与 13:00 雷峰塔终点，避免半程折返。': 'Anchor 08:30 departure at Broken Bridge and 13:00 arrival at Leifeng Pagoda to prevent backtracking.',
    'PATH B · 交通耗时约束': 'PATH B · Transit Time Bounds',
    '按步行 4.5 km/h 与苏堤遮荫时段校准中段孤山—苏堤衔接窗口。': 'Calibrate the Solitary Hill–Su Causeway transfer at 4.5 km/h walking pace during shaded hours.',
    'PATH C · 体验密度均衡': 'PATH C · Pacing Balance',
    '自动分配观景、茶歇与拍照停留时长，确保整体节奏松弛有序。': 'Balance viewpoints, tea stops, and photo windows for an unhurried itinerary.',
    '已同步收敛 4 站顺时针无折返路线（总步程 6.2 km），所有时间窗零冲突。': 'Converged a 4-stop clockwise zero-backtrack route (6.2 km total) with zero schedule conflicts.',
    'PATH A · Schema 骨架锁': 'PATH A · Schema Skeleton Lock',
    '第一轮直接写定全部 JSON 键名与嵌套数组类型，零语法括号缺失。': 'Lock every JSON key and nested array type in Round 1 with zero bracket errors.',
    'PATH B · 实体指代消解': 'PATH B · Entity Coreference',
    '双向对照整段工单文本，同步提取订单号、日期、诉求与紧急度。': 'Cross-check the entire ticket bidirectionally to extract order ID, date, intent, and urgency.',
    'PATH C · 类型强校验': 'PATH C · Strict Type Validation',
    '对数值、ISO 日期与枚举值执行原地重采样，保证 100% Schema 合规。': 'Resample numbers, ISO dates, and enums in place for 100% schema compliance.',
    'Initial · 3 路并行 Mask': 'Initial · 3-Path Parallel Mask',
    'Round 4 / 4 · 全局双向校准完成': 'Round 4 / 4 · Global Calibration Complete',
    'Parallel CoT 同步去噪': 'Parallel CoT Denoising',
    '✓ 收敛': '✓ Converged',
    '等待 3 条思维链完成双向一致性校验…': 'Waiting for all 3 reasoning paths to pass bidirectional consistency checks…',

    /* ---------- models-llada.html ---------- */
    '从 8B 从零预训练掩码扩散基座、稀疏 MoE 与 100B 千亿转换，到词元原地编辑（Token Editing）与 Levenshtein 编辑，系统探索开源扩散语言模型的完整演进路径': 'From an 8B masked diffusion model trained from scratch, sparse MoE, and 100B-scale conversion to Token Editing and Levenshtein editing—exploring the full evolution of open-source diffusion LLMs.',
    '查看全系演进': 'Explore Full Evolution',
    '五代规模化演进': 'Five Generations of Scaling',
    '稠密从零训练 → 稀疏 MoE → 千亿级扩散基座': '8B dense from scratch → sparse MoE → 100B diffusion backbone',
    '解码与编辑范式升级': 'Decoding & Editing Evolution',
    '并行填充 → 原地替换 → 增删改全自由编辑与 128K 上下文': 'Parallel unmasking → in-place replacement → flexible edit ops & 128K context',
    'dInfer 开源推理加速': 'dInfer Open Inference Speedup',
    'LLaDA-MoE HumanEval 单请求实测吞吐（8×H800）': 'Measured single-request throughput on LLaDA-MoE HumanEval (8×H800)',
    'LLaDA 全系发展路径': 'LLaDA Full-Series Evolution',
    '点击切换各代详情': 'Select a release to inspect',
    '完整覆盖从初代 LLaDA (8B) 到最新 LLaDA 2.2 的五代模型：每代攻克一个扩散语言模型的核心瓶颈，在本页即可完整查看技术细节与原始论文': 'Covers all five generations from the original LLaDA (8B) through LLaDA 2.2—each tackling a core diffusion LLM bottleneck, inspectable right here without leaving the page.',
    'LLaDA 版本切换': 'LLaDA Release Selector',
    '核心机制：并行解码与原地编辑': 'Core Mechanism: Parallel Decoding & In-Place Editing',
    '从 LLaDA 2.1 引入的 Mask-to-Token (M2T) 并行填充与 Token-to-Token (T2T) 原地修正，到 LLaDA 2.2 的 Levenshtein 四原语编辑，模型可在速度优先与质量优先模式间灵活切换': 'From Mask-to-Token (M2T) parallel unmasking and Token-to-Token (T2T) in-place refinement in LLaDA 2.1 to four-primitive Levenshtein editing in LLaDA 2.2, decoding adapts seamlessly between speed and quality modes.',
    '面向扩散语言模型（dLLM）的专用开源推理框架，将模型执行、迭代管理、解码策略与 KV 缓存解耦优化，充分释放扩散并行解码的真实吞吐潜力': 'A purpose-built open-source inference framework for diffusion LLMs, decoupling model execution, iteration management, decoding strategy, and KV-cache management to unlock real parallel throughput.',
    '四模块解耦架构': 'Four-Module Decoupled Pipeline',
    '拆分模型、扩散迭代管理器、解码策略与 KV 缓存管理器四大组件，便于算法与系统层协同迭代': 'Decomposes inference into model, diffusion iteration manager, decoding strategy, and KV-cache manager for rapid algorithmic and system co-design.',
    '千级吞吐实测加速': '1,100+ tok/s Measured Throughput',
    '在 8×H800 上运行 LLaDA-MoE（batch=1），HumanEval 突破 1,100 tok/s、6 项基准均超 800 tok/s，较同级 vLLM 自回归提速 2–3×': 'On 8×H800 with LLaDA-MoE (batch=1), dInfer surpasses 1,100 tok/s on HumanEval and averages 800+ tok/s across six benchmarks—2–3× faster than matched vLLM AR baselines.',
    '全系开源生态协同': 'Native Open-Source Ecosystem',
    '与 LLaDA 全系开源权重原生配套，结合块级并行调度与前缀 KV 复用，显著降低生产部署门槛': 'Ships natively with open LLaDA weights, pairing block-level parallel scheduling with prefix KV-cache reuse for streamlined production deployment.',
    'SWE-bench 编辑增益': 'SWE-bench Edit Gain',
    '稀疏扩散架构': 'Sparse Diffusion Architecture',
    'MoE 稀疏专家扩散语言模型': 'Sparse Mixture-of-Experts Diffusion LLM',
    '200万+': '2M+',
    '系列开源下载量': 'Open-Source Downloads',
    'LLaDA 2.2 核心突破': 'LLaDA 2.2 Breakthroughs',
    '原理示意 / 录制实测': 'Conceptual / Recorded',
    '在掩码扩散并行生成（Mask-to-Token）与词元原地编辑（Token-to-Token）之上，进一步强化多步骤 Agentic 任务规划与复杂代码库编辑能力，实现更快收敛与更高修复通过率': 'Building on Mask-to-Token parallel generation and Token-to-Token in-place editing, LLaDA 2.2 elevates multi-step agentic planning and complex repository editing with faster convergence and higher fix rates.',
    'Agentic 并行代码编辑': 'Agentic Parallel Code Editing',
    '面对跨函数代码需求，同时预测多处修改并逐轮自纠错，无需从头逐词重吐': 'Predicts coordinated cross-function edits in parallel and self-corrects in place without regenerating from scratch.',
    '速度 / 质量双模式解码': 'Speed / Quality Dual-Mode Decoding',
    '支持按任务复杂度调节去噪轮次，兼顾高吞吐草拟与精细化代码修复': 'Adjusts denoising steps to task complexity—balancing fast drafting with precision bug fixing.',
    '强化学习后训练对齐': 'RL Post-Training Alignment',
    '针对扩散解码轨迹配套强化学习训练方法，提升复杂指令与工具调用稳定性': 'Diffusion-trajectory reinforcement learning improves complex instruction following and tool-use reliability.',
    '交互演示：M2T 并行填充 & T2T 原地词元修正': 'Interactive Demo: M2T Parallel Unmasking & T2T In-Place Editing',
    '速度优先模式（4 轮）': 'Speed Mode (4 steps)',
    '质量优先模式（6 轮 · T2T 自纠错）': 'Quality Mode (6 steps · T2T Repair)',
    '↻ 重播解码': '↻ Replay Decoding',
    'M2T 并行生成': 'M2T Parallel Generation',
    'T2T 原地修正': 'T2T In-Place Editing',
    '预计耗时：0.38s · 并行度 3.2×': 'Est. latency: 0.38s · 3.2× parallelism',
    '预计耗时：0.36s · 高吞吐模式': 'Est. latency: 0.36s · High-throughput mode',
    '预计耗时：0.51s · 含 T2T 边界条件自纠错（+8.6 pt）': 'Est. latency: 0.51s · Includes T2T boundary self-correction (+8.6 pt)',
    'T2T 原地修正边界条件': 'T2T In-Place Boundary Fix',
    'M2T 并行去噪': 'M2T Parallel Denoising',
    'LLaDA 系列演进脉络': 'LLaDA Family Evolution',
    '历史版本（8B / MoE / 2.0 / 2.1）不单独拆页，统一收进本页演进时间线，完整论文收录于研究页': 'Prior releases (8B / MoE / 2.0 / 2.1) are consolidated into this unified timeline; full papers are archived on the Research page.',
    '首个大规模 Agentic 扩散语言模型，编辑能力显著增强': 'First large-scale agentic diffusion LLM with substantially stronger code editing',
    '开源推理引擎 dInfer': 'dInfer Open-Source Inference Engine',
    '推理引擎 · 非模型': 'Inference Engine · Not a Model',
    '专用并行解码调度': 'Parallel Decoding Scheduler',
    '针对扩散模型多位置同步去噪特点优化批处理与调度策略，最大化显卡并行吞吐': 'Optimized batching and block scheduling tailored for simultaneous multi-position denoising to maximize GPU throughput.',
    '开源生态协同': 'Open-Source Ecosystem',
    '与 LLaDA 开源权重配套提供，降低研究与工程团队部署扩散语言模型的推理门槛': 'Ships alongside open LLaDA weights to streamline production deployment for researchers and engineering teams.',
    '即将跳转至 LLaDA 开源 GitHub 仓库（公开版启用外链）': 'Opening LLaDA open-source GitHub repository (external link enabled in public build)',
    '即将跳转至 HuggingFace 开源模型权重页（公开版启用外链）': 'Opening HuggingFace open model weights page (external link enabled in public build)',

    /* ---------- models-duo.html ---------- */
    '查看关联论文': 'View Paper',
    '观看交互演示': 'Watch Interactive Demo',
    '观看交互 Demo': 'Watch Interactive Demo',
    '核心架构：双向世界模型（RWM）': 'Core Architecture: Reciprocal World Model (RWM)',
    '将智能体的内部认知（Intent）与视听行为表达（Realization）视为构成交互世界的同等核心要素，而非把推理剥离为外部控制模块，从而实现连续、低延迟的双向实时信息流': 'Treats agent cognition (Intent) and audiovisual expression (Realization) as equally fundamental pillars of the world—replacing external control wrappers with continuous, low-latency bidirectional streams.',
    '自回归 Intent 持续决策': 'Autoregressive Continuous Intent',
    '将自回归建模用于连续交互推理与参与时机判断，实时决定何时倾听、何时介入，而非局限于静态指令理解': 'Uses autoregressive modeling for live interaction reasoning and participation timing—continuously deciding when to listen and when to speak.',
    'Intent × Realization 统一时间线': 'Unified Intent × Realization Timeline',
    '构建块级条件与模块专属注意力掩码，在统一时间线上精准同步交互意图与音视频联合生成流': 'Constructs chunk-specific conditions and module-specific attention masks to synchronize cognitive intent and audiovisual generation on one shared timeline.',
    '双路滚动蒸馏': 'Dual Rollout Distillation',
    '基于自回归生成的意图轨迹与合成视听历史开展 Dual Rollout Distillation，显著缓解长时交互中的分布偏移': 'Trains on autoregressively generated Intent tokens and synthesized audiovisual histories to mitigate distribution shift over long live interactions.',
    '模拟用户自然打断': 'Trigger User Barge-In',
    '全双工交互流程示意': 'CONCEPTUAL FLOW · FULL-DUPLEX',
    '交互示意 · 持续监听语音韵律与面部表情关键点': 'Interactive Demo · Continuously tracking vocal prosody and facial keypoints',
    '交互示意 · 检测到用户突然插话与抬手打断姿态': 'Interactive Demo · Detected live user barge-in and raised-hand cue',
    '交互示意 · 识别到低沉语速、长停顿与微微皱眉信号': 'Interactive Demo · Detected slower cadence, extended pauses, and subtle furrowed-brow cues',
    '状态：Barge-In 实时决策 · 平滑衰减原语音并切换话题': 'State: Live barge-in decision · smoothly fading current speech to pivot topic',
    '深入阅读 Duo 技术论文、开源项目主页与交互演示详情，了解双向世界模型如何统一意图理解与实时音视频协同生成。': 'Read the Duo paper, open-source project details, and architecture breakdown on how Reciprocal World Models unify intent reasoning with live audiovisual generation.',
    '全双工实时交互': 'Full-Duplex Real-Time Interaction',
    '边听、边看、边回应，支持自然打断': 'Listen, see, and respond simultaneously with natural barge-in',
    '实时理解用户显性与隐性交互意图': 'Understands both explicit and implicit user intent in real time',
    '视觉画面与语音表情同步一致生成': 'Coherent, frame-synced visual, voice, and facial generation',
    '什么是双向世界模型': 'What Is a Reciprocal World Model?',
    '将对外部物理环境与交互对象的认知理解，与实时多模态视听生成融为一体，使模型既能「看见并理解世界状态变化」，也能「实时生成自然连贯的视听反馈」': 'Unifies perception of external environments and human interlocutors with real-time audiovisual generation—so the model can both perceive changing world states and respond seamlessly.',
    '认知与物理环境一体化': 'Unified Perception & World State',
    '统一表征空间场景、人物神态、语义上下文与环境状态演变': 'Jointly represents spatial scenes, expressions, semantic context, and dynamic state transitions.',
    '双向实时信息流': 'Bidirectional Real-Time Streams',
    '输入感知流与输出生成流并行运转，打破传统「说完再等回复」的半双工延迟': 'Input perception and output generation run concurrently, eliminating turn-based half-duplex latency.',
    '全双工实时交互体验亮点': 'Full-Duplex Interaction Highlights',
    '面向更接近人类直觉的实时视听陪伴与交互场景，打造低延迟、具身化的自然对话体验': 'Engineered for low-latency, embodied audiovisual presence that feels genuinely intuitive.',
    '自然打断与即时接话': 'Natural Barge-In & Instant Pickup',
    '在模型回应过程中用户可随时插话或转换话题，Intent Module 实时感知并平滑切换回应': 'Users can interrupt or pivot topics mid-sentence; the Intent Module detects intent instantly and transitions smoothly.',
    '细粒度情绪感知': 'Fine-Grained Affective Awareness',
    '综合语气、停顿与视觉表情识别用户当下情绪状态，给出有温度的视听反馈': 'Integrates prosody, pauses, and facial cues to perceive emotional state and respond with warmth.',
    '视听同步联合生成': 'Joint Audiovisual Synthesis',
    '声音韵律、口型、微表情与画面动态协同生成，保持连贯自然的在场感': 'Generates voice prosody, lip sync, micro-expressions, and scene motion together for cohesive presence.',
    '全双工视听交互演示台与关联论文': 'Full-Duplex Interactive Console & Papers',
    '研究探索 / 交互 Demo': 'Research Preview / Interactive Demo',
    '展示 Duo 双向世界模型在全双工实时交互与视听联合生成中的响应机制，点击下方控制按钮可即时触发「用户自然打断」与「情绪状态切换」': 'Explore Duo’s real-time full-duplex audiovisual loop. Trigger a live user barge-in or empathetic tone shift below.',
    '正常全双工对话': 'Normal Full-Duplex',
    '⚡ 模拟用户自然打断': '⚡ Trigger User Barge-In',
    '切换共情安慰语气': 'Switch to Empathetic Tone',
    '状态：稳定倾听 · 保持温和视线接触与点头微反馈': 'State: Steady listening · gentle eye contact & subtle nod cues',
    '同步生成语音流、自然口型与轻松上扬嘴角微表情': 'Streaming synced speech, natural lip motion, and warm micro-expressions',
    '即时衔接新语境回答，无机械截断感与半双工卡顿': 'Picking up new context seamlessly with zero abrupt cuts or half-duplex lag',
    '识别到低沉语速、长停顿与微微皱眉表情信号': 'Detected slower cadence, extended pauses, and subtle furrowed-brow cues',
    '状态：情绪共鸣 · 主动放缓响应语速并提升语气温润度': 'State: Affective resonance · slowing response tempo with warmer tone',
    '同步输出柔和声线与关切倾听神态，保持真实在场感': 'Outputting gentle vocal tone and attentive expression for authentic presence',
    '探索其他核心模型': 'Explore Other Core Models',

    /* ---------- research.html ---------- */
    '代表研究': 'Featured Research',
    '研究方向': 'Research Areas',
    '全部论文': 'All Publications',
    '研究论文': 'Publications',
    'Duo 双向世界模型、WebVoyager 与多模态智能体': 'Duo reciprocal world model, WebVoyager, and multimodal agents',
    'PsyCLIENT、PsyDial、SMILE 与共情对话建模': 'PsyCLIENT, PsyDial, SMILE, and empathetic dialogue modeling',
    '开源扩散': 'Open Diffusion',
    '双向世界模型': 'Reciprocal World Model',
    '语言模型与扩散生成': 'Language Models & Diffusion',
    '持续的研究积累': 'Sustained Research Depth',
    '蓝振忠及团队长期从事预训练语言模型与扩散生成研究，以并行生成探索下一代通用智能': 'Zhenzhong Lan and team advance pretrained language models and diffusion generation—exploring next-generation general intelligence through parallel decoding.',
    '研究文章与技术解读': 'Research Articles & Technical Deep Dives',
    '模型发布、技术解读、开发实践与研究笔记，点击进入完整研究文章': 'Model releases, technical analyses, developer guides, and research notes.',
    '模型发布': 'Model Release',
    '技术解读': 'Technical Deep Dive',
    '开发实践': 'Developer Guide',
    '研究笔记': 'Research Notes',
    '搜索研究文章或模型…': 'Search research…',
    'Westlake 模型介绍：': 'Introducing Westlake:',
    '能力范围与开放方式': 'Capabilities & Access',
    'Westlake 模型介绍：能力范围与开放方式': 'Introducing Westlake: Capabilities & Access',
    'Westlake 是西湖心辰基于扩散语言模型研发的自研模型。本文介绍它的多轮并行生成机制、当前适合的任务边界，以及邀请制 API 的申请与接入方式': 'Westlake is Westlake Xinchen’s proprietary diffusion language model. Here we cover its multi-step parallel generation mechanism, ideal workloads, and invite-only API onboarding.',
    'Westlake 是西湖心辰基于扩散语言模型研发的模型。本文介绍它的生成方式、当前适合的任务，以及开放范围与申请方式': 'Westlake is a diffusion language model developed by Westlake Xinchen. This post covers how it generates text, its ideal tasks, access scope, and how to apply.',
    '自研扩散语言模型': 'Proprietary Diffusion LLM',
    'OpenAI 兼容接口': 'OpenAI-Compatible API',
    '邀请制内测': 'Invite-Only Beta',
    '西湖心辰团队': 'Westlake Xinchen Team',
    '西湖心辰研究团队': 'Westlake Xinchen Research',
    '西湖心辰开发者团队': 'Westlake Xinchen Developer Team',
    '并行生成是怎样完成的：一次请求里的四轮写定': 'How Parallel Generation Works: Four Rounds in a Single Request',
    '从全部遮蔽的文本出发，每一轮同时预测所有位置。用一个完整例句拆解扩散语言模型的置信度写定与原地修正过程': 'Starting from a fully masked sequence, every round predicts all positions simultaneously. A complete walkthrough of confidence locking and in-place refinement.',
    '从全遮蔽的文本开始，每一轮同时预测所有位置。用一个例子拆开扩散语言模型的生成过程': 'Starting from fully masked text, each round predicts every position at once. A concrete walkthrough of diffusion generation.',
    '第一次调用 Westlake API：从申请到返回结果': 'Your First Westlake API Call: From Access to Response',
    '申请内测、在控制台兑换邀请码并创建密钥，再用熟悉的 OpenAI 兼容方式发出第一个扩散生成请求': 'Request beta access, redeem your invite code, create an API key, and send your first diffusion request via the OpenAI-compatible SDK.',
    '申请内测、兑换邀请码、创建密钥，再用 OpenAI 兼容的方式发出第一个请求': 'Request access, redeem an invite code, generate a key, and make your first OpenAI-compatible request.',
    '轮次怎么设：在速度与质量之间取舍': 'Choosing Decoding Steps: Balancing Speed and Quality',
    '每一轮只写定把握最大的词元。轮次越多，自我修正机会越多；轮次越少，响应返回越快': 'Each step locks in the highest-confidence tokens. More steps yield more refinement passes; fewer steps minimize latency.',
    '每一轮只写定把握最大的部分。轮次越多，修正机会越多；轮次越少，返回越快': 'Each round commits the highest-confidence tokens. More rounds enable deeper correction; fewer rounds return faster.',
    '从 OpenAI SDK 迁移：只改地址和模型名': 'Migrating from OpenAI SDK: Change Only Base URL & Model',
    '接口格式与主流大模型服务一致。列出迁移时需要检查的环境变量配置、鉴权方式与注意事项': 'Drop-in compatible with mainstream LLM endpoints. A checklist of environment variables, authentication, and migration notes.',
    '从 ALBERT 到扩散语言模型：论文与时间线': 'From ALBERT to Diffusion LLMs: Papers & Timeline',
    '按技术脉络整理团队参与的预训练与扩散语言模型研究，附每篇论文的正式题名与原文链接': 'A chronological map of our pretrained and diffusion language model publications with formal citations and paper links.',
    'Westlake 更新日志：版本、接口变更与已知问题': 'Westlake Changelog: Releases, API Updates & Known Issues',
    '模型版本演进、接口能力更新与当前已知限制，按发布日期归档，便于开发者对照升级': 'Release history, API updates, and known limitations archived chronologically for straightforward upgrades.',
    '未找到匹配的研究文章，请尝试其他关键词或切换分类。': 'No matching articles found. Try another keyword or category.',
    '加载更多研究文章': 'Load More Articles',
    '当前已展示全部 7 篇已公开研究文章，更多文章按审核进度陆续发布': 'Showing all 7 published articles. More will be released as reviews complete.',
    '说明：首发文章按内容审核进度陆续发布，未完成选题不在公开页面展示': 'Note: Launch articles are published progressively upon review; works in progress are not listed publicly.',
    '研究者': 'Researchers',
    '点击研究者可联动高亮其参与发表的论文': 'Select a researcher or group to highlight associated publications below',
    '蓝': 'ZL',
    '西湖心辰创始人': 'Founder, Westlake Xinchen',
    'ALBERT 论文第一作者，研究方向为预训练语言模型与生成模型。带领团队开展扩散语言模型的研究与落地': 'First author of ALBERT, researching pretrained and generative language models. Leads the team’s research and deployment of diffusion LLMs.',
    '研究主页': 'Profile',
    'Google Scholar 学者主页将在正式上线后直链外部页面': 'External Google Scholar link will be enabled upon public launch.',
    '研': 'RL',
    '扩散预训练研究组': 'Diffusion Pretraining Group',
    '头像、简介与相关论文由团队提供': 'Profiles and publications forthcoming from the team',
    '推理与词元编辑组': 'Reasoning & Token Editing Group',
    'dInfer 推理引擎组': 'dInfer Inference Engine Group',
    '双向世界模型研究组': 'Reciprocal World Model Group',
    '论文': 'Publications',
    '本公司相关研究者以蓝色标注。引用数等统计暂不展示': 'Affiliated researchers highlighted in blue. Citation counts omitted.',
    '预训练语言模型': 'Pretrained Language Models',
    '通过词元编辑加速文本扩散生成': 'Accelerating Text Diffusion via Token Editing',
    '作者与机构以原文为准': 'Authors and affiliations per original publication',
    '贡献': 'Contribution',
    '在扩散解码中加入词元级修改，提供速度优先与质量优先两种解码设置，并给出配套的强化学习训练方法': 'Introduces token-level in-place editing into diffusion decoding with speed-first and quality-first modes, paired with RL post-training.',
    '阅读论文': 'Read Paper',
    '将扩散语言模型扩展至千亿参数': 'Scaling Diffusion Language Models to 100B Parameters',
    '将扩散语言模型的参数规模扩展到 100B 级别，验证这一生成方式在大规模下的可行性': 'Scales diffusion language models to 100B parameters, demonstrating scalability at frontier parameter regimes.',
    '稀疏混合专家架构的扩散语言模型': 'Sparse Mixture-of-Experts Diffusion Language Models',
    '把稀疏混合专家（MoE）结构引入扩散语言模型，每次生成只激活部分参数': 'Brings sparse MoE architecture to diffusion language models, activating only a fraction of parameters per generation.',
    '大语言扩散模型': 'Large Language Diffusion Models',
    '从零训练大规模遮蔽扩散语言模型，表明它在同等规模下可以达到与自回归模型相当的能力': 'Pretrains large-scale masked diffusion LLMs from scratch, matching parameter-equivalent autoregressive models.',
    '代码': 'Code',
    '轻量化 BERT：自监督语言表示学习': 'A Lite BERT for Self-Supervised Language Representations',
    '发表时机构：Google Research；Toyota Technological Institute at Chicago': 'Affiliations at publication: Google Research; Toyota Technological Institute at Chicago',
    '通过嵌入参数分解与跨层参数共享，大幅减少 BERT 的参数量，并提出句子顺序预测（SOP）任务': 'Significantly reduces BERT parameter count via factorized embeddings and cross-layer parameter sharing, introducing Sentence Order Prediction (SOP).',
    'ALBERT 开源代码库（google-research/albert）': 'ALBERT open-source repository (google-research/albert)',
    '已高亮该研究方向关联的核心论文': 'Highlighted core papers for this research group',
    '已复制 BibTeX 引用格式': 'Copied BibTeX citation',

    /* ---------- research-detail.html ---------- */
    '文章目录': 'Contents',
    '它如何生成文本': 'How It Generates Text',
    '适合哪些任务': 'Ideal Workloads',
    '开放范围': 'Access & API',
    '如何申请': 'How to Apply',
    '与从左到右逐字生成的自回归模型不同，Westlake 从一段全被遮蔽的文本出发，每一轮同时预测所有位置：有把握的词先写定，把握不足的留到下一轮重写。几轮之后，得到完整的回答。': 'Unlike left-to-right autoregressive models, Westlake begins from a fully masked sequence and predicts every position in parallel each round—committing high-confidence tokens early and rewriting uncertain ones in later rounds until the full response converges.',
    '因为每一轮都能同时参考前后文，写每个词时看到的上下文更完整，所需步数也不再随长度线性增长。': 'Because every step attends bidirectionally to past and future tokens, each prediction sees richer global context and decoding steps no longer grow linearly with output length.',
    '图 1 同一句话在四轮中逐步写定（示意），蓝底为本轮新写定的词': 'Figure 1 · Progressive four-round parallel unmasking (illustrative). Blue pills mark newly committed tokens each round.',
    '首页演示覆盖代码生成、约束求解、具身指令与预测四类任务。各项能力的评测数据与口径，以技术报告为准。': 'The homepage demos span four domains: code generation, constraint solving, embodied action planning, and state rollout prediction. Formal benchmark methodology is detailed in our technical report.',
    '评测口径由算法团队确认，文中不引用未经确认的对比数据': 'Benchmark metrics are verified by the research team; unverified comparative numbers are omitted.',
    '目前以邀请制开放 API 内测。接口遵循 OpenAI API 规范，使用 Bearer 认证，替换': 'API access is currently invite-only. Endpoints follow the OpenAI API spec with Bearer auth—simply replace',
    '与': 'and',
    '即可迁移现有代码。': 'to migrate existing code.',
    '在 API 接入页提交申请，填写团队与使用场景': 'Submit an access request with your team and use case details',
    '我们会在一个工作日内回复，通过后以邮件发送邀请码与接入说明': 'We respond within 1 business day and email your invite code and setup guide upon approval',
    '在控制台兑换邀请码并创建 API Key': 'Redeem your invite code in the console and generate an API key',
    '按开发文档「快速开始」完成第一次调用': 'Follow the Quickstart guide to send your first request',
    '← 上一篇': '← Previous',
    '下一篇 →': 'Next →',
    'LLaDA 2.1：词元原地编辑与双模式解码实测': 'LLaDA 2.1: Token Editing & Dual-Mode Decoding Benchmarks',
    '相关模型': 'Related Models',
    '自研扩散': 'Proprietary',
    '开源基座': 'Open-Source',
    '相关文档': 'Documentation',
    '快速开始': 'Quickstart',
    '模型 ID 与参数': 'Model IDs & Parameters',
    'API 接入说明': 'API Integration Guide',
    '相关文章': 'Related Articles',
    '查看全部文章': 'View all articles',
    '文章翻页': 'Article Pagination',
    '关联模型与文档': 'Related Models & Docs',
    '已复制示例代码到剪贴板': 'Code snippet copied to clipboard',
    'Westlake 模型介绍动态界面封面': 'Westlake Studio interactive cover',
    '并行生成四轮写定动态界面封面': 'Four-round parallel diffusion cover',
    '第一次调用 Westlake API 终端界面封面': 'Westlake API developer terminal cover',
    '轮次设置速度与质量权衡界面封面': 'Decoding steps speed-quality playground cover',
    'OpenAI SDK 迁移代码 Diff 界面封面': 'OpenAI SDK migration git diff cover',
    '从 ALBERT 到扩散语言模型论文脉络界面封面': 'Research timeline explorer cover',
    'Westlake 更新日志控制台界面封面': 'Westlake release changelog console cover',

    /* ---------- research-covers.js dynamic UI chrome ---------- */
    '置信度锚定': 'Confidence Anchoring',
    '并行展开句干': 'Parallel Clause Expansion',
    '原地词元修正': 'In-Place Token Editing',
    '全局写定完成': 'Global Convergence Complete',
    '并行解码': 'Parallel Decode',
    '原地修正': 'In-Place Refinement',
    '速度优先': 'Speed-First',
    '均衡推荐': 'Balanced',
    '质量优先': 'Quality-First',
    'ALBERT 轻量化预训练': 'ALBERT Lite Pretraining',
    '跨层参数共享与词嵌入因式分解，开启高效语言理解范式': 'Cross-layer sharing & factorized embeddings for parameter-efficient NLU',
    'LLaDA 掩码扩散基座': 'LLaDA Masked Diffusion Base',
    '从零训练 8B 掩码扩散语言模型，能力比肩同规模自回归模型': '8B masked diffusion LLM trained from scratch matching AR baselines',
    '非自回归': 'Non-AR',
    '稀疏混合专家扩散': 'Sparse MoE Diffusion',
    '首次引入 MoE 稀疏激活，以 1.4B 激活参数实现高效并行生成': 'Sparse MoE diffusion with 1.4B active parameters for fast parallel decoding',
    '千亿参数扩散扩展律': '100B Diffusion Scaling',
    '扩展至 100B 规模，系统验证扩散语言模型的 Scaling Law': 'Scaled to 100B parameters, establishing diffusion LLM scaling laws',
    '100B 参数': '100B Params',
    '引入词元级原地编辑与 RL 对齐，显著加速高质量并行解码': 'Token-level editing & RL alignment accelerating high-quality parallel decoding',
    '双模式加速': 'Dual-Mode',
    '✓ OpenAI SDK 100% 兼容 · 无需改业务代码': '✓ 100% OpenAI SDK compatible · zero business logic changes',
    '帮我用并行扩散接口实现异步批量调度器': 'Build an async batch scheduler with the parallel diffusion API',
    '已按 OpenAI 兼容协议生成异步调度模块，可直接在右侧 Artifact 预览并一键运行。': 'Generated an OpenAI-compatible async scheduler module—preview or run in the right Artifact pane.',
    '向 Westlake 提问或切换推理轮次…': 'Ask Westlake or adjust decoding steps…',
    '并行全位置预测 · 原地词元修正': 'All-position parallel prediction · in-place token editing',
    '"雨后的西湖，水面倒映着远山与塔影。"': '"After rain, West Lake mirrors the hills and pagoda."',
    '端到端响应耗时': 'End-to-End Latency',
    '自我修正质量分': 'Refinement Quality',
    '开放 steps 轮次控制与并行块流式返回接口': 'Added steps control parameter and parallel block streaming API',
    'OpenAI Chat Completions 与函数调用全量对齐': 'Full parity with OpenAI Chat Completions & function calling',
    'dInfer 并行推理引擎升级，高并发吞吐提升 3.2×': 'dInfer parallel inference upgrade delivering 3.2× peak throughput',

    /* ---------- news.html & news-detail.html ---------- */
    '西湖心辰与蚂蚁技术研究院共同发布 Duo 双向世界模型': 'Westlake Xinchen & Ant Research Release Duo Reciprocal World Model',
    '面向全双工实时交互的双向世界模型，将交互意图实时决策与多模态视听联合生成融为一体，探索更接近人类直觉的实时智能体验。': 'A reciprocal world model for full-duplex real-time interaction, unifying live intent decisioning with joint audiovisual synthesis toward more intuitive real-time AI.',
    '本文目录': 'On This Page',
    '发布概览': 'Overview',
    '突破半双工延迟': 'Beyond Half-Duplex',
    '核心技术特性': 'Key Capabilities',
    '开放与后续规划': 'Roadmap & Openness',
    '2026 年 11 月，西湖心辰与蚂蚁技术研究院共同发布面向全双工实时交互的 Duo 双向世界模型。Duo 在实时视觉感知、音频流理解与交互意图预测之间建立了统一的双向建模框架，使智能体能够在复杂动态环境中实现低延迟、自然流畅的连续协同交互。': 'In November 2026, Westlake Xinchen and Ant Research jointly unveiled Duo, a reciprocal world model engineered for full-duplex real-time interaction. Duo establishes a unified bidirectional architecture spanning live visual perception, streaming audio understanding, and real-time intent prediction—enabling low-latency, natural collaboration in dynamic environments.',
    '突破半双工延迟，走向实时协同交互': 'Moving Beyond Half-Duplex Latency to Real-Time Collaboration',
    '从预训练理解范式的 ALBERT，到大规模扩散语言模型 LLaDA 与 Westlake，再到全双工双向世界模型 Duo，西湖心辰持续突破自回归与半双工交互的既有边界——以并行思考、全局修正与实时视听交互，探索更接近人类直觉的通用智能。': 'From ALBERT in pretrained understanding, to large-scale diffusion LLMs LLaDA and Westlake, to the full-duplex Duo world model, Westlake Xinchen continually pushes past autoregressive and half-duplex limits—advancing parallel reasoning, global refinement, and real-time audiovisual intelligence.',
    'Duo 支持在聆听与观看的同时持续预测并自然响应，告别传统「听完再想、想完再说」的机械停顿。': 'Duo predicts and responds continuously while listening and seeing—eliminating the rigid "wait, think, then speak" pauses of turn-based systems.',
    'Duo 将全双工实时通信、意图实时决策与多模态视听联合生成整合为单一架构，围绕真实世界交互场景实现三项核心突破：': 'Duo consolidates full-duplex streaming, real-time intent decisioning, and joint audiovisual synthesis into one unified architecture across three breakthroughs:',
    '全双工实时交互（Full-Duplex）': 'Full-Duplex Real-Time Interaction',
    '输入感知与输出生成同步进行，支持自然打断、即时插话与连续微表情反馈。': 'Perception and synthesis execute concurrently, supporting natural barge-in, instant interruption, and continuous micro-expressions.',
    '交互意图实时决策（Intent Module）': 'Real-Time Intent Decisioning (Intent Module)',
    '毫秒级捕捉语气停顿与视觉视线变化，动态判断倾听、回应或主动引导时机。': 'Captures vocal pauses and gaze shifts in milliseconds to decide dynamically when to listen, respond, or guide.',
    '多模态视听联合生成（Audiovisual）': 'Joint Audiovisual Generation',
    '统一建模语音韵律与视觉状态演化，在真实对话与具身协作中保持高度一致性。': 'Jointly models speech prosody and visual state evolution for consistent realism in live conversation and embodied teamwork.',
    '未来，西湖心辰将持续围绕并行扩散推理与双向世界建模推进技术开放与生态协同。更多模型原理评测、交互演示与论文成果将同步更新于「': 'Looking ahead, Westlake Xinchen will continue advancing open research and ecosystem collaboration across parallel diffusion reasoning and reciprocal world modeling. Further benchmarks, demos, and papers will be published on the "',
    '模型详情': 'Model Details',
    '」与「': '" and "',
    '」页面。': '" pages.',
    '分享这篇文章': 'Share This Article',
    '新闻翻页': 'News Pagination',
    '自研并行思维链扩散语言模型，兼顾深度推理与高并发结构化生成。': 'Proprietary Parallel CoT diffusion LLM combining deep reasoning with high-concurrency structured generation.',
    '首个大规模 Agentic 扩散语言模型，实现并行生成与复杂代码编辑能力跃升。': 'The first large-scale agentic diffusion LLM with major leaps in parallel generation and complex code editing.',
    'LLaDA 2.1 引入 Token Editing 词元原地修正机制': 'LLaDA 2.1 Introduces In-Place Token Editing',
    '在掩码扩散解码中引入词元编辑机制，提供速度优先与质量优先双解码模式。': 'Adds token-level in-place editing to masked diffusion decoding with speed-first and quality-first modes.',
    'LLaDA 2.0 探索将扩散语言模型扩展至千亿参数规模': 'LLaDA 2.0 Scales Diffusion Language Models to 100B Parameters',
    '采用 100B MoE 稀疏扩散架构，验证扩散语言模型在大规模参数下的可扩展性。': 'A 100B sparse MoE diffusion architecture validating diffusion language model scaling at frontier scale.',
    '公司新闻': 'Company',
    'LLaDA-MoE 稀疏混合专家扩散语言模型开源发布': 'Open-Sourcing LLaDA-MoE: Sparse Mixture-of-Experts Diffusion LLM',
    '把稀疏混合专家架构引入扩散语言模型，以 1.4B 激活参数实现高效并行生成。': 'Brings sparse MoE to diffusion language models, achieving efficient parallel decoding with 1.4B active parameters.',
    '大语言扩散模型 LLaDA 正式公开论文与开源实现': 'LLaDA Large Language Diffusion Model Paper & Open-Source Release',
    '从零训练 8B 掩码扩散语言模型，开启非自回归大语言模型新范式探索。': 'Pretrained an 8B masked diffusion LLM from scratch, opening a new non-autoregressive paradigm for large language models.',

    /* ---------- about.html & career-detail.html ---------- */
    '关于西湖心辰': 'About Westlake Xinchen',
    '脱胎于西湖大学深度学习实验室，专注下一代基础模型范式的人工智能研究公司': 'An AI research company spun out of Westlake University’s Deep Learning Lab, pioneering next-generation foundation model paradigms.',
    '西湖心辰是一家专注下一代基础模型范式的人工智能研究公司，脱胎于西湖大学深度学习实验室。': 'Westlake Xinchen is an AI research company born out of the Deep Learning Lab at Westlake University, dedicated to next-generation foundation model architectures.',
    '从预训练理解范式的 ALBERT，到大规模扩散语言模型 LLaDA 与 Westlake，再到全双工双向世界模型 Duo，我们持续突破自回归模型的既有边界，推动新一代基础架构从理论走向真实交互。': 'From ALBERT in pretrained understanding, to large-scale diffusion language models LLaDA and Westlake, to the full-duplex Duo world model, we continuously break beyond autoregressive boundaries—bringing next-generation foundation architectures from theory into live interaction.',
    '从预训练理解范式的 ALBERT，到大规模扩散语言模型 LLaDA 与 Westlake，再到全双工双向世界模型 Duo，': 'From ALBERT in pretrained understanding, to large-scale diffusion language models LLaDA and Westlake, to the full-duplex Duo world model, ',
    '我们持续突破自回归模型的既有边界，推动新一代基础架构从理论走向真实交互。': 'we continuously break beyond autoregressive boundaries—bringing next-generation foundation architectures from theory into live interaction.',
    '我们的愿景是：开创能让每个人受益的 AGI 智能时代，打造陪伴十亿人的 AI 智能伴侣。': 'Our vision is to usher in an era of AGI that benefits everyone and build AI companions trusted by a billion people.',
    '我们的愿景': 'Our Vision',
    '开创能让每个人受益的 AGI 智能时代，打造陪伴十亿人的 AI 智能伴侣。': 'Building an era of AGI that benefits everyone, crafting AI companions trusted by a billion people.',
    '开创能让每个人受益的 AGI 智能时代，': 'Building an era of AGI that benefits everyone, ',
    '打造陪伴十亿人的 AI 智能伴侣。': 'crafting AI companions trusted by a billion people.',
    '我们相信，通用智能不只用来回答问题，更应该理解人、陪伴人，成为日常生活的一部分。': 'We believe general intelligence is more than answering prompts—it should understand people, stay by their side, and fit naturally into everyday life.',
    '重构底层范式': 'Rethinking the Paradigm',
    '从扩散模型出发，让语言模型能够并行思考、全局修正。': 'Starting from diffusion models so language models can think in parallel and revise globally.',
    '从扩散模型出发，': 'Starting from diffusion models ',
    '让语言模型能够并行思考、全局修正。': 'so language models can think in parallel and revise globally.',
    '迈向实时交互': 'Real-Time Presence',
    '让感知、决策与视听同时流动，拉近人与智能的距离。': 'Letting perception, decisions, and audiovisual expression flow together, bringing intelligence closer to people.',
    '让感知、决策与视听同时流动，': 'Letting perception, decisions, and audiovisual expression flow together, ',
    '拉近人与智能的距离。': 'bringing intelligence closer to people.',
    '与每个人同行': 'Built for Everyone',
    '把前沿模型能力转化为人人可及的长期陪伴与日常体验。': 'Turning frontier model capabilities into lasting everyday companionship accessible to everyone.',
    '把前沿模型能力转化为': 'Turning frontier model capabilities into ',
    '人人可及的长期陪伴与日常体验。': 'lasting everyday companionship accessible to everyone.',
    '不同于传统自回归模型逐词串行输出，扩散范式全局并行推演、多轮校准收敛，': 'Unlike sequential token-by-token autoregressive models, diffusion reasons in parallel across the full sequence and refines globally ',
    '在速度与全局优化上实现跨越式提升。': 'for dramatic gains in speed and optimization.',
    '面向深度推理与高并发结构化生成的并行思维链扩散语言模型，': 'A parallel chain-of-thought diffusion language model built for deep reasoning and high-concurrency structured generation ',
    '支持全局双向建模与多轮原地修正。': 'with bidirectional context and in-place refinement.',
    '将意图理解、情感感知与视听生成融入同一时间线，': 'Unifies intent understanding, affective perception, and audiovisual generation on one timeline ',
    '实现边听、边看、边回应的全双工实时交互': 'for real-time full-duplex interaction.',
    '实现边听、边看、边回应的全双工实时交互。': 'for real-time full-duplex interaction.',
    '在这里，定义下一代模型范式。我们寻找对基础模型保持长期好奇的研究者与工程师，': 'Define the next paradigm of intelligence here. We seek researchers and engineers driven by deep curiosity ',
    '正在寻找对基础模型范式保持好奇的研究者与工程师，': 'We are looking for curious researchers and engineers ',
    '一起推进扩散语言模型与全双工世界模型的边界。': 'to advance diffusion language models and full-duplex world models.',
    '创始人': 'Founder',
    '西湖心辰公司创始人、卡内基梅隆大学（CMU）人工智能博士、自然语言处理预训练语言模型“ALBERT”第一作者（学术引用 10,000+，Google Scholar，2026.11），曾任谷歌人工智能研究院科学家，是 2021 年度《麻省理工科技评论》评选的亚太地区“35岁以下科技创新35人”之一。': 'Founder of Westlake Xinchen, Ph.D. in AI from Carnegie Mellon University (CMU), and first author of ALBERT (10,000+ citations on Google Scholar as of Nov 2026). Formerly a Research Scientist at Google AI, and named to MIT Technology Review’s 2021 Innovators Under 35 Asia Pacific.',
    '2020 年 6 月受聘于西湖大学，创办深度学习实验室并担任博士生导师。长期致力于研究自然语言处理、计算机视觉及深度学习的结合应用，在国际顶会及期刊发表论文 30 余篇，并担任 TPAMI、TIP、TMM 等国际期刊的审稿人，ACM Multimedia、CVPR、ECCV 等多个国际顶会程序委员会委员，研究成果已被应用于 Google News、Google Assistant 等数亿级用户产品中；近年来带领团队聚焦扩散语言模型与双向世界模型等下一代基础架构研发。': 'Joined Westlake University in June 2020 to establish the Deep Learning Lab as Principal Investigator and Ph.D. advisor. He has authored 30+ papers at leading venues across NLP, computer vision, and deep learning, served as reviewer for TPAMI, TIP, and TMM and PC member for ACM Multimedia, CVPR, and ECCV, and shipped research into products reaching hundreds of millions of users including Google News and Google Assistant. In recent years, he has led the team’s pioneering work on diffusion language models and reciprocal world models.',
    '核心团队': 'Core Team',
    '汇聚全球顶尖高校与科技实验室的研究者与工程师': 'Researchers and engineers from the world’s top universities and AI labs',
    '卡内基梅隆大学': 'Carnegie Mellon University',
    '康奈尔大学': 'Cornell University',
    '南加州大学': 'University of Southern California',
    '英国爱丁堡大学': 'University of Edinburgh',
    '清华大学': 'Tsinghua University',
    '北京大学': 'Peking University',
    '浙江大学': 'Zhejiang University',
    '中国科学院大学': 'University of Chinese Academy of Sciences',
    '合作伙伴': 'Partners & Investors',
    '阿里巴巴': 'Alibaba',
    '百度': 'Baidu',
    '钉钉': 'DingTalk',
    '华为': 'Huawei',
    '蚂蚁集团': 'Ant Group',
    '汤姆猫': 'Outfit7 / Tom Cat',
    '58同城': '58.com',
    '猎聘': 'Liepin',
    '广发信德': 'GF Xinde',
    '容亿投资': 'Winreal Investment',
    '南通投管': 'Nantong Investment',
    '武商集团': 'Wushang Group',
    '蓝驰创投': 'Lanchi Ventures',
    '百度风投': 'Baidu Ventures',
    '凯泰资本': 'Kaitai Capital',
    '西湖科创投': 'XHVC',
    '西湖大学': 'Westlake University',
    '西湖教育基金可持续发展平台': 'Westlake Education Foundation Sustainability Platform',
    '知衣': 'Zhiyi',
    '支付宝': 'Alipay',
    '星巴克': 'Starbucks',
    '知乎': 'Zhihu',
    '酷家乐': 'Coohom',
    '在这里，定义下一代模型范式': 'Define the Next Model Paradigm Here',
    '查看开放岗位': 'View Open Roles',
    '正在寻找对基础模型范式保持好奇的研究者与工程师': 'Looking for curious researchers and engineers pushing next-generation foundation models',
    '全部主题': 'All Topics',
    '全部新闻': 'All News',
    '精选研究解读': 'Featured Technical Deep Dives',
    '完整论文库': 'Complete Publications Archive',
    '加载更多论文': 'Load More Papers',
    '加载更多新闻': 'Load More News',
    '查看完整详情': 'View Full Details',
    '复制 BibTeX': 'Copy BibTeX',
    '架构交互示意': 'Architecture Interactive Demo',
    '仅作架构机制示意，非真实硬件实测数值': 'Conceptual architecture demo; not measured hardware benchmarks.',
    '高效推理与训练': 'Efficient Training & Inference',
    '多模态与生成': 'Multimodal & Generation',
    '对齐与评估': 'Alignment & Evaluation',
    '轮次 1：锁定 7 个已知约束数字，准备全盘并行去噪': 'Step 1: Locked 7 given clues; ready for full-board parallel denoising',
    '⚠ 冲突：第 3 行、第 1 列均出现重复 4，下一轮全局重写': '⚠ Conflict: duplicate 4 in Row 3 & Col 1 — rewriting globally next step',
    '轮次 3：原地重写冲突格为 2，全盘仅剩 1 格末轮收敛': 'Step 3: Rewrote conflict cell in place to 2; 1 cell left to converge',
    '✓ 收敛完成：所有行、列与 2×2 宫均满足唯一约束': '✓ Converged: all row, column, and 2×2 box constraints verified',
    '所有行均无重复': 'All rows valid',
    '所有列均无重复': 'All columns valid',
    '所有 2×2 宫均无重复': 'All 2×2 boxes valid',
    '待填格未完成': 'Open cells remaining',
    '图形验证码': 'Captcha',
    '请输入图中 4 位字符': 'Enter 4 characters shown',
    '看不清？换一张': 'Refresh',
    '验证码输入错误，请重新输入': 'Incorrect captcha code. Please try again.',
    '请输入有效的手机号码': 'Please enter a valid phone number.',
    '暂不支持该文件格式，请上传允许的文档或图片类型': 'Unsupported file format. Please upload an allowed document or image.',
    '简历与附件总大小不能超过 20MB': 'Combined size of resume and attachments must not exceed 20 MB.',
    '支持常见文档/图片/压缩包（简历与所有附件总大小 ≤ 20MB）': 'Supports common docs, images & archives (combined resume + attachments ≤ 20 MB)',
    '隐私政策（个人信息保护声明）': 'Privacy Policy (Personal Information Protection)',
    '更新日期：2026 年 11 月': 'Last Updated: November 2026',
    '搜索论文、作者或关键词': 'Search papers, authors, or keywords',
    '共收录': 'Showing',
    '篇研究论文': 'publications',
    '未找到匹配的论文，请尝试其他关键词或切换研究主题。': 'No matching papers found. Try another keyword or topic.',
    '未找到匹配的新闻动态。': 'No matching news articles found.',
    '相关论文': 'Related Papers',
    '相关新闻': 'Related News',
    '论文摘要': 'Abstract',
    '论文配图': 'Key Figure',
    '引用格式（BibTeX）': 'Citation (BibTeX)',
    '外部链接': 'External Links',
    '查看论文原文': 'Read Paper',
    '查看开源代码': 'View Code',
    '上一篇研究': 'Previous Paper',
    '下一篇研究': 'Next Paper',
    '上一篇新闻': 'Previous Article',
    '下一篇新闻': 'Next Article',
    '当前展示为英文完整稿件': 'Showing full English editions',
    '编写异步块级并行去噪调度函数，按置信度阈值提交词元': 'Write an async block-parallel denoising scheduler committing tokens above confidence threshold',
    '多位置并行预测与原地词元校准已在右侧模块同步收敛，可直接运行验证。': 'Parallel multi-position predictions and in-place token calibration converged in the right module.',
    '输入推理目标或调整并行解码步数…': 'Enter reasoning goal or adjust decoding profile…',
    '均衡模式': 'Balanced',
    '低延迟': 'Low Latency',
    '均衡响应': 'Balanced',
    '深度推理': 'Deep Reasoning',
    '基础修正': 'Basic Edit',
    '标准修正': 'Standard Edit',
    '多轮自纠错': 'Multi-Pass Repair',
    '响应节奏（示意）': 'Latency Profile (Conceptual)',
    '原地修正深度': 'In-Place Edit Depth',
    '✓ T2T 原地修正访问序 · 无需从头重生成': '✓ T2T in-place LRU fix · no full regeneration needed',
    '实时感知语音韵律、停顿与面部微表情变化': 'Continuously senses voice prosody, pauses, and facial micro-expressions',
    '显性与隐性交互意图实时决策，支持自然打断接话': 'Real-time explicit & implicit intent decisioning with natural barge-in',
    '声音韵律、口型、表情与画面状态同步联合生成': 'Jointly synthesizes voice prosody, lip motion, expressions, and scene state',
    'Agentic 扩散语言模型': 'Agentic Diffusion LLM',
    '融合 M2T 并行解码、T2T 原地修正与 RL 对齐，显著跃升代码与代理能力': 'Combines M2T parallel decoding, T2T in-place editing, and RL alignment for agentic coding',
    '架构示意 · 持续监听语音韵律与面部表情关键点': 'Conceptual · Continuously tracking voice prosody and facial cues',
    '架构示意 · 检测到用户突然插话与抬手打断姿态': 'Conceptual · Detected sudden user speech onset & hand-raise cue',
    '架构示意 · 识别到低沉语速、长停顿与微微皱眉信号': 'Conceptual · Detected slower cadence, pauses, and furrowed-brow cues',
    '开放开源权重': 'Open-Source Weights',
    '社区生态持续演进': 'Growing Open Ecosystem',
    '代码与代理编辑跃升': 'Agentic & Code Editing Leap',
    '面向扩散语言模型（dLLM）的专用开源推理引擎': 'Dedicated open-source inference engine for diffusion language models (dLLMs)',
    '提供并行解码调度、KV 缓存复用与高性能算子优化，与 LLaDA 开源权重协同加速扩散模型部署。': 'Provides parallel decoding scheduling, KV-cache reuse, and optimized kernels alongside open LLaDA weights.',
    '并行思维链与长上下文建模': 'Parallel CoT & Long-Context Modeling',
    '支持多路径并行思考、长上下文全局照应与多轮双向修正': 'Supports multi-path parallel thinking, long-context global coherence, and multi-round bidirectional refinement',
    '并行架构': 'Parallel Architecture',
    '自研扩散语言模型核心架构': 'Proprietary diffusion language model architecture',
    '双向注意力': 'Bidirectional Attention',
    '全双工架构': 'Full-Duplex',
    '视听联合': 'Joint Audiovisual',
    '意图决策': 'Intent Decisioning',
    '自然打断': 'Natural Barge-In',
    '版本对比': 'Demo Layout Variants',
    'Z 轴层叠版': 'Z-Axis Recessed Stack',
    '整体向上版': 'Continuous Upward Flow',
    'CAREERS · 开放岗位': 'CAREERS · Open Roles',
    '加入我们，在这里': 'Join Us Here to ',
    '定义下一代模型范式': 'Define the Next Model Paradigm',
    '寻找对基础模型范式保持好奇的研究者与工程师，一起推进扩散语言模型与全双工世界模型的边界': 'We are looking for curious researchers and engineers ready to push the frontiers of diffusion LLMs and full-duplex world models.',
    '前沿研究自由度': 'Frontier Research Freedom',
    '直接参与 LLaDA、Westlake 与 Duo 底层范式创新，鼓励长期探索、国际顶会发表与社区开源贡献': 'Work directly on foundational breakthroughs behind LLaDA, Westlake, and Duo—with support for long-horizon research, top-venue publications, and open source.',
    '算力与自研引擎支撑': 'Compute & Custom Inference Stack',
    '依托大规模算力集群与 dInfer 专用推理引擎，让算法构想迅速闭环为可验证的大模型与交互原型': 'Backed by large-scale GPU clusters and our dInfer engine, turning algorithmic ideas rapidly into trained models and interactive prototypes.',
    '扁平纯粹的科研文化': 'Flat, Research-First Culture',
    '脱胎于西湖大学深度学习实验室，团队扁平透明，以真实问题本身与研究成果密度为核心衡量标准': 'Rooted in Westlake University’s Deep Learning Lab—flat, transparent, and driven by real scientific problems and research density.',
    '搜索职位': 'Search Roles',
    '输入职位关键字': 'Search by role or keyword…',
    '职位类别': 'Department',
    '算法研发': 'Research & Algorithms',
    '工程研发': 'Systems Engineering',
    '产品设计': 'Product & Design',
    '职能运营': 'Operations',
    '研发部': 'R&D',
    '产品部': 'Product',
    '热招': 'Hiring',
    '急招': 'Urgent',
    '扩散语言模型算法研究员': 'Diffusion LLM Research Scientist',
    '负责大规模掩码扩散语言模型预训练、并行思维链（Parallel CoT）与 Token Editing 后训练算法研发，探索下一代非自回归语言建模边界…': 'Lead pretraining, Parallel CoT, and Token Editing post-training research for large-scale masked diffusion LLMs, pushing non-autoregressive language modeling…',
    '双向世界模型研究员（多模态视听）': 'Reciprocal World Model Researcher (Audiovisual)',
    '参与全双工实时视听交互世界模型架构设计与训练优化，提升意图理解、自然打断与多模态同步生成体验…': 'Architect and train full-duplex real-time audiovisual world models, advancing intent modeling, natural barge-in, and synchronized generation…',
    '大模型推理引擎工程师（dInfer / CUDA）': 'LLM Inference Engine Engineer (dInfer / CUDA)',
    '负责扩散语言模型专用推理引擎 dInfer 的并行解码调度、高性能 CUDA/Triton 算子与分布式推理框架优化…': 'Build parallel decoding schedulers, high-performance CUDA/Triton kernels, and distributed serving infrastructure for the dInfer engine…',
    'AI 产品设计师（Web 与交互体验）': 'AI Product Designer (Web & Interaction)',
    '负责官网、模型交互演示台及多模态产品核心体验设计，将前沿基础模型能力转化为克制直观的交互表达…': 'Design the website, interactive model playgrounds, and multimodal product surfaces—translating frontier AI into restrained, intuitive experiences…',
    '当前暂无匹配岗位，请尝试切换类别或调整关键词。': 'No matching open roles found. Try another category or keyword.',
    '未找到完全匹配的岗位？欢迎直接将简历、论文或代表作发送至': 'Don’t see an exact match? Send your resume, papers, or portfolio to',
    '，邮件标题注明关注方向': ', noting your area of interest in the subject line.',
    '复制投递邮箱': 'Copy Recruiting Email',
    '返回关于我们 · 加入我们': 'Back to About & Careers',
    '浏览其他开放岗位': 'Explore Other Open Roles',
    '岗位职责': 'Responsibilities',
    '任职要求': 'Qualifications',
    '立即申请': 'Apply Now',
    '手机号': 'Phone Number',
    '学校': 'University',
    '专业': 'Major',
    '邮箱': 'Email',
    '验证码': 'Verification Code',
    '获取验证码': 'Send Code',
    '上传简历': 'Upload Resume',
    '支持 pdf / doc / docx / ppt / pptx / jpg / jpeg / png / txt': 'Supports pdf, doc, docx, ppt, pptx, jpg, jpeg, png, txt',
    '选择文件': 'Choose File',
    '上传附件（选填）': 'Additional Attachments (Optional)',
    '作品集 / 论文等常见文档、图片、压缩包、音视频（所有附件总大小 ≤ 50MB）': 'Portfolio, papers, archives, or media files (total size ≤ 50MB)',
    '阅读并同意': 'I have read and agree to the',
    '《隐私政策》': 'Privacy Policy',
    '投递': 'Submit Application',
    '简历投递成功': 'Application Submitted',
    '我们已收到您对': 'We have received your application for',
    '的申请，招聘团队将在 3 个工作日内通过短信或邮件与您联系。': '. Our recruiting team will reach out via SMS or email within 3 business days.',
    '返回职位详情': 'Back to Role Details',
    '请输入姓名': 'Enter your full name',
    '请输入手机号': 'Phone number',
    '国家区号': 'Country code',
    '请输入学校名称': 'Enter your university',
    '请输入专业名称': 'Enter your major',
    '请输入验证码': 'Enter verification code',
    '西湖心辰仅将您的应聘资料用于招聘评估，严格保密': 'Westlake Xinchen uses your application materials strictly for recruiting evaluation and keeps them confidential.',
    '请先输入有效的 11 位手机号': 'Please enter a valid phone number first.',
    '请先点击「选择文件」上传您的个人简历': 'Please click "Choose File" to upload your resume first.',
    '投递成功！期待与您在西湖心辰同行': 'Application submitted! We look forward to connecting with you.',

    /* ---------- career-detail.html JD bullets ---------- */
    '1. 负责大规模扩散语言模型（LLaDA / Westlake 系列）的预训练、架构演进与扩展规律研究': '1. Lead pretraining, architectural innovation, and scaling-law research for large-scale diffusion LLMs (LLaDA / Westlake).',
    '2. 探索并行思维链（Parallel CoT）、词元原地编辑（Token Editing）与强化学习后训练对齐方法': '2. Advance Parallel CoT, in-place Token Editing, and reinforcement learning post-training alignment methods.',
    '3. 与推理引擎团队协同优化扩散解码速度与长上下文生成质量，并在核心评测基准上持续验证': '3. Partner with the inference team to co-optimize diffusion decoding speed and long-context quality across core benchmarks.',
    '4. 跟踪前沿非自回归语言建模与世界模型进展，产出高质量学术论文或开源技术成果': '4. Track frontier non-autoregressive modeling and world-model research, shipping top-tier papers and open-source releases.',
    '1. 计算机科学、人工智能、数学等相关专业硕士及以上学历，有大模型预训练或后训练研究经验': '1. M.S. or Ph.D. in CS, AI, Mathematics, or related fields, with hands-on LLM pretraining or post-training experience.',
    '2. 扎实掌握深度学习与 Transformer / 扩散生成模型原理，熟练使用 PyTorch 进行大规模分布式训练': '2. Deep mastery of Transformers and diffusion models, fluent in PyTorch large-scale distributed training.',
    '3. 在 ACL、NeurIPS、ICLR、ICML 等顶会发表过论文，或有核心开源大模型项目贡献者优先': '3. Publications at ACL, NeurIPS, ICLR, or ICML, or core contributions to open-source foundation models preferred.',
    '4. 具备独立发现并解决前沿技术难题的自驱力与良好团队协作能力': '4. Strong self-direction to formulate and solve open research problems collaboratively.',
    '1. 负责全双工实时视听交互世界模型（Duo 系列）的底层架构设计与大规模多模态联合训练': '1. Design core architectures and large-scale multimodal joint training for full-duplex audiovisual world models (Duo).',
    '2. 研发低延迟交互意图决策模块（Intent Module），实现毫秒级自然打断与情绪感知响应': '2. Develop the low-latency Intent Module for millisecond-scale natural barge-in and affective responses.',
    '3. 攻关视频生成、声音韵律、口型与微表情同步一致生成算法，持续优化在场感与真实度': '3. Advance synchronized video, vocal prosody, lip motion, and micro-expression generation for lifelike presence.',
    '4. 推进学术论文发表与实时交互系统原型落地': '4. Drive top-venue publications alongside real-time interactive system prototypes.',
    '1. 人工智能、计算机视觉、语音或多模态方向硕士及以上学历，具备视频/音频生成模型研发经验': '1. M.S. or Ph.D. in AI, Computer Vision, Speech, or Multimodal ML with video/audio generation experience.',
    '2. 熟悉 Diffusion / Flow Matching、实时语音建模或世界模型相关前沿方法': '2. Proficient in Diffusion / Flow Matching, real-time speech modeling, or world models.',
    '3. 在 CVPR、ICCV、ECCV、NeurIPS、ICASSP 等顶会发表高水平论文者优先': '3. Strong publication record at CVPR, ICCV, ECCV, NeurIPS, or ICASSP preferred.',
    '4. 对打造下一代自然人机交互范式抱有强烈热情与工程落地意识': '4. Deep passion for crafting next-generation human-AI interaction with strong execution focus.',
    '1. 负责扩散语言模型专用推理引擎 dInfer 的并行解码调度器与高并发服务架构设计': '1. Architect parallel decoding schedulers and high-concurrency serving systems for the dInfer diffusion LLM engine.',
    '2. 编写与优化高性能 CUDA / Triton 算子、KV Cache 复用机制与多卡张量并行通信': '2. Implement and tune high-performance CUDA/Triton kernels, KV-cache reuse, and multi-GPU tensor parallelism.',
    '3. 协同算法团队探索低比特量化、投机/块级扩散解码等极限推理加速技术': '3. Collaborate with researchers on low-bit quantization, speculative/block diffusion decoding, and latency optimization.',
    '4. 持续完善开源推理生态、基准压测体系与开发者部署文档': '4. Grow the open-source inference ecosystem, benchmarking suite, and developer deployment documentation.',
    '1. 精通 C++ / Python 及 CUDA / Triton 编程，熟悉现代 GPU 体系结构与性能调优': '1. Expert in C++/Python and CUDA/Triton programming with deep knowledge of modern GPU architectures.',
    '2. 有 vLLM、SGLang、TensorRT-LLM 等主流推理框架源码级开发或优化经验者优先': '2. Source-level experience with vLLM, SGLang, TensorRT-LLM, or similar inference engines preferred.',
    '3. 熟悉分布式推理通信（NCCL）与高吞吐在线服务稳定性建设': '3. Experienced with distributed communication (NCCL) and reliable high-throughput production serving.',
    '4. 热爱系统底层性能优化，有良好开源社区协作习惯': '4. Passionate about low-level systems performance and open-source collaboration.',
    '1. 负责西湖心辰官网、扩散模型交互演示台、开发者控制台及多模态核心产品的视觉与交互设计': '1. Lead visual and interaction design for the website, diffusion model playgrounds, developer console, and multimodal products.',
    '2. 与算法及前端工程师紧密协作，将并行生成、实时全双工交互等前沿能力转化为克制直观的体验语言': '2. Partner closely with researchers and frontend engineers to turn parallel generation and full-duplex AI into intuitive interfaces.',
    '3. 维护并持续演进品牌设计系统、组件规范与动效语言，确保跨端一致的高品质交付': '3. Evolve our design system, component specifications, and motion language for cohesive cross-platform craft.',
    '4. 深入一线用户与开发者场景，通过原型验证持续迭代产品体验': '4. Ground iterations in real developer and user workflows through rapid interactive prototyping.',
    '1. 3 年以上复杂 Web 产品、开发者工具或 AI 交互产品设计经验，作品集审美出众': '1. 3+ years designing complex web apps, developer tools, or AI interfaces with an exceptional portfolio.',
    '2. 精通 Figma 设计系统搭建，对排印美学、信息架构与微交互动效具备极高敏锐度': '2. Expert in Figma design systems with a refined eye for typography, information architecture, and micro-interactions.',
    '3. 了解 HTML / CSS / WebGL / Canvas 实现原理，能够高效与前端工程团队共创高保真体验': '3. Fluent in HTML/CSS/WebGL/Canvas fundamentals to co-create high-fidelity experiences with engineering.',
    '4. 对前沿人工智能产品充满好奇，具备出色的问题拆解与跨团队沟通能力': '4. Deep curiosity for frontier AI products paired with clear systems thinking and cross-functional communication.',

    /* ---------- PRD v3.4 & Official Data Sync EN Completions ---------- */
    '与蚂蚁集团联合研发 · 开源扩散模型': 'Co-developed with Ant Group · Open-Source Diffusion',
    '西湖心辰自研 · 并行思维链': 'Built by Westlake Xinchen · Parallel CoT',
    '与蚂蚁技术研究院共同发布 · 全双工视听': 'Co-released with Ant Research · Full-Duplex AV',
    '查看全部模型 →': 'Explore All Models →',
    '让信息，': 'Where Intelligence ',
    '在心灵之海中涌现': 'Emerges in Parallel',
    '⚠ 宫约束': '⚠ Box Check',
    '行、列、宫全通过后显示': 'Shown once row, col & box pass',
    '架构交互示意 · 速度优先模式（4 轮并行去噪）': 'Interactive Architecture Demo · Speed Mode (4-Round Parallel Denoising)',
    '架构交互示意 · 质量优先模式（含 T2T 边界条件原地自纠错）': 'Interactive Architecture Demo · Quality Mode (In-Place T2T Self-Correction)',
    '从 8B 掩码扩散基座到稀疏混合专家、千亿参数扩展与 Token Editing 原地修正，完整研究论文均已收录于研究页。': 'From the 8B masked diffusion base to sparse MoE, 100B-scale scaling, and in-place Token Editing—all full technical papers are archived on our Research page.',
    '面向扩散语言模型（dLLM）的专用开源推理引擎，提供并行解码调度、KV 缓存复用与高性能算子优化，与 LLaDA 开源权重协同加速扩散模型部署。': 'Dedicated open-source inference engine for diffusion language models (dLLMs), offering parallel decoding schedules, KV-cache reuse, and high-performance kernels to accelerate LLaDA deployments.',
    '聚焦扩散语言模型、双向世界模型与高效并行推理的代表性工作，点击查看完整论文摘要、配图与引用信息': 'Flagship publications spanning diffusion language models, reciprocal world models, and high-efficiency parallel inference. Click any work for full abstract, figures, and citations.',
    '面向全双工实时视听交互的双向世界模型（Reciprocal World Model），统一实时感知、显隐意图决策与音视频同步联合生成，探索更接近人类直觉的实时智能交互范式。': 'A Reciprocal World Model for full-duplex real-time audiovisual interaction, unifying live perception, explicit/implicit intent modeling, and synchronized audiovisual generation.',
    '4 轮全局收敛 ✓': '4-Round Global Convergence ✓',
    '结合 Levenshtein 原地编辑与并行去噪，显著跃升扩散语言模型的多步代理规划与复杂代码编辑能力。': 'Combines Levenshtein in-place editing with parallel denoising to substantially advance agentic multi-step planning and complex code editing.',
    '引入 M2T 并行填充与 T2T 词元级原地编辑双模式，配以扩散轨迹强化学习对齐，兼顾高吞吐与高质量。': 'Introduces dual M2T parallel unmasking and T2T token-level in-place editing paired with diffusion-trajectory RL alignment for both throughput and quality.',
    '面向扩散语言模型打造的开源并行推理引擎，融合块级解码调度、前缀 KV 缓存复用与算子优化。': 'Open-source parallel inference engine built for diffusion LLMs, uniting block decoding schedules, prefix KV-cache reuse, and optimized kernels.',
    '点击方向卡片可快速筛选下方 30 篇完整论文档案': 'Click any research track below to filter the complete 30-paper publication archive',
    'ALBERT 论文第一作者，西湖大学深度学习实验室负责人。长期致力于预训练语言模型、扩散生成模型与双向世界模型的前沿探索。': 'First author of ALBERT and head of the Deep Learning Lab at Westlake University. Dedicated to frontier research in pretrained language models, diffusion generative models, and reciprocal world models.',
    'LLaDA 系列、dInfer 推理引擎与并行解码算法': 'LLaDA series, dInfer inference engine & parallel decoding',
    '基础架构与表示': 'Foundations & Architecture',
    'ALBERT、Grove MoE、Value Residual 与评测基准': 'ALBERT, Grove MoE, Value Residual & benchmarks',
    '世界模型与智能体': 'World Models & Agents',
    'WebVoyager、OpenWebVoyager 与多模态交互': 'WebVoyager, OpenWebVoyager & multimodal agents',
    '情感与心理交互': 'Affective & Psychological AI',
    'PsyDial、PsyCLIENT、SMILE 与共情对话建模': 'PsyDial, PsyCLIENT, SMILE & empathetic dialogue',
    'Duo 官方项目演示画面': 'Official Duo interactive project demonstration',
    '与从左到右逐字生成的自回归模型不同，扩散语言模型从全被遮蔽的定长序列出发，每一轮同时预测所有位置：高置信度词元优先锚定，其余位置结合完整双向前后文并行展开并在后续轮次原地修正。': 'Unlike left-to-right autoregressive models, a diffusion language model begins from a fully masked fixed-length sequence and predicts every position in parallel each round—anchoring high-confidence tokens first while refining remaining slots in place using full bidirectional context.',
    '正在寻找对基础模型范式保持好奇的研究者与工程师，一起推进扩散语言模型与全双工世界模型的边界。': 'We are looking for curious researchers and engineers ready to push the frontiers of diffusion language models and full-duplex world models.',
    '在这里，定义下一代模型范式。我们寻找对基础模型保持长期好奇的研究者与工程师，一起推进扩散语言模型与全双工世界模型的边界。': 'Define the next paradigm of intelligence here. We seek researchers and engineers driven by deep curiosity to advance diffusion language models and full-duplex world models.',
    '返回加入我们': 'Back to Careers',
    '← 返回职位列表': '← Back to Open Roles',
    '返回职位列表': 'Back to Open Roles',
    '返回研究列表': 'Back to Research',
    '返回新闻列表': 'Back to News',
    '立即投递': 'Apply Now',
    '姓名': 'Full Name',
    '的申请，招聘团队将在 3 个工作日内通过邮件或电话与您联系。': '. Our recruiting team will contact you via email or phone within 3 business days.',
    '请填写所有必填信息': 'Please complete all required fields.',
    '请输入有效的电子邮箱': 'Please enter a valid email address.',
    '请先阅读并勾选同意《隐私政策》': 'Please read and agree to the Privacy Policy first.',
    '跨层参数共享与词嵌入因式分解，开创高效自监督语言表示范式': 'Cross-layer parameter sharing and factorized embeddings for efficient self-supervised language representation',

    /* Clean non-dot copy additions */
    '西湖心辰 - 让信息，在心灵之海中涌现': 'Westlake Xinchen - Where Intelligence Emerges in Parallel',
    'Westlake 扩散语言模型 - 西湖心辰': 'Westlake Diffusion LLM - Westlake Xinchen',
    'LLaDA 系列 - 西湖心辰': 'LLaDA Series - Westlake Xinchen',
    'Duo 双向世界模型 - 西湖心辰': 'Duo Reciprocal World Model - Westlake Xinchen',
    '研究 - 西湖心辰': 'Research - Westlake Xinchen',
    '研究详情 - 西湖心辰': 'Research Detail - Westlake Xinchen',
    '新闻 - 西湖心辰': 'News - Westlake Xinchen',
    '新闻详情 - 西湖心辰': 'News Detail - Westlake Xinchen',
    '关于我们 - 西湖心辰': 'About - Westlake Xinchen',
    '加入我们 - 西湖心辰': 'Careers - Westlake Xinchen',
    '职位详情 - 西湖心辰': 'Role Details - Westlake Xinchen',
    '隐私政策 - 西湖心辰': 'Privacy Policy - Westlake Xinchen',

    '30.2455°N 120.1440°E 西湖': '30.2455°N 120.1440°E  West Lake',
    '从 8B 稠密模型到稀疏 MoE 与词元原地编辑，持续验证扩散语言模型的可扩展性与修正能力': 'From 8B dense models to sparse MoE and in-place token editing, advancing scalable diffusion language models',
    '从 8B 到千亿规模与原地编辑的开源扩散模型家族（含 dInfer 推理框架）': 'Open-source diffusion LLM family scaling from 8B to 100B with in-place editing and the dInfer engine',
    '从 8B 基座与稀疏 MoE 到千亿规模与词元原地编辑的开源扩散模型家族': 'Open-source diffusion LLM family from 8B base and sparse MoE to 100B scale and in-place token editing',
    '开源扩散模型家族': 'Open Diffusion LLM Family',
    '自研并行思维链': 'Proprietary Parallel CoT',
    '全双工视听交互': 'Full-Duplex Audiovisual',
    '128K 长上下文编辑': '128K Agentic Editing',
    '词元原地修正': 'In-Place Token Editing',
    '千亿稀疏架构': '100B Sparse MoE',
    '7B 稀疏专家架构': '7B Sparse MoE',
    '8B 从零预训练': '8B Pretrained from Scratch',
    '全遮蔽': 'Masked',
    '全双工交互': 'Full-Duplex',
    '边听边看边回应，支持随时打断': 'Listen, see, and respond with natural barge-in',
    '实时意图决策': 'Live Intent',
    '理解显性与隐性交互意图': 'Understands explicit and implicit user intent',
    '视听联合生成': 'Audiovisual Sync',
    '声音、口型与微表情同步一致': 'Coherent voice, lip-sync, and micro-expressions',
    '一次预测 8 个控制时刻': '8 control steps predicted at once',
    '动作 A 状态推演': 'Action A Rollout',
    '动作 B 桌面直推': 'Action B Direct Slide',
    '动作 C 低弧切入': 'Action C Low-Arc Cut',
    '动作 A 成功': 'Action A Success',
    '动作 B 偏移': 'Action B Drift',
    '动作 C 碰撞': 'Action C Collision',
    '西湖心辰创始人，ALBERT 第一作者': 'Founder of Westlake Xinchen, First Author of ALBERT',
    '4×4 数独：已知数字锁定，待填格每轮并行更新': '4×4 Sudoku: fixed clues locked while open cells update in parallel each step',
    '目标托盘': 'Target Tray',
    '第 2/6 轮 并行起草主体骨架': 'Step 2/6 Drafting core function in parallel',
    '第 4/6 轮 词元原地修正': 'Step 4/6 In-place token refinement',
    '第 6/6 轮 补全 3 行，修正 1 处，校验通过': 'Step 6/6 3 lines filled, 1 edit, tests passed',
    '第 2 轮：并行补全 dist() 骨架，待校验运算符': 'Step 2: Drafted dist() in parallel; verifying operator',
    '第 4 轮：原地修正 p[0] + ox → p[0] - ox': 'Step 4: In-place edit p[0] + ox → p[0] - ox',
    'pytest 运行中…': 'pytest running…',
    'pytest 已通过 2/4…': 'pytest 2/4 passed…',

    '并行思维链': 'Parallel CoT',
    '多路径同步推演': 'Multi-Path Reasoning',
    '打破单链串行，支持全局双向修正': 'Parallel reasoning branches with bidirectional calibration',
    '双向全局': 'Bidirectional',
    '上下文联合建模': 'Full-Context Modeling',
    '同时感知前后文，消除逻辑冲突': 'Attends past and future context jointly to resolve conflicts',
    '多轮修正': 'Iterative Repair',
    '原地迭代收敛': 'In-Place Convergence',
    '对存疑步骤重采样并局部重写': 'Resamples and rewrites uncertain tokens in place',
    '并行思维链核心机制': 'How Parallel Chain-of-Thought Works',
    '展示 Westlake 在典型任务中的多轮并行生成过程，点击下方场景查看三路同步推演': 'Explore multi-round parallel generation across representative tasks. Select a scenario to trigger 3-path parallel denoising.',
    '最终输出': 'Final Output',
    '空间换时间': 'Time-Space Tradeoff',
    '边界条件校验': 'Edge-Case Checks',
    '并行向量化': 'Vectorized Implementation',
    '起终点锚定': 'Endpoint Anchoring',
    '交通耗时约束': 'Transit Time Bounds',
    '体验密度均衡': 'Pacing Balance',
    '结构骨架': 'Schema Skeleton',
    '实体指代消解': 'Entity Coreference',
    '类型强校验': 'Strict Type Validation',
    '对数值、日期与枚举值执行原地重采样，保证字段格式完全合规。': 'Resamples numbers, dates, and enums in place for full format compliance.',
    '已收敛': 'Converged',

    '从 8B 从零预训练掩码扩散基座、稀疏 MoE 与 100B 千亿转换，到词元原地编辑与 Levenshtein 编辑，系统探索开源扩散语言模型的完整演进路径': 'From an 8B masked diffusion model trained from scratch, sparse MoE, and 100B-scale conversion to in-place token editing and Levenshtein editing—charting the evolution of open diffusion LLMs.',
    '原地自由编辑': 'Flexible Editing',
    '并行填充 → 原地替换 → 增删改自由编辑与 128K 上下文': 'Parallel unmasking → in-place replacement → insert/delete editing with 128K context',
    '从 LLaDA 2.1 的并行填充与原地修正，到 LLaDA 2.2 的增删改四原语编辑，模型可在速度优先与质量优先模式间灵活切换': 'From parallel unmasking and in-place repair in LLaDA 2.1 to four-op editing in LLaDA 2.2, switch flexibly between Speed and Quality modes.',
    '并行填充与原地修正': 'Parallel Unmasking & In-Place Repair',
    '速度优先（4 轮）': 'Speed Mode (4 steps)',
    '质量优先（6 轮）': 'Quality Mode (6 steps)',
    '面向扩散语言模型的专用开源推理框架，将模型执行、迭代管理、解码策略与 KV 缓存解耦优化，充分释放扩散并行解码的真实吞吐潜力': 'A purpose-built open-source inference framework for diffusion LLMs, decoupling model execution, iteration management, decoding policies, and KV caching.',

    '边听边看边回应': 'Listen, See & Respond',
    '无需等待说完，支持自然打断': 'Continuous interaction with natural barge-in',
    '理解显性与隐性意图': 'Explicit & Implicit Intent',
    '实时判断何时倾听、何时介入': 'Decides in real time when to listen and when to engage',
    '音画同步一致': 'Synchronized Audio & Video',
    '语音韵律、口型与微表情协同生成': 'Coherent voice prosody, lip-sync, and micro-expressions',
    '核心架构：双向世界模型': 'Core Architecture: Reciprocal World Model',
    '将智能体的内部认知与视听行为表达视为构成交互世界的同等核心要素，而非把推理剥离为外部控制模块，从而实现连续、低延迟的双向实时信息流': 'Treats agent cognition and audiovisual expression as equally fundamental parts of the interactive world, enabling continuous, low-latency bidirectional interaction.',
    '自回归意图持续决策': 'Autoregressive Intent Modeling',
    '意图与视听统一时间线': 'Unified Intent & Audiovisual Timeline',
    '基于自回归生成的意图轨迹与合成视听历史开展双路滚动蒸馏，显著缓解长时交互中的分布偏移': 'Applies dual rollout distillation over intent trajectories and synthesized audiovisual history to curb long-horizon drift.',
    '在模型回应过程中用户可随时插话或转换话题，意图模块实时感知并平滑切换回应': 'Users can interrupt or change topics mid-response while the intent module pivots smoothly in real time.',
    '实时交互流程': 'Real-Time Flow',
    '输入感知': 'Input Perception',
    '视听生成': 'AV Generation',
    '持续监听语音韵律与面部表情关键点': 'Continuously tracking vocal prosody and facial keypoints',
    '稳定倾听，保持温和视线接触与点头反馈': 'Steady listening with gentle eye contact and subtle nods',
    '同步生成语音流、自然口型与轻松微笑': 'Synchronized speech, natural lip-sync, and subtle smile',
    '检测到用户突然插话与抬手打断姿态': 'Detected live user barge-in and raised-hand cue',
    '实时感知打断，平滑衰减原语音并切换话题': 'Detected barge-in; smoothly fading prior speech to pivot topic',
    '即时衔接新语境回答，无机械截断与卡顿': 'Pivots seamlessly into the new context with zero abrupt cutoffs',
    '识别到低沉语速、长停顿与微微皱眉信号': 'Detected slower cadence, pauses, and subtle furrowed brow',
    '进入情绪共鸣，放缓语速并提升语气温润度': 'Affective resonance: slowing tempo with a warmer tone',
    '同步输出柔和声线与关切神态，保持真实在场感': 'Warm voice paired with attentive expression for genuine presence',

    'Westlake 并行推理': 'Westlake Parallel Studio',
    '第 1 轮': 'Step 1',
    '第 2 轮': 'Step 2',
    '第 3 轮': 'Step 3',
    '并行去噪中…': 'Denoising blocks in parallel…',
    '评估词元置信度…': 'Evaluating token confidence…',
    '校验双向一致性…': 'Verifying bidirectional context…',
    '✓ 全部块已校验收敛': '✓ All blocks converged',
    '4 轮全局收敛': '4-Round Converged',
    '并行词元画布': 'Parallel Token Canvas',
    '并行全位置预测与原地修正': 'All-position parallel prediction & in-place editing',
    'dInfer 开源推理引擎': 'dInfer Open-Source Engine',
    'dInfer 并行调度': 'dInfer Parallel Scheduler',
    '解码模式控制': 'Decoding Controls',
    '✓ 原地修正完成': '✓ In-place repair complete',
    '补充缺失分支判断…': 'Guarding cache miss branch…',
    '更新最近访问序…': 'Refreshing recency order…',
    '研究脉络 2020–2026': 'Research Timeline 2020–2026',
    '30 篇论文': '30 Papers',
    '全双工': 'Full-Duplex',
    '音视频流': 'Stream A/V',
    '音画同步': 'Joint A/V',
    '引用格式': 'Citation',
    '扩散解码档位': 'Decoding Profile',
    '参数量': 'PARAMS',
    '范式': 'PARADIGM',
    '激活参数': 'ACTIVE',
    '规模': 'SCALE',
    '解码': 'DECODE',
    '并行编辑': 'Parallel Edit',
    '智能体扩散语言模型': 'Agentic Diffusion LLM',
    '融合并行解码、原地修正与强化学习对齐，显著跃升代码与代理能力': 'Unites parallel decoding, in-place repair, and RL alignment for agentic coding',
    '扩展至 100B 规模，系统验证扩散语言模型的扩展规律': 'Scales to 100B parameters, systematically validating diffusion LLM scaling laws',

    /* Dec 2026 homepage compare + 2-card models + minimalist model banners */
    '不同于传统自回归模型逐词串行输出，扩散范式全局并行推演、多轮校准收敛，在速度与全局优化上实现跨越式提升。': 'Unlike sequential token-by-token autoregressive models, diffusion reasons in parallel across the full sequence and refines globally for dramatic gains in speed and optimization.',
    '核心模型，': 'Core Models, ',
    '聚焦自研并行扩散语言模型与全双工双向世界模型，贯通深度推理与实时视听交互': 'Focused on our proprietary parallel diffusion LLM and full-duplex reciprocal world model across deep reasoning and live audiovisual interaction.',
    '实时感知、意图决策与视听同步': 'Live perception, intent & AV synthesis',
    '实时理解显性与隐性交互意图': 'Understands explicit and implicit user intent in real time',
    '面向深度推理与高并发结构化生成的并行思维链扩散语言模型，支持全局双向建模与多轮原地修正。': 'A parallel chain-of-thought diffusion language model built for deep reasoning and high-concurrency structured generation with bidirectional context and in-place refinement.',
    '将意图理解、情感感知与视听生成融入同一时间线，实现边听、边看、边回应的全双工实时交互。': 'Unifies intent understanding, affective perception, and audiovisual generation on one timeline for real-time full-duplex interaction.',
    '立即体验': 'Try Now',
    '前往开源主页': 'Open Source',
    '前往开源与论文': 'Open Source & Paper',
    '同一轮次同步展开多条推理路径，打破自回归逐字串行瓶颈': 'Expands multiple reasoning paths together each step, breaking left-to-right sequential bottlenecks.',
    '同时感知完整前文与后文，在生成过程中提前消除逻辑冲突': 'Attends past and future context jointly to catch and resolve logical conflicts early.',
    '仅对存疑词元重采样与局部重写，兼顾复杂任务精度与吞吐': 'Resamples and rewrites only uncertain tokens in place to balance reasoning depth and speed.',
    '边听边看边回应，无需等待说完即可自然打断与无缝接话': 'Listen, see, and respond simultaneously with seamless natural barge-in.',
    '统一感知显性与隐性情绪信号，动态把握倾听与介入时机': 'Tracks explicit and subtle affective cues to decide when to listen or engage in real time.',
    '声音韵律、口型与面部微表情在同一时间线上协同生成': 'Co-generates voice prosody, lip-sync, and micro-expressions on a single unified timeline.',
    '多轮原地修正': 'In-Place Refinement',
    /* ---------- 补全交互控件、模型页与招聘页词条 ---------- */
    '搜索': 'Search',
    '未找到完全匹配的岗位？欢迎将简历、论文或代表作发送至': 'Don’t see an exact match? Send your resume, papers, or portfolio to',
    '复制联系邮箱': 'Copy Email',
    '体验交互演示': 'Try Interactive Demo',
    'Westlake 核心特性展示': 'Westlake core features showcase',
    '上一个特性': 'Previous feature',
    '下一个特性': 'Next feature',
    '切换核心特性': 'Switch core features',
    '多路径同步展开，告别逐字串行等待': 'Multi-path reasoning with zero serial waiting',
    '前文后文同时可见，提前消解逻辑冲突': 'Full past & future visibility, conflict-free',
    '存疑词元局部重写，兼顾精度与速度': 'Targeted token repair balancing quality & speed',
    '预约体验': 'Request Access',
    '预约体验 Duo 双向世界模型': 'Request Access to Duo',
    'Duo 双向世界模型目前面向合作伙伴与研究机构定向开放体验，欢迎发送邮件与我们取得联系。': 'Duo is currently available by invitation to research institutions and partners. Reach out by email to request access.',
    '复制邮箱': 'Copy Email',
    '发送邮件申请': 'Email to Request Access',
    '核心研究方向': 'Core Research Tracks',
    '覆盖扩散语言模型、基础架构、世界模型与情感交互': 'Diffusion language models, foundation architectures, world models & empathetic AI',
    '查看研究方向': 'Explore Tracks',
    '页面未找到': 'Page Not Found',
    '页面未找到 - 西湖心辰': 'Page Not Found - Westlake Xinchen',
    '您访问的地址可能已变更或不存在，可以返回首页或直接浏览核心模型与研究成果。': 'The page you requested may have moved or no longer exists. Return home or explore our core models and research.',
    '返回首页': 'Back to Home'
  };

  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function detectInitialLang() {
    // If user explicitly switched language on this exact page during a file:// session where replaceState is blocked, respect it
    try {
      const mOv = String(window.name || '').match(/(?:^|;)xc_override=(en|zh)\|([^;]*)(?:;|$)/);
      if (mOv && decodeURIComponent(mOv[2]) === window.location.pathname) return mOv[1];
    } catch (_) {}
    try {
      const q = new URLSearchParams(window.location.search).get('lang');
      if (q === 'en' || q === 'zh') return q;
    } catch (_) {}
    try {
      const m = String(window.name || '').match(/(?:^|;)xc_lang=(en|zh)(?:;|$)/);
      if (m) return m[1];
    } catch (_) {}
    try {
      const s = window.localStorage && localStorage.getItem('xc_lang');
      if (s === 'en' || s === 'zh') return s;
    } catch (_) {}
    return 'zh';
  }

  function persistLang(lang, isExplicit) {
    try {
      let clean = String(window.name || '')
        .replace(/(?:^|;)xc_lang=(?:en|zh)/g, '')
        .replace(/(?:^|;)xc_override=(?:en|zh)\|[^;]*/g, '')
        .replace(/^;|;$/g, '');
      const parts = clean ? [clean, `xc_lang=${lang}`] : [`xc_lang=${lang}`];
      if (isExplicit) {
        parts.push(`xc_override=${lang}|${encodeURIComponent(window.location.pathname)}`);
      }
      window.name = parts.join(';');
    } catch (_) {}
    try {
      if (window.localStorage) localStorage.setItem('xc_lang', lang);
    } catch (_) {}
    try {
      const url = new URL(window.location.href);
      if (lang === 'en') url.searchParams.set('lang', 'en');
      else url.searchParams.delete('lang');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  function translateCore(norm) {
    if (Object.prototype.hasOwnProperty.call(DICT, norm)) return DICT[norm];
    if (!/[\u4e00-\u9fff]/.test(norm)) return norm;

    let m;
    if ((m = norm.match(/^第\s*(\d+)\s*轮$/))) return `Step ${m[1]}`;
    if ((m = norm.match(/^第\s*(\d+)\s*\/\s*(\d+)\s*轮\s*[·\s]\s*(.+)$/))) return `Step ${m[1]}/${m[2]} ${translateCore(m[3])}`;
    if ((m = norm.match(/^Round\s*(\d+)\s*\/\s*(\d+)\s*·\s*(.+)$/))) return `Round ${m[1]}/${m[2]} ${translateCore(m[3])}`;
    if ((m = norm.match(/^(并行解码|原地修正)\s*(?:·\s*Round\s*)?(\d+)\s*\/\s*(\d+)$/))) return `${translateCore(m[1])} ${m[2]}/${m[3]}`;
    if ((m = norm.match(/^(\d+)\s*轮写定完成\s*·\s*([\d.]+s)\s*✓$/))) return `${m[1]} steps settled (${m[2]}) ✓`;
    if ((m = norm.match(/^(\d+)\s*轮\s*[·\s]\s*([\d.]+)\s*秒$/))) return `${m[1]} steps, ${m[2]}s`;
    if ((m = norm.match(/^(Fast|Balanced|Quality)\s*·\s*(\d+)\s*轮$/))) return `${m[1]} (${m[2]} steps)`;
    if ((m = norm.match(/^全部\s*[·\s]\s*(\d+)$/))) return `All ${m[1]}`;
    if ((m = norm.match(/^(\d+)\s*篇$/))) return m[1] === '1' ? '1 paper' : `${m[1]} papers`;
    if ((m = norm.match(/^(\d+)\s*\/\s*(\d+)\s*测试通过$/))) return `${m[1]} / ${m[2]} tests passed`;
    if ((m = norm.match(/^(\d+)\s*\/\s*(\d+)\s*已执行$/))) return `${m[1]} / ${m[2]} executed`;
    if ((m = norm.match(/^(\d+)\s*\/\s*(\d+)\s*通过$/))) return `${m[1]} / ${m[2]} passed`;
    if ((m = norm.match(/^(\d+)\s*\/\s*(\d+)\s*待填$/))) return `${m[1]} / ${m[2]} pending`;
    if ((m = norm.match(/^(识别|抓取|移动|放置)\s*·\s*当前$/))) return translateCore(m[1]);
    if ((m = norm.match(/^(识别中|抓取中|移动中|已放置)\s*[·\s]\s*t=(\d+)$/))) return `${translateCore(m[1])} t=${m[2]}`;
    if ((m = norm.match(/^申请职位[【：](.+?)】?$/))) return `Apply: ${translateCore(m[1])}`;
    if ((m = norm.match(/^(.+?)\s*\((J\d+)\)\s*[·-]\s*加入西湖心辰$/))) return `${translateCore(m[1])} (${m[2]}) - Careers at Westlake Xinchen`;
    if ((m = norm.match(/^(\d+)s\s*后重发$/))) return `Resend (${m[1]}s)`;
    if ((m = norm.match(/^✓\s*已选择简历：(.+)$/))) return `✓ Resume selected: ${m[1]}`;
    if ((m = norm.match(/^✓\s*已添加\s*(\d+)\s*个附件：(.+)$/))) return `✓ ${m[1]} attachment(s): ${m[2].replace(/、/g, ', ')}`;
    if ((m = norm.match(/^已复制联系邮箱：(.+)$/))) return `Copied email: ${m[1]}`;
    if ((m = norm.match(/^已复制：(.+)$/))) return `Copied: ${m[1]}`;
    if ((m = norm.match(/^(\d{4})年(\d{2})月$/))) {
      const mo = MONTHS_EN[parseInt(m[2], 10) - 1] || m[2];
      return `${mo} ${m[1]}`;
    }
    if ((m = norm.match(/^(\d{4}\.\d{2}\.\d{2})\s*·\s*约\s*(\d+)\s*分钟(?:阅读)?$/))) return `${m[1]} · ${m[2]} min read`;
    if ((m = norm.match(/^H\s*([\d.]+)\s*m\s*·\s*(\d+)\s*层\s*·\s*(.+)$/))) return `H ${m[1]} m · ${m[2]}-tier · ${m[3]}`;
    if ((m = norm.match(/^(\d+)\s*层$/))) return `${m[1]}-tier`;
    if ((m = norm.match(/^(\d+)×\s*压缩$/))) return `${m[1]}× smaller`;
    if ((m = norm.match(/^杭州市\s*\|\s*(.+?)\s*\|\s*(.+)$/))) return `Hangzhou  |  ${translateCore(m[1])}  |  ${translateCore(m[2])}`;

    return norm;
  }

  function xcT(str) {
    if (window.xcLang !== 'en' || str == null) return str;
    const raw = String(str);
    const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m || !m[2]) return raw;
    const lead = m[1], body = m[2], trail = m[3];
    const norm = body.replace(/\s+/g, ' ');
    const out = translateCore(norm);
    if (out === norm) return raw;
    const cleanLead = /^[.,;:!?)\]"”’]/.test(out) ? '' : lead;
    return cleanLead + out + trail;
  }

  window.xcLang = detectInitialLang();
  window.xcT = xcT;
  window.__kvT = xcT;
  document.documentElement.lang = window.xcLang === 'en' ? 'en' : 'zh-CN';

  /* ---------- DOM Translation State (Lossless ZH ↔ EN) ---------- */
  const origText = new WeakMap();
  const origAttr = new WeakMap();
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'data-toast'];
  let origTitle = null;
  let observer = null;
  let applying = false;

  function isSkippedNode(node) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return true;
    if (el.closest && el.closest('[data-no-i18n], [data-i18n-managed]')) return true;
    return false;
  }

  function applyTextNode(node, lang) {
    if (isSkippedNode(node)) return;
    const cur = node.nodeValue;
    if (!cur || !cur.trim()) return;
    if (!origText.has(node)) {
      if (lang === 'en' && !/[\u4e00-\u9fff]/.test(cur)) return;
      origText.set(node, cur);
    } else if (lang === 'en' && /[\u4e00-\u9fff]/.test(cur)) {
      // Dynamic JS script wrote fresh Chinese text while in EN mode -> update cached ZH source
      origText.set(node, cur);
    }
    const src = origText.get(node);
    const target = lang === 'en' ? xcT(src) : src;
    if (node.nodeValue !== target) node.nodeValue = target;
  }

  function applyElementAttrs(el, lang) {
    if (isSkippedNode(el)) return;
    let map = origAttr.get(el);
    for (let i = 0; i < ATTRS.length; i++) {
      const a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      if (!cur) continue;
      if (!map || !map.has(a)) {
        if (lang === 'en' && !/[\u4e00-\u9fff]/.test(cur)) continue;
        if (!map) { map = new Map(); origAttr.set(el, map); }
        map.set(a, cur);
      } else if (lang === 'en' && /[\u4e00-\u9fff]/.test(cur)) {
        map.set(a, cur);
      }
      const src = map.get(a);
      const target = lang === 'en' ? xcT(src) : src;
      if (cur !== target) el.setAttribute(a, target);
    }
  }

  function translateSubtree(root, lang) {
    if (!root) return;
    if (root.nodeType === 3) {
      applyTextNode(root, lang);
      return;
    }
    if (root.nodeType === 1) {
      if (isSkippedNode(root)) return;
      applyElementAttrs(root, lang);
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let n;
      while ((n = tw.nextNode())) {
        if (n.nodeType === 3) applyTextNode(n, lang);
        else if (n.nodeType === 1) applyElementAttrs(n, lang);
      }
    }
  }

  function syncLinkElement(a, lang) {
    if (!a.dataset.origHref) {
      const raw = a.getAttribute('href');
      if (!raw || /^(?:https?:|mailto:|tel:|javascript:|#)/i.test(raw)) return;
      if (!/\.html(?:[?#]|$)/i.test(raw)) return;
      a.dataset.origHref = raw;
    }
    const orig = a.dataset.origHref;
    if (lang === 'zh') {
      if (a.getAttribute('href') !== orig) a.setAttribute('href', orig);
    } else {
      const hashIdx = orig.indexOf('#');
      const beforeHash = hashIdx >= 0 ? orig.slice(0, hashIdx) : orig;
      const hash = hashIdx >= 0 ? orig.slice(hashIdx) : '';
      const qIdx = beforeHash.indexOf('?');
      const path = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
      const qs = new URLSearchParams(qIdx >= 0 ? beforeHash.slice(qIdx + 1) : '');
      qs.set('lang', 'en');
      const nextHref = `${path}?${qs.toString()}${hash}`;
      if (a.getAttribute('href') !== nextHref) a.setAttribute('href', nextHref);
    }
  }

  function syncInternalLinks(lang, root) {
    const scope = root || document;
    if (scope.nodeType === 1 && scope.tagName === 'A' && scope.hasAttribute('href')) {
      syncLinkElement(scope, lang);
    }
    if (!scope.querySelectorAll) return;
    const links = scope.querySelectorAll('a[href]');
    for (let i = 0; i < links.length; i++) {
      syncLinkElement(links[i], lang);
    }
  }

  function syncSwitcherUI(lang) {
    const lsw = document.getElementById('lsw');
    if (!lsw) return;
    const cur = lsw.querySelector('.lsw-cur');
    if (cur) cur.textContent = lang === 'en' ? 'EN' : '中文';
    const lbtn = lsw.querySelector('.lsw-btn');
    if (lbtn) lbtn.setAttribute('aria-label', lang === 'en' ? 'Switch language' : '切换语言');
    lsw.querySelectorAll('.lsw-menu button').forEach(b => {
      const isSel = b.dataset.lang === lang;
      b.classList.toggle('sel', isSel);
      b.setAttribute('aria-selected', isSel ? 'true' : 'false');
    });
  }

  function ensureObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(muts => {
      if (applying || window.xcLang !== 'en') return;
      applying = true;
      try {
        for (let i = 0; i < muts.length; i++) {
          const m = muts[i];
          if (m.type === 'characterData') {
            applyTextNode(m.target, 'en');
          } else if (m.type === 'childList') {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const nd = m.addedNodes[j];
              translateSubtree(nd, 'en');
              if (nd.nodeType === 1 && (nd.tagName === 'A' || (nd.querySelector && nd.querySelector('a[href]')))) {
                syncInternalLinks('en', nd);
              }
            }
          }
        }
      } finally {
        applying = false;
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function applyLang(lang, opts) {
    const silent = !!(opts && opts.silent);
    const next = lang === 'en' ? 'en' : 'zh';
    window.xcLang = next;
    document.documentElement.lang = next === 'en' ? 'en' : 'zh-CN';
    persistLang(next, !silent);

    if (origTitle === null) {
      const titleEl = document.querySelector('title');
      origTitle = (titleEl && titleEl.getAttribute('data-zh-title')) || document.title;
    } else if (next === 'en' && /[\u4e00-\u9fff]/.test(document.title)) {
      origTitle = document.title;
    }

    applying = true;
    try {
      document.title = next === 'en' ? xcT(origTitle) : origTitle;
      if (document.body) translateSubtree(document.body, next);
      syncInternalLinks(next);
      syncSwitcherUI(next);
    } finally {
      applying = false;
    }

    try {
      window.dispatchEvent(new CustomEvent('xc:langchange', { detail: { lang: next } }));
    } catch (_) {}

    if (next === 'en') ensureObserver();

    if (!silent && window.xcToast) {
      window.xcToast(next === 'en' ? 'Switched to English' : '已切换为简体中文视图');
    }
  }

  window.xcSetLang = function (lang, opts) {
    applyLang(lang, opts);
  };
  window.__setHomeLang = function (lang) {
    applyLang(lang, { silent: false });
  };
  window.xcRefreshLang = function () {
    applyLang(window.xcLang, { silent: true });
  };

  document.addEventListener('DOMContentLoaded', () => {
    // Run right after synchronous DOMContentLoaded listeners (header/footer mount)
    applyLang(window.xcLang, { silent: true });
    // Catch any inline script initial renders right after DOMContentLoaded
    setTimeout(() => applyLang(window.xcLang, { silent: true }), 0);
  });
})();
