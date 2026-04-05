const { 
    ChannelType, PermissionFlagsBits, EmbedBuilder, MessageFlags,
    ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder 
} = require('discord.js');
const { pool } = require('../models/database');
const aiTriage = require('./ai-triage');
const edmCatalog = require('./ticket-logic/edm-catalog');
const staffControl = require('./ticket-logic/staff-control');
const rulesAI = require('./ai-rules-expert');
const ticketCloser = require('./ticket-closer'); 

module.exports = (client) => {
    client.on('interactionCreate', async (interaction) => {
        const staffRoleId = process.env.STAFF_ROLE_ID;

        // --- 1. BUTTON INTERACTIONS ---
        if (interaction.isButton()) {
            const { customId, guild, user, member, channel } = interaction;

            let type = '';
            let categoryId = '';

            if (customId === 'ticket_player_report') {
                type = 'player_report';
                categoryId = process.env.CATEGORY_PLAYER_REPORT;
            } else if (customId === 'ticket_bug_report') {
                type = 'bug_report';
                categoryId = process.env.CATEGORY_BUG_REPORT;
            } else if (customId === 'ticket_other') {
                type = 'other';
                categoryId = process.env.CATEGORY_OTHER;
            } else if (customId === 'edm_open_ticket') {
                type = 'edm';
                categoryId = process.env.CATEGORY_EDM;
            }

            if (type) return await handleTicketCreation(interaction, type, categoryId);

            // Staff Claim Logic
            if (customId === 'ticket_claim') {
                if (!member.roles.cache.has(staffRoleId)) {
                    return interaction.reply({ content: '❌ Only Staff can claim tickets.', flags: [MessageFlags.Ephemeral] });
                }

                const res = await pool.query('SELECT ticket_type FROM active_tickets WHERE channel_id = $1', [channel.id]);
                if (res.rows.length === 0) return interaction.reply({ content: '❌ Ticket data not found.', flags: [MessageFlags.Ephemeral] });

                const ticketType = res.rows[0].ticket_type;
                let targetCategory;

                switch (ticketType) {
                    case 'player_report': targetCategory = process.env.CLAIMED_PLAYER_CATEGORY; break;
                    case 'bug_report':    targetCategory = process.env.CLAIMED_BUG_CATEGORY;    break;
                    case 'edm':           targetCategory = process.env.CLAIMED_EDM_CATEGORY;    break;
                    default:              targetCategory = process.env.CLAIMED_OTHER_CATEGORY;  break;
                }

                try {
                    if (targetCategory) await channel.setParent(targetCategory, { lockPermissions: false });
                    await pool.query('UPDATE active_tickets SET claimed_by = $1, ai_active = FALSE WHERE channel_id = $2', [user.id, channel.id]);
                    return interaction.reply({ content: `🙋‍♂️ **Ticket claimed by <@${user.id}>.**\n📂 Channel moved to staff category. AI deactivated.` });
                } catch (error) {
                    console.error('Claim Error:', error);
                    return interaction.reply({ content: '⚠️ Move failed.', flags: [MessageFlags.Ephemeral] });
                }
            }

            // Close Button -> Show Modal
            if (customId === 'ticket_close') {
                if (!member.roles.cache.has(staffRoleId)) {
                    return interaction.reply({ content: '❌ Access Denied.', flags: [MessageFlags.Ephemeral] });
                }

                const modal = new ModalBuilder()
                    .setCustomId('modal_close_reason')
                    .setTitle('Close Ticket');

                const reasonInput = new TextInputBuilder()
                    .setCustomId('close_reason_input')
                    .setLabel("Reason for closing this ticket?")
                    .setStyle(TextInputStyle.Paragraph)
                    .setPlaceholder('Explain why this ticket is being closed...')
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
                return await interaction.showModal(modal);
            }
        }

        // --- 2. MODAL SUBMISSIONS (With Timeout Fix) ---
        if (interaction.isModalSubmit() && interaction.customId === 'modal_close_reason') {
            // Defer immediately to prevent "Unknown Interaction" 10062 error
            await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

            try {
                const reason = interaction.fields.getTextInputValue('close_reason_input');
                const res = await pool.query('SELECT * FROM active_tickets WHERE channel_id = $1', [interaction.channel.id]);
                
                if (res.rows.length > 0) {
                    const ticketData = res.rows[0];

                    // Send the DM
                    await ticketCloser.handleClose(interaction, reason, ticketData);

                    // DB Cleanup
                    await pool.query('DELETE FROM active_tickets WHERE channel_id = $1', [interaction.channel.id]);

                    await interaction.editReply('🔒 **Ticket Closing...** User DM-ed. Deleting in 5 seconds.');
                    setTimeout(() => interaction.channel.delete().catch(() => null), 5000);
                } else {
                    await interaction.editReply('⚠️ Ticket not in database. Deleting channel now.');
                    setTimeout(() => interaction.channel.delete().catch(() => null), 2000);
                }
            } catch (err) {
                console.error("Modal Submit Error:", err);
                await interaction.editReply("❌ Error processing closure.");
            }
        }
    });
};

async function handleTicketCreation(interaction, type, categoryId) {
    const { guild, user } = interaction;
    const staffRoleId = process.env.STAFF_ROLE_ID;

    try {
        const overwrites = [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { 
                id: user.id, 
                allow: [
                    PermissionFlagsBits.ViewChannel, 
                    PermissionFlagsBits.SendMessages, 
                    PermissionFlagsBits.AttachFiles,
                    PermissionFlagsBits.ReadMessageHistory
                ] 
            }
        ];

        // ADD STAFF ROLE TO NEW CHANNEL
        if (staffRoleId) {
            overwrites.push({
                id: staffRoleId,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.AttachFiles,
                    PermissionFlagsBits.ManageMessages,
                    PermissionFlagsBits.ReadMessageHistory,
                    PermissionFlagsBits.EmbedLinks,
                    PermissionFlagsBits.AddReactions
                ]
            });
        }

        const channel = await guild.channels.create({
            name: `${type}-${user.username}`,
            type: ChannelType.GuildText,
            parent: categoryId,
            permissionOverwrites: overwrites,
        });

        await pool.query(
            'INSERT INTO active_tickets (channel_id, user_id, ticket_type, ai_active) VALUES ($1, $2, $3, $4)',
            [channel.id, user.id, type, true]
        );

        const successEmbed = new EmbedBuilder()
            .setTitle('🎫 Ticket Created')
            .setDescription(`Your **${type.replace('_', ' ')}** ticket is open at ${channel}`)
            .setColor('#2ecc71');

        await interaction.reply({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
        await staffControl.sendStaffHeader(channel, type);

        if (type === 'edm') {
            await edmCatalog.start(channel, user);
        } else if (type === 'other') {
            await rulesAI.startOther(channel, user); 
        } else {
            await aiTriage.start(channel, user, type);
        }
    } catch (error) {
        console.error('Creation Error:', error);
        if (!interaction.replied) {
            await interaction.reply({ content: '❌ Failed to create ticket.', flags: [MessageFlags.Ephemeral] });
        }
    }
}