import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(process.cwd(), ".env.local");
const values = new Map<string, string>();
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) values.set(key, value);
}
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !values.has(match[1])) values.set(match[1], match[2].replace(/^['"]|['"]$/g, ""));
  }
}

const failures: string[] = [];
const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_PRIVY_APP_ID", "MONETA_AUTH_ISSUER", "MONETA_AUTH_PRIVATE_KEY", "MONETA_AUTH_KEY_ID", "COINGECKO_API_KEY", "COINGECKO_API_BASE_URL", "NEXT_PUBLIC_APP_URL", "MONETA_AI_DEFAULT_MODEL", "MONETA_AI_MODELS"];
for (const key of required) if (!values.get(key)?.trim()) failures.push(`${key} is missing`);

function url(key: string, protocols: string[]) {
  const raw = values.get(key)?.trim() ?? "";
  try { const parsed = new URL(raw); if (!protocols.includes(parsed.protocol)) failures.push(`${key} must use ${protocols.join(" or ")}`); } catch { failures.push(`${key} is not a valid URL`); }
}
url("NEXT_PUBLIC_SUPABASE_URL", ["https:", "http:"]);
url("NEXT_PUBLIC_APP_URL", ["https:", "http:"]);
url("MONETA_AUTH_ISSUER", ["https:", "http:"]);
url("COINGECKO_API_BASE_URL", ["https:"]);
if (!values.get("MONETA_AUTH_PRIVATE_KEY")?.includes("BEGIN PRIVATE KEY")) failures.push("MONETA_AUTH_PRIVATE_KEY is not a PEM private key");
if (values.get("TELEGRAM_BOT_TOKEN")?.trim() && !values.get("TELEGRAM_WEBHOOK_SECRET")?.trim()) failures.push("TELEGRAM_WEBHOOK_SECRET is required when Telegram is enabled");
if (values.get("TELEGRAM_BOT_TOKEN")?.trim() && !values.get("TELEGRAM_BOT_USERNAME")?.trim()) failures.push("TELEGRAM_BOT_USERNAME is required when Telegram is enabled");
const models = (values.get("MONETA_AI_MODELS") ?? "").split(",").map((model) => model.trim()).filter(Boolean);
if (!models.includes(values.get("MONETA_AI_DEFAULT_MODEL")?.trim() ?? "")) failures.push("MONETA_AI_DEFAULT_MODEL must be listed in MONETA_AI_MODELS");

if (failures.length) {
  console.error("Production preflight failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Production preflight passed (${required.length} required settings present; secret values were not printed).`);
}
