import { Client, Collection, Events, GatewayIntentBits } from "discord.js";
import { commands } from "./commands/index.js";
import { config } from "./config.js";
import { DiscordService } from "./services/discord.js";
import { EthereumService } from "./services/ethereum.js";
import { SupabaseService } from "./services/supabase.js";
import type { BotContext, Command } from "./types.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const commandMap = new Collection<string, Command>();
for (const command of commands) {
  commandMap.set(command.data.name, command);
}

const context: BotContext = {
  client,
  config,
  supabase: new SupabaseService(config.supabaseUrl, config.supabaseServiceKey),
  ethereum: new EthereumService(config.baseRpcUrl, config.registryAddress),
  discord: new DiscordService(),
};

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot logged in as ${readyClient.user.tag}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  const command = commandMap.get(interaction.commandName);
  if (!command) {
    await interaction.reply({
      content: "Unknown command.",
      ephemeral: true,
    });
    return;
  }

  try {
    await command.execute(interaction, context);
  } catch (error) {
    console.error(`Command ${interaction.commandName} failed:`, error);
    const content = "Command failed. Check logs and try again.";

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(content).catch(() => undefined);
      return;
    }

    await interaction.reply({ content, ephemeral: true }).catch(() => undefined);
  }
});

client.login(config.discordToken).catch((error) => {
  console.error("Discord login failed:", error);
  process.exitCode = 1;
});
