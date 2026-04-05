const { EmbedBuilder } = require('discord.js');

module.exports = {
    async handleClose(interaction, reason, ticketData) {
        const { guild, user } = interaction;
        const openerId = ticketData.user_id;

        const dmEmbed = new EmbedBuilder()
            .setTitle('📂 Ticket Closed')
            .setColor('#e74c3c')
            .setDescription(`Your ticket in **${guild.name}** has been closed.`)
            .addFields(
                { name: 'Ticket Type', value: ticketData.ticket_type.toUpperCase().replace('_', ' '), inline: true },
                { name: 'Claimed By', value: ticketData.claimed_by ? `<@${ticketData.claimed_by}>` : 'Unclaimed', inline: true },
                { name: 'Closed By', value: `<@${user.id}>`, inline: true },
                { name: 'Reason', value: reason || 'No reason provided' }
            )
            .setTimestamp();

        try {
            const opener = await guild.members.fetch(openerId);
            if (opener) await opener.send({ embeds: [dmEmbed] });
        } catch (err) {
            console.log(`Could not DM user ${openerId}. DMs likely disabled.`);
        }
    }
};