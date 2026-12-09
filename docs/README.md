# Moneta documentation

This documentation is organized around two readers: people evaluating the
product and people responsible for running it. The code and the deployed
environment are not always at the same release point; statements below
distinguish implemented code from verified deployment.

**Submission track:** Analytics, Data & Media ? **Reviewed:** 9 December 2026

[Submission brief](./HACKATHON_SUBMISSION.md) ? [Documentation standards](./DOCUMENTATION_STANDARDS.md)

## Start here

| Reader | Read first | Then |
| --- | --- | --- |
| Hackathon judge | [Judge guide](./HACKATHON_JUDGE_GUIDE.md) | [Product vision](./PRODUCT_VISION.md), [capability matrix](./COINGECKO_CAPABILITY_MATRIX.md), [interface guide](./INTERFACE.md) |
| New operator | [Operations runbook](./OPERATIONS.md) | [Deployment](./DEPLOYMENT.md), [authentication setup](./PRIVY_SUPABASE_AUTH.md), [security model](./SECURITY_MODEL.md) |
| Engineer | [Architecture](./ARCHITECTURE.md) | [database schema](./DATABASE_SCHEMA.md), [testing strategy](./TESTING_STRATEGY.md), relevant integration guides |
| Finance / risk reviewer | [Financial methodology](./FINANCIAL_METHODOLOGY.md) | [Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md), [known limitations](./KNOWN_LIMITATIONS.md), [reconciliation rules](./RECONCILIATION_RULES.md) |

## Document map

### Product and experience

- [Product vision](./PRODUCT_VISION.md) — audience, problem, value proposition,
  design principles, and non-goals.
- [Product requirements](./PRODUCT_REQUIREMENTS.md) — current capabilities and
  their acceptance boundaries.
- [Participant outcomes methodology](./PARTICIPANT_OUTCOMES_METHODOLOGY.md) —
  cohort definitions, FIFO calculations, source fields, and sample limitations.
- [Personal experience](./PERSONAL_EXPERIENCE.md) and
  [business experience](./BUSINESS_EXPERIENCE.md) — user tasks and workflow
  boundaries.
- [Interface guide](./INTERFACE.md) — routes, real interactions, and
  accessibility conventions.
- [Brand guide](./BRAND.md) — original visual assets and how to rebuild them.
- [Original vision and build plan](../vision_build_plan.md) — product intent
  and phased aspiration, not a guarantee that every listed feature shipped.

### Data, finance, and AI

- [CoinGecko capability matrix](./COINGECKO_CAPABILITY_MATRIX.md) and
  [integration guide](./COINGECKO_INTEGRATION.md) — provider access evidence,
  implemented paths, caching, and operational limits.
- [Solana integration](./SOLANA_INTEGRATION.md) — address handling, imported
  wallet evidence, and chain coverage.
- [Evidence and provenance](./EVIDENCE_AND_PROVENANCE.md) — source, freshness,
  coverage, and review semantics.
- [Financial methodology](./FINANCIAL_METHODOLOGY.md) and
  [valuation methodology](./VALUATION_METHODOLOGY.md) — deterministic
  calculations, explicit assumptions, and limitations.
- [Transaction classification](./TRANSACTION_CLASSIFICATION.md) and
  [reconciliation rules](./RECONCILIATION_RULES.md) — human review and transfer
  matching.
- [AI architecture](./AI_AGENT_ARCHITECTURE.md), [tool registry](./AI_TOOL_REGISTRY.md),
  and [training playbook](./AI_TRAINING_PLAYBOOK.md) — grounded answers,
  authorised retrieval, and evaluation goals.
- [API usage budget](./API_USAGE_BUDGET.md) — request cost controls and
  observability.

### Security and operations

- [Architecture](./ARCHITECTURE.md) and [database schema](./DATABASE_SCHEMA.md)
  — application and persistence boundaries.
- [Privy + Supabase authentication](./PRIVY_SUPABASE_AUTH.md),
  [workspace permissions](./WORKSPACE_PERMISSIONS.md), and
  [security model](./SECURITY_MODEL.md) — identity, authorization, and trust
  boundaries.
- [Deployment](./DEPLOYMENT.md) and [operations runbook](./OPERATIONS.md) —
  environment setup, release, scheduled jobs, and incident response.
- [Testing strategy](./TESTING_STRATEGY.md) — local, database, integration, and
  deployment verification.
- [Known limitations](./KNOWN_LIMITATIONS.md) — explicit release boundaries.
- [OpenRouter](./OPENROUTER.md) — provider setup and data-handling caveats.

## Status vocabulary

- **Implemented** means there is a code path in this repository.
- **Tested** means a named automated test or controlled integration check was
  run; the evidence and date should be stated.
- **Deployed** means the production environment is known to contain the code,
  configuration, and database migration. Do not infer this from repository
  contents.
- **Planned** means it is in the vision or backlog; it is not user-visible
  functionality.

For provider access, a successful HTTP response proves only the tested request
worked with that credential at that time. It does not prove complete coverage,
commercial entitlement, data accuracy for every wallet, or production
availability.
