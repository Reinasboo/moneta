# AI architecture

Moneta's assistant explains retrieved market and workspace records. Financial calculations belong to deterministic services; generated prose does not replace source records.

**Audience:** engineers and evaluators ? **Reviewed:** 9 December 2026

## Request flow

`POST /api/ai/chat` authenticates the caller, verifies workspace membership and validates conversation ownership. It retrieves recent messages, personal instructions and permitted memories before collecting evidence. Finance questions use `getWorkspaceFinance`; market questions use global/search data and a bounded selection of research capabilities.

Retrieval is controlled by application code and phrase matching. The current implementation does not give the model unrestricted database access or autonomous tool execution. Evidence, calculations and unavailable inputs remain distinct in the response.

## Model gateway

`src/lib/ai/gateway.ts` adapts OpenAI, Anthropic, Google and OpenRouter responses. `src/lib/ai/models.ts` resolves a server-side allow-list and excludes providers without configured keys. The gateway can try other enabled models after a failure and return a deterministic evidence response when inference is unavailable.

Operators manage `MONETA_AI_MODELS` and `MONETA_AI_DEFAULT_MODEL`. Model identity is absent from the product interface. Production currently enables one free OpenRouter endpoint; the architecture supports a broader allow-list without requiring a product-level model picker.

## Personalization and isolation

Personal instructions, memories, conversations and messages are persisted with user and workspace scope. RLS and route checks enforce that scope. These records personalize retrieval and context; Moneta does not train a separate model for each user.

Workspace context can be sent to the configured inference provider. Operators must evaluate that provider's retention and data-processing terms before enabling a workload. Public chain records and private workspace annotations have different handling requirements.

## Evaluation boundary

The [training playbook](./AI_TRAINING_PLAYBOOK.md) describes the intended evaluation and improvement program. It is a specification, not evidence that every proposed gate is implemented or that the assistant cannot make mistakes. Current checks are recorded in [Testing strategy](./TESTING_STRATEGY.md).

Related: [retrieval registry](./AI_TOOL_REGISTRY.md), [OpenRouter setup](./OPENROUTER.md), [security model](./SECURITY_MODEL.md).
