const AI_KEYWORDS = [
  'ai', 'artificial intelligence', 'machine learning', 'llm', 'gpt', 'gemini', 'claude',
  'llama', 'mistral', 'prompt', 'agent', 'embedding', 'rag', 'transformer', 'neural',
  'diffusion', 'openai', 'anthropic', 'hugging face', 'copilot', 'chatbot', 'finetune',
  'fine-tun', 'inference', 'token', 'vector database', 'langchain', 'mcp', 'codex',
  'deepseek', 'qwen', 'stable diffusion', 'multimodal', 'reasoning model', 'ai model',
];

const TECH_KEYWORDS = [
  'github', 'developer', 'coding', 'programming', 'api', 'open source', 'python',
  'javascript', 'typescript', 'rust', 'golang', 'sql', 'database', 'devops', 'docker',
  'kubernetes', 'linux', 'web', 'framework', 'library', 'sdk', 'cli', 'terminal',
];

const SPAM_PATTERNS = [
  /(.)\1{7,}/i,
  /\b(free|win|prize|giveaway|casino|betting|viagra|porn|xxx)\b/i,
  /click here to win/i,
  /\b(?:airdrop|claim your)\b.*\b(?:token|reward)\b/i,
];

const NSFW_PATTERNS = [/\b(?:porn|nsfw|xxx|onlyfans|hentai|escort)\b/i];

const TRUSTED_AI_SOURCES = new Set(['GitHub Trending', 'YouTube', 'Reddit', 'Dev.to']);

function haystack(item) {
  return `${item.title || ''} ${item.description || ''}`.toLowerCase();
}

function keywordHits(text, keywords) {
  let hits = 0;
  for (const kw of keywords) {
    if (text.includes(kw)) hits++;
  }
  return hits;
}

export function matchesNiche(item) {
  const text = haystack(item);
  const aiHits = keywordHits(text, AI_KEYWORDS);
  const techHits = keywordHits(text, TECH_KEYWORDS);
  if (TRUSTED_AI_SOURCES.has(item.source)) return true; // sumber sudah niche
  return aiHits > 0 || techHits >= 2;
}

export function isSpam(item) {
  const text = haystack(item);
  if (SPAM_PATTERNS.some((re) => re.test(text))) return true;
  if (NSFW_PATTERNS.some((re) => re.test(text))) return true;
  return false;
}

function freshnessScore(publishedAt) {
  const t = Date.parse(publishedAt || '');
  if (!Number.isFinite(t)) return 0;
  const hours = (Date.now() - t) / 36e5;
  if (hours <= 24) return 10;
  if (hours <= 72) return 6;
  if (hours <= 168) return 3;
  return 0;
}

export function rank(items) {
  return [...items]
    .map((item) => {
      const niche = keywordHits(haystack(item), AI_KEYWORDS);
      return {
        ...item,
        finalScore: Number(item.score || 0) + freshnessScore(item.publishedAt) + niche * 2,
      };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}
