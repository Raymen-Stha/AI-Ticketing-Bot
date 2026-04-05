const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup')
        .setDescription('Configure the Ticket System (Staff Only)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        // Sub-command for AI Support
        .addSubcommand(subcommand =>
            subcommand
                .setName('support')
                .setDescription('Setup the AI Player Support ticket panel'))
        // Sub-command for EDM
        .addSubcommand(subcommand =>
            subcommand
                .setName('edm')
                .setDescription('Setup the EDM Dealership & Housing panel')),

    async execute(interaction) {
        const { member, options, client } = interaction;
        const subcommand = options.getSubcommand();

        // 1. Strict Role Authorization from .env
        const staffRoleId = process.env.STAFF_ROLE_ID;

        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.reply({ 
                content: '❌ Access Denied: Only users with the **Staff** role can deploy ticket panels.', 
                flags: [MessageFlags.Ephemeral] // <-- Changed from ephemeral: true
            });
        }

        if (subcommand === 'support') {
            const supportEmbed = new EmbedBuilder()
                .setTitle('Support Ticket - How can we help you?')
                .setDescription('Select the type of report you wish to open. Our AI assistant will guide you through the initial triage.')
                .addFields(
                    { name: '📌 Privacy', value: 'Tickets are strictly private between the user and staff.', inline: true },
                    { name: '📹 POV Required', value: 'Essential for Player Behavior or Bug Reports.', inline: true }
                )
                .setColor('#0099ff')
                .setThumbnail(client.user.displayAvatarURL())
                .setImage(client.user.bannerURL() || null);

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('ticket_player_report').setLabel('Player Report').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('ticket_bug_report').setLabel('Bug Report').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId('ticket_other').setLabel('Other').setStyle(ButtonStyle.Secondary)
            );

            await interaction.reply({ embeds: [supportEmbed], components: [row] });
        }

        if (subcommand === 'edm') {
            const edmEmbed = new EmbedBuilder()
                .setTitle('EDM Section - Dealership & Housing')
                .setDescription('Welcome to the EDM catalog. Click below to view our current listings for vehicles, businesses, and properties.')
                .setColor('#2ecc71')
                .setThumbnail(client.user.displayAvatarURL());

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('edm_open_ticket').setLabel('Open EDM Inquiry').setStyle(ButtonStyle.Success)
            );

            await interaction.reply({ embeds: [edmEmbed], components: [row] });
        }
    },
};