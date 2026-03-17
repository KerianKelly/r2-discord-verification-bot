import { adminRevalidateCommand } from "./admin-revalidate.js";
import { adminRevokeCommand } from "./admin-revoke.js";
import { adminStatsCommand } from "./admin-stats.js";
import { agentCommand } from "./agent.js";
import { statusCommand } from "./status.js";
import { submitCommand } from "./submit.js";
import { unlinkCommand } from "./unlink.js";
import { verifyCommand } from "./verify.js";
import { whoisCommand } from "./whois.js";

export const commands = [
  verifyCommand,
  submitCommand,
  statusCommand,
  whoisCommand,
  unlinkCommand,
  agentCommand,
  adminRevokeCommand,
  adminRevalidateCommand,
  adminStatsCommand,
];
