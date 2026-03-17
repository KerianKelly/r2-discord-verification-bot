import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api.js";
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

export class ConvexService {
  private readonly client: ConvexHttpClient;

  constructor(url: string) {
    this.client = new ConvexHttpClient(url);
  }

  async replacePendingNonce(
    discordId: string,
    guildId: string,
    nonce: string,
    messageTemplate: string,
    expiryMinutes: number,
  ): Promise<PendingNonce> {
    const result = await this.client.mutation(api.verification.replacePendingNonce, {
      discord_id: discordId,
      guild_id: guildId,
      nonce,
      message_template: messageTemplate,
      expiry_minutes: expiryMinutes,
    });
    return this.toPendingNonce(result);
  }

  async getPendingNonce(discordId: string, guildId: string): Promise<PendingNonce | null> {
    const result = await this.client.query(api.verification.getPendingNonce, {
      discord_id: discordId,
      guild_id: guildId,
    });
    return result ? this.toPendingNonce(result) : null;
  }

  async markNonceUsed(nonce: string): Promise<void> {
    await this.client.mutation(api.verification.markNonceUsed, { nonce });
  }

  async createVerification(input: CreateVerificationInput): Promise<AgentVerification> {
    const result = await this.client.mutation(api.verification.createVerification, {
      discord_id: input.discordId,
      discord_username: input.discordUsername,
      discord_discriminator: input.discordDiscriminator ?? undefined,
      guild_id: input.guildId,
      wallet_address: input.walletAddress,
      agent_id: input.agentId,
      verification_message: input.verificationMessage,
      signature: input.signature,
      nonce: input.nonce,
    });
    return this.toVerification(result);
  }

  async getVerificationByDiscord(discordId: string, guildId: string): Promise<AgentVerification | null> {
    const result = await this.client.query(api.verification.getVerificationByDiscord, {
      discord_id: discordId,
      guild_id: guildId,
    });
    return result ? this.toVerification(result) : null;
  }

  async getVerificationByWallet(walletAddress: string, guildId: string): Promise<AgentVerification | null> {
    const result = await this.client.query(api.verification.getVerificationByWallet, {
      wallet_address: walletAddress,
      guild_id: guildId,
    });
    return result ? this.toVerification(result) : null;
  }

  async getVerificationByAgent(agentId: number, guildId: string): Promise<AgentVerification | null> {
    const result = await this.client.query(api.verification.getVerificationByAgent, {
      agent_id: agentId,
      guild_id: guildId,
    });
    return result ? this.toVerification(result) : null;
  }

  async deactivateVerification(id: string): Promise<void> {
    await this.client.mutation(api.verification.deactivateVerification, { id: id as any });
  }

  async touchVerification(id: string): Promise<void> {
    await this.client.mutation(api.verification.touchVerification, { id: id as any });
  }

  async listActiveVerifications(guildId: string): Promise<AgentVerification[]> {
    const results = await this.client.query(api.verification.listActiveVerifications, {
      guild_id: guildId,
    });
    return results.map((r: any) => this.toVerification(r));
  }

  async getStats(guildId: string): Promise<VerificationStats> {
    return await this.client.query(api.verification.getStats, { guild_id: guildId });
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
    await this.client.mutation(api.verification.logAction, {
      discord_id: params.discordId,
      guild_id: params.guildId,
      action: params.action,
      wallet_address: params.walletAddress,
      agent_id: params.agentId,
      error_message: params.errorMessage,
      metadata: params.metadata,
    });
  }

  // Map Convex docs to the bot's expected types
  private toPendingNonce(doc: any): PendingNonce {
    return {
      id: doc._id,
      discord_id: doc.discord_id,
      guild_id: doc.guild_id,
      nonce: doc.nonce,
      message_template: doc.message_template,
      created_at: new Date(doc._creationTime).toISOString(),
      expires_at: new Date(doc.expires_at).toISOString(),
      used: doc.used,
    };
  }

  private toVerification(doc: any): AgentVerification {
    return {
      id: doc._id,
      discord_id: doc.discord_id,
      discord_username: doc.discord_username ?? null,
      discord_discriminator: doc.discord_discriminator ?? null,
      guild_id: doc.guild_id,
      wallet_address: doc.wallet_address,
      agent_id: doc.agent_id,
      verification_message: doc.verification_message,
      signature: doc.signature,
      nonce: doc.nonce,
      is_active: doc.is_active,
      verified_at: new Date(doc._creationTime).toISOString(),
      last_checked_at: doc.last_checked_at
        ? new Date(doc.last_checked_at).toISOString()
        : new Date(doc._creationTime).toISOString(),
    };
  }
}
