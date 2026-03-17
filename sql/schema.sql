CREATE TABLE IF NOT EXISTS agent_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discord_id TEXT NOT NULL,
    discord_username TEXT,
    discord_discriminator TEXT,
    guild_id TEXT NOT NULL,
    wallet_address TEXT NOT NULL,
    agent_id INTEGER NOT NULL,
    verification_message TEXT NOT NULL,
    signature TEXT NOT NULL,
    nonce TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    verified_at TIMESTAMPTZ DEFAULT NOW(),
    last_checked_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(discord_id, guild_id),
    UNIQUE(wallet_address, guild_id),
    UNIQUE(agent_id, guild_id)
);

CREATE INDEX IF NOT EXISTS idx_verifications_discord ON agent_verifications(discord_id);
CREATE INDEX IF NOT EXISTS idx_verifications_wallet ON agent_verifications(wallet_address);
CREATE INDEX IF NOT EXISTS idx_verifications_agent ON agent_verifications(agent_id);
CREATE INDEX IF NOT EXISTS idx_verifications_guild ON agent_verifications(guild_id);
CREATE INDEX IF NOT EXISTS idx_verifications_active ON agent_verifications(is_active) WHERE is_active = true;

CREATE TABLE IF NOT EXISTS verification_nonces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discord_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    nonce TEXT NOT NULL UNIQUE,
    message_template TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '10 minutes'),
    used BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_nonces_expires ON verification_nonces(expires_at);
CREATE INDEX IF NOT EXISTS idx_nonces_discord ON verification_nonces(discord_id, guild_id);

CREATE TABLE IF NOT EXISTS verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discord_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    action TEXT NOT NULL,
    wallet_address TEXT,
    agent_id INTEGER,
    error_message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_discord ON verification_logs(discord_id, guild_id);
CREATE INDEX IF NOT EXISTS idx_logs_action ON verification_logs(action);
CREATE INDEX IF NOT EXISTS idx_logs_created ON verification_logs(created_at DESC);

ALTER TABLE agent_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_nonces ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access" ON agent_verifications;
CREATE POLICY "Service role full access" ON agent_verifications
    FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access" ON verification_nonces;
CREATE POLICY "Service role full access" ON verification_nonces
    FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access" ON verification_logs;
CREATE POLICY "Service role full access" ON verification_logs
    FOR ALL USING (auth.role() = 'service_role');
