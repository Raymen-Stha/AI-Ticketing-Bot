const { pool } = require('../models/database');
const { EmbedBuilder } = require('discord.js');
// Replace with your preferred AI library (e.g., @google/generative-ai)
const OpenAI = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENROUTER_API_KEY });


module.exports = async (message) => {
    if (message.author.bot || !message.guild) return;

    // 1. Check if this channel is an active AI ticket
    const res = await pool.query(
        'SELECT * FROM active_tickets WHERE channel_id = $1 AND ai_active = TRUE',
        [message.channel.id]
    );

    if (res.rows.length === 0) return;

    const ticket = res.rows[0];
    const userResponse = message.content;

    // 2. Build the AI Prompt based on Ticket Type
    const prompt = `
        You are a support assistant for a Roleplay Server.
        Current Ticket Type: ${ticket.ticket_type}
        Previous Conversation: ${JSON.stringify(ticket.responses)}
        User just said: "${userResponse}"

        Task: 
        - If you have enough info to help staff, say "COMPLETED".
        - Otherwise, ask ONE short, professional follow-up question to help staff resolve this ${ticket.ticket_type}.
        - Keep it brief. No yapping.
    `;

    try {
        const result = await model.generateContent(prompt);
        const aiText = result.response.text();

        if (aiText.includes("COMPLETED")) {
            await pool.query('UPDATE active_tickets SET ai_active = FALSE WHERE channel_id = $1', [message.channel.id]);
            return message.reply("✅ **Information Gathered.** Staff will review this shortly. AI Triage is now offline.");
        }

        // 3. Save response to DB and ask next question
        const updatedResponses = [...ticket.responses, { user: userResponse, ai_ask: aiText }];
        await pool.query(
            'UPDATE active_tickets SET responses = $1, current_step = current_step + 1 WHERE channel_id = $1',
            [JSON.stringify(updatedResponses), message.channel.id]
        );

        const nextEmbed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`${ticket.ticket_type} Triage`)
            .setDescription(aiText)
            .setFooter({ text: `Step ${ticket.current_step + 1}` });

        await message.reply({ embeds: [nextEmbed] });

    } catch (error) {
        console.error("AI Error:", error);
        message.reply("⚠️ The AI is having trouble thinking. A staff member will assist you manually.");
    }
};