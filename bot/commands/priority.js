const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('priority')
        .setDescription('Set ticket priority (Staff Only)')
        .addStringOption(option =>
            option.setName('level')
                .setDescription('Select the priority level')
                .setRequired(true)
                .addChoices(
                    { name: '🔴 High (Rule Break)', value: 'high' },
                    { name: '🟡 Medium (Issue)', value: 'medium' },
                    { name: '🟢 Low (Inquiry)', value: 'low' }
                ))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    async execute(interaction) {
        // 1. Acknowledge the command IMMEDIATELY
        await interaction.deferReply();

        const staffRoleId = process.env.STAFF_ROLE_ID;
        const { member, channel, options } = interaction;

        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.editReply({ 
                content: '❌ Access Denied.',
                flags: [MessageFlags.Ephemeral]
            });
        }

        const level = options.getString('level');
        let cleanName = channel.name.replace(/^(🔴-|🟡-|🟢-|🚨-)/, '');

        let newName, color, description;

        switch (level) {
            case 'high':
                newName = `🔴-${cleanName}`;
                color = '#ff4757';
                description = '⚠️ **High Priority Set.**';
                break;
            case 'medium':
                newName = `🟡-${cleanName}`;
                color = '#ffa502';
                description = '⚡ **Medium Priority Set.**';
                break;
            case 'low':
                newName = `🟢-${cleanName}`;
                color = '#2ed573';
                description = '✅ **Low Priority Set.**';
                break;
        }

        // 2. The Fix: Don't make the user wait for the rename to finish
        // We trigger the rename, but we don't 'await' it before replying.
        channel.setName(newName).catch(err => {
            console.error("Rate limit or error renaming channel:", err.message);
        });

        // 3. Send the embed right away
        const priorityEmbed = new EmbedBuilder()
            .setTitle(`Priority: ${level.toUpperCase()}`)
            .setDescription(description)
            .setColor(color)
            .setFooter({ text: `Action by ${interaction.user.username}` })
            .setTimestamp();

        await interaction.editReply({ embeds: [priorityEmbed] });
    },
};