export const openai = {
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.CHAT_MODEL || 'gpt-4',
  temperature: {
    intent: 0.3,
    response: 0.7
  },
  maxTokens: {
    intent: 500,
    response: 1500
  }
};

export const perplexity = {
  apiKey: process.env.PERPLEXITY_API_KEY,
  model: 'llama-3.1-sonar-small-128k-online',
  baseURL: 'https://api.perplexity.ai',
  timeout: parseInt(process.env.REQUEST_TIMEOUT) || 30000
};

export const cache = {
  ttl: 300, // 5 minutes
  enabled: true
};

export const limits = {
  maxHistory: parseInt(process.env.MAX_CONVERSATION_HISTORY) || 10,
  maxQueries: parseInt(process.env.MAX_SEARCH_QUERIES) || 5
};

export default {
  openai,
  perplexity,
  cache,
  limits
};
