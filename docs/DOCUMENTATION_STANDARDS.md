# Documentation standards

**Audience:** contributors and release owners · **Reviewed:** 9 December 2026

## Editorial standard

Lead with the purpose of the document. Use concrete product language, short paragraphs and descriptive headings. Explain terms when a product evaluator needs them; retain exact identifiers when an engineer needs to run a command or inspect a schema. Use tables for comparisons and reference mappings, not for ordinary prose.

Use Moneta consistently for the product name. Use CoinGecko API for the integration and the official track title when naming the competition category. Keep marketing claims specific to observable behavior. Avoid superlatives, invented user numbers and unsupported assertions of completeness.

## Status and evidence

| Term | Required basis |
| --- | --- |
| Implemented | A working source path exists and is linked or identified |
| Tested | A command or verification procedure, environment and result are recorded |
| Deployed | A particular release and its required configuration have been confirmed remotely |
| Planned | Work is described in the vision but is not represented as available |
| Configuration required | Code exists, but a named external credential or activation step remains |

A successful provider response verifies the tested request, not every network or historical window. A completed import is a job state; completeness of financial coverage is a separate fact. Keep those distinctions in engineering references and demonstrations.

## Structure

1. Title and purpose.
2. Audience and review date where useful.
3. Current behavior and interfaces.
4. Operating procedure or example.
5. Relevant limitations and dependencies in one focused section.
6. Related documents and primary sources.

The README is the entry point, `docs/README.md` is the index, and `HACKATHON_SUBMISSION.md` is the submission brief. Keep detailed operational caveats in the relevant technical reference rather than repeating them across every product paragraph.

## Publication checks

- Relative links resolve and code paths exist.
- Commands match the current package scripts and CLI behavior.
- Every environment example uses placeholders or public identifiers.
- No credentials, personal account details or private wallet records appear in screenshots or fixtures.
- Product screenshots are genuine captures of the named release; label any mockup as a mockup.
- Dates, API entitlements and competition requirements cite the primary source and review date.
- New implementation claims update the capability matrix, test record and release notes together.
