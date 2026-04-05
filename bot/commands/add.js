const { SlashCommandBuilder, EmbedBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('add')
        .setDescription('Add a user or role to the ticket (Staff Only)')
        .addUserOption(option => option.setName('target').setDescription('User to add'))
        .addRoleOption(option => option.setName('role').setDescription('Role to add')),

    async execute(interaction) {
        // 1. Define staffRoleId inside the execute function
        const staffRoleId = process.env.STAFF_ROLE_ID;
        const { member, channel, options } = interaction;

        // 2. Check if the user is staff
        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.reply({ 
                content: '❌ Access Denied: Only Staff can use this command.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        const targetUser = options.getUser('target');
        const targetRole = options.getRole('role');

        if (!targetUser && !targetRole) {
            return interaction.reply({ 
                content: '⚠️ Please specify a user or a role to add.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        try {
            // Permissions to grant
            const perms = { 
                ViewChannel: true, 
                SendMessages: true, 
                AttachFiles: true, 
                ReadMessageHistory: true 
            };

            // 3. Apply to User if provided
            if (targetUser) {
                await channel.permissionOverwrites.edit(targetUser.id, perms);
            }
            
            // 4. Apply to Role if provided
            if (targetRole) {
                await channel.permissionOverwrites.edit(targetRole.id, perms);
            }

            await interaction.reply({ 
                content: `✅ Added ${targetUser ? `<@${targetUser.id}>` : ''} ${targetRole ? `<@&${targetRole.id}>` : ''} to the ticket.` 
            });

        } catch (error) {
            console.error('Add Command Error:', error);
            await interaction.reply({ 
                content: '❌ Failed to update channel permissions.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }
    },
};