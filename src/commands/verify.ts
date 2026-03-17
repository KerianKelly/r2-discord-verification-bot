import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { buildVerificationMessage } from "../utils/message.js";
import { generateNonce } from "../utils/nonce.js";

export const verifyCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("verify")
    .setDescription("Start the ERC-8004 verification flow."),
  async execute(interaction, context) {
    if (!interaction.guildId || !interaction.guild) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    const existing = await context.supabase.getVerificationByDiscord(
      interaction.user.id,
      interaction.guildId,
    );
    if (existing) {
      await interaction.reply({
        content: `You're already verified as Agent #${existing.agent_id}. Use /status or /unlink.`,
        ephemeral: true,
      });
      return;
    }

    const nonce = generateNonce();
    const message = buildVerificationMessage({
      discordTag: interaction.user.tag,
      discordId: interaction.user.id,
      guildName: interaction.guild.name,
      nonce,
    });

    await context.supabase.replacePendingNonce(
      interaction.user.id,
      interaction.guildId,
      nonce,
      message,
      context.config.nonceExpiryMinutes,
    );

    await context.supabase.logAction({
      discordId: interaction.user.id,
      guildId: interaction.guildId,
      action: "initiated",
      metadata: { nonce_expiry_minutes: context.config.nonceExpiryMinutes },
    });

    await interaction.reply({
      content: [
        "Sign this exact message with the wallet that owns your ERC-8004 agent, then run `/submit` with your `agent_id` and signature.",
        "```",
        message,
        "```",
        `This challenge expires in ${context.config.nonceExpiryMinutes} minutes.`,
      ].join("\n"),
      ephemeral: true,
    });
  },
};
