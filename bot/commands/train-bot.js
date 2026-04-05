const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { pool } = require('../models/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('train-bot')
        .setDescription('Update the AI knowledge base with new server rules/instructions')
        .addStringOption(opt => 
            opt.setName('category')
                .setDescription('Select the ticket type')
                .setRequired(true)
                .addChoices(
                    { name: 'Player Report', value: 'player_report' },
                    { name: 'Bug Report', value: 'bug_report' },
                    { name: 'Other', value: 'other' }
                ))
        .addStringOption(opt => 
            opt.setName('keywords')
                .setDescription('Comma-separated keywords (e.g., combat log, f1, quit)')
                .setRequired(true))
        .addStringOption(opt => 
            opt.setName('instructions')
                .setDescription('Specific instructions: what should the AI ask for?')
                .setRequired(true)),

    async execute(interaction) {
        // 1. Get Staff Role from ENV and check permissions
        const staffRoleId = process.env.STAFF_ROLE_ID;
        const { member } = interaction;

        if (!member.roles.cache.has(staffRoleId)) {
            return interaction.reply({ 
                content: '❌ Access Denied: Only Staff can train the AI.', 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        // 2. Initial Defer to prevent timeout during DB write
        await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

        const category = interaction.options.getString('category');
        const rawKeywords = interaction.options.getString('keywords');
        const instructions = interaction.options.getString('instructions');
        
        const keywords = rawKeywords.split(',')
            .map(k => k.trim().toLowerCase())
            .filter(k => k.length > 0);

        try {
            // 3. Database Insert
            await pool.query(
                'INSERT INTO server_knowledge (category, trigger_keywords, instructions, added_by) VALUES ($1, $2, $3, $4)',
                [category, keywords, instructions, interaction.user.username]
            );

            const embed = new EmbedBuilder()
                .setTitle("🧠 AI Training Updated")
                .setDescription("The AI has been updated with these new parameters.")
                .setColor("#2ecc71")
                .addFields(
                    { name: "📁 Category", value: `\`${category.replace('_', ' ')}\``, inline: true },
                    { name: "🎯 Triggers", value: `\`${keywords.join(", ")}\``, inline: true },
                    { name: "📜 New Instructions", value: instructions }
                )
                .setFooter({ text: `Trainer: ${interaction.user.username}` })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

        } catch (err) {
            console.error("Training Error:", err);
            
            const errorMessage = "❌ Database error while training bot. Ensure your table supports text arrays.";
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: errorMessage });
            } else {
                await interaction.reply({ content: errorMessage, flags: [MessageFlags.Ephemeral] });
            }
        }
    }
};