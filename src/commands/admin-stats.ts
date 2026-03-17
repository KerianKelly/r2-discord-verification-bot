import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";

export const adminStatsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("admin-stats")
    .setDescription("Show verification metrics for this server.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction, context) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const stats = await context.supabase.getStats(interaction.guildId);
    await interaction.reply({
      content: [
        `Total verifications: ${stats.total}`,
        `Active verifications: ${stats.active}`,
        `Revoked verifications: ${stats.revoked}`,
        `Pending nonces: ${stats.pendingNonces}`,
      ].join("\n"),
      ephemeral: true,
    });
  },
};
