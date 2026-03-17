import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

export const adminRevalidateCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("admin-revalidate")
    .setDescription("Re-check all active verifications against the registry.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction, context) {
    if (!interaction.guildId || !interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    const verifications = await context.supabase.listActiveVerifications(interaction.guildId);
    let validCount = 0;
    let revokedCount = 0;

    for (const verification of verifications) {
      const owner = await context.ethereum.ownerOf(verification.agent_id);
      if (owner.toLowerCase() === verification.wallet_address.toLowerCase()) {
        validCount += 1;
        await context.supabase.touchVerification(verification.id);
        await context.supabase.logAction({
          discordId: verification.discord_id,
          guildId: verification.guild_id,
          action: "revalidated",
          walletAddress: verification.wallet_address,
          agentId: verification.agent_id,
        });
        continue;
      }

      revokedCount += 1;
      await context.supabase.deactivateVerification(verification.id);
      try {
        const member = await interaction.guild.members.fetch(verification.discord_id);
        await context.discord.removeVerificationRoles(
          member,
          context.config.verifiedRoleId,
          context.config.ogAgentRoleId,
        );
      } catch {
        // Member could have left the guild.
      }
      await context.supabase.logAction({
        discordId: verification.discord_id,
        guildId: verification.guild_id,
        action: "revoked",
        walletAddress: verification.wallet_address,
        agentId: verification.agent_id,
        metadata: { source: "admin_revalidate", new_owner: owner },
      });
    }

    await interaction.editReply(
      `Revalidation finished. Valid: ${validCount}. Revoked: ${revokedCount}.`,
    );
  },
};
