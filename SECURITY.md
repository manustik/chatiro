# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 1.x | ✅ |

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Use GitHub's private vulnerability reporting:

1. Go to the [Security tab](https://github.com/manustik/chatiro/security).
2. Click **Report a vulnerability**.
3. Describe the issue, the impact and how to reproduce it.

If private reporting is unavailable, email **contacto@chatiro.es** with the subject `[Chatiro security]`.

Please include:

- A description of the vulnerability and its impact
- Steps to reproduce or a proof of concept
- Affected version, commit or environment
- Any suggested fix

## Scope

In scope:

- Authentication and authorization bypasses
- Tenant isolation / IDOR
- WhatsApp webhook signature bypass or message injection
- Internal API exposure
- Payment or subscription manipulation
- Stored/reflected XSS, CSRF, SSRF
- Sensitive data exposure (PII, tokens, API keys)
- Dependency vulnerabilities with a realistic exploit path

Out of scope:

- Social engineering
- Denial of service against a local demo
- Issues that require a compromised device or account
- Reports from automated scanners without a reproducible impact

## What to expect

- We will acknowledge your report as soon as possible.
- We will investigate and keep you informed.
- We will credit you in the fix notes if you want.
- Please give us reasonable time to fix the issue before public disclosure.

## Safe harbor

We will not pursue legal action against researchers who:

- Act in good faith
- Avoid privacy violations, data destruction and service disruption
- Report the issue privately and give us time to respond

## Secrets in the repository

Chatiro reads secrets from environment variables. Never commit `.env` files, Supabase service-role keys, Stripe secrets, Meta tokens, OpenAI keys or VAPID private keys. If you find a secret in the repository or its history, report it privately.
