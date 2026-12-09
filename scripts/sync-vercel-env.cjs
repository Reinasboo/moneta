// Sends values over stdin; credentials never appear in command arguments or logs.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const { loadEnvConfig } = require('@next/env');

const { combinedEnv } = loadEnvConfig(process.cwd(), true);
const names = [...fs.readFileSync('.env.example', 'utf8').matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map(match => match[1]);
const requested = process.argv.slice(2);
if (requested.some(name => !names.includes(name))) throw new Error('Unknown environment variable requested');
const selected = requested.length ? names.filter(name => requested.includes(name)) : names;
const routerModel = 'openrouter:openai/gpt-4o-mini';
const overrides = {
  NEXT_PUBLIC_APP_URL: 'https://moneta-sand-mu.vercel.app',
  MONETA_AUTH_ISSUER: 'https://moneta-sand-mu.vercel.app/api/auth/issuer',
};
if (combinedEnv.OPENROUTER_API_KEY?.trim()) {
  overrides.MONETA_AI_MODELS = [...new Set([...(combinedEnv.MONETA_AI_MODELS || '').split(',').map(value => value.trim()).filter(Boolean), routerModel])].join(',');
  if (![combinedEnv.OPENAI_API_KEY, combinedEnv.ANTHROPIC_API_KEY, combinedEnv.GOOGLE_AI_API_KEY].some(value => value?.trim())) {
    overrides.MONETA_AI_DEFAULT_MODEL = routerModel;
  }
}
for (const name of selected) {
  const value = overrides[name] ?? combinedEnv[name];
  if (!value?.trim()) { console.log(`${name}: skipped (empty)`); continue; }
  const result = spawnSync('vercel.cmd', [
    'env', 'add', name, '--environment', 'production', '--project', 'moneta',
    '--force', '--yes', name.startsWith('NEXT_PUBLIC_') ? '--no-sensitive' : '--sensitive',
  ], { shell: true, input: value, encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) {
    console.error(`${name}: upload failed (CLI output withheld to protect credentials)`);
    process.exit(1);
  }
  console.log(`${name}: configured`);
}
