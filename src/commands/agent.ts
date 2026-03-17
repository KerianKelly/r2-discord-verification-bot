import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { shortAddress } from "../utils/message.js";

export const agentCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("agent")
    .setDescription("Look up an ERC-8004 agent by ID.")
    .addIntegerOption((option) =>
      option
        .setName("agent_id")
        .setDescription("The agent ID to inspect.")
        .setRequired(true)
        .setMinValue(1),
    ),
  async execute(interaction, context) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "This command can only be used inside a server.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    const agentId = interaction.options.getInteger("agent_id", true);
    let owner: string;
    try {
      owner = await context.ethereum.ownerOf(agentId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      if (message === "AGENT_NOT_FOUND") {
        await interaction.editReply(`Agent #${agentId} does not exist.`);
        return;
      }

      await interaction.editReply("Couldn't fetch that agent right now. Try again.");
      return;
    }

    const [verification, tokenUri] = await Promise.all([
      context.supabase.getVerificationByAgent(agentId, interaction.guildId),
      context.ethereum.tokenUri(agentId),
    ]);

    const lines = [
      `Agent: #${agentId}`,
      `Owner: ${shortAddress(owner)}`,
      verification
        ? `Discord: <@${verification.discord_id}>`
        : "Discord: not linked in this server",
    ];

    if (tokenUri) {
      lines.push(`Metadata: ${tokenUri}`);
    }

    await interaction.editReply(lines.join("\n"));
  },
};
