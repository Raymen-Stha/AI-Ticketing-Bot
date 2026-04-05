const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { pool } = require('../../models/database.js');

const catalogs = {
    vehicles: require('../../data/vehicle.js'), 
    business: require('../../data/business.js'),
    housing: require('../../data/housing.js')
};

module.exports = {
    async start(channel, user) {
        const welcomeEmbed = new EmbedBuilder()
            .setTitle('EDM Luxury Catalog')
            .setDescription('Welcome to the EDM Section. Select a category below to browse.')
            .setColor('#2ecc71');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('edm_cat_vehicles').setLabel('Vehicles').setStyle(ButtonStyle.Primary).setEmoji('🚗'),
            new ButtonBuilder().setCustomId('edm_cat_business').setLabel('Businesses').setStyle(ButtonStyle.Primary).setEmoji('💼'),
            new ButtonBuilder().setCustomId('edm_cat_housing').setLabel('Housing').setStyle(ButtonStyle.Primary).setEmoji('🏠')
        );

        await channel.send({ 
            content: `🔔 <@&${process.env.EDM_STAFF_ROLE_ID}> - Inquiry from <@${user.id}>`, 
            embeds: [welcomeEmbed], 
            components: [row] 
        });
    },

    async handleInteraction(interaction) {
        const { customId, values, channel, user } = interaction;

        // STEP 1: Show the Dropdown
        if (customId.startsWith('edm_cat_')) {
            const category = customId.replace('edm_cat_', '');
            const data = catalogs[category];

            if (!data) return interaction.reply({ content: "Catalog data missing.", flags: [MessageFlags.Ephemeral] });

            const menu = new StringSelectMenuBuilder()
                .setCustomId(`edm_select_${category}`)
                .setPlaceholder(`Choose a ${category}...`)
                .addOptions(data.map(item => ({
                    label: item.label,
                    description: `Price: ${item.price}`,
                    value: item.value,
                })));

            const row = new ActionRowBuilder().addComponents(menu);
            
            await interaction.reply({ 
                content: `✨ Please select an item from the **${category}** menu below:`, 
                components: [row], 
                flags: [MessageFlags.Ephemeral] 
            });
        }

        // STEP 2: Show Details & Update (Wipes previous selection automatically)
        if (customId.startsWith('edm_select_')) {
            const category = customId.replace('edm_select_', '');
            const item = catalogs[category]?.find(i => i.value === values[0]);

            if (!item) return interaction.update({ content: "Item not found.", embeds: [], components: [] });

            const detailEmbed = new EmbedBuilder()
                .setTitle(`🏠 ${item.label}`)
                .setDescription(item.description || "No description provided.")
                .addFields({ name: 'Price', value: `\`${item.price}\``, inline: true })
                .setColor('#f1c40f');

            // Only set image if it exists and isn't an empty string
            if (item.image && item.image.trim() !== "") {
                detailEmbed.setImage(item.image);
            }

            const menu = new StringSelectMenuBuilder()
                .setCustomId(`edm_select_${category}`)
                .setPlaceholder(`Select another ${category}...`)
                .addOptions(catalogs[category].map(i => ({
                    label: i.label,
                    value: i.value,
                })));

            const actionRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`edm_buy_${item.value}`).setLabel('Request to Buy').setStyle(ButtonStyle.Success)
            );
            
            const menuRow = new ActionRowBuilder().addComponents(menu);

            await interaction.update({ 
                content: `Viewing details for: **${item.label}**`,
                embeds: [detailEmbed], 
                components: [menuRow, actionRow] 
            });
        }

        // STEP 3: Confirm Purchase & Fill ALL Database Columns
        if (customId.startsWith('edm_buy_')) {
            const itemName = customId.replace('edm_buy_', '');
            
            try {
                // Fills: user_id, item_name, channel_id, and timestamp
                // 'id' is omitted as it is an auto-incrementing PK
                await pool.query(
                    'INSERT INTO edm_transactions (user_id, item_name, channel_id, timestamp) VALUES ($1, $2, $3, NOW())',
                    [user.id, itemName, channel.id]
                );

                await interaction.update({ 
                    content: `✅ **Purchase Request Recorded!** Staff have been notified of your interest in: **${itemName.replace(/_/g, ' ')}**.`, 
                    embeds: [], 
                    components: [] 
                });

                // Notify staff in the main channel
                await channel.send({ content: `📥 **New Inquiry:** <@${user.id}> wants to buy **${itemName.replace(/_/g, ' ')}**.` });

            } catch (err) {
                console.error("Database Error:", err);
                await interaction.followUp({ content: "❌ Error saving your request.", flags: [MessageFlags.Ephemeral] });
            }
        }
    }
};