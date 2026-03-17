# R2 Discord Verification Bot

Discord bot for linking Discord users to ERC-8004 agent identities on Base through signed wallet verification.

## Features

- `/verify` generates a signed verification challenge
- `/submit` links a Discord user to an agent ID after signature verification
- `/status`, `/whois`, `/agent`, and `/unlink` for member self-service
- `/admin-revoke`, `/admin-revalidate`, and `/admin-stats` for server admins
- Supabase-backed persistence for nonces, verifications, and audit logs
- Base RPC integration for onchain ownership checks
- Discord role assignment for verified holders

## Stack

- Node.js
- TypeScript
- discord.js
- ethers
- Supabase

## Environment

Create a `.env` file from `.env.example` and fill in:

- `DISCORD_BOT_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID`
- `VERIFIED_ROLE_ID`
- `OG_AGENT_ROLE_ID` (optional)
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `BASE_RPC_URL`
- `ERC8004_REGISTRY_ADDRESS`
- `NONCE_EXPIRY_MINUTES`

## Database Setup

Run the SQL in [sql/schema.sql](./sql/schema.sql) in Supabase.

## Commands

```bash
npm install
npm run build
npm run register
npm start
```

## Project Structure

```text
src/
  commands/
  services/
  utils/
sql/
  schema.sql
```

## Notes

- The `.env` file is intentionally gitignored and should never be committed.
- The current flow verifies ownership with `ownerOf(agent_id)` against the configured Base registry.
