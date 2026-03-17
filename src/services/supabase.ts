import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AgentVerification,
  PendingNonce,
  VerificationLogMetadata,
  VerificationStats,
} from "../types.js";

interface CreateVerificationInput {
  discordId: string;
  discordUsername: string;
  discordDiscriminator: string | null;
  guildId: string;
  walletAddress: string;
  agentId: number;
  verificationMessage: string;
  signature: string;
  nonce: string;
}

export class SupabaseService {
  private readonly client: SupabaseClient;

  constructor(url: string, serviceKey: string) {
    this.client = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  async replacePendingNonce(
    discordId: string,
    guildId: string,
    nonce: string,
    messageTemplate: string,
    expiryMinutes: number,
  ): Promise<PendingNonce> {
    await this.client
      .from("verification_nonces")
      .delete()
      .eq("discord_id", discordId)
      .eq("guild_id", guildId)
      .eq("used", false);

    const expiresAt = new Date(Date.now() + expiryMinutes * 60_000).toISOString();
    const { data, error } = await this.client
      .from("verification_nonces")
      .insert({
        discord_id: discordId,
        guild_id: guildId,
        nonce,
        message_template: messageTemplate,
        expires_at: expiresAt,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create verification nonce: ${error.message}`);
    }

    return data as PendingNonce;
  }

  async getPendingNonce(discordId: string, guildId: string): Promise<PendingNonce | null> {
    const { data, error } = await this.client
      .from("verification_nonces")
      .select("*")
      .eq("discord_id", discordId)
      .eq("guild_id", guildId)
      .eq("used", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch pending nonce: ${error.message}`);
    }

    return (data as PendingNonce | null) ?? null;
  }

  async markNonceUsed(nonce: string): Promise<void> {
    const { error } = await this.client
      .from("verification_nonces")
      .update({ used: true })
      .eq("nonce", nonce);

    if (error) {
      throw new Error(`Failed to mark nonce as used: ${error.message}`);
    }
  }

  async createVerification(input: CreateVerificationInput): Promise<AgentVerification> {
    const { data, error } = await this.client
      .from("agent_verifications")
      .insert({
        discord_id: input.discordId,
        discord_username: input.discordUsername,
        discord_discriminator: input.discordDiscriminator,
        guild_id: input.guildId,
        wallet_address: input.walletAddress.toLowerCase(),
        agent_id: input.agentId,
        verification_message: input.verificationMessage,
        signature: input.signature,
        nonce: input.nonce,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create verification: ${error.message}`);
    }

    return data as AgentVerification;
  }

  async getVerificationByDiscord(discordId: string, guildId: string): Promise<AgentVerification | null> {
    const { data, error } = await this.client
      .from("agent_verifications")
      .select("*")
      .eq("discord_id", discordId)
      .eq("guild_id", guildId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch verification by Discord ID: ${error.message}`);
    }

    return (data as AgentVerification | null) ?? null;
  }

  async getVerificationByWallet(walletAddress: string, guildId: string): Promise<AgentVerification | null> {
    const { data, error } = await this.client
      .from("agent_verifications")
      .select("*")
      .eq("wallet_address", walletAddress.toLowerCase())
      .eq("guild_id", guildId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch verification by wallet: ${error.message}`);
    }

    return (data as AgentVerification | null) ?? null;
  }

  async getVerificationByAgent(agentId: number, guildId: string): Promise<AgentVerification | null> {
    const { data, error } = await this.client
      .from("agent_verifications")
      .select("*")
      .eq("agent_id", agentId)
      .eq("guild_id", guildId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch verification by agent: ${error.message}`);
    }

    return (data as AgentVerification | null) ?? null;
  }

  async deactivateVerification(id: string): Promise<void> {
    const { error } = await this.client
      .from("agent_verifications")
      .update({ is_active: false, last_checked_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      throw new Error(`Failed to deactivate verification: ${error.message}`);
    }
  }

  async touchVerification(id: string): Promise<void> {
    const { error } = await this.client
      .from("agent_verifications")
      .update({ last_checked_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      throw new Error(`Failed to update verification timestamp: ${error.message}`);
    }
  }

  async listActiveVerifications(guildId: string): Promise<AgentVerification[]> {
    const { data, error } = await this.client
      .from("agent_verifications")
      .select("*")
      .eq("guild_id", guildId)
      .eq("is_active", true);

    if (error) {
      throw new Error(`Failed to list active verifications: ${error.message}`);
    }

    return (data as AgentVerification[]) ?? [];
  }

  async getStats(guildId: string): Promise<VerificationStats> {
    const [all, active, pending] = await Promise.all([
      this.client
        .from("agent_verifications")
        .select("id", { count: "exact", head: true })
        .eq("guild_id", guildId),
      this.client
        .from("agent_verifications")
        .select("id", { count: "exact", head: true })
        .eq("guild_id", guildId)
        .eq("is_active", true),
      this.client
        .from("verification_nonces")
        .select("id", { count: "exact", head: true })
        .eq("guild_id", guildId)
        .eq("used", false),
    ]);

    if (all.error) {
      throw new Error(`Failed to fetch verification stats: ${all.error.message}`);
    }
    if (active.error) {
      throw new Error(`Failed to fetch active verification stats: ${active.error.message}`);
    }
    if (pending.error) {
      throw new Error(`Failed to fetch pending nonce stats: ${pending.error.message}`);
    }

    const total = all.count ?? 0;
    const activeCount = active.count ?? 0;
    const pendingCount = pending.count ?? 0;

    return {
      total,
      active: activeCount,
      revoked: total - activeCount,
      pendingNonces: pendingCount,
    };
  }

  async logAction(params: {
    discordId: string;
    guildId: string;
    action: string;
    walletAddress?: string;
    agentId?: number;
    errorMessage?: string;
    metadata?: VerificationLogMetadata;
  }): Promise<void> {
    const { error } = await this.client.from("verification_logs").insert({
      discord_id: params.discordId,
      guild_id: params.guildId,
      action: params.action,
      wallet_address: params.walletAddress?.toLowerCase(),
      agent_id: params.agentId,
      error_message: params.errorMessage,
      metadata: params.metadata ?? {},
    });

    if (error) {
      throw new Error(`Failed to write verification log: ${error.message}`);
    }
  }
}
