import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

export const unlinkCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("unlink")
    .setDescription("Remove your verification and Discord roles."),
  async execute(interaction, context) {
    if (!interaction.guildId || !interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const verification = await context.supabase.getVerificationByDiscord(
      interaction.user.id,
      interaction.guildId,
    );

    if (!verification) {
      await interaction.reply({
        content: "You do not have an active verification in this server.",
        ephemeral: true,
      });
      return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    await context.discord.removeVerificationRoles(
      member,
      context.config.verifiedRoleId,
      context.config.ogAgentRoleId,
    );
    await context.supabase.deactivateVerification(verification.id);
    await context.supabase.logAction({
      discordId: interaction.user.id,
      guildId: interaction.guildId,
      action: "revoked",
      walletAddress: verification.wallet_address,
      agentId: verification.agent_id,
      metadata: { source: "self_unlink" },
    });

    await interaction.reply({
      content: `Removed your verification for Agent #${verification.agent_id}.`,
      ephemeral: true,
    });
  },
};
