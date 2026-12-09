# OpenRouter

Moneta supports OpenRouter alongside direct OpenAI, Anthropic and Google providers. The adapter uses the [OpenRouter Chat Completions API](https://openrouter.ai/docs/api/reference/overview).

Set these server environment variables locally and in Vercel Production:

```dotenv
OPENROUTER_API_KEY=<your-key>
MONETA_AI_MODELS=openrouter:nvidia/nemotron-3-ultra-550b-a55b:free
MONETA_AI_DEFAULT_MODEL=openrouter:nvidia/nemotron-3-ultra-550b-a55b:free
```

For multiple models, use a comma-separated `MONETA_AI_MODELS` list. Prefix OpenRouter IDs with `openrouter:` followed by the exact model ID from OpenRouter's catalog. The prefix distinguishes the provider in Moneta and is removed before calling OpenRouter. Existing direct-provider models can stay in the same list.

Operators choose enabled models through server configuration. The product does not expose model identity or a model picker. Without `OPENROUTER_API_KEY`, OpenRouter entries are disabled. The key stays on the server and is never returned by the model-list endpoint. Existing workspace isolation, conversation history and user preferences apply to OpenRouter requests too.

After updating production variables, redeploy in Vercel. Model availability and billing depend on the OpenRouter account and selected model.

The current default uses NVIDIA's free Nemotron 3 Ultra endpoint. Only that free model is enabled in the production allow-list; there is no paid fallback. NVIDIA's free endpoint logs prompts and instructs callers not to submit confidential or personal data. Use synthetic or public information with this endpoint; private financial workloads need a provider with suitable data-handling terms. Free inference is rate limited and can be unavailable.
