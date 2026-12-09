# AI agent architecture

The current assistant is a controlled read-only orchestrator: validate the question, retrieve CoinGecko evidence, calculate only deterministic values, then explain limitations. Workspace questions require authentication. The structured result includes answer, evidence, calculations and limitations. No agent can sign or move funds.

For the full training curriculum, evaluation gates, red-team plan and production learning loop, see [AI Training Playbook](./AI_TRAINING_PLAYBOOK.md). The playbook is the source of truth for model behaviour and release safety.

## Multi-model runtime

The provider-agnostic gateway in `src/lib/ai/gateway.ts` supports OpenAI Chat Completions, Anthropic Messages, Google Generative Language, and OpenAI-compatible endpoints. `src/lib/ai/models.ts` keeps the allow-list and only enables models whose server-side key is configured. `MONETA_AI_MODELS` controls the deployment list and each user can choose a default model through `/api/ai/preferences`.

The user preference, personal instructions and workspace-scoped memories are isolated through `ai_preferences` and `ai_memories` RLS tables. The model receives only the structured evidence retrieved for the current request. If no provider is configured or a provider fails, Moneta returns its deterministic evidence-only response rather than pretending a model answered.

Conversation threads and messages are persisted in `ai_conversations` and `ai_messages`, keyed to the authenticated user and selected workspace. A preferred model is tried first, then other enabled providers are attempted before the deterministic fallback. No conversation can be read across users or workspaces.
