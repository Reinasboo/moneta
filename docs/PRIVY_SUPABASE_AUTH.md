# Privy authentication with Supabase data

Privy is Moneta's only end-user authentication provider. Supabase remains the
Postgres, Data API, and RLS layer used by the dashboard.

## Why the token bridge exists

Privy's access token identifies a user with a `did:privy:...` subject and does
not include Supabase's required `role` claim. Supabase's custom OIDC integration
also requires a public OIDC discovery endpoint. A Privy access token therefore
must not be sent directly to Supabase as its Data API token.

After Privy login, the browser sends its Privy access token to
`POST /api/auth/supabase-token`. Moneta verifies its signature, issuer, audience,
and expiry using Privy's public JWKS endpoint for the app ID. No separate
verification key or app secret is needed for this token verification. A
server-only Supabase service-role client calls `ensure_privy_identity` to map
the verified Privy subject to an internal UUID. Moneta then issues a five-minute
ES256 JWT with that UUID as `sub` and `role: authenticated`.

The Supabase browser client obtains this short-lived Moneta token through its
`accessToken` callback. Supabase validates it through the custom OIDC issuer
below, and existing `auth.uid()`-based RLS policies continue to enforce
workspace membership. Normal dashboard queries use the publishable key and
user-scoped token; the service-role key is used only by the server-side identity
provisioning endpoint.

## Configuration

1. Create a Privy app. Enable the login methods and allowed web origins needed
   by Moneta and set `NEXT_PUBLIC_PRIVY_APP_ID`. Moneta retrieves the app's
   public signing keys from
   `https://auth.privy.io/api/v1/apps/{appId}/jwks.json`; the app secret is not
   used for this authentication flow.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key server-side.
3. Generate an EC P-256 private key in PKCS#8 PEM format and set it as
   `MONETA_AUTH_PRIVATE_KEY`. Escaped `\n` sequences are accepted for platforms
   that store environment values on one line. Set `MONETA_AUTH_KEY_ID` to a
   stable key identifier.
4. Deploy Moneta at a stable HTTPS origin and set
   `MONETA_AUTH_ISSUER` to that origin plus `/api/auth/issuer`. For example:
   `https://moneta.example.com/api/auth/issuer`. The origin must be publicly
   reachable by Supabase; a localhost issuer cannot be used by a hosted
   Supabase project.
5. Confirm that these public endpoints return JSON:
   - `{MONETA_AUTH_ISSUER}/.well-known/openid-configuration`
   - `{MONETA_AUTH_ISSUER}/.well-known/jwks.json`
6. In the Supabase Dashboard, open **Authentication → Sign In / Providers →
   Third-Party Auth**, add a **Custom OIDC** provider, and enter the exact
   `MONETA_AUTH_ISSUER` value. Supabase must be able to fetch its discovery
   document and JWKS.
7. Apply all SQL migrations, including
   `20261209130000_privy_auth_bridge.sql`, then test login, workspace creation,
   cross-workspace isolation, profile access, wallet API access, and logout.

Do not configure Privy itself as Supabase's OIDC issuer: Privy's access-token
format does not meet Supabase's custom OIDC claim/discovery requirements. Do
not use the Supabase JWT signing secret to translate tokens. The Moneta bridge
uses its own P-256 key and publishes only its public key through JWKS.

The production issuer and JWKS endpoints are configured, the six schema migrations
are applied, and the production issuer is registered in the linked Supabase project.
Signed user tokens were verified against the production Data API. A rollback-only
provisioning check verified owner membership and cross-user workspace isolation.
