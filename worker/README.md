# Retired AI proxy

Replaced by `server/`, which enforces the AI spending limits. Do not deploy this.

If a Cloudflare worker named `other-ai` still exists, delete it. An old deployment keeps spending outside the budget for as long as it has an API key.
