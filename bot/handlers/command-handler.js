const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async (client) => {
    const commands = [];
    const commandsPath = path.join(__dirname, '../commands');
    
    // Get all items in the commands directory
    const commandItems = fs.readdirSync(commandsPath);

    for (const item of commandItems) {
        const itemPath = path.join(commandsPath, item);
        const stat = fs.lstatSync(itemPath);

        if (stat.isDirectory()) {
            // It's a sub-folder (e.g., commands/admin/)
            const commandFiles = fs.readdirSync(itemPath).filter(file => file.endsWith('.js'));
            for (const file of commandFiles) {
                const filePath = path.join(itemPath, file);
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    commands.push(command.data.toJSON());
                }
            }
        } else if (item.endsWith('.js')) {
            // It's a standalone file (e.g., commands/add.js)
            const command = require(itemPath);
            if ('data' in command && 'execute' in command) {
                client.commands.set(command.data.name, command);
                commands.push(command.data.toJSON());
            }
        }
    }

    // Register with Discord
    const rest = new REST().setToken(process.env.DISCORD_TOKEN);
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands },
        );
        console.log('Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error('Error registering commands:', error);
    }
};