const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, applyChanges } = require('./bitmoji');

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('Set DISCORD_TOKEN in your environment.'); process.exit(1); }

const command = new SlashCommandBuilder()
  .setName('bitmoji')
  .setDescription('Swap item IDs in a Bitmoji builder URL')
  .addStringOption(o => o.setName('url').setDescription('The sdk.bitmoji.com/web-builder URL').setRequired(true))
  .addStringOption(o => o.setName('changes').setDescription('e.g. hat=1234 top=5678 hair=999').setRequired(true));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  const rest = new REST({ version: '10' }).setToken(token);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [command.toJSON()] });
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand() || i.commandName !== 'bitmoji') return;
  try {
    const changes = parseChanges(i.options.getString('changes'));
    const out = applyChanges(i.options.getString('url'), changes);
    await i.reply({ content: `Updated ${Object.keys(changes).join(', ')}:\n${out}`, ephemeral: true });
  } catch (e) {
    await i.reply({ content: `Error: ${e.message}`, ephemeral: true });
  }
});

client.login(token);
