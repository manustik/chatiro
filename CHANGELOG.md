# Changelog

All notable changes to Chatiro are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project follows [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-14

### Added

- Initial public release.
- Multi-tenant WhatsApp AI chatbot SaaS with a public dashboard.
- Meta Cloud API webhook with HMAC signature verification.
- Knowledge base with document upload, chunking, embeddings and semantic search.
- Inbox, CRM, campaigns, automations, analytics and billing.
- Stripe subscriptions and customer portal.
- Supabase Auth, Prisma/Postgres and Docker deployment.
- Angular dashboard, NestJS services and shared Zod schemas.

### Security

- Fixed plan escalation: tenants can no longer choose their own plan.
- Added Meta webhook signature verification.
- Internal API guard now fails closed in production.
- Seed passwords moved to `SEED_PASSWORD`; seeds are blocked in production.
- Removed hardcoded Supabase keys and Evolution dev credentials.
- Updated dependencies, Zod 4 and Angular 21. Production audit: 0 critical / 0 high.
