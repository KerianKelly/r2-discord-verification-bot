import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

export const adminRevokeCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("admin-revoke")
    .setDescription("Revoke a user's verification.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The verified user to revoke.")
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

    const user = interaction.options.getUser("user", true);
    const verification = await context.supabase.getVerificationByDiscord(user.id, interaction.guildId);

    if (!verification) {
      await interaction.reply({
        content: "That user is not actively verified.",
        ephemeral: true,
      });
      return;
    }

    const member = await interaction.guild.members.fetch(user.id);
    await context.discord.removeVerificationRoles(
      member,
      context.config.verifiedRoleId,
      context.config.ogAgentRoleId,
    );
    await context.supabase.deactivateVerification(verification.id);
    await context.supabase.logAction({
      discordId: user.id,
      guildId: interaction.guildId,
      action: "revoked",
      walletAddress: verification.wallet_address,
      agentId: verification.agent_id,
      metadata: { source: "admin_revoke", revoked_by: interaction.user.id },
    });

    await interaction.reply({
      content: `Revoked Agent #${verification.agent_id} for ${user.username}.`,
      ephemeral: true,
    });
  },
};
