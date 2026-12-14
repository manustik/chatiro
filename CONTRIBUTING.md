# Contributing to Chatiro

Thanks for wanting to make Chatiro better. This guide covers the basics so your contribution can land smoothly.

## Code of Conduct

By participating, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md). Be kind, assume good intent and keep discussions about the code.

## Ways to contribute

- Report bugs with the [bug report template](https://github.com/manustik/chatiro/issues/new?template=bug_report.yml)
- Suggest features with the [feature request template](https://github.com/manustik/chatiro/issues/new?template=feature_request.yml)
- Improve documentation, translations or accessibility
- Fix a [`good first issue`](https://github.com/manustik/chatiro/labels/good%20first%20issue)
- Share the project with a small business

## Monorepo layout

```
backend/platform      Core API: tenants, WhatsApp, knowledge/RAG, metering
backend/bff-saas      Dashboard BFF: auth, CRM, inbox, billing, automations
backend/bot-engine    Internal chat engine: tools and AI runner
frontend/dashboard    Angular dashboard
libs/dtos             Shared Zod schemas
libs/utils            Shared env validation, filters, logging, retries
```

## Development setup

Follow the README. In short:

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm db:migrate
pnpm db:seed      # requires SEED_PASSWORD and is development-only
pnpm dev
```

You will need a Supabase project and the environment variables described in `.env.example`.

## Seeds are destructive

The seed runner deletes users and business data. It is blocked in production unless `ALLOW_SEED=true`. Never run it against a production database. The demo password comes from `SEED_PASSWORD`; there is no default.

## Commit convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(scope): add something
fix(scope): correct something
docs: update README
chore: tooling or maintenance
```

Keep commits focused. If a change touches several services, explain why in the PR.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Make your change and add tests when it makes sense.
3. Run the checks:
   ```bash
   pnpm lint
   pnpm test
   pnpm build
   ```
4. Open a PR using the template. Describe the problem, the solution and how you tested it.
5. Link the issue if there is one.

Small PRs are easier to review and merge. If you are planning a large change, open an issue first so we can agree on the approach.

## Security rules

- Never commit `.env`, API keys, tokens or production credentials.
- Webhooks must verify signatures before processing.
- Never trust a tenant ID from the client without checking ownership.
- Do not accept `plan` or billing fields from a user request.
- If you find a vulnerability, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

By contributing, you agree that your contributions are licensed under the [Apache License 2.0](LICENSE).
