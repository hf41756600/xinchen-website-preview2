/* ==========================================================================
   西湖心辰 · 官方在招职位数据（16 个真实开放岗位，供 career.html 与 career-detail.html 共用）
   - 规范：不标「急招 / 热招」，不展示薪资区间，工作地点统一为「杭州市」。
   - 后续接入官网管理后台 API 后，可将 window.XC_JOBS 替换为接口返回结果。
   ========================================================================== */
(function () {
  'use strict';

  window.XC_JOB_CATS = [
    { key: 'all',        zh: '全部',       en: 'All Roles' },
    { key: '算法研究',   zh: '算法研究',   en: 'Research & Algorithms' },
    { key: '工程研发',   zh: '工程研发',   en: 'Engineering & Infra' },
    { key: '产品',       zh: '产品',       en: 'Product' },
    { key: '内容与增长', zh: '内容与增长', en: 'Content & Growth' }
  ];

  window.XC_JOBS = [
    {
      id: 'ai-director',
      title: 'AI 导演（出海短剧）',
      category: '内容与增长',
      location: '杭州市',
      summary: '负责 AI 真人短剧从剧本拆解、创意提炼、分镜设计，到图像与视频生成、后期合成及成片交付的全流程制作。',
      duties: [
        '负责 AI 真人短剧从剧本拆解、创意提炼、分镜设计，到图像与视频生成、后期合成及成片交付的全流程制作。',
        '把控人物形象、场景风格、画面质感与叙事节奏，解决角色一致性、动作失真、镜头衔接等问题，保障成片质量。',
        '统筹项目排期，协同剪辑、修图、音效团队，明确交付标准，推动项目按期完成；持续优化 AI 制作流程，结合市场反馈迭代内容。'
      ],
      reqs: [
        '具备良好的审美与视听叙事能力，熟悉镜头调度、画面构图及不同题材的短剧节奏。',
        '熟练使用主流 AI 绘图工具及至少两种图生视频工具，掌握提示词设计、局部重绘、图生图等方法，了解剪辑与调色。',
        '具备较强的项目统筹、团队协作与问题解决能力，能适应快节奏制作。',
        '本科及以上，编导、影视、数字媒体、视觉设计等相关专业优先；有 1 年以上 AI 视频创作经验，或有短剧制作、独立成片经验者优先，优秀者可放宽学历要求。'
      ],
      note: '投递请附作品链接或成片，并注明本人负责环节。'
    },
    {
      id: 'senior-pm-interactive-narrative',
      title: '资深产品经理（AI 互动叙事）',
      category: '产品',
      location: '杭州市',
      summary: '定义 AI 互动叙事产品方向与核心体验，围绕角色、情境、冲突和关系推进设计有参与感的叙事交互，并与算法团队打磨生成体验。',
      duties: [
        '定义产品方向与核心体验。理解目标用户的情绪、幻想与娱乐需求，明确切入人群、题材和场景，通过原型、用户测试和小规模上线验证产品价值。',
        '设计有参与感的叙事交互。围绕角色、情境、冲突和关系推进，设计故事入口、用户行动与反馈机制，平衡自由度和引导，让用户的表达真正影响故事。',
        '与算法团队打磨生成体验。将角色一致性、情节连贯性、记忆和用户自主权等体验要求转化为测试案例与评估标准，持续解决出戏、重复、失忆、替用户做决定等问题。',
        '建设内容供给与创作机制。与内容团队验证有效的角色、开场和故事设定，明确预设内容与实时生成的分工，根据产品阶段推进内容制作、创作工具及 UGC 机制。',
        '对上线验证与迭代结果负责。结合真实游玩记录、用户反馈和实验数据，改善首次参与、持续游玩、留存及付费表现；与商业化、增长团队协作，兼顾体验、生成成本和获客承接。'
      ],
      reqs: [
        '有面向用户的产品或游戏策划经验，能够独立负责产品或核心体验从方案设计到上线验证的完整流程。欢迎 AI 娱乐、角色互动、游戏、互动阅读及内容社区等背景。',
        '对叙事娱乐有具体、可解释的判断。不只关注故事是否好看，还能说明用户为什么愿意参与、什么反馈带来满足，以及什么设计会让用户失去兴趣。',
        '有实际的 AI 动手能力，能使用现有模型、提示词和原型工具快速验证想法；理解生成的不确定性，能判断问题应通过内容、交互、提示词还是模型能力解决。',
        '能通过真实体验记录发现问题，提出可验证的改进方案。既有体验判断，也能用用户反馈和数据修正自己的判断。',
        '有清晰的优先级意识和跨团队推进能力，能在不确定性中收敛范围，用小规模实验验证关键假设，推动算法、研发、设计与内容团队形成可交付的方案。'
      ],
      bonus: [
        '做过 AI 角色扮演、互动叙事、文字冒险、跑团，或具有关系、剧情系统的游戏。',
        '有自己制作的可体验 Demo、互动故事、角色系统或创作工具。',
        '熟悉某一海外市场的语言、内容偏好和用户文化。',
        '有内容创作者生态、UGC 分发或 AI 生成体验评测经验。'
      ]
    },
    {
      id: 'pm-ai-interactive-video-game',
      title: 'AI 互动影游产品经理',
      category: '产品',
      location: '杭州市',
      summary: '负责 AI 互动影游的产品设计与迭代，明确目标用户、核心玩法和体验路径，结合预制内容与实时生成推动原型验证与上线。',
      duties: [
        '负责 AI 互动影游的产品设计与迭代，明确目标用户、核心玩法和体验路径，推动想法从原型、小规模测试走向上线验证。',
        '与编剧、内容和设计团队协作，设计角色、情境、剧情分支、选择反馈及关系成长机制，让用户的参与带来可感知的变化。',
        '与算法、研发团队共同定义 AI 在产品中的作用，合理结合预制内容与实时生成，解决剧情承接、角色一致性、交互等待和视听衔接等问题。',
        '建立从获客素材、首次体验到持续游玩和付费的用户链路，通过用户反馈、行为数据和实验识别问题，持续改善体验与经营表现。',
        '结合内容制作、生成成本与研发资源制定版本优先级，控制验证成本和交付范围，与商业化、增长团队共同推进产品目标。'
      ],
      reqs: [
        '有游戏、互动小说、互动影视、角色扮演或其他内容娱乐产品的设计经验，参与过完整的产品上线和迭代。',
        '理解叙事与玩法的关系，能够设计情绪节奏、互动节点和选择反馈，对“用户为什么愿意继续玩”有具体判断。',
        '有较好的内容审美和用户理解，能把体验想法转化为原型、规则、需求与验收标准。',
        '实际使用过大模型或 AI 图像、视频工具，理解生成内容的不确定性，能够与算法、研发讨论实现方式和效果边界。',
        '具备数据分析和实验意识，能综合判断留存、剧情推进、付费与成本，对结果负责，并根据证据调整方案。'
      ]
    },
    {
      id: 'algo-engineering-rd',
      title: '算法工程研发',
      category: '工程研发',
      location: '杭州市',
      summary: '将模型、推理脚本及算法原型封装为标准化服务，负责模型部署发布流程、推理吞吐与延迟优化及服务可观测性建设。',
      duties: [
        '将模型、推理脚本及算法原型封装为标准化服务，负责接口设计、服务开发、部署上线和版本维护。',
        '建设模型部署与发布流程，包括模型制品管理、容器化、环境隔离、自动化发布、灰度及回滚。',
        '优化推理服务的吞吐、并发、首响及尾延迟，提升 GPU/CPU 利用率，降低显存、内存占用和服务成本。',
        '建设压测与容量评估体系，根据不同模型、输入和流量建立性能基线，定位并解决瓶颈。',
        '完善日志、监控、Trace 和告警体系，建设限流、熔断、降级、重试、任务取消及故障恢复机制。',
        '沉淀通用服务组件和部署模板，与算法团队共同完成模型升级的效果、兼容性、性能和成本评估。'
      ],
      reqs: [
        '具备扎实的后端开发能力，熟练掌握 Python、Go、C++、Java 中至少一种语言，能够理解和改造算法推理代码。',
        '有后端或平台服务的生产环境研发经验，能够独立完成服务开发、部署上线及线上问题排查。',
        '熟悉 Linux、HTTP/RPC、WebSocket 等，理解并发、异步任务、流式传输及长连接服务的常见问题。',
        '熟悉 Docker 和 Kubernetes，理解依赖与环境管理、资源限制、健康检查、滚动发布及扩缩容。',
        '有压测、Profiling 和可观测性建设经验，能够通过数据定位吞吐、延迟及资源瓶颈，验证优化效果。',
        '了解模型推理流程及资源约束，理解预处理、Batch、模型执行、后处理等环节，能够与算法工程师讨论性能目标和上线方案。'
      ]
    },
    {
      id: 'algo-engineering-rd-senior',
      title: '资深算法工程研发工程师',
      category: '工程研发',
      location: '杭州市',
      summary: '主导核心大模型与多模态算法服务架构设计及推理加速落地，围绕高并发低延迟持续优化吞吐、显存与线上服务成本。',
      duties: [
        '主导核心大模型、多模态及生成式算法服务的架构设计与工程落地，解决高并发、低延迟场景下的系统稳定性与吞吐瓶颈。',
        '负责大模型推理加速与成本优化，围绕动态批处理、KV Cache 复用、量化、异步流水线与异构算力调度持续提升 GPU 利用率。',
        '建设统一模型服务化平台与自动化评测、灰度、压测及可观测性体系，保障模型快速迭代与线上稳定交付。',
        '深度协同算法与业务研发团队，参与模型选型、流式协议演进及长上下文、多模态实时交互的端到端性能调优。',
        '制定算法工程研发规范，沉淀可复用的推理与服务基础组件，带领或指导团队攻克复杂线上性能与稳定性难题。'
      ],
      reqs: [
        '本科及以上学历，计算机、人工智能等相关专业优先，具备 3 年及以上大型后端或算法工程化落地经验。',
        '精通 Python、C++、Go、Java 中至少两种语言，具备扎实的高并发、异步编程与分布式系统架构能力。',
        '熟悉主流推理引擎（如 vLLM、SGLang、TensorRT-LLM 等）及模型服务化链路，具备 GPU 推理性能优化与显存治理实战经验。',
        '熟练掌握 Docker、Kubernetes 与可观测性工具链，具备压测、Profiling 与复杂线上故障定位经验。',
        '具备优秀的跨团队沟通与系统抽象能力，能从效果、延迟与成本三维视角推进技术方案落地。'
      ],
      bonus: [
        '有大语言模型、扩散模型或实时音视频生成服务大规模线上部署与降本增效经验。',
        '熟悉 CUDA / Triton 算子优化或参与过开源推理框架研发。'
      ]
    },
    {
      id: 'multimodal-algo-engineer',
      title: '多模态算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责可控角色图像/视频生成、角色一致性与画质速度优化，搭建多模态数据飞轮并推进 SDXL/Flux/Wan 等前沿技术落地。',
      duties: [
        '负责可控角色图像/视频生成（单人、多姿态、多角色同框），持续优化角色一致性（身份/五官/服饰等）、画质、速度及稳定性，对业务效果负责。',
        '搭建并优化数据飞轮（数据挖掘/清洗、自动标注、标签体系、数据增强与去重），提升训练与评测效率。',
        '跟踪 AIGC 前沿技术（如 SDXL / Flux / Qwen Image / Wan 等），完成可行性验证与工程落地。',
        '协同产品/设计/工程团队，将需求转化为技术方案，撰写技术文档，确保方案可维护、可扩展。',
        '建立并维护生成效果评测体系（如 FID / CLIPScore、身份一致性、延迟与吞吐监控），支撑高效迭代。'
      ],
      reqs: [
        '本科及以上学历，计算机、人工智能、电子信息、数学等相关专业优先。',
        '扎实的深度学习基础，熟悉扩散模型、对比学习、多模态表征等核心理论。',
        '至少掌握一种主流生成模型（如 Stable Diffusion / SDXL、Flux），了解其原理与模块构成。',
        '具备图像生成或视觉语言模型微调经验，能独立完成训练数据构建。',
        '熟练使用 Python、PyTorch 及 Linux 环境，具备工程化实验流程的能力（脚本化、可复现、可观测）。',
        '对新技术有强烈好奇心与执行力，能在不确定环境中快速试错、复盘并推进落地。'
      ],
      bonus: [
        '深度实践过角色一致性生成、多主体合成与布局控制等关键技术，并具备解决冲突的能力。',
        '具备大规模多模态数据处理经验，熟悉数据质量管理与自动化评测体系构建（含身份一致性、图像质量等指标）。',
        '在生成领域有研究成果（论文/专利）、开源贡献或高质量个人项目（可提供 Demo / 代码）。',
        '具备视觉审美与 Prompt Engineering 能力，能将技术指标有效转化为产品效果。'
      ]
    },
    {
      id: 'pm-realtime-video-gen',
      title: 'AI 多模态产品经理｜实时视频生成方向',
      category: '产品',
      location: '杭州市',
      summary: '负责实时视频生成与全双工视听交互方向的产品规划与体验定义，协同多模态算法与工程团队推动前沿能力落地。',
      duties: [
        '负责实时视频与多模态交互方向的产品规划与体验定义，围绕全双工视听交互、角色在场感与实时画面生成明确核心场景与产品路径。',
        '深入理解音视频同步生成、口型与微表情驱动、低延迟流式响应等技术特性，将前沿模型能力转化为可感知、可扩展的用户体验。',
        '与多模态算法、音视频研发及设计团队紧密协作，定义交互协议、首帧与端到端延迟目标、画质与一致性验收标准，推动原型验证与迭代上线。',
        '建立面向实时视频生成体验的评测维度与用户反馈闭环，系统排查延迟卡顿、口型不同步、人物漂移与打断响应迟缓等核心痛点。',
        '跟踪全球实时视频生成与多模态互动产品演进，结合算力成本与商业化节奏制定阶段性路线图。'
      ],
      reqs: [
        '本科及以上学历，具备 2 年及以上 AI 产品、音视频互动、实时通信（RTC）或内容娱乐类产品经验。',
        '深度体验并理解主流视频生成、数字人/虚拟角色或实时多模态交互产品，对视听质感与实时交互节奏有敏锐判断。',
        '能够清晰拆解模型能力边界与工程约束，与算法和工程团队高效对齐评测样本、指标与迭代优先级。',
        '具备较强的原型验证意识与数据分析能力，能在快速演进的技术周期中聚焦高价值用户场景。'
      ],
      bonus: [
        '有实时音视频（WebRTC / 全双工语音视频）、视频生成模型应用或海外 AI 伴侣/互动娱乐产品经验。',
        '熟悉扩散模型、Flow Matching 或多模态大模型基本原理。'
      ]
    },
    {
      id: 'quant-researcher',
      title: '量化策略研究员',
      category: '算法研究',
      location: '杭州市',
      summary: '挖掘金融市场量价、基本面及另类数据中的有效 Alpha 信号，结合机器学习与前沿序列建模研发高夏普量化策略。',
      duties: [
        '深入挖掘金融市场量价、基本面及另类数据中的有效 Alpha 信号，独立完成因子构造、特征工程与统计显著性验证。',
        '结合机器学习、深度学习及前沿序列/大模型建模方法，研发高夏普、低回撤的量化预测与交易策略。',
        '搭建并持续完善严谨的回测、归因分析与风险控制框架，评估策略容量、换手率、交易成本及实盘滑点影响。',
        '跟踪学术界与业界量化研究前沿，持续迭代模型结构、组合优化算法与实盘策略表现。'
      ],
      reqs: [
        '数学、统计、物理、计算机、金融工程等相关专业硕士及以上学历（优秀本科亦可），具备扎实的概率统计与数理推导功底。',
        '熟练使用 Python / C++ 进行大规模数据处理与策略回测，熟悉 PyTorch 及主流机器学习与时间序列建模方法。',
        '有头部量化私募、自营或研究机构全职或实习策略研究经验，具备可验证的实盘或高质量研究业绩优先。',
        '对数据敏感、逻辑严谨，具备极强的自驱力与独立发现、验证研究假设的能力。'
      ]
    },
    {
      id: 'client-engineer-mobile',
      title: '客户端开发工程师（Android/iOS）',
      category: '工程研发',
      location: '杭州市',
      summary: '负责海内外 AI 消费级产品的 Android/iOS 核心功能与流式音视频交互开发，持续打磨客户端流畅度与稳定性。',
      duties: [
        '负责西湖心辰海内外 AI 消费级产品的移动端（Android / iOS）架构设计、核心功能开发与持续体验优化。',
        '承接流式对话、实时语音/视频交互、动效反馈与复杂互动叙事界面开发，持续打磨流畅度与低延迟体验。',
        '负责客户端性能与稳定性治理，包括启动速度、内存占用、弱网重连、音视频播放流畅性及崩溃率优化。',
        '与产品、设计及后端/算法团队高效协作，完善跨端基础能力、埋点监测、灰度发布与自动化测试实践。',
        '熟练运用 AI Coding 工具提升编码、重构、单元测试与线上问题排查效率。'
      ],
      reqs: [
        '本科及以上学历，计算机相关专业优先，具备 2 年及以上 Android（Kotlin / Java）或 iOS（Swift / Objective-C）独立开发经验，熟悉 React Native / Flutter 跨端开发优先。',
        '扎实的计算机基础，深入理解移动端 UI 渲染、多线程并发、网络通信（HTTP / SSE / WebSocket）及本地存储机制。',
        '具备丰富的性能调优与线上疑难问题定位经验，注重代码质量、交互细节与用户体验。',
        '具备良好的沟通协作能力与产品意识，能快速响应业务迭代并保障高标准交付。'
      ],
      bonus: [
        '有海外移动应用上架与合规（App Store / Google Play、内购订阅、多语言适配）经验。',
        '有 RTC 实时音视频、流式多媒体播放或 AI 对话/互动娱乐 App 开发经验。'
      ]
    },
    {
      id: 'java-backend-ai',
      title: 'Java 后端开发工程师（AI 方向）',
      category: '工程研发',
      location: '杭州市',
      summary: '负责海外 AI 产品后端服务设计、开发与线上维护，建设数据模型、缓存与搜索能力，并推动大模型相关能力工程化落地。',
      duties: [
        '负责海外 AI 产品后端服务的设计、开发、测试、发布及线上维护。',
        '负责核心业务的数据模型、接口、缓存和搜索能力建设，持续优化系统性能与稳定性。',
        '与产品、客户端和算法团队协作，推动大模型相关能力的工程化落地。',
        '独立排查服务异常、接口延迟、数据一致性及第三方服务故障等线上问题。',
        '使用 AI Coding 辅助需求拆解、编码、测试、重构和故障分析，完善研发规范与工程实践。'
      ],
      reqs: [
        '本科及以上学历，计算机相关专业优先，具备 2 年及以上 Java 后端开发经验。',
        '熟悉 Spring Boot、MyBatis 等常用框架，具备独立完成业务模块设计和交付的能力。',
        '熟悉 MySQL、Redis 及常见分布式系统问题，具备性能优化和线上故障排查能力。',
        '对大模型应用开发有基本理解，具备模型 API、Prompt、RAG、Embedding 或 Agent 相关实践经验。',
        '能够熟练使用 AI Coding 工具，并验证生成代码的正确性、性能、安全性和可维护性。'
      ],
      bonus: [
        '有 AI 对话、内容生成、社交或推荐搜索产品经验。',
        '有大模型接入、流式接口、模型路由或稳定性治理经验。',
        '熟悉 Docker、Kubernetes 或其他后端语言，能够参与多语言服务开发。',
        '有海外产品、订阅支付、隐私合规或内容安全相关经验。',
        '有使用 AI Coding 完成跨语言开发、测试生成、系统重构或线上问题排查的实际案例。'
      ]
    },
    {
      id: 'ai-content-ops-director',
      title: 'AI 内容运营总监',
      category: '内容与增长',
      location: '杭州市',
      summary: '负责 AI 消费级产品的内容与 UGC 生态，搭建角色、故事与创作者运营体系，对内容供给、消费、留存及商业化结果负责。',
      duties: [
        '负责 AI 消费级产品的内容与 UGC 生态，对内容供给、消费、留存及商业化结果负责。',
        '制定角色、故事和互动内容策略，搭建从选题、生产、分发到效果复盘的完整机制。',
        '建设创作者生态，负责创作者招募、成长、激励、分层和核心作者运营。',
        '结合 AI 能力设计低门槛创作工具与工作流，提升优质内容产量和爆款率。',
        '建立内容质量标准及审核机制，持续优化推荐、分发和用户反馈闭环。',
        '协同产品、算法、设计、数据和投放团队，验证内容方向并推动产品增长。',
        '搭建内容运营团队，对团队目标、人才培养和业务结果负责。'
      ],
      reqs: [
        '5 年以上内容或 UGC 平台运营经验，有内容业务负责人经历。',
        '深度理解 UGC 生态，具备创作者运营、内容供给和分发机制建设经验。',
        '对角色、故事、情绪和互动内容有较强判断力，能够识别和复制优质内容。',
        '有较大规模内容产品、社区、游戏或互动娱乐平台经验。',
        '具备较强的数据意识，能通过供给、消费、留存和付费数据持续调整策略。',
        '有海外内容产品经验，理解英语市场用户及创作者文化。',
        '具备较强的 Owner 意识，能够从 0 到 1 搭建内容生态并拿到结果。'
      ]
    },
    {
      id: 'ai-product-director',
      title: 'AI 产品总监',
      category: '产品',
      location: '杭州市',
      summary: '全面负责公司核心 AI 消费级产品的战略规划、矩阵布局与商业化落地，协同模型与内容团队打造差异化体验。',
      duties: [
        '全面负责公司核心 AI 消费级产品的战略规划、产品矩阵布局与商业化落地，对用户规模、留存、口碑及营收目标负责。',
        '深入洞察海内外用户情绪价值、互动娱乐与智能陪伴需求，结合公司自研基础模型与多模态能力定义差异化产品形态。',
        '统筹产品团队管理与梯队建设，建立从需求洞察、快速原型验证、A/B 实验到规模化增长的高效产品方法论。',
        '与算法研发、内容运营、视觉设计及海外增长团队深度协同，拉齐模型演进方向、内容生态供给与商业化变现节奏。',
        '持续跟踪全球 AI 原生应用趋势，识别下一阶段关键增长拐点与创新机会。'
      ],
      reqs: [
        '本科及以上学历，6 年及以上消费级互联网、互动娱乐、社交或 AI 原生应用产品经验，其中 2 年以上团队管理或核心业务负责人经历。',
        '有过从 0 到 1 打造并规模化验证的千万级用户或高营收海外/国内 C 端产品实战案例。',
        '对生成式 AI 能力边界与交互范式有深刻理解，能够将底层技术突破转化为清晰、可落地的产品壁垒。',
        '具备极强的用户同理心、商业敏感度与复杂跨部门推动力，数据驱动且结果导向。'
      ]
    },
    {
      id: 'ai-infra-engineer',
      title: 'AI Infra 工程师',
      category: '工程研发',
      location: '杭州市',
      summary: '负责大规模 GPU 集群训练基础设施搭建与分布式优化（3D 并行 / ZeRO / MoE EP），保障千亿级模型训练稳定性与高吞吐。',
      duties: [
        '训练基础设施搭建与运维：负责大规模 GPU 集群上的训练环境搭建与维护，包括训练框架（Megatron-LM / DeepSpeed / NeMo / FSDP）的部署、调优与二次开发，支撑千亿级参数模型的预训练与全参数后训练。',
        '分布式训练优化：设计并落地 3D 并行（数据/张量/流水线）、ZeRO、专家并行（MoE EP）等方案，解决大规模集群下的显存瓶颈、通信开销与计算效率问题，持续提升训练吞吐（MFU）。',
        '训练稳定性与容错：建设 checkpoint 自动保存/续跑、故障检测与自动恢复、loss spike 监控等机制，保障长周期训练任务的稳定性，最大化集群有效利用率。',
        '推理与部署基础设施（非必需，加分）：基于 vLLM / SGLang 等搭建高并发推理服务，负责量化、KV cache 优化、批处理调度等推理加速，在保证效果的前提下持续压低线上 serving 成本与延迟。',
        '数据处理基础设施：搭建大规模数据处理流水线（Spark / Ray 等），支撑 TB~PB 级训练数据的清洗、去重、配比与高效加载。',
        '工具链与可复现性：建设实验管理（如 wandb）、配置管理、环境镜像与一键复现流程，提升整个团队的研发效率。'
      ],
      reqs: [
        '分布式训练实战：熟练掌握 Megatron-LM / DeepSpeed / FSDP 等至少一种分布式训练框架，有大模型预训练或全参微调的实际落地经验，理解 3D 并行与显存优化原理。',
        '工程能力：优秀的 Python 编程能力，熟悉 Linux、容器化（Docker / K8s）、集群调度（Slurm 等）；具备良好的代码规范与排查复杂问题的能力。',
        '系统性能意识：熟悉 GPU 体系结构与训练/推理的性能瓶颈，会用 Nsight、PyTorch Profiler 等工具做性能分析与优化。',
        '协作与推动力：能与算法、数据团队紧密配合，主动定位并解决卡点，推动基础设施持续演进。'
      ]
    },
    {
      id: 'foundation-model-engineer',
      title: '基础模型工程师（面向基座模型）',
      category: '算法研究',
      location: '杭州市',
      summary: '参与下一代扩散语言模型、长上下文推理与多模态基座模型的预训练与后训练算法研发，探索架构创新与大规模 RL 对齐。',
      duties: [
        '参与公司下一代基础模型（扩散语言模型、长上下文推理模型及多模态基座模型）的预训练、中训练与后训练算法研发。',
        '探索前沿模型架构改进、并行思维链（Parallel CoT）、词元编辑机制（Token / Levenshtein Editing）与大规模强化学习（RL）对齐方法。',
        '构建并优化高质量预训练与后训练数据配比及合成数据管线，系统分析 Scaling Law 与模型能力涌现规律。',
        '搭建全面的自动化评测与诊断体系，定位基座模型在逻辑推理、代码生成、指令遵循与长程交互中的短板并持续迭代。',
        '与 AI Infra 及推理引擎团队紧密协作，推动算法创新在大规模算力集群上的高效训练与推理落地。'
      ],
      reqs: [
        '计算机、人工智能、数学等相关专业硕士及以上学历（能力突出者可放宽至本科），具备扎实的大模型训练实战经验。',
        '深入理解 Transformer、MoE、扩散生成模型（Diffusion / Flow Matching）及 RLHF / RL 后训练核心原理。',
        '熟练掌握 PyTorch 及大规模分布式训练框架（Megatron-LM / DeepSpeed / FSDP 等），具备独立设计实验与排查训练异常的能力。',
        '在 ACL、NeurIPS、ICLR、ICML 等顶会发表过论文，或具备开源大模型与基座训练核心贡献者优先。',
        '对探索超越传统自回归范式的下一代基础模型抱有强烈好奇心与科研定力。'
      ]
    },
    {
      id: 'overseas-ad-designer',
      title: '海外广告素材设计师',
      category: '内容与增长',
      location: '杭州市',
      summary: '负责出海产品在 Google / Meta / TikTok 等平台的图片与视频广告素材制作，深度结合 AIGC 工具与买量数据快速迭代爆款。',
      duties: [
        '负责公司出海产品在 Google / Meta / TikTok 等广告平台的图片与视频素材设计与制作，包括素材调研、平面设计、视频剪辑、动效制作等。',
        '结合产品卖点，基于对海外不同地区用户偏好和文化趋势，产出具有高点击率的视频创意脚本。',
        '熟练运用生成式 AI 图像及视频工具（生图 Midjourney / SD；生视频 Seedance / 可灵 / Runway 等；配音 ElevenLabs 等）融入日常管线，独立完成高品质海外广告素材产出，大幅提升素材出片效率。',
        '数据驱动与翻新迭代，结合买量数据反馈，复盘爆款逻辑，快速完成素材换 Hook、二创变体与翻新延寿。',
        '有海外信息流素材经验、懂得运用 AI 制定工作流程提升效能者优先考虑。'
      ],
      reqs: [
        '设计、视觉传达或相关专业本科及以上学历，2 年以上海外移动应用（App / 社交等）广告素材设计经验。',
        '精通 PR、AE、PS、Figma 等剪辑与后期软件，具备良好的动效包装与剪辑节奏感。',
        '熟练将主流 AIGC 图像视频工具作为主力生产力，能有效保证画面质感并解决角色一致性问题。',
        '欧美本土化网感好，对买量数据有基本认知，能适应高节奏的测试与素材供给。'
      ],
      note: '简历须附带近期视频作品集链接（含 AI 参与制作的实际案例）。'
    },
    {
      id: 'gamification-pm',
      title: '游戏化产品经理',
      category: '产品',
      location: '杭州市',
      summary: '负责 AI 互动产品中的游戏化机制与成长体系设计，围绕好感度、剧情解锁与任务激励持续提升长期留存与商业化表现。',
      duties: [
        '负责 AI 互动产品中的游戏化机制设计与数值/成长体系搭建，提升用户首次上手乐趣、长期留存与付费转化。',
        '设计角色好感度、关系进阶、剧情解锁、任务激励、收集图鉴与阶段性目标反馈等核心玩法循环，强化持续游玩动力。',
        '与互动叙事产品、内容运营及算法团队协作，将生成式 AI 的开放自由度与结构化游戏目标有机融合，提升长线沉浸体验。',
        '通过数据漏斗、留存曲线与 A/B 实验持续验证玩法改动效果，迭代核心循环节奏与商业化付费点设计。'
      ],
      reqs: [
        '本科及以上学历，3 年及以上游戏系统策划、互动娱乐产品或高留存泛娱乐 App 游戏化设计经验。',
        '深刻理解玩家心理、心流体验、激励曲线与长线留存机制，熟悉关系养成、剧情驱动或模拟互动类产品设计。',
        '具备优秀的数据分析、文档表达与原型落地能力，能够清晰平衡用户体验、内容消耗速度与商业化目标。',
        '热爱 AI 新形态产品，实际体验过主流 AI 角色互动或互动叙事产品，有海外市场经验优先。'
      ]
    },
    {
      id: 'llm-algorithm-engineer',
      title: '大模型算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责语言模型与扩散模型的架构探索、预训练及推理能力优化，提升模型基础效果。',
      duties: [
        '参与大语言模型与扩散语言模型的架构设计、预训练及长上下文扩展，持续提升基础理解与生成效果。',
        '针对代码、数学、逻辑推理与多轮对话等核心场景开展模型能力优化，定位短板并迭代训练方案。',
        '设计并执行模型结构、注意力机制、解码策略等方向的消融实验，沉淀可复用的训练方法论。',
        '与数据及工程团队协作，推进算法方案在大规模集群上的稳定训练与线上验证。'
      ],
      reqs: [
        '计算机、人工智能、数学等相关专业硕士及以上学历（能力突出者可放宽至本科），有大模型训练实践经验。',
        '扎实掌握 Transformer、MoE 或扩散模型原理，熟悉大模型预训练与微调流程。',
        '熟练使用 PyTorch 及常见分布式训练框架（Megatron-LM / DeepSpeed / FSDP 等），具备独立实验与排障能力。',
        '在主流顶会发表过论文，或有知名开源模型贡献经验者优先。'
      ]
    },
    {
      id: 'rl-algorithm-engineer',
      title: '强化学习算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责大模型后训练与强化学习算法研发，提升复杂推理、代码及交互场景表现。',
      duties: [
        '负责大语言模型与多模态模型的后训练及强化学习算法研发，包括 SFT、DPO、PPO、GRPO 等对齐方法。',
        '设计面向推理、代码、工具调用及多轮交互任务的奖励机制与评测体系，提升复杂任务成功率。',
        '优化大规模 RL 训练的稳定性与采样效率，解决奖励偏移、策略退化及长程探索等关键问题。',
        '与基础模型及产品团队配合，推动后训练策略在核心模型版本中的快速迭代与落地。'
      ],
      reqs: [
        '计算机、机器学习、自动化或数学相关专业硕士及以上学历（优秀者不限），具备 RLHF 或 LLM RL 实战经验。',
        '深入理解强化学习基础理论与主流大模型对齐算法，有实际调优大模型推理或对话体验的成功案例。',
        '编程基础扎实，熟练使用 PyTorch，熟悉分布式 RL 训练框架（如 verl、OpenRLHF 等）者优先。',
        '具备良好的实验分析习惯，对模型行为变化与数据反馈保持敏锐洞察。'
      ]
    },
    {
      id: 'speech-algorithm-engineer',
      title: '语音算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责语音理解、语音合成与实时语音交互算法研发，持续优化响应速度与自然度。',
      duties: [
        '负责语音识别、语音合成（TTS）及端到端实时语音交互模型研发，提升语音表现力与对话流畅度。',
        '优化韵律、情感、语气停顿及多语种表达效果，减少机械感，提升长对话下的声音一致性。',
        '推进流式语音处理、低延迟响应与自然打断机制，协同工程团队完成端到端交互链路优化。',
        '搭建语音主观与客观评测标准，结合真实用户反馈持续迭代音质、稳定度与鲁棒性。'
      ],
      reqs: [
        '计算机、信号处理、声学或人工智能相关专业本科及以上学历，2 年以上语音算法研发经验。',
        '熟悉主流 ASR / TTS、音频编解码（Audio Codec）或端到端语音大模型技术栈。',
        '熟练使用 PyTorch 与常用音频处理工具，具备完整的语音数据构建、训练与推理调优经验。',
        '有流式实时语音交互、情感语音合成或低延迟部署落地经验者优先。'
      ]
    },
    {
      id: 'video-gen-algorithm-engineer',
      title: '视频生成算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责视频及视听生成模型研发，提升画质表现、一致性与实时生成效率。',
      duties: [
        '负责视频生成与视听联合生成模型的架构设计、训练与效果优化，提升画面清晰度、运动自然度与人物一致性。',
        '探索扩散模型、流匹配（Flow Matching）与模型蒸馏等方法，持续降低生成延迟并提升长时生成稳定性。',
        '攻关人物口型、微表情、镜头控制及多模态条件对齐等核心问题，支撑互动视频与实时交互场景落地。',
        '与数据及推理团队协作，完善视频数据过滤、标注与训练加速流程。'
      ],
      reqs: [
        '计算机、视觉或人工智能相关专业硕士及以上学历（能力突出者可放宽至本科），有图像或视频生成模型研发经验。',
        '熟悉 DiT、Diffusion、Flow Matching、VAE 等主流生成模型原理，有大规模视频模型训练经验者优先。',
        '扎实的 PyTorch 与多卡分布式训练能力，具备独立复现前沿论文并完成工程化改进的能力。',
        '对视觉美感、动态细节和交互体验有较高要求，有实时生成或蒸馏加速经验者优先。'
      ]
    },
    {
      id: 'llm-inference-engineer',
      title: '大模型推理工程师',
      category: '工程研发',
      location: '杭州市',
      summary: '负责大模型与多模态模型的推理框架研发、算子优化与部署加速，降低延迟和成本。',
      duties: [
        '负责大语言模型、扩散模型及多模态模型的推理引擎研发与架构优化，持续提升吞吐并压低首字与端到端延迟。',
        '针对核心算子与解码路径开展 CUDA / Triton 级性能调优，推进 KV Cache 优化、连续批处理、并行调度与投机/并行解码落地。',
        '落地 FP8 / INT8 / INT4 等低比特量化、多卡并行推理与显存管理方案，兼顾推理速度与模型效果。',
        '与算法及基础设施团队配合，保障高并发线上推理服务的稳定性、弹性扩缩容与硬件利用率。'
      ],
      reqs: [
        '计算机相关专业本科及以上学历，2 年以上高性能计算、GPU 算子开发或大模型推理引擎研发经验。',
        '精通 C++ 与 Python，熟悉 CUDA / Triton 编程及 GPU 体系结构，能够熟练使用 Nsight 等工具定位性能瓶颈。',
        '熟悉 vLLM、SGLang、TensorRT-LLM 等至少一种主流推理框架源码与核心调度机制。',
        '有多模态实时生成推理加速、低比特量化或自定义推理框架研发经验者优先。'
      ]
    },
    {
      id: 'data-algorithm-engineer',
      title: '数据算法工程师',
      category: '算法研究',
      location: '杭州市',
      summary: '负责预训练与后训练数据体系建设，推进数据清洗、配比优化与高质量数据构建。',
      duties: [
        '负责大语言模型与多模态模型预训练、中训练及后训练数据体系建设，持续提升数据质量与多样性。',
        '设计并迭代大规模数据清洗、去重、质量打分与配比实验方案，量化分析不同数据源对模型能力的影响。',
        '构建面向代码、逻辑推理、多轮对话及视听交互场景的高质量数据筛选与合成数据流水线。',
        '与模型算法及 Infra 团队紧密配合，形成「评测诊断 → 数据补齐 → 模型提升」的闭环迭代机制。'
      ],
      reqs: [
        '计算机、数据科学或人工智能相关专业本科及以上学历，具备大模型训练数据或大规模数据挖掘经验。',
        '熟悉文本或多模态数据清洗、去重、分类过滤与质量评估方法，有千万至亿级样本处理经验。',
        '熟练使用 Python 及 Spark / Ray 等分布式数据处理框架，具备良好的工程实现与数据分析能力。',
        '参与过主流大模型预训练语料配比、推理合成数据或数据质量模型研发者优先。'
      ]
    }
  ];

  /* 22 个在招岗位完整英文翻译（自动合并至 XC_JOBS，供 ?lang=en 列表与详情页使用） */
  const EN_BY_ID = {
    'ai-director': {
      title_en: 'AI Director (Global Short-Form Drama)',
      location_en: 'Hangzhou',
      summary_en: 'Own end-to-end production of AI live-action short dramas—from script breakdown, creative direction, and storyboarding to image/video generation, post-compositing, and final delivery.',
      duties_en: [
        'Lead end-to-end production of AI live-action short dramas covering script breakdown, creative ideation, storyboarding, image & video generation, compositing, and final mastering.',
        'Direct character identity, scene aesthetics, visual fidelity, and pacing; solve character consistency, motion artifacts, and shot continuity to maintain cinematic quality.',
        'Coordinate production schedules across editing, retouching, and sound teams with clear delivery standards; continuously refine AI production pipelines based on market performance.'
      ],
      reqs_en: [
        'Strong visual taste and audiovisual storytelling instincts, well-versed in camera blocking, composition, and pacing across short-drama genres.',
        'Proficient with mainstream AI image generation tools and at least two image-to-video pipelines, including prompt engineering, inpainting, img2img, editing, and color grading.',
        'Strong production coordination, cross-functional collaboration, and problem-solving skills in fast-paced schedules.',
        'Bachelor’s degree or above in Film, Directing, Digital Media, or Visual Design preferred; 1+ year of AI video creation or independent short-drama production experience preferred (flexible for standout portfolios).'
      ],
      note_en: 'Please include links to your portfolio or finished reels and specify the parts you owned.'
    },
    'senior-pm-interactive-narrative': {
      title_en: 'Senior Product Manager (AI Interactive Narrative)',
      location_en: 'Hangzhou',
      summary_en: 'Define product strategy and core interactive storytelling experiences around characters, tension, and relationships, partnering with algorithm teams to refine live generative quality.',
      duties_en: [
        'Define product vision and core user experience by understanding emotional, imaginative, and entertainment needs; validate value through rapid prototypes, user testing, and controlled launches.',
        'Design participatory narrative loops centered on characters, scenarios, conflict, and evolving relationships so user expression meaningfully shapes the story.',
        'Partner with algorithm teams to turn character consistency, plot coherence, memory, and user agency into concrete test cases and evaluation criteria.',
        'Build scalable content supply and creation workflows with content teams, balancing authored beats against real-time generation and evolving UGC tooling.',
        'Own launch validation and iterative growth metrics—activation, engagement, retention, and monetization—balancing experience quality, inference cost, and acquisition.'
      ],
      reqs_en: [
        'Consumer product or game design background with end-to-end ownership from concept to live validation; AI entertainment, character roleplay, games, or interactive fiction experience welcome.',
        'Sharp, articulate product judgment on narrative entertainment—able to explain why players engage, what feedback loops feel rewarding, and where immersion breaks.',
        'Hands-on fluency with LLMs, prompting, and prototyping tools; understands generative uncertainty and knows when to solve issues via content, UX, prompts, or model training.',
        'Combines qualitative session reviews with quantitative data and experimentation to iterate rapidly.',
        'Strong prioritization and cross-functional leadership to converge scope and drive alignment across algorithms, engineering, design, and content teams.'
      ],
      bonus_en: [
        'Shipped AI roleplay, interactive narrative, text adventure, tabletop RPG, or relationship-driven story games.',
        'Built personal playable demos, interactive stories, character systems, or creator tools.',
        'Deep familiarity with an overseas market’s language, content tastes, and user culture.',
        'Experience with creator ecosystems, UGC distribution, or generative quality evaluation.'
      ]
    },
    'pm-ai-interactive-video-game': {
      title_en: 'Product Manager (AI Interactive Film & Game)',
      location_en: 'Hangzhou',
      summary_en: 'Lead product design and iteration for AI interactive cinema/games, combining authored content with real-time generation from early prototypes to launch.',
      duties_en: [
        'Own product design and iteration for AI interactive cinema/game titles, defining target audiences, core loops, and progression paths from prototype to live launch.',
        'Collaborate with writers, content creators, and designers on character arcs, branching scenarios, choice feedback, and relationship systems.',
        'Partner with algorithm and engineering teams to blend pre-authored assets with real-time generation, resolving continuity, character consistency, latency, and audiovisual transitions.',
        'Optimize the full funnel from acquisition creatives and onboarding to retention and monetization through behavioral analytics and experiments.',
        'Manage roadmap priorities across content budgets, generation costs, and engineering capacity alongside growth and monetization teams.'
      ],
      reqs_en: [
        'Experience designing games, interactive fiction, interactive cinema, roleplay, or entertainment products through complete release and iteration cycles.',
        'Strong grasp of narrative-gameplay interplay, emotional pacing, interactive beats, and meaningful choice feedback.',
        'High aesthetic sensibility and user empathy, translating experience concepts into clear prototypes, specs, and acceptance criteria.',
        'Practical familiarity with LLMs and AI image/video tools, understanding capability boundaries and collaborating smoothly with technical teams.',
        'Data-informed and experiment-driven, balancing retention, story progression, revenue, and compute efficiency.'
      ]
    },
    'algo-engineering-rd': {
      title_en: 'Algorithm Engineering & Serving Developer',
      location_en: 'Hangzhou',
      summary_en: 'Productionize models and inference prototypes into standardized services, owning deployment pipelines, throughput/latency optimization, and service observability.',
      duties_en: [
        'Package models, inference scripts, and algorithm prototypes into standardized production APIs, owning service design, implementation, rollout, and maintenance.',
        'Build model deployment pipelines covering artifact management, containerization, environment isolation, automated releases, canary rollouts, and rollbacks.',
        'Optimize serving throughput, concurrency, TTFT, and tail latency while improving GPU/CPU utilization and reducing memory footprint and cost.',
        'Establish load-testing and capacity planning benchmarks across models and traffic patterns to identify and resolve system bottlenecks.',
        'Strengthen logging, metrics, distributed tracing, alerting, rate limiting, circuit breaking, fallback, retry, cancellation, and recovery mechanisms.',
        'Develop reusable serving templates and collaborate with researchers on quality, compatibility, performance, and cost evaluations for model upgrades.'
      ],
      reqs_en: [
        'Solid backend engineering fundamentals with proficiency in at least one of Python, Go, C++, or Java, and ability to read and refactor inference code.',
        'Hands-on production experience building, deploying, and troubleshooting backend or platform services.',
        'Familiarity with Linux, HTTP/RPC, WebSocket, concurrency, async task queues, streaming responses, and long-lived connections.',
        'Experience with Docker and Kubernetes, including dependency management, resource quotas, health checks, rolling updates, and autoscaling.',
        'Experience with benchmarking, profiling, and observability to diagnose latency, throughput, and resource bottlenecks.',
        'Working understanding of model inference stages (preprocessing, batching, forward pass, postprocessing) to align performance targets with algorithm engineers.'
      ]
    },
    'algo-engineering-rd-senior': {
      title_en: 'Senior Algorithm Engineering & Inference Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Architect large-scale LLM and multimodal serving systems, driving inference acceleration, GPU efficiency, and high-concurrency low-latency reliability.',
      duties_en: [
        'Lead architecture design and engineering execution for core LLM, multimodal, and generative model services under high concurrency and strict latency SLAs.',
        'Drive inference acceleration and cost optimization via dynamic batching, KV-cache reuse, quantization, async pipelines, and heterogeneous compute scheduling.',
        'Build unified model-serving platforms with automated evaluation, canary deployment, load testing, and deep observability for rapid model iteration.',
        'Partner closely with research and product engineering teams on model selection, streaming protocols, long-context optimization, and real-time multimodal interaction.',
        'Establish engineering standards, reusable inference components, and mentor teammates on complex production performance and reliability challenges.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS, AI, or related fields; 3+ years of large-scale backend or ML productionization experience.',
        'Proficiency in at least two of Python, C++, Go, or Java, with deep expertise in high-concurrency, async, and distributed systems.',
        'Hands-on experience with mainstream inference engines (vLLM, SGLang, TensorRT-LLM, etc.), GPU performance tuning, and VRAM optimization.',
        'Strong command of Docker, Kubernetes, profiling, load testing, and root-cause analysis for complex production incidents.',
        'Strong system abstraction and cross-functional communication skills, balancing quality, latency, and serving cost.'
      ],
      bonus_en: [
        'Large-scale production deployment and cost optimization of LLMs, diffusion models, or real-time audiovisual generation services.',
        'Experience with CUDA/Triton kernel optimization or contributions to open-source inference engines.'
      ]
    },
    'multimodal-algo-engineer': {
      title_en: 'Multimodal Algorithm Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Develop controllable character image/video generation with strong identity consistency, build multimodal data flywheels, and productionize SDXL/Flux/Wan pipelines.',
      duties_en: [
        'Own controllable character image and video generation (single-subject, multi-pose, multi-character), optimizing identity consistency, fidelity, speed, and stability.',
        'Build and iterate multimodal data flywheels (mining, cleaning, auto-captioning, taxonomy labeling, augmentation, and deduplication).',
        'Track cutting-edge AIGC architectures (SDXL, Flux, Qwen Image, Wan, etc.) and drive feasibility validation into production.',
        'Collaborate with product, design, and engineering teams to convert requirements into clean, maintainable technical solutions.',
        'Build automated evaluation suites (FID, CLIPScore, identity consistency, latency, and throughput) to guide rapid iteration.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS, AI, Electronic Engineering, Mathematics, or related disciplines.',
        'Strong deep learning foundation across diffusion models, contrastive learning, and multimodal representations.',
        'Hands-on expertise with at least one mainstream generative model family (Stable Diffusion / SDXL, Flux) and its core components.',
        'Experience fine-tuning image generation or vision-language models and curating training datasets independently.',
        'Proficient in Python, PyTorch, and Linux with disciplined, reproducible, and observable experimentation practices.',
        'High intellectual curiosity and execution speed, comfortable iterating rapidly in fast-moving problem spaces.'
      ],
      bonus_en: [
        'Deep hands-on experience in identity-consistent generation, multi-subject composition, or layout control.',
        'Large-scale multimodal data curation and automated quality/consistency benchmarking experience.',
        'Published papers/patents, open-source contributions, or standout personal generative demos/code.',
        'Strong visual taste and prompt engineering instincts to translate metrics into user-facing quality.'
      ]
    },
    'pm-realtime-video-gen': {
      title_en: 'AI Multimodal Product Manager (Real-Time Video Generation)',
      location_en: 'Hangzhou',
      summary_en: 'Define product direction and real-time audiovisual experiences for full-duplex video generation, partnering closely with multimodal researchers and RTC engineers.',
      duties_en: [
        'Own product strategy and experience design for real-time video generation and full-duplex audiovisual interaction, defining key use cases around presence and responsiveness.',
        'Translate synced audio-video generation, lip-sync, micro-expressions, and low-latency streaming capabilities into intuitive, scalable user experiences.',
        'Partner with multimodal research, RTC engineering, and design teams to specify interaction protocols, first-frame/end-to-end latency targets, and visual quality benchmarks.',
        'Build evaluation dimensions and feedback loops targeting latency, jitter, audio-visual sync, identity drift, and barge-in responsiveness.',
        'Track global advances in real-time video generation and plan phased roadmaps aligned with compute cost and commercialization.'
      ],
      reqs_en: [
        'Bachelor’s degree or above with 2+ years in AI products, interactive audiovisual apps, real-time communications (RTC), or entertainment.',
        'Deep familiarity with leading video generation, virtual avatar, and real-time multimodal products, with sharp sensitivity to visual quality and conversational rhythm.',
        'Able to dissect model boundaries and engineering trade-offs, aligning research and engineering on evaluation benchmarks and iteration priorities.',
        'Strong prototyping mindset and analytical rigor to focus on high-value user scenarios in rapidly evolving technology cycles.'
      ],
      bonus_en: [
        'Experience with WebRTC / full-duplex voice & video, video generation apps, or global AI companion/interactive entertainment products.',
        'Working knowledge of diffusion models, Flow Matching, or multimodal foundation models.'
      ]
    },
    'quant-researcher': {
      title_en: 'Quantitative Strategy Researcher',
      location_en: 'Hangzhou',
      summary_en: 'Discover alpha signals across price-volume, fundamental, and alternative data, combining machine learning and modern sequence modeling to build high-Sharpe strategies.',
      duties_en: [
        'Research alpha signals from price-volume, fundamental, and alternative datasets, independently owning factor construction, feature engineering, and statistical validation.',
        'Develop high-Sharpe, low-drawdown predictive and trading strategies using machine learning, deep learning, and frontier sequence/foundation models.',
        'Build and refine rigorous backtesting, attribution, and risk-control frameworks accounting for capacity, turnover, transaction costs, and live slippage.',
        'Track academic and industry advances in quantitative finance to continuously improve model architecture, portfolio optimization, and live performance.'
      ],
      reqs_en: [
        'Master’s degree or above (exceptional Bachelor’s considered) in Mathematics, Statistics, Physics, CS, or Financial Engineering, with strong probability and mathematical foundations.',
        'Proficient in Python/C++ for large-scale data processing and backtesting, with hands-on PyTorch, ML, and time-series modeling experience.',
        'Full-time or internship research experience at leading quant funds, prop trading desks, or research labs with verifiable track record preferred.',
        'Data-sensitive, rigorous, and highly self-driven in forming and validating original research hypotheses.'
      ]
    },
    'client-engineer-mobile': {
      title_en: 'Mobile Client Engineer (Android / iOS)',
      location_en: 'Hangzhou',
      summary_en: 'Build core Android/iOS architecture and streaming audiovisual interactions for global consumer AI apps, polishing fluidity, responsiveness, and reliability.',
      duties_en: [
        'Design and build mobile client architecture and core features for Westlake Xinchen’s global and domestic AI consumer apps on Android and iOS.',
        'Implement streaming chat, real-time voice/video interaction, fluid motion feedback, and rich interactive narrative interfaces with low latency.',
        'Drive client performance and stability—optimizing startup time, memory usage, poor-network reconnection, media playback smoothness, and crash rates.',
        'Collaborate with product, design, backend, and algorithm teams on shared client foundations, telemetry, staged rollouts, and automated testing.',
        'Leverage AI coding tools effectively to accelerate development, refactoring, testing, and production debugging.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS or related fields; 2+ years of independent Android (Kotlin/Java) or iOS (Swift/Objective-C) experience (React Native/Flutter a plus).',
        'Strong fundamentals in mobile UI rendering, multithreading, networking (HTTP/SSE/WebSocket), and local persistence.',
        'Proven track record in performance tuning and diagnosing complex client-side issues, with keen attention to craft and polish.',
        'Strong collaboration skills and product mindset for fast-paced, high-standard delivery.'
      ],
      bonus_en: [
        'Experience shipping and complying with global App Store / Google Play launches, IAP subscriptions, and localization.',
        'Experience with WebRTC real-time audio/video, streaming media, or AI chat/interactive entertainment apps.'
      ]
    },
    'java-backend-ai': {
      title_en: 'Java Backend Engineer (AI Applications)',
      location_en: 'Hangzhou',
      summary_en: 'Design and operate backend services for global AI products, building resilient data, caching, and search systems while integrating LLM capabilities into production.',
      duties_en: [
        'Own design, development, testing, deployment, and operations of backend services for global consumer AI products.',
        'Build core domain data models, APIs, caching, and search infrastructure while continuously improving throughput and stability.',
        'Collaborate with product, mobile, and algorithm teams to bring LLM and multimodal features reliably into production.',
        'Independently diagnose and resolve production incidents including latency spikes, data consistency issues, and third-party service failures.',
        'Adopt AI coding workflows to accelerate requirement breakdown, implementation, testing, refactoring, and incident analysis.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS or related fields with 2+ years of Java backend development experience.',
        'Proficient in Spring Boot, MyBatis, and modern Java ecosystems, capable of owning end-to-end service modules.',
        'Solid experience with MySQL, Redis, distributed systems, performance optimization, and production troubleshooting.',
        'Foundational experience in LLM application development (model APIs, prompting, RAG, embeddings, or agent workflows).',
        'Skilled with AI coding tools and disciplined in verifying correctness, performance, security, and maintainability.'
      ],
      bonus_en: [
        'Experience in AI conversation, content generation, social, or recommendation/search products.',
        'Hands-on experience with LLM gateways, streaming APIs, model routing, or reliability engineering.',
        'Familiarity with Docker, Kubernetes, or polyglot backend services.',
        'Experience with overseas apps, subscription billing, privacy compliance, or content safety.',
        'Concrete examples of using AI coding tools for cross-language development, test generation, refactoring, or debugging.'
      ]
    },
    'ai-content-ops-director': {
      title_en: 'Director of AI Content Operations',
      location_en: 'Hangzhou',
      summary_en: 'Lead content strategy and UGC creator ecosystems for AI consumer products, driving character/story supply, engagement, retention, and monetization.',
      duties_en: [
        'Own the content and UGC ecosystem for AI consumer products with full accountability for supply, consumption, retention, and revenue outcomes.',
        'Define character, story, and interactive content strategies from editorial planning and creation to distribution and post-mortem optimization.',
        'Build and scale the creator ecosystem—recruiting, onboarding, tiering, incentivizing, and nurturing top creators.',
        'Partner with product and AI teams to design low-friction AI creation tools and workflows that elevate content volume and hit rate.',
        'Establish content quality standards, moderation processes, and feedback loops feeding back into recommendation and distribution.',
        'Collaborate across product, algorithms, design, analytics, and user acquisition to validate content pillars and drive growth.',
        'Build, mentor, and lead the content operations team toward clear business milestones.'
      ],
      reqs_en: [
        '5+ years in content or UGC platform operations, including prior experience leading a content business line.',
        'Deep understanding of UGC ecosystems, creator growth mechanics, supply curation, and distribution systems.',
        'Sharp editorial instincts for characters, storytelling, emotional resonance, and repeatable hit formats.',
        'Background in scaled content platforms, communities, games, or interactive entertainment.',
        'Highly data-driven, continuously tuning operations across supply, engagement, retention, and conversion metrics.',
        'Experience with global consumer content products and strong fluency in English-speaking user and creator cultures.',
        'High ownership mentality with proven ability to build a thriving content ecosystem from 0 to 1.'
      ]
    },
    'ai-product-director': {
      title_en: 'AI Product Director',
      location_en: 'Hangzhou',
      summary_en: 'Lead overall strategy, portfolio roadmap, and commercialization for flagship AI consumer products, turning proprietary foundation models into category-defining experiences.',
      duties_en: [
        'Own overall product strategy, portfolio architecture, and commercialization for flagship AI consumer products, accountable for scale, retention, brand love, and revenue.',
        'Translate deep insights into emotional companionship and interactive entertainment into differentiated AI-native products built on our proprietary models.',
        'Lead and grow the product organization, institutionalizing rapid prototyping, rigorous A/B experimentation, and scalable growth playbooks.',
        'Align research, content operations, design, and global growth teams across model evolution, content supply, and monetization cadence.',
        'Track global AI-native product waves to spot emerging inflection points and breakout opportunities.'
      ],
      reqs_en: [
        'Bachelor’s degree or above with 6+ years in consumer internet, interactive entertainment, social, or AI-native products, including 2+ years leading product teams or business lines.',
        'Proven track record building consumer products from 0 to 1 to tens of millions of users or high global/domestic revenue.',
        'Deep understanding of generative AI capability frontiers and interaction paradigms, able to turn underlying breakthroughs into durable product moats.',
        'Exceptional user empathy, commercial acumen, and cross-functional executive drive—data-informed and outcome-oriented.'
      ]
    },
    'ai-infra-engineer': {
      title_en: 'AI Infrastructure Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Build and optimize large-scale GPU training infrastructure (3D parallelism, ZeRO, MoE EP) to ensure high throughput and rock-solid reliability for 100B+ parameter models.',
      duties_en: [
        'Training infrastructure: deploy, tune, and extend distributed training stacks (Megatron-LM, DeepSpeed, NeMo, FSDP) on large GPU clusters for 100B+ pretraining and post-training.',
        'Distributed optimization: implement 3D parallelism (DP/TP/PP), ZeRO, and MoE Expert Parallelism to eliminate memory/communication bottlenecks and maximize MFU.',
        'Fault tolerance & reliability: build automated checkpointing/resumption, hardware fault detection, auto-recovery, and loss-spike monitoring for long-running jobs.',
        'Serving infra (plus): build high-concurrency inference services on vLLM/SGLang with quantization, KV-cache optimization, and batching to reduce serving latency and cost.',
        'Data infrastructure: develop TB–PB scale data pipelines (Spark/Ray) for cleaning, deduplication, mixing, and high-throughput loading.',
        'Tooling & reproducibility: maintain experiment tracking (e.g. W&B), config management, container images, and one-click reproducible workflows.'
      ],
      reqs_en: [
        'Hands-on distributed training experience with Megatron-LM, DeepSpeed, or FSDP on LLM pretraining or full-parameter fine-tuning, with deep grasp of 3D parallelism and memory optimization.',
        'Strong Python engineering skills and proficiency in Linux, Docker/Kubernetes, and cluster schedulers (Slurm, etc.) with clean code discipline.',
        'Deep understanding of GPU architecture and systems bottlenecks, proficient with Nsight and PyTorch Profiler.',
        'Proactive collaborator who partners tightly with research and data teams to unblock scaling bottlenecks.'
      ]
    },
    'foundation-model-engineer': {
      title_en: 'Foundation Model Research Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Advance pretraining and post-training for next-generation diffusion language models, long-context reasoning, and multimodal foundation models including large-scale RL alignment.',
      duties_en: [
        'Conduct pretraining, mid-training, and post-training research for next-generation diffusion language models, long-context reasoning models, and multimodal foundation models.',
        'Explore architectural breakthroughs including Parallel Chain-of-Thought, token/Levenshtein editing, and large-scale RL alignment.',
        'Design high-quality pretraining/post-training data mixtures and synthetic data pipelines; analyze scaling laws and emergent capabilities.',
        'Build comprehensive automated evaluation and diagnostic suites across reasoning, coding, instruction following, and long-horizon interaction.',
        'Partner with AI Infra and inference teams to bring algorithmic innovations efficiently onto large-scale training clusters and production engines.'
      ],
      reqs_en: [
        'Master’s degree or above (exceptional Bachelor’s considered) in CS, AI, Mathematics, or related fields with hands-on LLM training experience.',
        'Deep understanding of Transformers, MoE, diffusion/flow-matching generative models, and RLHF/RL post-training fundamentals.',
        'Proficient in PyTorch and large-scale distributed training frameworks (Megatron-LM, DeepSpeed, FSDP), able to design experiments and debug training anomalies independently.',
        'Publications at top venues (ACL, NeurIPS, ICLR, ICML) or core open-source foundation model contributions strongly preferred.',
        'Deep curiosity and research conviction to push foundation models beyond conventional autoregressive paradigms.'
      ]
    },
    'overseas-ad-designer': {
      title_en: 'Global Performance Ad Creative Designer',
      location_en: 'Hangzhou',
      summary_en: 'Craft high-converting image and video ad creatives for global apps across Google, Meta, and TikTok, integrating AIGC production workflows with performance data.',
      duties_en: [
        'Design and produce image and video ad creatives for global products across Google, Meta, and TikTok, spanning research, graphic design, video editing, and motion graphics.',
        'Develop high-CTR video creative scripts tailored to product hooks and regional cultural preferences across overseas markets.',
        'Integrate generative AI image, video, and voice tools (Midjourney/SD, Seedance/Kling/Runway, ElevenLabs, etc.) into daily workflows for rapid, high-craft creative output.',
        'Iterate based on UA performance data—dissecting winning concepts, swapping hooks, producing variations, and extending winning creative lifecycles.',
        'Streamline AI-assisted creative production workflows to continuously raise output quality and velocity.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in Design, Visual Communication, or related fields; 2+ years designing performance ad creatives for global mobile apps (social/consumer).',
        'Proficient in Premiere Pro, After Effects, Photoshop, and Figma, with sharp instincts for motion design and video pacing.',
        'Fluent using mainstream AIGC image/video tools as core production instruments while maintaining visual fidelity and character consistency.',
        'Strong feel for Western/global digital culture and performance marketing metrics, thriving in rapid creative testing cycles.'
      ],
      note_en: 'Please attach a recent video portfolio link (including production work incorporating AI tools).'
    },
    'gamification-pm': {
      title_en: 'Gamification Product Manager',
      location_en: 'Hangzhou',
      summary_en: 'Design gamification loops and progression systems for AI interactive products—crafting affinity, story unlocks, and quest incentives to drive long-term retention and revenue.',
      duties_en: [
        'Own gamification mechanics and progression/economy systems for AI interactive products to elevate onboarding delight, long-term retention, and conversion.',
        'Design core engagement loops including character affinity, relationship milestones, story unlocks, quests, collections, and phased goal feedback.',
        'Collaborate with narrative PMs, content ops, and algorithm teams to blend generative AI freedom with structured, rewarding game goals.',
        'Validate system changes via funnels, retention curves, and A/B experiments, continuously refining pacing and monetization touchpoints.'
      ],
      reqs_en: [
        'Bachelor’s degree or above with 3+ years in game systems design, interactive entertainment, or high-retention consumer app gamification.',
        'Deep understanding of player psychology, flow states, reward curves, and retention systems—especially in relationship-building, narrative, or simulation products.',
        'Strong analytical, specification, and prototyping skills to balance user delight, content pacing, and revenue targets.',
        'Passionate about emerging AI consumer products with hands-on experience in AI character/narrative apps; overseas market experience preferred.'
      ]
    },
    'llm-algorithm-engineer': {
      title_en: 'LLM Algorithm Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Work on architecture exploration, pretraining, and reasoning optimization for large language and diffusion models to steadily raise core model quality.',
      duties_en: [
        'Contribute to architecture design, pretraining, and long-context scaling for large language models and diffusion language models.',
        'Improve core capabilities across coding, math, logical reasoning, and multi-turn dialogue by diagnosing failure modes and iterating training recipes.',
        'Design and run controlled ablation studies on model architectures, attention mechanisms, and decoding strategies.',
        'Collaborate closely with data and infrastructure teams to ensure stable large-scale cluster training and online validation.'
      ],
      reqs_en: [
        'Master’s degree or above (exceptional Bachelor’s considered) in CS, AI, Mathematics, or related fields with hands-on LLM training experience.',
        'Solid grasp of Transformer, MoE, or diffusion model fundamentals and end-to-end pretraining/fine-tuning workflows.',
        'Proficient in PyTorch and distributed training frameworks (Megatron-LM, DeepSpeed, FSDP), capable of independent experimentation and debugging.',
        'Publications at top conferences or notable contributions to open-source foundation models preferred.'
      ]
    },
    'rl-algorithm-engineer': {
      title_en: 'Reinforcement Learning Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Develop post-training and reinforcement learning algorithms to strengthen LLM performance on complex reasoning, coding, and interactive tasks.',
      duties_en: [
        'Research and implement post-training and RL alignment methods (SFT, DPO, PPO, GRPO, etc.) for language and multimodal models.',
        'Design reward signals and evaluation benchmarks for reasoning, coding, tool use, and multi-turn interaction tasks.',
        'Improve stability and sample efficiency of large-scale RL training, addressing reward hacking, policy collapse, and long-horizon exploration.',
        'Partner with foundation model and product teams to land post-training improvements in core model releases.'
      ],
      reqs_en: [
        'Master’s degree or above (flexible for strong backgrounds) in CS, Machine Learning, or Mathematics with hands-on RLHF or LLM RL experience.',
        'Strong understanding of RL theory and LLM alignment techniques, with proven gains in reasoning or dialogue quality.',
        'Solid PyTorch engineering skills; familiarity with distributed RL frameworks (e.g., verl, OpenRLHF) is a plus.',
        'Disciplined experimental rigor and strong intuition for model behavior and data feedback.'
      ]
    },
    'speech-algorithm-engineer': {
      title_en: 'Speech Algorithm Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Build speech recognition, synthesis, and real-time voice interaction models with a focus on low latency, natural prosody, and expressiveness.',
      duties_en: [
        'Develop speech understanding, text-to-speech (TTS), and end-to-end real-time voice interaction models.',
        'Refine prosody, emotion, pacing, and multilingual expressiveness while keeping voice identity consistent across long conversations.',
        'Advance streaming speech processing, low-latency response, and natural turn-taking/interruption alongside engineering teams.',
        'Establish subjective and objective audio evaluation benchmarks and iterate continuously on fidelity and robustness.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS, Signal Processing, Acoustics, or AI with 2+ years of speech algorithm experience.',
        'Familiar with modern ASR/TTS architectures, neural audio codecs, or end-to-end speech foundation models.',
        'Proficient in PyTorch and audio processing toolchains, with end-to-end experience in speech data prep, training, and inference tuning.',
        'Experience with streaming real-time voice interaction, expressive TTS, or low-latency deployment preferred.'
      ]
    },
    'video-gen-algorithm-engineer': {
      title_en: 'Video Generation Algorithm Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Develop video and audiovisual generation models to improve visual fidelity, temporal consistency, and real-time generation speed.',
      duties_en: [
        'Design, train, and refine video and joint audiovisual generation models to improve visual quality, motion naturalness, and subject consistency.',
        'Explore diffusion, flow matching, and distillation techniques to cut generation latency and improve long-horizon stability.',
        'Solve key challenges in lip-sync, facial micro-expressions, camera control, and multimodal conditioning for interactive video scenarios.',
        'Partner with data and inference teams to improve video filtering, captioning, and training throughput.'
      ],
      reqs_en: [
        'Master’s degree or above (exceptional Bachelor’s considered) in CS, Computer Vision, or AI with image or video generation experience.',
        'Strong familiarity with DiT, Diffusion, Flow Matching, and VAE architectures; large-scale video training experience preferred.',
        'Solid PyTorch and multi-GPU distributed training skills, able to reproduce and extend recent research papers.',
        'Sharp eye for visual craft and motion quality; experience with real-time generation or distillation acceleration is a plus.'
      ]
    },
    'llm-inference-engineer': {
      title_en: 'LLM Inference Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Build and optimize inference engines and GPU kernels for language and multimodal models to maximize throughput and lower serving latency and cost.',
      duties_en: [
        'Develop and optimize inference engines for LLMs, diffusion models, and multimodal models to improve throughput and reduce TTFT and end-to-end latency.',
        'Write and tune CUDA/Triton kernels and decoding paths, implementing KV-cache optimization, continuous batching, parallel scheduling, and fast decoding.',
        'Deliver FP8/INT8/INT4 quantization, multi-GPU tensor/pipeline parallelism, and memory management without sacrificing output quality.',
        'Collaborate with algorithm and infrastructure teams to keep high-concurrency serving clusters reliable, elastic, and cost-efficient.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS or related fields with 2+ years in HPC, GPU kernel development, or LLM inference engine engineering.',
        'Proficient in C++ and Python with hands-on CUDA/Triton experience and deep familiarity with GPU architecture and Nsight profiling.',
        'Hands-on familiarity with the internals of vLLM, SGLang, TensorRT-LLM, or similar inference engines.',
        'Experience accelerating real-time multimodal generation, low-bit quantization, or custom serving engines preferred.'
      ]
    },
    'data-algorithm-engineer': {
      title_en: 'Data Algorithm Engineer',
      location_en: 'Hangzhou',
      summary_en: 'Build pretraining and post-training data systems—driving data cleaning, mixture optimization, and high-quality dataset creation.',
      duties_en: [
        'Own pretraining, mid-training, and post-training data pipelines for language and multimodal models to raise data quality and diversity.',
        'Design large-scale cleaning, deduplication, quality scoring, and data-mixing experiments, quantifying how each source impacts model capabilities.',
        'Build curation and synthetic data pipelines for coding, logical reasoning, multi-turn dialogue, and audiovisual interaction.',
        'Partner with modeling and infra teams to close the loop from evaluation diagnostics to targeted data improvements.'
      ],
      reqs_en: [
        'Bachelor’s degree or above in CS, Data Science, or AI with experience in LLM training data or large-scale data mining.',
        'Familiar with text or multimodal cleaning, deduplication, filtering, and quality scoring at tens-to-hundreds-of-millions scale.',
        'Proficient in Python and distributed data frameworks (Spark, Ray, etc.) with strong analytical and engineering discipline.',
        'Experience in LLM corpus mixing, reasoning synthetic data, or learned data-quality filters preferred.'
      ]
    }
  };

  window.XC_JOBS.forEach(job => {
    const en = EN_BY_ID[job.id];
    if (en) Object.assign(job, en);
  });
})();
