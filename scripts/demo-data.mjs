/**
 * Génère un jeu de données de démonstration dans public/data/stars.json.
 * Utile pour développer l'interface avant de configurer le token GitHub.
 *
 *   node scripts/demo-data.mjs
 */

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const OUT_FILE = join(process.cwd(), 'public/data/stars.json')

const COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Rust: '#dea584',
  Python: '#3572A5',
  Go: '#00ADD8',
  Zig: '#ec915c',
  'C++': '#f34b7d',
  'Vim Script': '#199f4b',
}

const now = Date.now()
const daysAgo = (days) => new Date(now - days * 86_400_000).toISOString()

const lists = [
  { slug: 'frontend', name: 'Frontend', description: 'UI, frameworks et design systems' },
  { slug: 'backend', name: 'Backend & Outils', description: 'Runtimes, serveurs et CLI' },
  { slug: 'ai', name: 'IA & Data', description: 'LLM, ML et expérimentations' },
  { slug: 'explore', name: 'À explorer', description: 'Pépites à tester un jour' },
  { slug: 'tools', name: 'Dev tools', description: 'Éditeurs, terminaux, linters' },
]

const repos = [
  ['facebook/react', 'The library for web and native user interfaces.', 238_000, 49_000, 'TypeScript', ['react', 'ui', 'library'], 1, 12, ['frontend']],
  ['vercel/next.js', 'The React framework for the web.', 136_000, 29_000, 'JavaScript', ['nextjs', 'react', 'ssr'], 0, 58, ['frontend']],
  ['tailwindlabs/tailwindcss', 'A utility-first CSS framework for rapid UI development.', 90_000, 4_800, 'TypeScript', ['css', 'tailwind', 'design'], 2, 100, ['frontend']],
  ['vitejs/vite', 'Next generation frontend tooling. It is fast.', 76_000, 6_900, 'TypeScript', ['bundler', 'dev-server', 'esm'], 1, 84, ['frontend']],
  ['shadcn-ui/ui', 'Beautifully designed components that you can copy and paste into your apps.', 101_000, 6_800, 'TypeScript', ['components', 'radix-ui', 'tailwind'], 2, 112, ['frontend']],
  ['pmndrs/zustand', 'Bear necessities for state management in React.', 54_000, 1_700, 'TypeScript', ['react', 'state-management', 'hooks'], 4, 153, ['frontend']],
  ['framer/motion', 'A modern animation library for React and JavaScript.', 30_000, 1_100, 'TypeScript', ['animation', 'react', 'gestures'], 3, 39, ['frontend']],
  ['microsoft/TypeScript', 'TypeScript is a superset of JavaScript that compiles to clean JavaScript output.', 110_000, 13_000, 'TypeScript', ['typescript', 'language', 'compiler'], 1, 333, ['frontend']],

  ['nodejs/node', 'Node.js JavaScript runtime.', 113_000, 32_000, 'JavaScript', ['nodejs', 'runtime', 'javascript'], 0, 193, ['backend']],
  ['oven-sh/bun', 'Incredibly fast JavaScript runtime, bundler, test runner, and package manager — all in one.', 83_000, 3_400, 'Zig', ['javascript', 'runtime', 'bundler'], 0, 42, ['backend', 'tools']],
  ['denoland/deno', 'A modern runtime for JavaScript and TypeScript.', 104_000, 5_700, 'Rust', ['deno', 'runtime', 'typescript'], 1, 203, ['backend']],
  ['tiangolo/fastapi', 'FastAPI framework, high performance, easy to learn, fast to code.', 92_000, 8_000, 'Python', ['python', 'api', 'async'], 2, 236, ['backend']],
  ['supabase/supabase', 'The Postgres development platform. Supabase gives you a dedicated Postgres database.', 96_000, 10_000, 'TypeScript', ['postgres', 'database', 'auth'], 0, 73, ['backend', 'explore']],
  ['neovim/neovim', 'Vim-fork focused on extensibility and usability.', 92_000, 6_300, 'Vim Script', ['vim', 'editor', 'terminal'], 0, 271, ['backend', 'tools']],
  ['astral-sh/uv', 'An extremely fast Python package and project manager, written in Rust.', 68_000, 2_100, 'Rust', ['python', 'packaging', 'rust'], 1, 30, ['backend', 'tools']],
  ['sharkdp/bat', 'A cat(1) clone with wings.', 54_000, 1_400, 'Rust', ['cli', 'terminal', 'syntax-highlighting'], 14, 307, ['backend', 'tools']],
  ['jj-vcs/jj', 'A Git-compatible VCS that is both simple and powerful.', 24_000, 800, 'Rust', ['git', 'vcs', 'rust'], 0, 69, ['backend', 'tools']],

  ['huggingface/transformers', 'State-of-the-art Machine Learning for JAX, PyTorch and TensorFlow.', 160_000, 32_000, 'Python', ['nlp', 'pytorch', 'transformers'], 0, 116, ['ai']],
  ['ollama/ollama', 'Get up and running with large language models.', 165_000, 14_000, 'Go', ['llm', 'ai', 'local'], 0, 20, ['ai']],
  ['langchain-ai/langchain', 'The agent engineering platform.', 120_000, 19_000, 'Python', ['llm', 'agents', 'rag'], 1, 160, ['ai']],
  ['open-webui/open-webui', 'User-friendly AI interface — supports Ollama and OpenAI-compatible APIs.', 120_000, 16_000, 'JavaScript', ['llm', 'ui', 'ollama'], 0, 53, ['ai']],
  ['ggml-org/llama.cpp', 'LLM inference in C/C++.', 90_000, 13_000, 'C++', ['llm', 'inference', 'cpp'], 0, 197, ['ai']],
  ['tinygrad/tinygrad', 'You like PyTorch? You like micrograd? You love tinygrad.', 30_000, 4_000, 'Python', ['deep-learning', 'tensor', 'gpu'], 2, 103, ['ai', 'explore']],
  ['openai/openai-cookbook', 'Examples and guides for using the OpenAI API.', 70_000, 11_000, 'Python', ['openai', 'examples', 'api'], 3, 216, ['ai']],

  ['zed-industries/zed', 'Code at the speed of thought — a high-performance, multiplayer code editor.', 70_000, 5_000, 'Rust', ['editor', 'rust', 'collaboration'], 0, 10, ['tools', 'explore']],
  ['ghostty-org/ghostty', 'A fast, feature-rich, and cross-platform terminal emulator.', 45_000, 2_000, 'Zig', ['terminal', 'zig', 'gpu'], 0, 36, ['explore']],
  ['rustdesk/rustdesk', 'An open-source remote desktop application designed for self-hosting.', 100_000, 13_000, 'Rust', ['remote-desktop', 'self-hosted', 'rust'], 1, 92, ['explore']],
  ['astral-sh/ruff', 'An extremely fast Python linter and code formatter, written in Rust.', 44_000, 1_500, 'Rust', ['python', 'linter', 'formatter'], 1, 75, ['tools']],
  ['charmbracelet/bubbletea', 'A powerful little TUI framework.', 38_000, 1_100, 'Go', ['tui', 'terminal', 'go'], 5, 138, ['tools', 'explore']],
  ['biomejs/biome', 'A toolchain for web projects, aimed to provide functionalities to maintain and format.', 22_000, 800, 'Rust', ['formatter', 'linter', 'javascript'], 2, 64, ['tools']],

  ['jesseduffield/lazygit', 'Simple terminal UI for git commands.', 60_000, 2_000, 'Go', ['git', 'tui', 'cli'], 3, 210, []],
  ['sindresorhus/awesome', 'Awesome lists about all kinds of interesting topics.', 380_000, 30_000, null, ['awesome', 'lists', 'resources'], 6, 400, []],
  ['public-apis/public-apis', 'A collective list of free APIs for use in software and web development.', 350_000, 37_000, 'Python', ['api', 'free', 'resources'], 2, 520, []],
]

const counts = new Map()
for (const [, , , , , , , , repoLists] of repos) {
  for (const slug of repoLists) counts.set(slug, (counts.get(slug) ?? 0) + 1)
}

const catalog = {
  syncedAt: new Date().toISOString(),
  demo: true,
  viewer: {
    login: 'clodiap',
    avatarUrl: 'https://github.com/clodiap.png?size=80',
  },
  totalStars: repos.length,
  lists: lists.map((list, index) => ({
    id: `L_${index}`,
    name: list.name,
    slug: list.slug,
    description: list.description,
    isPrivate: false,
    count: counts.get(list.slug) ?? 0,
  })),
  repos: repos.map(
    ([nameWithOwner, description, stars, forks, language, topics, updatedDays, starredDays, repoLists]) => {
      const [owner, name] = nameWithOwner.split('/')
      return {
        id: `R_${nameWithOwner}`,
        nameWithOwner,
        name,
        owner,
        ownerAvatarUrl: `https://github.com/${owner}.png?size=80`,
        description,
        url: `https://github.com/${nameWithOwner}`,
        homepageUrl: null,
        stars,
        forks,
        language,
        languageColor: language ? COLORS[language] : null,
        topics,
        updatedAt: daysAgo(updatedDays),
        pushedAt: daysAgo(updatedDays),
        starredAt: daysAgo(starredDays),
        isArchived: false,
        isFork: false,
        openGraphImageUrl: `https://opengraph.githubassets.com/1/${nameWithOwner}`,
        lists: repoLists,
      }
    },
  ),
}

await mkdir(dirname(OUT_FILE), { recursive: true })
await writeFile(OUT_FILE, JSON.stringify(catalog), 'utf8')
console.log(`✔ Données de démo écrites dans ${OUT_FILE}`)
