interface BuildVerificationMessageInput {
  discordTag: string;
  discordId: string;
  guildName: string;
  nonce: string;
}

export function buildVerificationMessage(input: BuildVerificationMessageInput): string {
  return [
    `I am linking Discord user ${input.discordTag} (ID: ${input.discordId}) to my ERC-8004 agent on Base.`,
    `Server: ${input.guildName}`,
    `Nonce: ${input.nonce}`,
  ].join(" | ");
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
