const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('remove')
        .setDescription('Remove a user or role from this ticket (Staff Only)')
        .addUserOption(option => 
            option.setName('target')
                .setDescription('The user to remove'))
        .addRoleOption(option =>
            option.setName('role')
                .setDescription('The role to remove'))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    async execute(interaction) {
        // 1. Properly pull everything from interaction including member
        const staffRoleId = process.env.STAFF_ROLE_ID;
        const { member, channel, options } = interaction;
        
        const targetUser = options.getUser('target');
        const targetRole = options.getRole('role');

        // 2. The staff check now works because 'member' is defined above
        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.reply({ 
                content: '❌ Access Denied: Only Staff can remove members from tickets.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        if (!targetUser && !targetRole) {
            return interaction.reply({ 
                content: '⚠️ Please specify a user or a role to remove.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🚫 Member Removed')
            .setColor('#e74c3c')
            .setTimestamp();

        try {
            if (targetUser) {
                // Removes the permission overwrite for the user
                await channel.permissionOverwrites.delete(targetUser.id);
                embed.addFields({ name: 'User Removed', value: `<@${targetUser.id}>`, inline: true });
            }

            if (targetRole) {
                // Removes the permission overwrite for the role
                await channel.permissionOverwrites.delete(targetRole.id);
                embed.addFields({ name: 'Role Removed', value: `<@&${targetRole.id}>`, inline: true });
            }

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Remove Command Error:', error);
            await interaction.reply({ 
                content: '❌ Failed to remove permissions. They might not have had specific access.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }
    },
};