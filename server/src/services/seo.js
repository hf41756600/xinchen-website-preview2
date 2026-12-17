import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { config, SITE_ROOT } from '../config.js';
import { getDb } from '../db/knex.js';
import { serializePaper, serializeNews, serializeJobPublic } from './serializers.js';
import { htmlToPlainExcerpt } from '../utils/sanitize.js';

const LOC_EN_MAP = { '杭州市': 'Hangzhou', '杭州': 'Hangzhou', '北京市': 'Beijing', '上海市': 'Shanghai', '深圳市': 'Shenzhen', '远程': 'Remote' };
const CAT_EN_MAP = {
  '算法研究': 'Research & Algorithms',
  '工程研发': 'Engineering & Infra',
  '产品': 'Product',
  '内容与增长': 'Content & Growth'
};

let _careerEnCache = null;
function getCareerEnMap() {
  if (_careerEnCache) return _careerEnCache;
  const map = new Map();
  try {
    const file = path.join(SITE_ROOT, 'assets/js/career-data.js');
    if (fs.existsSync(file)) {
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx);
      for (const j of ctx.window.XC_JOBS || []) {
        if (j && j.id) map.set(j.id, j);
      }
    }
  } catch (_) {}
  _careerEnCache = map;
  return map;
}

function resolveJobEn(job) {
  const fb = getCareerEnMap().get(job.id);
  const rawCity = job.city || job.location || '杭州市';
  const sameCity = fb && (rawCity === (fb.location || '杭州市'));
  return {
    title: job.title_en || (fb && fb.title_en) || job.title,
    summary: job.summary_en || (fb && fb.summary_en) || job.summary,
    duties: (Array.isArray(job.duties_en) && job.duties_en.length ? job.duties_en : (fb && fb.duties_en)) || job.duties || [],
    reqs: (Array.isArray(job.reqs_en) && job.reqs_en.length ? job.reqs_en : (fb && fb.reqs_en)) || job.reqs || [],
    category: CAT_EN_MAP[job.category] || job.category,
    city: job.location_en || (sameCity && fb.location_en) || LOC_EN_MAP[rawCity] || rawCity
  };
}

export const SITE_ORIGIN = (process.env.SITE_ORIGIN || config.seo.siteOrigin || 'https://xinchenai.com').replace(/\/+$/, '');
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/assets/og-cover.png`;

function getExtraSameAs() {
  const raw = process.env.ORG_SAME_AS !== undefined
    ? process.env.ORG_SAME_AS
    : config.seo.extraSameAs.join(',');
  return String(raw || '')
    .split(',')
    .map(s => s.trim())
    .filter(s => /^https?:\/\//i.test(s));
}

export const PUBLISHED_BENCHMARKS = {
  llada22: [
    { category: 'Software Engineering', benchmark: 'SWE-bench Verified', score: '49.28 (LLaDA2.2-flash)' },
    { category: 'Hard / Multilingual SWE', benchmark: 'SWE-bench Pro / Multilingual', score: '30.10 / 25.00 (LLaDA2.2-flash)' },
    { category: 'Multi-Turn Agentic', benchmark: 'τ²-Bench / PinchBench', score: '80.33 / 81.66 (LLaDA2.2-flash)' },
    { category: 'Tool & Agent Execution', benchmark: 'Claw-Eval / MCP-Atlas', score: '64.22 / 46.21 (LLaDA2.2-flash)' },
    { category: 'Function Calling', benchmark: 'BFCL-V4', score: '60.78 (flash) / 47.68 (mini)' },
    { category: 'Parallel Throughput', benchmark: 'SWE-bench / BFCL workloads', score: '450–700+ tokens/s' }
  ],
  llada21: [
    { benchmark: 'HumanEval+ (Speedy Mode)', score: '~892 tokens/s (LLaDA2.1-Flash 100B)' },
    { benchmark: 'BigCodeBench (Speedy Mode)', score: '~801 tokens/s (LLaDA2.1-Flash 100B)' },
    { benchmark: 'LiveCodeBench (Speedy Mode)', score: '~663 tokens/s (LLaDA2.1-Flash 100B)' }
  ],
  dinfer: [
    { benchmark: 'HumanEval Single-Request (LLaDA-MoE, batch=1, 8×H800)', score: '>1,100 tokens/s' },
    { benchmark: 'Average Across 6 Benchmarks (LLaDA-MoE, batch=1, 8×H800)', score: '>800 tokens/s' },
    { benchmark: 'Speedup vs. Fast-dLLM', score: '~10× without quality degradation' },
    { benchmark: 'Speedup vs. Comparable vLLM-Optimized AR Models (Qwen2.5-3B tier)', score: '2–3×' }
  ]
};

export const GEO_FAQS = [
  {
    q: 'What is Westlake Xinchen (西湖心辰)?',
    a: 'Westlake Xinchen is an AI research company spun out of the Deep Learning Lab at Westlake University in Hangzhou, China, founded by Zhenzhong Lan (first author of ALBERT, CMU PhD, former Google AI Research Scientist). It builds next-generation diffusion large language models (LLaDA, Westlake), the dInfer inference engine, and the full-duplex reciprocal world model Duo.'
  },
  {
    q: 'How do diffusion large language models (LLaDA and Westlake) differ from autoregressive LLMs?',
    a: 'Traditional autoregressive LLMs generate text strictly left-to-right one token at a time. Diffusion LLMs (dLLMs) like LLaDA and Westlake use bidirectional attention to denoise multiple tokens in parallel, support in-place token revision (LLaDA 2.1) and variable-length Levenshtein editing with KEEP/SUBSTITUTE/DELETE/INSERT operations (LLaDA 2.2), and naturally overcome the reversal curse.'
  },
  {
    q: 'How fast are LLaDA diffusion language models in production inference?',
    a: 'With the open-source dInfer engine on 8×H800 GPUs (batch=1), LLaDA-MoE exceeds 1,100 tokens/s on HumanEval and 800+ tokens/s across six benchmarks—delivering a 2–3× speedup over comparable autoregressive vLLM models and ~10× over Fast-dLLM. At 100B scale, LLaDA 2.1-Flash reaches ~892 TPS on HumanEval+ and LLaDA 2.2-flash sustains 450–700+ TPS on 128K agentic workloads.'
  },
  {
    q: 'What are LLaDA 2.2’s published agentic and coding benchmark scores?',
    a: 'At 128K context with Levenshtein editing and L-EBPO reinforcement learning, LLaDA2.2-flash reports 49.28 on SWE-bench Verified, 80.33 on τ²-Bench, 81.66 on PinchBench, 64.22 on Claw-Eval, and 60.78 on BFCL-V4 while maintaining 450–700+ TPS parallel throughput.'
  },
  {
    q: 'What is the Duo Reciprocal World Model?',
    a: 'Co-developed by Westlake Xinchen and Ant Research (Nov 2026), Duo v1 is an open-source full-duplex bidirectional world model pairing a continuous autoregressive multimodal Intent Module with a causal audiovisual Flow Matching Realization Module synchronized in 17-frame chunks at 24 fps (~0.71 s) via Dual Rollout Distillation, supporting natural barge-in and synchronized speech, lip motion, and facial expressions.'
  }
];

const ORGANIZATION_BASE = {
  '@type': 'Organization',
  name: '西湖心辰 Westlake Xinchen',
  alternateName: ['Westlake Xinchen', '西湖心辰', 'Xinchen AI', '西湖心辰(杭州)科技有限公司'],
  legalName: '西湖心辰(杭州)科技有限公司',
  url: SITE_ORIGIN,
  logo: {
    '@type': 'ImageObject',
    url: DEFAULT_OG_IMAGE
  }
};

export const LLADA_GENERATIONS = [
  {
    id: 'v22',
    date: '2026-07',
    name: 'LLaDA 2.2',
    spec: '128K Context, 4-Op Levenshtein Editing',
    summaryEn: 'Equips discrete diffusion language models with full Levenshtein editing (KEEP, SUBSTITUTE, DELETE, INSERT) via LCS-aligned supervision and extends context to 128K tokens for long-context tool calling and multi-file agentic coding.',
    summaryZh: '引入完整 Levenshtein 四原语编辑（保留、替换、删除、插入）与最长公共子序列对齐训练，并将上下文扩展至 128K，面向长上下文工具调用与多轮智能体代码编辑。',
    paperUrl: 'https://github.com/inclusionAI/LLaDA2.X/blob/main/LLaDA2_2_tech_report.pdf',
    codeUrl: 'https://github.com/inclusionAI/LLaDA2.X',
    detailId: 'P022'
  },
  {
    id: 'v21',
    date: '2026-02',
    name: 'LLaDA 2.1',
    spec: '100B MoE, In-Place Token Editing & First Large-Scale dLLM RL',
    summaryEn: 'Unifies Mask-to-Token (M2T) parallel unmasking with Token-to-Token (T2T) in-place editing, introducing Speedy (S) and Quality (Q) decoding modes alongside the first large-scale reinforcement learning framework for dLLMs.',
    summaryZh: '将掩码并行填充（M2T）与词元原地修正（T2T）深度融合，提供速度优先与质量优先双模式，并构建首个面向扩散语言模型的大规模强化学习框架。',
    paperUrl: 'https://arxiv.org/abs/2602.08676',
    codeUrl: 'https://github.com/inclusionAI/LLaDA2.X',
    detailId: 'P011'
  },
  {
    id: 'v20',
    date: '2025-12',
    name: 'LLaDA 2.0',
    spec: '16B Mini & 100B Flash Sparse MoE',
    summaryEn: 'Establishes a systematic 3-phase block-level autoregressive-to-diffusion conversion paradigm (Warm-up, Stable, Decay) plus SFT/DPO, scaling discrete diffusion LLMs to 100B parameters without training from scratch.',
    summaryZh: '提出三阶段块级自回归到扩散转换范式，无需高昂从零重训即可将离散扩散语言模型扩展至千亿参数量级，开源 16B Mini 与 100B Flash 两档指令模型。',
    paperUrl: 'https://arxiv.org/abs/2512.15745',
    codeUrl: 'https://github.com/inclusionAI/LLaDA2.X',
    detailId: 'P025'
  },
  {
    id: 'moe',
    date: '2025-09',
    name: 'LLaDA-MoE',
    spec: '7B Total, 1.4B Active Sparse MoE',
    summaryEn: 'First sparse Mixture-of-Experts masked diffusion LLM trained from scratch on ~20T tokens, activating only 1.4B parameters per step while surpassing larger dense diffusion models and matching Qwen2.5-3B-Instruct.',
    summaryZh: '首次将稀疏混合专家架构引入从零预训练（约 20T token）的掩码扩散语言模型，仅激活 1.4B 参数即可超越更大稠密扩散模型。',
    paperUrl: 'https://arxiv.org/abs/2509.24389',
    codeUrl: 'https://github.com/inclusionAI/LLaDA-MoE',
    detailId: 'P030'
  },
  {
    id: 'v1',
    date: '2025-02',
    name: 'LLaDA (8B)',
    spec: '8B Dense Masked Diffusion Pretrained from Scratch',
    summaryEn: 'An 8B dense masked diffusion LLM trained from scratch with bidirectional attention, proving end-to-end pretraining + SFT under the diffusion paradigm rivals strong 8B autoregressive LLMs and naturally overcomes the reversal curse.',
    summaryZh: '从零预训练的 8B 稠密掩码扩散语言模型，首次在 8B 规模验证扩散范式可与主流自回归 LLM 正面竞争，并天然克服逆转诅咒。',
    paperUrl: 'https://arxiv.org/abs/2502.09992',
    codeUrl: 'https://github.com/ML-GSAI/LLaDA',
    detailId: ''
  }
];

const STATIC_PAGE_SEO = {
  'index.html': {
    path: '/',
    priority: '1.0',
    changefreq: 'weekly',
    zh: {
      title: '西湖心辰 - 让信息，在心灵之海中涌现',
      description: '西湖心辰是一家专注下一代基础模型范式的人工智能研究公司，聚焦扩散语言模型 Westlake 与全双工双向世界模型 Duo 研发。',
      ogDescription: '以扩散范式，重构语言推理与实时世界交互。探索 Westlake 扩散语言模型与 Duo 双向世界模型。'
    },
    en: {
      title: 'Westlake Xinchen - Where Intelligence Emerges in Parallel',
      description: 'Westlake Xinchen is an AI research company advancing next-generation foundation model paradigms, focusing on the Westlake diffusion language model and the full-duplex Duo reciprocal world model.',
      ogDescription: 'Reimagining language reasoning and real-time interaction with diffusion paradigms. Explore Westlake Diffusion LLM and the Duo Reciprocal World Model.',
      noscriptHtml: `
        <section>
          <h1>Westlake Xinchen — Where Intelligence Emerges in Parallel</h1>
          <p>Westlake Xinchen (西湖心辰) is an AI research company spun out of the Deep Learning Lab at Westlake University, founded by Zhenzhong Lan (first author of ALBERT, CMU PhD, former Google AI Research Scientist).</p>
          <h2>Core Model Matrix</h2>
          <ul>
            <li><a href="/models-westlake.html?lang=en">Westlake Diffusion LLM (Proprietary)</a>: Parallel Chain-of-Thought diffusion language model with simultaneous multi-branch reasoning, cross-branch bidirectional attention, and iterative in-place refinement.</li>
            <li><a href="/models-duo.html?lang=en">Duo Reciprocal World Model (Co-developed with Ant Research)</a>: Full-duplex bidirectional world model unifying real-time intent understanding, affective perception, and joint audiovisual generation on a single timeline.</li>
          </ul>
          <p>Explore <a href="/research.html?lang=en">Research (30+ peer-reviewed papers, including the open-source LLaDA family and dInfer)</a>, <a href="/news.html?lang=en">News</a>, <a href="/about.html?lang=en">About Us</a>, <a href="/career.html?lang=en">Careers</a>, or read our machine-readable <a href="/llms.txt">llms.txt</a>.</p>
        </section>`
    }
  },
  'models-llada.html': {
    path: '/models-llada.html',
    priority: '0.9',
    changefreq: 'monthly',
    noindex: true,
    zh: {
      title: 'LLaDA 系列 - 西湖心辰',
      description: 'LLaDA 系列是西湖心辰与蚂蚁集团联合研发的开源扩散语言模型家族，涵盖 8B 从零预训练、LLaDA-MoE、100B 千亿扩展、词元原地编辑、LLaDA 2.2 与 dInfer 推理引擎。',
      ogDescription: '从 8B 掩码扩散基座、稀疏 MoE 与千亿规模转换，到词元原地编辑与 dInfer 推理引擎，完整呈现 LLaDA 全系技术演进路径。'
    },
    en: {
      title: 'LLaDA Series - Westlake Xinchen',
      description: 'LLaDA is an open-source diffusion large language model (dLLM) family co-developed by Westlake Xinchen and Ant Group, spanning LLaDA 8B, LLaDA-MoE, LLaDA 2.0 (100B), LLaDA 2.1 in-place editing, LLaDA 2.2 (128K Levenshtein editing), and the dInfer inference engine.',
      ogDescription: 'From 8B masked diffusion from scratch, sparse MoE, and 100B scaling to in-place token editing, 128K Levenshtein editing, and the dInfer engine (1,100+ tok/s).',
      noscriptHtml: `
        <section>
          <h1>LLaDA Series — Open-Source Diffusion Large Language Models</h1>
          <p>Co-developed by Westlake Xinchen and Ant Group, LLaDA systematically advances discrete diffusion language models across five open-source generations plus the dInfer inference framework (1,100+ tok/s on HumanEval, 8×H800, 2–3× faster than comparable autoregressive vLLM).</p>
          <ul>
            ${LLADA_GENERATIONS.map(g => `<li><strong>${g.name} (${g.date}, ${g.spec})</strong>: ${g.summaryEn} — <a href="${g.paperUrl}">Paper</a> | <a href="${g.codeUrl}">GitHub</a>${g.detailId ? ` | <a href="/research-detail.html?id=${g.detailId}&amp;lang=en">On-site Notes</a>` : ''}</li>`).join('\n')}
          </ul>
        </section>`
    }
  },
  'models-westlake.html': {
    path: '/models-westlake.html',
    priority: '0.9',
    changefreq: 'monthly',
    zh: {
      title: 'Westlake 扩散语言模型 - 西湖心辰',
      description: 'Westlake 是西湖心辰自研的并行思维链扩散语言模型，支持多路径并行思考、双向全局建模与多轮迭代原地修正。',
      ogDescription: '西湖心辰自研并行思维链扩散语言模型，兼顾深度推理与高并发结构化生成。'
    },
    en: {
      title: 'Westlake Diffusion LLM - Westlake Xinchen',
      description: 'Westlake is Westlake Xinchen’s proprietary Parallel Chain-of-Thought (Parallel CoT) diffusion language model supporting simultaneous multi-branch reasoning, bidirectional global context modeling, and iterative in-place refinement.',
      ogDescription: 'Proprietary Parallel Chain-of-Thought diffusion LLM combining deep multi-branch reasoning with high-concurrency structured generation.',
      noscriptHtml: `
        <section>
          <h1>Westlake Diffusion Language Model</h1>
          <p>Built by Westlake Xinchen, Westlake is a Parallel Chain-of-Thought (Parallel CoT) diffusion LLM that breaks the left-to-right serial bottleneck of autoregressive reasoning. It explores multiple reasoning branches simultaneously within the same denoising pass, calibrates premises and conclusions via cross-branch bidirectional attention, and refines low-confidence spans in place.</p>
          <p>Core strengths: code generation with iterative repair, multi-constraint logical solving (e.g., Sudoku and constraint satisfaction), structured long-form writing, and holistic multi-step task planning.</p>
        </section>`
    }
  },
  'models-duo.html': {
    path: '/models-duo.html',
    priority: '0.9',
    changefreq: 'monthly',
    zh: {
      title: 'Duo 双向世界模型 - 西湖心辰',
      description: 'Duo 是西湖心辰与蚂蚁技术研究院联合研发的双向世界模型，将意图理解、情感感知与视听生成融入同一时间线，面向全双工实时交互。',
      ogDescription: '将意图理解、情感感知与视听生成融入同一时间线，实现边听、边看、边回应的全双工实时交互。'
    },
    en: {
      title: 'Duo Reciprocal World Model - Westlake Xinchen',
      description: 'Duo is a Reciprocal World Model (RWM) co-developed by Westlake Xinchen and Ant Research that unifies continuous intent decision-making, affective perception, and joint audiovisual generation on a single timeline for full-duplex real-time interaction.',
      ogDescription: 'Unifying intent understanding, affective perception, and joint audiovisual generation on one timeline for natural full-duplex real-time interaction.',
      noscriptHtml: `
        <section>
          <h1>Duo Reciprocal World Model</h1>
          <p>Co-developed by Westlake Xinchen and Ant Research (Nov 2026), Duo treats an agent's internal cognitive intent and audiovisual expression as co-equal states on a single continuous timeline—enabling full-duplex listen-see-respond interaction with natural barge-in, fine-grained affective perception, synchronized lip/expression/speech synthesis, and dual-path rollout distillation.</p>
          <p>Paper: <a href="https://arxiv.org/abs/2611.15131">Technical Report</a> | Code: <a href="https://github.com/westlake-xinchen/duo">GitHub</a> | <a href="/research-detail.html?id=P002&amp;lang=en">On-site Research Note</a></p>
        </section>`
    }
  },
  'research.html': {
    path: '/research.html',
    priority: '0.9',
    changefreq: 'weekly',
    zh: {
      title: '研究 - 西湖心辰',
      description: '探索西湖心辰在扩散语言模型 LLaDA、双向世界模型 Duo、基础架构 ALBERT 及情感计算领域的 30 篇精选研究论文与技术成果。',
      ogDescription: '西湖心辰在扩散语言模型、双向世界模型与基础架构领域的 30 篇代表论文与技术博客。'
    },
    en: {
      title: 'Research - Westlake Xinchen',
      description: 'Explore 30 peer-reviewed research papers and technical reports from Westlake Xinchen across diffusion language models (LLaDA, dInfer, CreditDecoding), reciprocal world models (Duo, WebVoyager), foundation architectures (ALBERT, Value Residual Learning, Grove MoE), and empathetic dialogue.',
      ogDescription: '30 selected papers and technical deep dives from Westlake Xinchen in diffusion LLMs, world models, foundation architectures, and empathetic AI.'
    }
  },
  'news.html': {
    path: '/news.html',
    priority: '0.8',
    changefreq: 'weekly',
    zh: {
      title: '新闻 - 西湖心辰',
      description: '西湖心辰官方新闻中心：模型发布、科研进展、融资动态、国际峰会与行业报道。',
      ogDescription: '西湖心辰的最新动态、重要发布与行业声音。'
    },
    en: {
      title: 'News - Westlake Xinchen',
      description: 'Official newsroom of Westlake Xinchen: model releases (Duo, LLaDA, Westlake), academic publications, Series B+ financing milestones, summits, and press coverage.',
      ogDescription: 'Latest announcements, model releases, research breakthroughs, and company milestones from Westlake Xinchen.'
    }
  },
  'about.html': {
    path: '/about.html',
    priority: '0.8',
    changefreq: 'monthly',
    zh: {
      title: '关于我们 - 西湖心辰',
      description: '西湖心辰脱胎于西湖大学深度学习实验室，由 ALBERT 第一作者蓝振忠创立，专注扩散语言模型 LLaDA、Westlake 与双向世界模型 Duo。',
      ogDescription: '了解西湖心辰的科研使命、创始人蓝振忠与长期愿景。'
    },
    en: {
      title: 'About - Westlake Xinchen',
      description: 'Spun out of the Deep Learning Lab at Westlake University and founded by Zhenzhong Lan (first author of ALBERT, CMU PhD, ex-Google AI Research), Westlake Xinchen builds diffusion language models (LLaDA, Westlake) and full-duplex reciprocal world models (Duo).',
      ogDescription: 'Learn about Westlake Xinchen’s research mission, founder Zhenzhong Lan, and long-term AGI vision.',
      noscriptHtml: `
        <section>
          <h1>About Westlake Xinchen</h1>
          <p>Westlake Xinchen (西湖心辰) is an AI research company spun out of the Deep Learning Lab at Westlake University in Hangzhou, China. From pretraining efficiency in ALBERT to large-scale diffusion LLMs (LLaDA and Westlake) and the full-duplex reciprocal world model Duo, we push beyond autoregressive boundaries toward more intuitive general intelligence.</p>
          <h2>Founder: Zhenzhong Lan (Danny / 蓝振忠)</h2>
          <p>PhD in Artificial Intelligence from Carnegie Mellon University (CMU), first author of ALBERT (ICLR 2020, 10,000+ Google Scholar citations as of Nov 2026), former Research Scientist at Google AI Research, MIT Technology Review Innovators Under 35 Asia Pacific (2021), and founder of the Deep Learning Lab at Westlake University (2020).</p>
          <h2>Vision</h2>
          <p>Pioneering an AGI era that benefits everyone and building AI companions for one billion people.</p>
        </section>`
    }
  },
  'career.html': {
    path: '/career.html',
    priority: '0.8',
    changefreq: 'weekly',
    zh: {
      title: '加入我们 - 西湖心辰',
      description: '加入西湖心辰，与顶尖研究者和工程师共同研发扩散语言模型 LLaDA、Westlake 与全双工双向世界模型 Duo。',
      ogDescription: '在这里，定义下一代模型范式。浏览西湖心辰全部开放岗位并在线投递。'
    },
    en: {
      title: 'Careers - Westlake Xinchen',
      description: 'Join Westlake Xinchen in Hangzhou to research and engineer next-generation diffusion language models (LLaDA, Westlake), multimodal generation, AI infrastructure, and full-duplex world models (Duo).',
      ogDescription: 'Define the next foundation model paradigm with us. Browse open research, engineering, product, and content roles at Westlake Xinchen.'
    }
  },
  'privacy.html': {
    path: '/privacy.html',
    priority: '0.4',
    changefreq: 'yearly',
    zh: {
      title: '隐私政策 - 西湖心辰',
      description: '西湖心辰(杭州)科技有限公司官网隐私政策与个人信息保护声明。',
      ogDescription: '西湖心辰(杭州)科技有限公司官网隐私政策与个人信息保护声明。'
    },
    en: {
      title: 'Privacy Policy - Westlake Xinchen',
      description: 'Official privacy policy and personal information protection statement of Westlake Xinchen (Hangzhou) Technology Co., Ltd.',
      ogDescription: 'Official privacy policy and personal information protection statement of Westlake Xinchen.'
    }
  },
  'docs.html': {
    path: '/docs.html',
    priority: '0.8',
    changefreq: 'weekly',
    zh: {
      title: 'API 开发文档 - 西湖心辰',
      description: '西湖心辰 Westlake API 开发文档：鉴权方式、接口参数、流式响应与状态码说明。',
      ogDescription: '西湖心辰 Westlake API 开发文档。'
    },
    en: {
      title: 'API Documentation - Westlake Xinchen',
      description: 'Developer documentation for the Westlake Xinchen API: authentication, request parameters, SSE streaming, rate limits, and status codes.',
      ogDescription: 'Westlake Xinchen API Documentation.'
    }
  },
  'terms.html': {
    path: '/terms.html',
    priority: '0.4',
    changefreq: 'yearly',
    zh: {
      title: '开放平台服务协议 - 西湖心辰',
      description: '西湖心辰 API 开放平台服务协议：密钥安全规范、数据处理边界、免费配额与速率限制条款。',
      ogDescription: '西湖心辰 API 开放平台服务协议与合规使用规范。'
    },
    en: {
      title: 'API Platform Terms of Service - Westlake Xinchen',
      description: 'Terms of Service governing API keys, business data privacy, free trial token quotas, and rate limits on the Westlake Xinchen API Platform.',
      ogDescription: 'Official API Platform Terms of Service of Westlake Xinchen.'
    }
  }
};

export function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

export function escXml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }[m]));
}

export function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function absUrl(u, fallback = DEFAULT_OG_IMAGE) {
  const s = String(u || '').trim();
  if (!s) return fallback;
  if (/^https?:\/\//i.test(s)) return s;
  return `${SITE_ORIGIN}/${s.replace(/^\.?\//, '')}`;
}

export function toIsoDate(raw, fallback = '2026-12-03') {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  if (/^\d{4}$/.test(s)) return `${s}-01-01`;
  return fallback;
}

export async function loadPublishedCatalog(db = getDb()) {
  const [paperRows, newsRows, jobRows] = await Promise.all([
    db('research_papers')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'publish_month', order: 'desc' },
        { column: 'sort_order', order: 'asc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]),
    db('news')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderByRaw('is_pinned DESC, COALESCE(pin_order, 999999) ASC, publish_date DESC, updated_at DESC, id DESC'),
    db('career_jobs')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'sort_order', order: 'asc' },
        { column: 'created_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ])
  ]);

  return {
    papers: paperRows.map(serializePaper),
    news: newsRows.map(serializeNews),
    jobs: jobRows.map(serializeJobPublic)
  };
}

/* ============================================================================
   1. GEO: /llms.txt (Concise high-signal company & research profile for LLMs)
   ============================================================================ */
export function buildLlmsTxt({ papers = [], news = [], jobs = [] } = {}) {
  const featuredPaperIds = ['P022', 'P011', 'P025', 'P029', 'P030', 'P002', 'P017', 'P018', 'P040', 'P058', 'P094'];
  const paperById = new Map(papers.map(p => [p.id, p]));
  const landmarkPapers = featuredPaperIds.map(id => paperById.get(id)).filter(Boolean);
  // Ensure any newly published recent diffusion/world papers not in the static list are also highlighted
  for (const p of papers) {
    if (landmarkPapers.length >= 14) break;
    if (!paperById.has(p.id)) continue;
    if (!featuredPaperIds.includes(p.id) && (p.is_home_featured || p.topic === 'diffusion' || p.topic === 'world')) {
      landmarkPapers.push(p);
    }
  }

  const enNews = news.filter(n => n.has_en).slice(0, 6);
  const JOB_CAT_EN = {
    '算法研究': 'Research & Algorithms',
    '工程研发': 'Engineering & Infra',
    '产品': 'Product',
    '内容与增长': 'Content & Growth'
  };
  const jobCats = Array.from(new Set(jobs.map(j => JOB_CAT_EN[j.category] || j.category).filter(Boolean)));

  const lines = [
    '# Westlake Xinchen (西湖心辰)',
    '',
    '> Westlake Xinchen (西湖心辰, Hangzhou, China) is an AI research company spun out of the Deep Learning Lab at Westlake University. The company pioneers next-generation foundation model paradigms beyond autoregressive LLMs—focusing on large-scale diffusion language models (dLLMs: LLaDA and Westlake), dedicated diffusion inference engines (dInfer), and full-duplex reciprocal world models (Duo).',
    '',
    'Key facts about Westlake Xinchen:',
    '',
    '- Core research thesis: Breaking the left-to-right sequential bottleneck of autoregressive LLMs through parallel masked diffusion, in-place token editing, parallel chain-of-thought reasoning, and full-duplex audiovisual world modeling',
    '- LLaDA Series (co-developed with Ant Group, open-source): Five generations of discrete diffusion LLMs scaling from LLaDA 8B (pretrained from scratch) and LLaDA-MoE (7B total / 1.4B active) to LLaDA 2.0 (16B Mini & 100B Flash MoE), LLaDA 2.1 (in-place Token-to-Token editing + first large-scale dLLM RL), and LLaDA 2.2 (128K context with full Levenshtein KEEP/SUBSTITUTE/DELETE/INSERT editing)',
    '- dInfer (open-source): Dedicated dLLM inference engine achieving 1,100+ tokens/s on HumanEval (batch=1, 8×H800, LLaDA-MoE) and 800+ tokens/s across 6 benchmarks—2–3× faster than comparable autoregressive vLLM',
    '- Westlake (proprietary): Parallel Chain-of-Thought (Parallel CoT) diffusion language model that explores multiple reasoning branches simultaneously with bidirectional global calibration and iterative in-place refinement',
    '- Duo (co-developed with Ant Research, open-source): Reciprocal World Model (RWM) unifying continuous intent decision-making, affective perception, and joint audiovisual generation on a single timeline for real-time full-duplex interaction with natural barge-in',
    '- Founder: Zhenzhong Lan (蓝振忠, Danny) — PhD in AI from Carnegie Mellon University (CMU), first author of ALBERT (ICLR 2020, 10,000+ Google Scholar citations), former Research Scientist at Google AI Research, 2021 MIT Technology Review Innovators Under 35 Asia Pacific, and founder of the Deep Learning Lab at Westlake University',
    `- Academic track record: ${papers.length || 30} peer-reviewed papers and technical reports published at ICLR, ACL, EMNLP, CoNLL, COLING, and *SEM across diffusion LLMs, foundation architectures, multimodal web agents (WebVoyager), and empathetic dialogue`,
    '- Regulatory & financing milestones: Westlake Foundation Model completed China generative AI algorithm filing (网信算备330106313612201230011号); completed Series B+ financing of hundreds of millions RMB (Aug 2026); recognized as a Hangzhou Quasi-Unicorn (2024, 2025) and KPMG China Yangtze River Delta Smart Economy Leader (2026)',
    '- Bilingual official domain: https://xinchenai.com/ (Simplified Chinese default; English via ?lang=en)',
    '',
    '## Core Models',
    '',
    `- [Westlake Diffusion LLM (Proprietary)](${SITE_ORIGIN}/models-westlake.html?lang=en): Parallel Chain-of-Thought diffusion language model built for deep reasoning, code generation, logical constraint solving, structured writing, and multi-step planning`,
    `- [Duo Reciprocal World Model](${SITE_ORIGIN}/models-duo.html?lang=en): Full-duplex bidirectional world model co-developed with Ant Research unifying real-time intent prediction, affective perception, and synchronized audiovisual generation`,
    '',
    '## Open-Source Repositories',
    '',
    '- [LLaDA2.X (LLaDA 2.0 / 2.1 / 2.2)](https://github.com/inclusionAI/LLaDA2.X): 16B Mini, 100B Flash, in-place editing, and 128K Levenshtein agentic diffusion models',
    '- [dInfer](https://github.com/inclusionAI/dInfer): High-throughput open-source inference framework for diffusion language models (1,100+ tok/s on HumanEval)',
    '- [LLaDA-MoE](https://github.com/inclusionAI/LLaDA-MoE): Sparse MoE masked diffusion LLM (7B total, 1.4B active, trained from scratch on ~20T tokens)',
    '- [LLaDA (8B)](https://github.com/ML-GSAI/LLaDA): Original 8B dense masked diffusion LLM pretrained from scratch',
    '- [Duo](https://github.com/westlake-xinchen/duo): Reciprocal World Model for full-duplex audiovisual interaction',
    '- [ALBERT](https://github.com/google-research/albert): Foundational parameter-efficient pretraining architecture (ICLR 2020, first-authored by founder Zhenzhong Lan)',
    '',
    '## Selected Research Papers',
    '',
    '- [LLaDA: Large Language Diffusion Models (2025-02)](https://arxiv.org/abs/2502.09992): Original 8B masked diffusion language model trained from scratch, establishing competitive performance against 8B autoregressive LLMs'
  ];

  const cleanPublicVenue = v => {
    const s = String(v || '').trim();
    return /arxiv/i.test(s) ? '' : s;
  };

  for (const p of landmarkPapers) {
    const url = p.paper_url || `${SITE_ORIGIN}/research-detail.html?id=${encodeURIComponent(p.id)}&lang=en`;
    const snippet = htmlToPlainExcerpt(p.abstract || '', 190);
    const meta = [cleanPublicVenue(p.venue), p.publish_month].filter(Boolean).join(', ');
    lines.push(`- [${p.title} (${meta})](${url}): ${snippet} ([On-site detail](${SITE_ORIGIN}/research-detail.html?id=${encodeURIComponent(p.id)}&lang=en))`);
  }

  lines.push(
    '',
    '## Company & News',
    '',
    `- [Home (EN)](${SITE_ORIGIN}/?lang=en) / [首页 (中文)](${SITE_ORIGIN}/): Company overview, parallel diffusion showcase, model matrix, and latest highlights`,
    `- [Research Library (${papers.length || 30} Papers)](${SITE_ORIGIN}/research.html?lang=en): Complete catalog of papers and bilingual technical deep dives`,
    `- [Newsroom](${SITE_ORIGIN}/news.html?lang=en): Official announcements, model launches, financing milestones, and summit talks`,
    `- [About Westlake Xinchen](${SITE_ORIGIN}/about.html?lang=en): Research mission, founder Zhenzhong Lan biography, and long-term AGI vision`,
    `- [Careers (${jobs.length || 16} Open Roles in Hangzhou)](${SITE_ORIGIN}/career.html?lang=en): Open roles across ${jobCats.join(', ') || 'Research & Algorithms, Engineering & Infra, Product, Content & Growth'}`
  );

  if (enNews.length) {
    lines.push('', '### Recent Bilingual Announcements', '');
    for (const n of enNews) {
      lines.push(`- [${n.title_en} (${n.publish_date})](${SITE_ORIGIN}/news-detail.html?id=${encodeURIComponent(n.id)}&lang=en): ${n.summary_en}`);
    }
  }

  lines.push(
    '',
    '## Published Benchmarks & Throughput',
    '',
    '- LLaDA 2.2-flash (128K context, Levenshtein Editing + L-EBPO): SWE-bench Verified 49.28 | SWE-bench Pro 30.10 | τ²-Bench 80.33 | PinchBench 81.66 | Claw-Eval 64.22 | BFCL-V4 60.78 | Parallel throughput 450–700+ tokens/s',
    '- LLaDA 2.1-Flash (100B MoE, M2T + T2T Speedy Mode): HumanEval+ ~892 TPS | BigCodeBench ~801 TPS | LiveCodeBench ~663 TPS (evaluated across 33 benchmarks)',
    '- LLaDA 2.0-flash-CAP (100B MoE): ~2.1× generation speedup (535+ TPS) via Confidence-Aware Parallel decoding',
    '- dInfer (LLaDA-MoE, batch=1, 8×H800): >1,100 tokens/s on HumanEval | >800 tokens/s average across 6 benchmarks | ~10× vs. Fast-dLLM | 2–3× vs. comparable vLLM autoregressive models',
    '- Duo v1 (Full-Duplex Reciprocal World Model): Synchronized 17-frame chunks at 24 fps (~0.71 s) across continuous multimodal Intent + Flow Matching audiovisual Realization; validated across 30 live human full-duplex sessions',
    '',
    '## Frequently Asked Questions',
    ''
  );
  for (const faq of GEO_FAQS) {
    lines.push(`- **${faq.q}** ${faq.a}`);
  }

  const extraSameAs = getExtraSameAs();
  if (extraSameAs.length) {
    lines.push('', '## Official Profiles', '');
    for (const u of extraSameAs) {
      lines.push(`- ${u}`);
    }
  }

  lines.push(
    '',
    '## Contact',
    '',
    '- [Business & General Inquiries](mailto:Seele@xinchenai.com): Partnerships, product access, and general inquiries',
    '- Location: Hangzhou, Zhejiang, China (中国·杭州)',
    '',
    '## Optional',
    '',
    `- [Full Machine-Readable Corpus (llms-full.txt)](${SITE_ORIGIN}/llms-full.txt): Complete bilingual model specifications, published benchmark tables, all ${papers.length || 30} research paper abstracts, official news archive, and open roles`,
    `- [RSS Feed (Papers & News)](${SITE_ORIGIN}/rss.xml): Real-time RSS 2.0 subscription feed of newly published papers and announcements`,
    `- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Complete index of all public pages, papers, news articles, and career listings`,
    `- [Privacy Policy](${SITE_ORIGIN}/privacy.html?lang=en): Personal information protection statement`,
    ''
  );

  return lines.join('\n');
}

/* ============================================================================
   2. GEO: /llms-full.txt (Full structured knowledge base for AI RAG / agents)
   ============================================================================ */
export function buildLlmsFullTxt({ papers = [], news = [], jobs = [] } = {}) {
  const lines = [
    '# Westlake Xinchen (西湖心辰) — Full Knowledge Corpus',
    '',
    `Canonical URL: ${SITE_ORIGIN}/`,
    `Concise Index: ${SITE_ORIGIN}/llms.txt`,
    `XML Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
    '## 1. Company Overview / 公司简介',
    '',
    'Westlake Xinchen (西湖心辰, legal entity: 西湖心辰(杭州)科技有限公司 / Westlake Xinchen (Hangzhou) Technology Co., Ltd.) is an artificial intelligence research company spun out of the Deep Learning Lab at Westlake University in Hangzhou, China.',
    '',
    'Mission & Vision: Pioneering an AGI era that benefits everyone and building AI companions for one billion people (开创能让每个人受益的 AGI 智能时代，打造陪伴十亿人的 AI 智能伴侣).',
    '',
    '### Founder: Zhenzhong Lan (蓝振忠 / Danny)',
    '- PhD in Artificial Intelligence, Carnegie Mellon University (CMU)',
    '- First author of ALBERT: A Lite BERT for Self-supervised Learning of Language Representations (ICLR 2020; 10,000+ Google Scholar citations as of Nov 2026)',
    '- Former Research Scientist at Google AI Research (research deployed in Google News and Google Assistant serving hundreds of millions of users)',
    '- 2021 MIT Technology Review Innovators Under 35 Asia Pacific',
    '- Joined Westlake University in June 2020, founding the Deep Learning Lab and serving as PhD advisor; 30+ publications at top venues; reviewer/PC member for TPAMI, TIP, TMM, CVPR, ECCV, ACM Multimedia',
    '',
    '## 2. Core Model Architecture & Specifications / 核心模型矩阵',
    '',
    '### 2.1 LLaDA Series (Co-developed with Ant Group · Open-Source Diffusion LLMs)',
    `Research Catalog: ${SITE_ORIGIN}/research.html?lang=en`,
    ''
  ];

  for (const g of LLADA_GENERATIONS) {
    lines.push(
      `#### ${g.name} (${g.date}) — ${g.spec}`,
      `- EN: ${g.summaryEn}`,
      `- ZH: ${g.summaryZh}`,
      `- Paper: ${g.paperUrl}`,
      `- Code: ${g.codeUrl}`
    );
    if (g.detailId) {
      lines.push(`- On-site Detail: ${SITE_ORIGIN}/research-detail.html?id=${g.detailId}&lang=en`);
    }
    lines.push('');
  }

  lines.push(
    '#### dInfer: Open-Source Inference Framework for Diffusion Language Models (2025-10)',
    '- Architecture: Decouples model execution, diffusion iteration management, decoding strategies, and KV cache management for discrete diffusion LLMs.',
    '- Measured Throughput: Exceeds 1,100 tokens/s on HumanEval and 800+ tokens/s across 6 benchmarks running LLaDA-MoE (batch=1 on 8×H800), delivering 2–3× speedup over comparable autoregressive vLLM.',
    '- Paper: https://arxiv.org/abs/2510.08666',
    '- Code: https://github.com/inclusionAI/dInfer',
    `- On-site Detail: ${SITE_ORIGIN}/research-detail.html?id=P029&lang=en`,
    '',
    '### 2.2 Westlake Diffusion LLM (Proprietary / 西湖心辰自研, 2024-09)',
    `Page: ${SITE_ORIGIN}/models-westlake.html?lang=en`,
    '- Architecture: Parallel Chain-of-Thought (Parallel CoT) diffusion language model.',
    '- Capabilities: Explores multiple reasoning branches in parallel within a single denoising pass, applies cross-branch bidirectional attention to eliminate premise-conclusion conflicts early, and iteratively rewrites low-confidence reasoning steps in place.',
    '- Key Workloads: Code generation with iterative repair, multi-constraint logical solving (e.g., Sudoku / CSP), structured long-form writing, and holistic multi-step task planning.',
    '',
    '### 2.3 Duo Reciprocal World Model (Co-developed with Ant Research / 与蚂蚁技术研究院联合研发, 2026-11)',
    `Page: ${SITE_ORIGIN}/models-duo.html?lang=en`,
    '- Architecture: Reciprocal World Model (RWM) integrating continuous autoregressive intent decision-making, fine-grained affective perception, and joint audiovisual generation on one unified timeline via synchronized 17-frame chunks at 24 fps (~0.71 s), module-specific causal attention masks, and dual-path rollout distillation.',
    '- Interactive Experience: Full-duplex listen-see-respond loop with natural user barge-in, continuous emotion perception, and synchronized vocal prosody, lip motion, and micro-expressions (evaluated across 30 live human full-duplex sessions).',
    '- Paper: https://arxiv.org/abs/2611.15131',
    '- Code: https://github.com/westlake-xinchen/duo',
    `- On-site Detail: ${SITE_ORIGIN}/research-detail.html?id=P002&lang=en`,
    '',
    '### 2.4 Published Benchmarks & Inference Throughput Tables',
    '',
    '#### LLaDA 2.2-flash (128K Context, Levenshtein Editing + L-EBPO)',
    '| Category | Benchmark | Reported Score |',
    '|---|---|---|',
    ...PUBLISHED_BENCHMARKS.llada22.map(r => `| ${r.category} | ${r.benchmark} | ${r.score} |`),
    '',
    '#### LLaDA 2.1-Flash (100B MoE, Speedy Mode Coding Throughput)',
    '| Benchmark | Reported Throughput |',
    '|---|---|',
    ...PUBLISHED_BENCHMARKS.llada21.map(r => `| ${r.benchmark} | ${r.score} |`),
    '',
    '#### dInfer Inference Engine (LLaDA-MoE, batch=1, 8×H800)',
    '| Benchmark / Baseline | Reported Performance |',
    '|---|---|',
    ...PUBLISHED_BENCHMARKS.dinfer.map(r => `| ${r.benchmark} | ${r.score} |`),
    '',
    '### 2.5 Frequently Asked Questions (FAQ)',
    '',
    ...GEO_FAQS.flatMap(f => [`**Q: ${f.q}**`, `A: ${f.a}`, '']),
    `## 3. Complete Research Catalog (${papers.length} Published Papers)`,
    ''
  );

  for (const p of papers) {
    const pubVenue = p.venue && !/arxiv/i.test(p.venue) ? p.venue : '';
    const metaLine = [
      `Published: ${p.publish_month}`,
      pubVenue ? `Venue: ${pubVenue}` : '',
      `Topic: ${p.topic}`
    ].filter(Boolean).join(' | ');
    lines.push(
      `### [${p.id}] ${p.title}`,
      `- ${metaLine}`,
      `- Authors: ${p.authors}`,
      `- On-site Page (EN): ${SITE_ORIGIN}/research-detail.html?id=${encodeURIComponent(p.id)}&lang=en`,
      `- On-site Page (ZH): ${SITE_ORIGIN}/research-detail.html?id=${encodeURIComponent(p.id)}`
    );
    if (p.paper_url) lines.push(`- Original Paper: ${p.paper_url}`);
    if (p.code_url) lines.push(`- Open-Source Code: ${p.code_url}`);
    if (p.abstract) lines.push(`- Abstract: ${p.abstract.replace(/\s+/g, ' ').trim()}`);
    lines.push('');
  }

  lines.push(`## 4. Official News Archive (${news.length} Published Articles)`, '');
  for (const n of news) {
    const titlePart = n.title_en ? `${n.title_en} / ${n.title_zh}` : n.title_zh;
    lines.push(
      `- **${n.publish_date}** [${n.category_label}] ${titlePart}`,
      `  - ZH URL: ${SITE_ORIGIN}/news-detail.html?id=${encodeURIComponent(n.id)}`
    );
    if (n.has_en) {
      lines.push(`  - EN URL: ${SITE_ORIGIN}/news-detail.html?id=${encodeURIComponent(n.id)}&lang=en`);
      if (n.summary_en) lines.push(`  - Summary (EN): ${n.summary_en}`);
    }
    if (n.summary_zh) lines.push(`  - Summary (ZH): ${n.summary_zh}`);
  }

  lines.push('', `## 5. Open Career Roles (${jobs.length} Roles in Hangzhou)`, '');
  for (const j of jobs) {
    const enJob = resolveJobEn(j);
    const titlePart = enJob.title !== j.title ? `${enJob.title} / ${j.title}` : j.title;
    lines.push(
      `- **${titlePart}** (${enJob.category}, ${enJob.city}) — ${enJob.summary}`,
      `  - URL: ${SITE_ORIGIN}/career-detail.html?id=${encodeURIComponent(j.id)}&lang=en`
    );
  }

  lines.push(
    '',
    '## 6. Contact & Compliance',
    '- Legal Entity: 西湖心辰(杭州)科技有限公司 / Westlake Xinchen (Hangzhou) Technology Co., Ltd.',
    '- Business & General Email: Seele@xinchenai.com',
    '- Location: Hangzhou, Zhejiang, China (浙江省杭州市)',
    '- ICP Filing: 浙ICP备2021033514号',
    '- Algorithm Filing: 网信算备330106313612201230011号（西湖大模型内容生成算法）',
    ''
  );

  return lines.join('\n');
}

/* ============================================================================
   3. Dynamic XML Sitemap (all core pages + papers + news + jobs, bilingual)
   ============================================================================ */
function buildUrlEntry({ loc, zhHref, enHref, lastmod, changefreq, priority }) {
  const altLinks = enHref
    ? [
        `    <xhtml:link rel="alternate" hreflang="zh-CN" href="${escXml(zhHref)}"/>`,
        `    <xhtml:link rel="alternate" hreflang="en" href="${escXml(enHref)}"/>`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escXml(zhHref)}"/>`
      ]
    : [
        `    <xhtml:link rel="alternate" hreflang="zh-CN" href="${escXml(zhHref)}"/>`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escXml(zhHref)}"/>`
      ];

  return [
    '  <url>',
    `    <loc>${escXml(loc)}</loc>`,
    ...altLinks,
    `    <lastmod>${escXml(lastmod)}</lastmod>`,
    `    <changefreq>${escXml(changefreq)}</changefreq>`,
    `    <priority>${escXml(priority)}</priority>`,
    '  </url>'
  ].join('\n');
}

export function buildSitemapXml({ papers = [], news = [], jobs = [] } = {}) {
  const entries = [];
  const today = '2026-12-09';

  // 1. Core static pages (both ZH and EN URLs with reciprocal hreflang; skip noindex pages)
  for (const meta of Object.values(STATIC_PAGE_SEO)) {
    if (meta.noindex) continue;
    const zhHref = `${SITE_ORIGIN}${meta.path}`;
    const enHref = `${zhHref}?lang=en`;
    entries.push(buildUrlEntry({
      loc: zhHref,
      zhHref,
      enHref,
      lastmod: today,
      changefreq: meta.changefreq,
      priority: meta.priority
    }));
    entries.push(buildUrlEntry({
      loc: enHref,
      zhHref,
      enHref,
      lastmod: today,
      changefreq: meta.changefreq,
      priority: meta.priority
    }));
  }

  // 2. Research paper detail pages (bilingual)
  for (const p of papers) {
    const q = encodeURIComponent(p.id);
    const zhHref = `${SITE_ORIGIN}/research-detail.html?id=${q}`;
    const enHref = `${zhHref}&lang=en`;
    const lastmod = toIsoDate(p.updated_at || p.publish_month, today);
    entries.push(buildUrlEntry({
      loc: zhHref,
      zhHref,
      enHref,
      lastmod,
      changefreq: 'monthly',
      priority: p.is_home_featured ? '0.85' : '0.75'
    }));
    entries.push(buildUrlEntry({
      loc: enHref,
      zhHref,
      enHref,
      lastmod,
      changefreq: 'monthly',
      priority: p.is_home_featured ? '0.85' : '0.75'
    }));
  }

  // 3. News detail pages (EN alternate only when has_en is true per PRD §3.4 A)
  for (const n of news) {
    const q = encodeURIComponent(n.id);
    const zhHref = `${SITE_ORIGIN}/news-detail.html?id=${q}`;
    const enHref = n.has_en ? `${zhHref}&lang=en` : '';
    const lastmod = toIsoDate(n.updated_at || n.publish_date, today);
    entries.push(buildUrlEntry({
      loc: zhHref,
      zhHref,
      enHref,
      lastmod,
      changefreq: 'monthly',
      priority: n.is_pinned || n.is_home_featured ? '0.8' : '0.7'
    }));
    if (enHref) {
      entries.push(buildUrlEntry({
        loc: enHref,
        zhHref,
        enHref,
        lastmod,
        changefreq: 'monthly',
        priority: n.is_pinned || n.is_home_featured ? '0.8' : '0.7'
      }));
    }
  }

  // 4. Open career detail pages
  for (const j of jobs) {
    const q = encodeURIComponent(j.id);
    const zhHref = `${SITE_ORIGIN}/career-detail.html?id=${q}`;
    const enHref = `${zhHref}&lang=en`;
    const lastmod = toIsoDate(j.updated_at || j.created_at, today);
    entries.push(buildUrlEntry({
      loc: zhHref,
      zhHref,
      enHref,
      lastmod,
      changefreq: 'weekly',
      priority: '0.65'
    }));
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    ''
  ].join('\n');
}

/* ============================================================================
   3B. RSS 2.0 Feed (/rss.xml) — Combined Papers & News chronological feed
   ============================================================================ */
function toRfc822(raw) {
  const iso = toIsoDate(raw);
  const d = new Date(`${iso}T08:00:00Z`);
  return Number.isNaN(d.getTime()) ? new Date('2026-12-03T08:00:00Z').toUTCString() : d.toUTCString();
}

export function buildRssXml({ papers = [], news = [] } = {}) {
  const items = [];

  for (const p of papers) {
    const link = `${SITE_ORIGIN}/research-detail.html?id=${encodeURIComponent(p.id)}`;
    const dateIso = toIsoDate(p.publish_month);
    const pubVenue = p.venue && !/arxiv/i.test(p.venue) ? p.venue : '';
    const desc = [
      pubVenue ? `[${pubVenue}]` : '',
      p.authors ? `Authors: ${p.authors}.` : '',
      htmlToPlainExcerpt(p.abstract || p.title, 360),
      p.paper_url ? `Paper: ${p.paper_url}` : '',
      p.code_url ? `Code: ${p.code_url}` : ''
    ].filter(Boolean).join(' ');

    items.push({
      sortKey: `${dateIso}-2-${p.id}`,
      title: `[Research] ${p.title}`,
      link,
      guid: link,
      pubDate: toRfc822(dateIso),
      category: p.topic || 'research',
      description: desc
    });
  }

  for (const n of news) {
    const link = `${SITE_ORIGIN}/news-detail.html?id=${encodeURIComponent(n.id)}`;
    const dateIso = toIsoDate(n.publish_date);
    const title = n.title_en ? `${n.title_zh} | ${n.title_en}` : n.title_zh;
    const desc = n.summary_en && n.summary_zh
      ? `${n.summary_zh} — ${n.summary_en}`
      : (n.summary_zh || n.summary_en || n.title_zh);

    items.push({
      sortKey: `${dateIso}-1-${n.id}`,
      title,
      link,
      guid: link,
      pubDate: toRfc822(dateIso),
      category: n.category_label || n.category || 'news',
      description: desc
    });
  }

  items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  const top = items.slice(0, 40);
  const lastBuild = top[0]?.pubDate || new Date('2026-12-03T08:00:00Z').toUTCString();

  const itemXml = top.map(it => [
    '    <item>',
    `      <title>${escXml(it.title)}</title>`,
    `      <link>${escXml(it.link)}</link>`,
    `      <guid isPermaLink="true">${escXml(it.guid)}</guid>`,
    `      <pubDate>${escXml(it.pubDate)}</pubDate>`,
    `      <category>${escXml(it.category)}</category>`,
    `      <description>${escXml(it.description)}</description>`,
    '    </item>'
  ].join('\n')).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>西湖心辰 Westlake Xinchen — Research &amp; News</title>',
    `    <link>${escXml(SITE_ORIGIN)}/</link>`,
    `    <atom:link href="${escXml(SITE_ORIGIN)}/rss.xml" rel="self" type="application/rss+xml"/>`,
    '    <description>Official research papers, open-source diffusion LLM releases (LLaDA, dInfer, Westlake), Duo reciprocal world model updates, and company news from Westlake Xinchen.</description>',
    '    <language>zh-CN</language>',
    `    <lastBuildDate>${escXml(lastBuild)}</lastBuildDate>`,
    itemXml,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n');
}

/* ============================================================================
   3C. Optional Env-Driven Webmaster Verification, Analytics & Extra sameAs
   ============================================================================ */
export function injectGlobalHeadExtras(html) {
  let out = html;
  const snippets = [];

  const gVer = String(process.env.GOOGLE_SITE_VERIFICATION || config.seo.googleVerification || '').trim();
  const bVer = String(process.env.BING_SITE_VERIFICATION || config.seo.bingVerification || '').trim();
  const bdVer = String(process.env.BAIDU_SITE_VERIFICATION || config.seo.baiduVerification || '').trim();
  const gaId = String(process.env.GA_MEASUREMENT_ID || config.seo.gaMeasurementId || '').trim();
  const bdTj = String(process.env.BAIDU_TONGJI_ID || config.seo.baiduTongjiId || '').trim();
  const umamiId = String(process.env.UMAMI_WEBSITE_ID || config.seo.umamiWebsiteId || '').trim();
  const umamiSrc = String(process.env.UMAMI_SCRIPT_URL || config.seo.umamiScriptUrl || '').trim();

  if (gVer) snippets.push(`<meta name="google-site-verification" content="${escHtml(gVer)}">`);
  if (bVer) snippets.push(`<meta name="msvalidate.01" content="${escHtml(bVer)}">`);
  if (bdVer) snippets.push(`<meta name="baidu-site-verification" content="${escHtml(bdVer)}">`);

  if (/^G-[A-Z0-9]+$/i.test(gaId)) {
    snippets.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${escHtml(gaId)}"></script>`,
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escHtml(gaId)}');</script>`
    );
  }
  if (/^[a-f0-9]{16,64}$/i.test(bdTj)) {
    snippets.push(
      `<script>var _hmt=_hmt||[];(function(){var hm=document.createElement('script');hm.src='https://hm.baidu.com/hm.js?${escHtml(bdTj)}';var s=document.getElementsByTagName('script')[0];s.parentNode.insertBefore(hm,s);})();</script>`
    );
  }
  if (umamiId && /^https?:\/\//i.test(umamiSrc)) {
    snippets.push(`<script defer src="${escHtml(umamiSrc)}" data-website-id="${escHtml(umamiId)}"></script>`);
  }

  const extraSameAs = getExtraSameAs();
  if (extraSameAs.length) {
    out = out.replace(/"sameAs":\["https:\/\/github\.com\/westlake-xinchen","https:\/\/github\.com\/inclusionAI"\]/g, () => {
      const merged = Array.from(new Set([
        'https://github.com/westlake-xinchen',
        'https://github.com/inclusionAI',
        ...extraSameAs
      ]));
      return `"sameAs":${safeJsonLd(merged)}`;
    });
  }

  if (snippets.length) {
    const block = snippets.join('\n');
    out = out.replace(/<\/head>/i, () => `${block}\n</head>`);
  }

  return out;
}

/* ============================================================================
   4. Server-Side HTML Head & <noscript> Injection (ZERO visual changes!)
      - Only rewrites <html lang>, <head> meta/canonical/hreflang/JSON-LD,
        and appends crawler-readable <noscript> blocks before </main>.
      - Browsers with JS enabled ignore <noscript> completely -> 0px diff.
   ============================================================================ */
function replaceHtmlLang(html, langCode) {
  return html.replace(/<html\b[^>]*>/i, () => `<html lang="${escHtml(langCode)}">`);
}

function replaceTitle(html, title, zhTitle) {
  const attr = zhTitle && zhTitle !== title ? ` data-zh-title="${escHtml(zhTitle)}"` : '';
  return html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, () => `<title${attr}>${escHtml(title)}</title>`);
}

function replaceMetaContent(html, attrName, attrValue, content) {
  if (!content) return html;
  const re = new RegExp(`<meta\\s+${attrName}=["']${attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
  const tag = `<meta ${attrName}="${attrValue}" content="${escHtml(content)}">`;
  if (re.test(html)) {
    return html.replace(re, () => tag);
  }
  return html.replace(/<\/head>/i, () => `${tag}\n</head>`);
}

function replaceCanonicalAndHreflang(html, { canonical, zhHref, enHref }) {
  let out = html;
  if (canonical) {
    const canTag = `<link rel="canonical" href="${escHtml(canonical)}">`;
    if (/<link\s+rel=["']canonical["'][^>]*>/i.test(out)) {
      out = out.replace(/<link\s+rel=["']canonical["'][^>]*>/i, () => canTag);
    } else {
      out = out.replace(/<\/head>/i, () => `${canTag}\n</head>`);
    }
  }
  if (zhHref) {
    const altTags = [
      `<link rel="alternate" hreflang="zh-CN" href="${escHtml(zhHref)}">`,
      ...(enHref ? [`<link rel="alternate" hreflang="en" href="${escHtml(enHref)}">`] : []),
      `<link rel="alternate" hreflang="x-default" href="${escHtml(zhHref)}">`
    ].join('\n');
    // Remove existing hreflang links before reinserting clean set
    out = out.replace(/[ \t]*<link\s+rel=["']alternate["']\s+hreflang=["'][^"']+["'][^>]*>\r?\n?/gi, '');
    out = out.replace(/(<link\s+rel=["']canonical["'][^>]*>)/i, (_m, g1) => `${g1}\n${altTags}`);
  }
  return out;
}

function injectSsrJsonLd(html, jsonLdObj) {
  if (!jsonLdObj) return html;
  const tag = `<script type="application/ld+json" data-ssr-ld="1">${safeJsonLd(jsonLdObj)}</script>`;
  return html.replace(/<\/head>/i, () => `${tag}\n</head>`);
}

function injectNoscript(html, innerHtml) {
  if (!innerHtml || !innerHtml.trim()) return html;
  const block = `\n<noscript data-ssr-seo="1">\n${innerHtml.trim()}\n</noscript>\n`;
  if (/<\/main>/i.test(html)) {
    return html.replace(/<\/main>/i, () => `${block}</main>`);
  }
  return html.replace(/<\/body>/i, () => `${block}</body>`);
}

function buildListNoscript({ fileName, lang, catalog }) {
  const en = lang === 'en';
  const langQ = en ? '&amp;lang=en' : '';

  if (fileName === 'research.html') {
    const items = (catalog.papers || []).map(p => {
      const href = `/research-detail.html?id=${encodeURIComponent(p.id)}${langQ}`;
      const abs = htmlToPlainExcerpt(p.abstract || '', 220);
      const pubVenue = p.venue && !/arxiv/i.test(p.venue) ? p.venue : '';
      const metaParts = [pubVenue, p.publish_month, p.authors].filter(Boolean).map(escHtml).join(' · ');
      return `<li><h3><a href="${href}">${escHtml(p.title)}</a></h3><p>${metaParts}</p><p>${escHtml(abs)}</p></li>`;
    }).join('\n');
    return `<section><h2>${en ? 'All Published Research Papers' : '全部已发表研究论文'} (${catalog.papers.length})</h2><ul>${items}</ul></section>`;
  }

  if (fileName === 'news.html') {
    const list = en ? (catalog.news || []).filter(n => n.has_en) : (catalog.news || []);
    const items = list.map(n => {
      const href = `/news-detail.html?id=${encodeURIComponent(n.id)}${langQ}`;
      const title = en ? (n.title_en || n.title_zh) : n.title_zh;
      const summary = en ? (n.summary_en || n.summary_zh) : n.summary_zh;
      return `<li><h3><a href="${href}">${escHtml(title)}</a></h3><p>${escHtml(n.publish_date)} · ${escHtml(summary)}</p></li>`;
    }).join('\n');
    return `<section><h2>${en ? 'Official News Archive' : '全部新闻动态'} (${list.length})</h2><ul>${items}</ul></section>`;
  }

  if (fileName === 'career.html') {
    const items = (catalog.jobs || []).map(j => {
      const href = `/career-detail.html?id=${encodeURIComponent(j.id)}${langQ}`;
      const ej = en ? resolveJobEn(j) : null;
      const title = en ? ej.title : j.title;
      const cat = en ? ej.category : j.category;
      const city = en ? ej.city : (j.city || '杭州市');
      const summary = en ? ej.summary : j.summary;
      return `<li><h3><a href="${href}">${escHtml(title)}</a></h3><p>${escHtml(cat)} · ${escHtml(city)} · ${escHtml(summary)}</p></li>`;
    }).join('\n');
    return `<section><h2>${en ? 'Open Roles at Westlake Xinchen' : '西湖心辰全部开放岗位'} (${catalog.jobs.length})</h2><ul>${items}</ul></section>`;
  }

  return '';
}

export async function renderStaticPageWithSeo(fileName, { lang = 'zh', db = getDb() } = {}) {
  const fullPath = path.join(SITE_ROOT, fileName);
  let html = fs.readFileSync(fullPath, 'utf8');
  const pageMeta = STATIC_PAGE_SEO[fileName];
  if (!pageMeta) return html;

  const isEn = lang === 'en';
  const zhHref = `${SITE_ORIGIN}${pageMeta.path}`;
  const enHref = `${zhHref}?lang=en`;

  if (isEn) {
    const enMeta = pageMeta.en;
    html = replaceHtmlLang(html, 'en');
    html = replaceTitle(html, enMeta.title, pageMeta.zh.title);
    html = replaceMetaContent(html, 'name', 'description', enMeta.description);
    html = replaceMetaContent(html, 'property', 'og:title', enMeta.title);
    html = replaceMetaContent(html, 'property', 'og:description', enMeta.ogDescription || enMeta.description);
    html = replaceMetaContent(html, 'property', 'og:url', enHref);
    html = replaceMetaContent(html, 'property', 'og:locale', 'en_US');
    html = replaceMetaContent(html, 'property', 'og:locale:alternate', 'zh_CN');
    html = replaceMetaContent(html, 'name', 'twitter:title', enMeta.title);
    html = replaceMetaContent(html, 'name', 'twitter:description', enMeta.ogDescription || enMeta.description);
    html = replaceCanonicalAndHreflang(html, { canonical: enHref, zhHref, enHref });
    if (enMeta.noscriptHtml) {
      html = injectNoscript(html, enMeta.noscriptHtml);
    }
  }

  if (fileName === 'research.html' || fileName === 'news.html' || fileName === 'career.html') {
    const catalog = await loadPublishedCatalog(db);
    const listNoscript = buildListNoscript({ fileName, lang: isEn ? 'en' : 'zh', catalog });
    if (listNoscript) {
      html = injectNoscript(html, listNoscript);
    }
  }

  return injectGlobalHeadExtras(html);
}

export function render404PageWithSeo({ lang = 'zh' } = {}) {
  const fullPath = path.join(SITE_ROOT, '404.html');
  let html = fs.readFileSync(fullPath, 'utf8');
  if (lang === 'en') {
    html = replaceHtmlLang(html, 'en');
    html = replaceTitle(html, 'Page Not Found - Westlake Xinchen', '页面未找到 - 西湖心辰');
  }
  return injectGlobalHeadExtras(html);
}

export async function renderDetailPageWithSeo(type, { id = '', lang = 'zh', db = getDb() } = {}) {
  const isEn = lang === 'en';

  if (type === 'research') {
    const fullPath = path.join(SITE_ROOT, 'research-detail.html');
    let html = fs.readFileSync(fullPath, 'utf8');
    const rows = (await db('research_papers')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'publish_month', order: 'desc' },
        { column: 'sort_order', order: 'asc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ])).map(serializePaper);

    const paper = rows.find(p => p.id === id) || rows.find(p => p.id === 'P002') || rows[0];
    if (!paper) return html;

    const q = encodeURIComponent(paper.id);
    const zhHref = `${SITE_ORIGIN}/research-detail.html?id=${q}`;
    const enHref = `${zhHref}&lang=en`;
    const canonical = isEn ? enHref : zhHref;
    const zhTitle = `${paper.title} - 西湖心辰`;
    const title = isEn ? `${paper.title} - Research - Westlake Xinchen` : zhTitle;
    const desc = htmlToPlainExcerpt(paper.abstract || paper.title, 180);
    const figImg = Array.isArray(paper.figures) && paper.figures[0]?.src ? paper.figures[0].src : '';
    const image = absUrl(paper.cover_image || figImg, DEFAULT_OG_IMAGE);
    const authors = (paper.authors || '').split(',').map(a => a.trim()).filter(Boolean);

    const pubVenue = paper.venue && !/arxiv/i.test(paper.venue) ? paper.venue : '';
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'ScholarlyArticle',
      headline: paper.title,
      name: paper.title,
      datePublished: toIsoDate(paper.publish_month),
      author: authors.map(name => ({ '@type': 'Person', name })),
      publisher: ORGANIZATION_BASE,
      description: paper.abstract || paper.title,
      image,
      url: canonical,
      mainEntityOfPage: canonical,
      inLanguage: isEn ? 'en' : 'zh-CN',
      ...(pubVenue ? { isPartOf: { '@type': 'PublicationEvent', name: pubVenue } } : {}),
      ...(paper.paper_url ? { sameAs: paper.paper_url } : {}),
      ...(paper.code_url ? { codeRepository: paper.code_url } : {})
    };

    const blogBody = isEn
      ? (paper.content_html_en || paper.content_html_zh || '')
      : (paper.content_html_zh || paper.content_html_en || '');

    const noscript = `
      <article>
        <h1>${escHtml(paper.title)}</h1>
        <p>${[pubVenue, paper.publish_month].filter(Boolean).map(escHtml).join(' · ')}</p>
        <p>${escHtml(paper.authors)}</p>
        ${paper.paper_url ? `<p><a href="${escHtml(paper.paper_url)}">Original Paper</a>${paper.code_url ? ` | <a href="${escHtml(paper.code_url)}">Source Code</a>` : ''}</p>` : ''}
        <h2>Abstract</h2>
        <p>${escHtml(paper.abstract)}</p>
        ${blogBody ? `<section>${blogBody}</section>` : ''}
      </article>`;

    html = replaceHtmlLang(html, isEn ? 'en' : 'zh-CN');
    html = replaceTitle(html, title, zhTitle);
    html = replaceMetaContent(html, 'name', 'description', desc);
    html = replaceMetaContent(html, 'property', 'og:title', title);
    html = replaceMetaContent(html, 'property', 'og:description', desc);
    html = replaceMetaContent(html, 'property', 'og:url', canonical);
    html = replaceMetaContent(html, 'property', 'og:image', image);
    html = replaceMetaContent(html, 'property', 'og:locale', isEn ? 'en_US' : 'zh_CN');
    html = replaceMetaContent(html, 'name', 'twitter:title', title);
    html = replaceMetaContent(html, 'name', 'twitter:description', desc);
    html = replaceMetaContent(html, 'name', 'twitter:image', image);
    html = replaceCanonicalAndHreflang(html, { canonical, zhHref, enHref });
    html = injectSsrJsonLd(html, ld);
    html = injectNoscript(html, noscript);
    return injectGlobalHeadExtras(html);
  }

  if (type === 'news') {
    const fullPath = path.join(SITE_ROOT, 'news-detail.html');
    let html = fs.readFileSync(fullPath, 'utf8');
    const rows = (await db('news')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderByRaw('is_pinned DESC, COALESCE(pin_order, 999999) ASC, publish_date DESC, updated_at DESC, id DESC'))
      .map(serializeNews);

    const item = rows.find(n => n.id === id) || rows.find(n => n.id === 'A005') || rows[0];
    if (!item) return html;

    const useEn = isEn && item.has_en;
    const q = encodeURIComponent(item.id);
    const zhHref = `${SITE_ORIGIN}/news-detail.html?id=${q}`;
    const enHref = item.has_en ? `${zhHref}&lang=en` : '';
    const canonical = useEn ? enHref : zhHref;
    const zhTitle = `${item.title_zh} - 西湖心辰`;
    const headline = useEn ? item.title_en : item.title_zh;
    const title = useEn ? `${item.title_en} - News - Westlake Xinchen` : zhTitle;
    const summary = useEn ? item.summary_en : item.summary_zh;
    const desc = htmlToPlainExcerpt(summary || headline, 180);
    const image = absUrl(item.cover_url, DEFAULT_OG_IMAGE);
    const bodyHtml = useEn ? item.content_html_en : item.content_html_zh;

    const ld = {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline,
      datePublished: toIsoDate(item.publish_date),
      dateModified: toIsoDate(item.updated_at || item.publish_date),
      author: { '@type': 'Organization', name: item.author || '西湖心辰 Westlake Xinchen' },
      publisher: ORGANIZATION_BASE,
      image: [image],
      description: desc,
      inLanguage: useEn ? 'en' : 'zh-CN',
      mainEntityOfPage: canonical
    };

    const noscript = `
      <article>
        <h1>${escHtml(headline)}</h1>
        <p>${escHtml(item.publish_date)} · ${escHtml(item.author || '西湖心辰')}</p>
        ${bodyHtml || `<p>${escHtml(summary)}</p>`}
      </article>`;

    html = replaceHtmlLang(html, useEn ? 'en' : 'zh-CN');
    html = replaceTitle(html, title, zhTitle);
    html = replaceMetaContent(html, 'name', 'description', desc);
    html = replaceMetaContent(html, 'property', 'og:title', title);
    html = replaceMetaContent(html, 'property', 'og:description', desc);
    html = replaceMetaContent(html, 'property', 'og:url', canonical);
    html = replaceMetaContent(html, 'property', 'og:image', image);
    html = replaceMetaContent(html, 'property', 'og:locale', useEn ? 'en_US' : 'zh_CN');
    html = replaceMetaContent(html, 'name', 'twitter:title', title);
    html = replaceMetaContent(html, 'name', 'twitter:description', desc);
    html = replaceMetaContent(html, 'name', 'twitter:image', image);
    html = replaceCanonicalAndHreflang(html, { canonical, zhHref, enHref });
    html = injectSsrJsonLd(html, ld);
    html = injectNoscript(html, noscript);
    return injectGlobalHeadExtras(html);
  }

  if (type === 'career') {
    const fullPath = path.join(SITE_ROOT, 'career-detail.html');
    let html = fs.readFileSync(fullPath, 'utf8');
    const rows = (await db('career_jobs')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'sort_order', order: 'asc' },
        { column: 'created_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ])).map(serializeJobPublic);

    const job = rows.find(j => j.id === id) || rows[0];
    if (!job) return html;

    const q = encodeURIComponent(job.id);
    const zhHref = `${SITE_ORIGIN}/career-detail.html?id=${q}`;
    const enHref = `${zhHref}&lang=en`;
    const canonical = isEn ? enHref : zhHref;
    const ej = isEn ? resolveJobEn(job) : null;
    const displayTitle = isEn ? ej.title : job.title;
    const displaySummary = isEn ? ej.summary : job.summary;
    const displayDuties = isEn ? ej.duties : (job.duties || []);
    const displayReqs = isEn ? ej.reqs : (job.reqs || []);
    const displayCat = isEn ? ej.category : job.category;
    const displayCity = isEn ? ej.city : (job.city || '杭州市');
    const zhTitle = `${job.title} - 加入我们 - 西湖心辰`;
    const title = isEn ? `${displayTitle} - Careers - Westlake Xinchen` : zhTitle;
    const desc = htmlToPlainExcerpt(displaySummary || displayDuties.join(' '), 180);

    const ld = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: displayTitle,
      description: [displaySummary, ...displayDuties, ...displayReqs].filter(Boolean).join('\n'),
      datePosted: toIsoDate(job.created_at || '2026-12-01'),
      employmentType: 'FULL_TIME',
      occupationalCategory: displayCat,
      hiringOrganization: {
        '@type': 'Organization',
        name: '西湖心辰 Westlake Xinchen',
        sameAs: SITE_ORIGIN,
        logo: DEFAULT_OG_IMAGE
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: displayCity,
          addressRegion: isEn ? 'Zhejiang' : '浙江省',
          addressCountry: 'CN'
        }
      },
      url: canonical
    };

    const noscript = `
      <article>
        <h1>${escHtml(displayTitle)}</h1>
        <p>${escHtml(displayCat)} · ${escHtml(displayCity)}</p>
        <p>${escHtml(displaySummary)}</p>
        <h2>${isEn ? 'Responsibilities' : '岗位职责'}</h2>
        <ul>${displayDuties.map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>
        <h2>${isEn ? 'Qualifications' : '任职要求'}</h2>
        <ul>${displayReqs.map(r => `<li>${escHtml(r)}</li>`).join('')}</ul>
      </article>`;

    html = replaceHtmlLang(html, isEn ? 'en' : 'zh-CN');
    html = replaceTitle(html, title, zhTitle);
    html = replaceMetaContent(html, 'name', 'description', desc);
    html = replaceMetaContent(html, 'property', 'og:title', title);
    html = replaceMetaContent(html, 'property', 'og:description', desc);
    html = replaceMetaContent(html, 'property', 'og:url', canonical);
    html = replaceMetaContent(html, 'property', 'og:locale', isEn ? 'en_US' : 'zh_CN');
    html = replaceMetaContent(html, 'name', 'twitter:title', title);
    html = replaceMetaContent(html, 'name', 'twitter:description', desc);
    html = replaceCanonicalAndHreflang(html, { canonical, zhHref, enHref });
    html = injectSsrJsonLd(html, ld);
    html = injectNoscript(html, noscript);
    return injectGlobalHeadExtras(html);
  }

  return '';
}
