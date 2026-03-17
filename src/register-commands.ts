import { REST, Routes } from "discord.js";
import { config } from "./config.js";
import { commands } from "./commands/index.js";

async function main() {
  const rest = new REST({ version: "10" }).setToken(config.discordToken);

  await rest.put(
    Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId),
    { body: commands.map((command) => command.data.toJSON()) },
  );

  console.log(`Registered ${commands.length} slash commands to guild ${config.discordGuildId}.`);
}

main().catch((error) => {
  console.error("Failed to register commands:", error);
  process.exitCode = 1;
});
