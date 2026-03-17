import { GuildMember } from "discord.js";

export class DiscordService {
  async assignVerifiedRole(member: GuildMember, verifiedRoleId: string): Promise<void> {
    if (!member.roles.cache.has(verifiedRoleId)) {
      await member.roles.add(verifiedRoleId);
    }
  }

  async assignOgRole(member: GuildMember, ogRoleId: string | undefined, agentId: number): Promise<void> {
    if (!ogRoleId || agentId >= 100 || member.roles.cache.has(ogRoleId)) {
      return;
    }

    await member.roles.add(ogRoleId);
  }

  async removeVerificationRoles(
    member: GuildMember,
    verifiedRoleId: string,
    ogRoleId?: string,
  ): Promise<void> {
    if (member.roles.cache.has(verifiedRoleId)) {
      await member.roles.remove(verifiedRoleId);
    }

    if (ogRoleId && member.roles.cache.has(ogRoleId)) {
      await member.roles.remove(ogRoleId);
    }
  }
}
