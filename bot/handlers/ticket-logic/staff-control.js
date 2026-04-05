const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    async sendStaffHeader(channel, type) {
        // Pick the correct role to ping from .env
        const staffRole = type === 'edm' ? process.env.EDM_STAFF_ROLE_ID : process.env.STAFF_ROLE_ID;

        const staffEmbed = new EmbedBuilder()
            .setTitle('🛡️ Staff Management Panel')
            .setDescription(`A new **${type.replace('_', ' ').toUpperCase()}** has been submitted.`)
            .addFields(
                { name: 'Ticket Status', value: '🟢 AI Triage Active', inline: true },
                { name: 'Admin Actions', value: 'Use buttons below for management', inline: true }
            )
            .setColor('#2c3e50')
            .setTimestamp();

        // Removed the Reopen button per your request
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('ticket_claim')
                .setLabel('Claim')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🙋‍♂️'),
            new ButtonBuilder()
                .setCustomId('ticket_close')
                .setLabel('Delete')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🔒'),
        );

        await channel.send({ 
            content: `🔔 **Staff Alert:** <@&${staffRole}>`, 
            embeds: [staffEmbed], 
            components: [row] 
        });
    }
};