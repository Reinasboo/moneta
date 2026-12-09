import { loadEnvConfig } from '@next/env';
import { randomUUID } from 'node:crypto';
import { getAuthBridgeConfiguration } from '../src/lib/auth/config';
import { issueMonetaAccessToken } from '../src/lib/auth/tokens';

async function main() {
  loadEnvConfig(process.cwd(), true);
  process.env.MONETA_AUTH_ISSUER = 'https://moneta-sand-mu.vercel.app/api/auth/issuer';
  const config = getAuthBridgeConfiguration();
  if (!config.configured) throw new Error('Auth configuration is incomplete');
  const session = await issueMonetaAccessToken(randomUUID(), config.value);
  const response = await fetch(`${config.value.supabaseUrl}/rest/v1/workspaces?select=id&limit=1`, { headers: { apikey: config.value.supabasePublishableKey, Authorization: `Bearer ${session.accessToken}` } });
  const body = await response.json();
  console.log('User-scoped Supabase authentication HTTP', response.status);
  if (!response.ok) { console.log('Auth error:', body.code, body.message); process.exitCode = 1; }
  else console.log('Synthetic non-member sees no workspaces:', Array.isArray(body) && body.length === 0);
}
void main();
