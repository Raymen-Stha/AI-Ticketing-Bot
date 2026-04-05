const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { pool } = require('../models/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('close')
        .setDescription('Close and archive the ticket (Staff Only)')
        .addStringOption(option => 
            option.setName('reason').setDescription('Reason for closing').setRequired(true)),

    async execute(interaction) {
        const { member, channel, options } = interaction;
        const reason = options.getString('reason');

        // 1. Role Authorization
        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.reply({ 
                content: '❌ Access Denied: Only users with the **Staff** role can deploy ticket panels.', 
                flags: [MessageFlags.Ephemeral] // <-- Changed from ephemeral: true
            });
        }
        await interaction.reply({ content: `🔒 Ticket closing for: **${reason}**. Purging session data...` });

        // 2. DATA PURGE (Stateless Logic Enforcement)
        // This removes the ticket and all temporary AI responses from the DB
        await pool.query('DELETE FROM active_tickets WHERE channel_id = $1', [channel.id]);

        // 3. Optional: Transaction Logging for EDM
        await pool.query('UPDATE edm_transactions SET channel_id = \'ARCHIVED\' WHERE channel_id = $1', [channel.id]);

        // 4. Final Deletion
        setTimeout(async () => {
            await channel.delete().catch(() => null);
        }, 5000);
    },
};