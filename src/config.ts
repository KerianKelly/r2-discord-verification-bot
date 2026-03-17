import dotenv from "dotenv";

dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export const config = {
  discordToken: requireEnv("DISCORD_BOT_TOKEN"),
  discordClientId: requireEnv("DISCORD_CLIENT_ID"),
  discordGuildId: requireEnv("DISCORD_GUILD_ID"),
  verifiedRoleId: requireEnv("VERIFIED_ROLE_ID"),
  ogAgentRoleId: optionalEnv("OG_AGENT_ROLE_ID"),
  supabaseUrl: requireEnv("SUPABASE_URL"),
  supabaseServiceKey: requireEnv("SUPABASE_SERVICE_KEY"),
  baseRpcUrl: requireEnv("BASE_RPC_URL"),
  registryAddress: requireEnv("ERC8004_REGISTRY_ADDRESS"),
  nonceExpiryMinutes: Number.parseInt(process.env.NONCE_EXPIRY_MINUTES || "10", 10),
};

if (!Number.isFinite(config.nonceExpiryMinutes) || config.nonceExpiryMinutes <= 0) {
  throw new Error("NONCE_EXPIRY_MINUTES must be a positive integer");
}

export type AppConfig = typeof config;
