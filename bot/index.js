require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { initDatabase, pool } = require('./models/database');
const loadCommands = require('./handlers/command-handler');
const loadEvents = require('./handlers/event-handler');
const aiTriage = require('./handlers/ai-triage'); 
const rulesAI = require('./handlers/ai-rules-expert'); 

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // REQUIRED for AI to read text
        GatewayIntentBits.GuildMembers
    ]
});

client.commands = new Collection();

// 1. Slash Command & Button Listener
client.on('interactionCreate', async (interaction) => {
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(`Error executing ${interaction.commandName}:`, error);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: '❌ Internal Error.', ephemeral: true });
            }
        }
    }
});

// 2. AI Message Listener (The Smart Switchboard)
client.on('messageCreate', async (message) => {
    // Ignore bots and DM messages
    if (message.author.bot || !message.guild) return;

    try {
        /* We JOIN active_tickets (to see if AI is ON) 
           with triage_ai_memory (to get the TICKET TYPE and CONVERSATION HISTORY)
        */
        const res = await pool.query(
            `SELECT a.ai_active, t.ticket_type, t.knowledge, t.metadata 
             FROM active_tickets a 
             JOIN triage_ai_memory t ON a.channel_id = t.channel_id 
             WHERE a.channel_id = $1 AND a.ai_active = TRUE`, 
            [message.channel.id]
        );

        if (res.rows.length > 0) {
            const ticket = res.rows[0];

            // ROUTE A: Structured Reports (In-Game ID, Evidence, etc.)
            if (ticket.ticket_type === 'player_report' || ticket.ticket_type === 'bug_report') {
                await aiTriage.handleMessage(message, ticket);
            } 
            // ROUTE B: General Rules & Logic (Uses Memory)
            else {
                await rulesAI.handleOtherTicket(message, ticket);
            }
        }
    } catch (error) {
        console.error("AI Routing Error:", error);
    }
});

// 3. Bot Startup Sequence
async function startBot() {
    try {
        await initDatabase();
        console.log('✅ PostgreSQL Database Connected.');

        await loadCommands(client);
        await loadEvents(client);

        await client.login(process.env.DISCORD_TOKEN);
        console.log(`🤖 Logged in as ${client.user.tag}`);
    } catch (error) {
        console.error('CRITICAL_START_ERROR:', error);
    }
}

startBot();