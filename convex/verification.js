import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
// ── Nonces ──
export const replacePendingNonce = mutation({
    args: {
        discord_id: v.string(),
        guild_id: v.string(),
        nonce: v.string(),
        message_template: v.string(),
        expiry_minutes: v.number(),
    },
    handler: async (ctx, args) => {
        // Delete old unused nonces for this user+guild
        const old = await ctx.db
            .query("verification_nonces")
            .withIndex("by_discord_guild", (q) => q.eq("discord_id", args.discord_id).eq("guild_id", args.guild_id))
            .collect();
        for (const n of old) {
            if (!n.used)
                await ctx.db.delete(n._id);
        }
        const expires_at = Date.now() + args.expiry_minutes * 60_000;
        const id = await ctx.db.insert("verification_nonces", {
            discord_id: args.discord_id,
            guild_id: args.guild_id,
            nonce: args.nonce,
            message_template: args.message_template,
            expires_at,
            used: false,
        });
        return await ctx.db.get(id);
    },
});
export const getPendingNonce = query({
    args: { discord_id: v.string(), guild_id: v.string() },
    handler: async (ctx, args) => {
        const nonces = await ctx.db
            .query("verification_nonces")
            .withIndex("by_discord_guild", (q) => q.eq("discord_id", args.discord_id).eq("guild_id", args.guild_id))
            .order("desc")
            .collect();
        return nonces.find((n) => !n.used) ?? null;
    },
});
export const markNonceUsed = mutation({
    args: { nonce: v.string() },
    handler: async (ctx, args) => {
        const n = await ctx.db
            .query("verification_nonces")
            .withIndex("by_nonce", (q) => q.eq("nonce", args.nonce))
            .unique();
        if (n)
            await ctx.db.patch(n._id, { used: true });
    },
});
// ── Verifications ──
export const createVerification = mutation({
    args: {
        discord_id: v.string(),
        discord_username: v.optional(v.string()),
        discord_discriminator: v.optional(v.string()),
        guild_id: v.string(),
        wallet_address: v.string(),
        agent_id: v.number(),
        verification_message: v.string(),
        signature: v.string(),
        nonce: v.string(),
    },
    handler: async (ctx, args) => {
        const id = await ctx.db.insert("agent_verifications", {
            ...args,
            wallet_address: args.wallet_address.toLowerCase(),
            is_active: true,
        });
        return await ctx.db.get(id);
    },
});
export const getVerificationByDiscord = query({
    args: { discord_id: v.string(), guild_id: v.string() },
    handler: async (ctx, args) => {
        const results = await ctx.db
            .query("agent_verifications")
            .withIndex("by_discord_guild", (q) => q.eq("discord_id", args.discord_id).eq("guild_id", args.guild_id))
            .collect();
        return results.find((r) => r.is_active) ?? null;
    },
});
export const getVerificationByWallet = query({
    args: { wallet_address: v.string(), guild_id: v.string() },
    handler: async (ctx, args) => {
        const results = await ctx.db
            .query("agent_verifications")
            .withIndex("by_wallet_guild", (q) => q.eq("wallet_address", args.wallet_address.toLowerCase()).eq("guild_id", args.guild_id))
            .collect();
        return results.find((r) => r.is_active) ?? null;
    },
});
export const getVerificationByAgent = query({
    args: { agent_id: v.number(), guild_id: v.string() },
    handler: async (ctx, args) => {
        const results = await ctx.db
            .query("agent_verifications")
            .withIndex("by_agent_guild", (q) => q.eq("agent_id", args.agent_id).eq("guild_id", args.guild_id))
            .collect();
        return results.find((r) => r.is_active) ?? null;
    },
});
export const deactivateVerification = mutation({
    args: { id: v.id("agent_verifications") },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, { is_active: false, last_checked_at: Date.now() });
    },
});
export const touchVerification = mutation({
    args: { id: v.id("agent_verifications") },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, { last_checked_at: Date.now() });
    },
});
export const listActiveVerifications = query({
    args: { guild_id: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("agent_verifications")
            .withIndex("by_guild_active", (q) => q.eq("guild_id", args.guild_id).eq("is_active", true))
            .collect();
    },
});
export const getStats = query({
    args: { guild_id: v.string() },
    handler: async (ctx, args) => {
        const allVerifications = await ctx.db
            .query("agent_verifications")
            .withIndex("by_guild_active", (q) => q.eq("guild_id", args.guild_id))
            .collect();
        const total = allVerifications.length;
        const active = allVerifications.filter((v) => v.is_active).length;
        const nonces = await ctx.db
            .query("verification_nonces")
            .withIndex("by_discord_guild")
            .collect();
        const pendingNonces = nonces.filter((n) => n.guild_id === args.guild_id && !n.used).length;
        return { total, active, revoked: total - active, pendingNonces };
    },
});
// ── Logs ──
export const logAction = mutation({
    args: {
        discord_id: v.string(),
        guild_id: v.string(),
        action: v.string(),
        wallet_address: v.optional(v.string()),
        agent_id: v.optional(v.number()),
        error_message: v.optional(v.string()),
        metadata: v.optional(v.any()),
    },
    handler: async (ctx, args) => {
        await ctx.db.insert("verification_logs", {
            ...args,
            wallet_address: args.wallet_address?.toLowerCase(),
        });
    },
});
