import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { shortAddress } from "../utils/message.js";

export const statusCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("status")
    .setDescription("Check your current verification status."),
  async execute(interaction, context) {
    if (!interaction.guildId) {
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
        content: "You are not verified in this server.",
        ephemeral: true,
      });
      return;
    }

    await interaction.reply({
      content: [
        `Agent: #${verification.agent_id}`,
        `Wallet: ${shortAddress(verification.wallet_address)}`,
        `Verified: ${new Date(verification.verified_at).toISOString()}`,
      ].join("\n"),
      ephemeral: true,
    });
  },
};
