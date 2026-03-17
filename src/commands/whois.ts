import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { shortAddress } from "../utils/message.js";

export const whoisCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("whois")
    .setDescription("Look up the verified agent linked to a Discord user.")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The Discord user to look up.")
        .setRequired(false),
    ),
  async execute(interaction, context) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const target = interaction.options.getUser("user") ?? interaction.user;
    const verification = await context.supabase.getVerificationByDiscord(
      target.id,
      interaction.guildId,
    );

    if (!verification) {
      await interaction.reply({
        content: `${target.username} is not verified in this server.`,
        ephemeral: true,
      });
      return;
    }

    await interaction.reply({
      content: `${target.username} is linked to Agent #${verification.agent_id} (${shortAddress(verification.wallet_address)}).`,
      ephemeral: true,
    });
  },
};
