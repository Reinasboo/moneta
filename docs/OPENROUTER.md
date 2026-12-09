# OpenRouter

Moneta supports OpenRouter alongside direct OpenAI, Anthropic and Google providers. The adapter uses the [OpenRouter Chat Completions API](https://openrouter.ai/docs/api/reference/overview).

Set these server environment variables locally and in Vercel Production:

```dotenv
OPENROUTER_API_KEY=<your-key>
MONETA_AI_MODELS=openrouter:openai/gpt-4o-mini
MONETA_AI_DEFAULT_MODEL=openrouter:openai/gpt-4o-mini
```

For multiple models, use a comma-separated `MONETA_AI_MODELS` list. Prefix OpenRouter IDs with `openrouter:` followed by the exact model ID from OpenRouter's catalog. The prefix distinguishes the provider in Moneta and is removed before calling OpenRouter. Existing direct-provider models can stay in the same list.

Users can choose from enabled models in Account settings. Without `OPENROUTER_API_KEY`, OpenRouter entries are disabled. The key stays on the server and is never returned by the model-list endpoint. Existing workspace isolation, conversation history and user preferences apply to OpenRouter requests too.

After updating production variables, redeploy in Vercel. Model availability and billing depend on the OpenRouter account and selected model.
