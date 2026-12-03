# Infrastructure

Implementations of application ports for persistence, identity providers, Cloudflare bindings, and external services belong here. This layer depends on inner contracts; the domain never imports infrastructure. No database connection, provider SDK, or Cloudflare resource is configured in this bootstrap.
