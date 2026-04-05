const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { pool } = require('../models/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('claim')
        .setDescription('Claim this ticket (Staff Only)'),

    async execute(interaction) {
        const { member, channel, user } = interaction;
        
        // 1. Strict Role Verification from .env
        const staffRoleId = process.env.STAFF_ROLE_ID;
        const edmStaffRoleId = process.env.EDM_STAFF_ROLE_ID;

        const isStaff = member.roles.cache.has(staffRoleId) || member.roles.cache.has(edmStaffRoleId);

        if (!isStaff) {
        return interaction.reply({ 
                content: '❌ Access Denied: Only users with the **Staff** role can deploy ticket panels.', 
                flags: [MessageFlags.Ephemeral] // <-- Changed from ephemeral: true
            });
        }

        // 2. Database Update (Silence AI and assign Staff ID)
        const res = await pool.query(
            'UPDATE active_tickets SET claimed_by = $1, ai_active = FALSE WHERE channel_id = $2 RETURNING ticket_type',
            [user.id, channel.id]
        );

        if (res.rowCount === 0) {
            return interaction.reply({ content: "This channel is not an active ticket in the database.", ephemeral: true });
        }

        const ticketType = res.rows[0].ticket_type;

        // 3. Dynamic Category Moving based on .env
        let targetCategoryId;
        if (ticketType === 'player_report') targetCategoryId = process.env.CLAIMED_PLAYER_CATEGORY;
        else if (ticketType === 'bug_report') targetCategoryId = process.env.CLAIMED_BUG_CATEGORY;
        else if (ticketType === 'edm') targetCategoryId = process.env.CLAIMED_EDM_CATEGORY;
        else targetCategoryId = process.env.CLAIMED_OTHER_CATEGORY;

        try {
            if (targetCategoryId) {
                await channel.setParent(targetCategoryId, { lockPermissions: false });
            }
        } catch (error) {
            console.error('Failed to move channel to claimed category:', error);
        }

        // 4. UI Confirmation
        const claimEmbed = new EmbedBuilder()
            .setTitle('Ticket Claimed')
            .setDescription(`This ticket is now being handled by <@${user.id}>.`)
            .addFields({ name: 'Department', value: ticketType.toUpperCase(), inline: true })
            .setColor('#3498db')
            .setTimestamp();

        await interaction.reply({ embeds: [claimEmbed] });
    },
};