import process from 'node:process';

const env = process.env;

function list(value, fallback = []) {
  if (!value) return fallback;
  return value.split(',').map((s) => s.trim()).filter(Boolean);
}

export const config = {
  timezone: 'Asia/Jakarta',
  dryRun: process.argv.includes('--dry-run'),
  github: {
    token: env.GITHUB_TOKEN || '',
  },
  youtube: {
    apiKey: env.YOUTUBE_API_KEY || '',
    query: env.YOUTUBE_QUERY || 'AI prompt engineering',
    maxResults: 5,
  },
  reddit: {
    subreddits: list(env.REDDIT_SUBREDDITS, ['LocalLLaMA', 'ChatGPT', 'MachineLearning', 'programming', 'artificial']),
  },
  blogger: {
    blogId: env.BLOGGER_BLOG_ID || '',
    clientId: env.GOOGLE_CLIENT_ID || '',
    clientSecret: env.GOOGLE_CLIENT_SECRET || '',
    refreshToken: env.GOOGLE_REFRESH_TOKEN || '',
    draft: (env.BLOGGER_DRAFT || 'true') !== 'false',
    maxPostsPerDay: Number(env.MAX_POSTS_PER_DAY || 3),
    publishHoursWib: list(env.PUBLISH_HOURS_WIB, ['7', '13', '19']).map(Number),
    forcePublish: env.FORCE_PUBLISH === 'true',
  },
  llm: {
    apiKey: env.LLM_API_KEY || '',
    baseUrl: (env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: env.LLM_MODEL || 'gpt-4o-mini',
  },
};
