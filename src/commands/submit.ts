import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { shortAddress } from "../utils/message.js";

export const submitCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("submit")
    .setDescription("Submit the signature for your verification challenge.")
    .addIntegerOption((option) =>
      option
        .setName("agent_id")
        .setDescription("The agent ID you want to link.")
        .setRequired(true)
        .setMinValue(1),
    )
    .addStringOption((option) =>
      option
        .setName("signature")
        .setDescription("The signature produced by your wallet.")
        .setRequired(true),
    ),
  async execute(interaction, context) {
    if (!interaction.guildId || !interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const pendingNonce = await context.supabase.getPendingNonce(
        interaction.user.id,
        interaction.guildId,
      );

      if (!pendingNonce) {
        await interaction.editReply("No pending verification found. Run /verify again.");
        return;
      }

      if (pendingNonce.used) {
        await interaction.editReply("No pending verification found. Run /verify again.");
        return;
      }

      if (new Date(pendingNonce.expires_at).getTime() < Date.now()) {
        await context.supabase.logAction({
          discordId: interaction.user.id,
          guildId: interaction.guildId,
          action: "failed",
          errorMessage: "NONCE_EXPIRED",
        });
        await interaction.editReply("Verification expired. Run /verify again.");
        return;
      }

      const signature = interaction.options.getString("signature", true).trim();
      const agentId = interaction.options.getInteger("agent_id", true);
      const walletAddress = context.ethereum.verifySignature(
        pendingNonce.message_template,
        signature,
      );

      const existingDiscord = await context.supabase.getVerificationByDiscord(
        interaction.user.id,
        interaction.guildId,
      );
      if (existingDiscord) {
        await interaction.editReply(
          `You're already verified as Agent #${existingDiscord.agent_id}.`,
        );
        return;
      }

      const ownsAgent = await context.ethereum.verifyAgentOwnership(walletAddress, agentId);
      if (!ownsAgent) {
        await context.supabase.logAction({
          discordId: interaction.user.id,
          guildId: interaction.guildId,
          action: "failed",
          walletAddress,
          agentId,
          errorMessage: "NO_AGENT",
        });
        await interaction.editReply(`This wallet doesn't own Agent #${agentId}.`);
        return;
      }

      const claimedWallet = await context.supabase.getVerificationByWallet(
        walletAddress,
        interaction.guildId,
      );
      if (claimedWallet) {
        await interaction.editReply("This wallet is already linked to another Discord user.");
        return;
      }

      const claimedAgent = await context.supabase.getVerificationByAgent(
        agentId,
        interaction.guildId,
      );
      if (claimedAgent) {
        await interaction.editReply(`Agent #${agentId} is already linked to another Discord user.`);
        return;
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      await context.supabase.createVerification({
        discordId: interaction.user.id,
        discordUsername: interaction.user.username,
        discordDiscriminator:
          interaction.user.discriminator === "0" ? null : interaction.user.discriminator,
        guildId: interaction.guildId,
        walletAddress,
        agentId,
        verificationMessage: pendingNonce.message_template,
        signature,
        nonce: pendingNonce.nonce,
      });
      await context.supabase.markNonceUsed(pendingNonce.nonce);
      await context.supabase.logAction({
        discordId: interaction.user.id,
        guildId: interaction.guildId,
        action: "completed",
        walletAddress,
        agentId,
      });

      await context.discord.assignVerifiedRole(member, context.config.verifiedRoleId);
      await context.discord.assignOgRole(member, context.config.ogAgentRoleId, agentId);

      await interaction.editReply(
        `Verified. Linked to Agent #${agentId} with wallet ${shortAddress(walletAddress)}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";

      await context.supabase.logAction({
        discordId: interaction.user.id,
        guildId: interaction.guildId,
        action: "failed",
        errorMessage: message,
      });

      const response =
        message === "INVALID_SIGNATURE"
          ? "Invalid signature format."
          : message === "SIGNATURE_MISMATCH"
            ? "Signature doesn't match. Sign the exact message returned by /verify."
            : message === "RPC_ERROR"
              ? "Couldn't verify agent ownership right now. Try again."
              : "Verification failed. Try again.";

      await interaction.editReply(response);
    }
  },
};
