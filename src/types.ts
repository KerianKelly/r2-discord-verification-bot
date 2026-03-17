import type {
  ChatInputCommandInteraction,
  Client,
  RESTPostAPIApplicationCommandsJSONBody,
} from "discord.js";
import type { AppConfig } from "./config.js";
import type { DiscordService } from "./services/discord.js";
import type { EthereumService } from "./services/ethereum.js";
import type { SupabaseService } from "./services/supabase.js";

export interface PendingNonce {
  id: string;
  discord_id: string;
  guild_id: string;
  nonce: string;
  message_template: string;
  created_at: string;
  expires_at: string;
  used: boolean;
}

export interface AgentVerification {
  id: string;
  discord_id: string;
  discord_username: string | null;
  discord_discriminator: string | null;
  guild_id: string;
  wallet_address: string;
  agent_id: number;
  verification_message: string;
  signature: string;
  nonce: string;
  is_active: boolean;
  verified_at: string;
  last_checked_at: string;
}

export interface VerificationLogMetadata {
  [key: string]: string | number | boolean | null;
}

export interface VerificationStats {
  total: number;
  active: number;
  revoked: number;
  pendingNonces: number;
}

export interface BotContext {
  client: Client;
  config: AppConfig;
  supabase: SupabaseService;
  ethereum: EthereumService;
  discord: DiscordService;
}

export interface Command {
  data: {
    name: string;
    toJSON(): RESTPostAPIApplicationCommandsJSONBody;
  };
  execute(interaction: ChatInputCommandInteraction, context: BotContext): Promise<void>;
}
