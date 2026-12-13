const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, applyChanges, buildPayload, saveAvatar } = require('./bitmoji');

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('Set DISCORD_TOKEN in your environment.'); process.exit(1); }

const command = new SlashCommandBuilder()
  .setName('bitmoji')
  .setDescription('Swap item IDs in a Bitmoji builder URL')
  .addStringOption(o => o.setName('url').setDescription('The sdk.bitmoji.com/web-builder URL').setRequired(true))
  .addStringOption(o => o.setName('changes').setDescription('e.g. hat=1234 top=5678 hair=999').setRequired(true));

const saveCommand = new SlashCommandBuilder()
  .setName('bitmoji-save')
  .setDescription('Change item IDs on your Bitmoji account (owner only)')
  .addStringOption(o => o.setName('changes').setDescription('e.g. hat=1234 top=5678').setRequired(true))
  .addStringOption(o => o.setName('url').setDescription('Optional: reset the saved avatar from a builder URL'));

// Current avatar is remembered between commands (seeded from BASE_URL, kept in memory).
let currentUrl = process.env.BASE_URL || null;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  const rest = new REST({ version: '10' }).setToken(token);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [command.toJSON(), saveCommand.toJSON()] });
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  if (i.commandName === 'bitmoji-save') {
    const { OWNER_ID, BITMOJI_TOKEN } = process.env;
    if (!OWNER_ID || !BITMOJI_TOKEN) return i.reply({ content: 'Not configured: set OWNER_ID and BITMOJI_TOKEN.', ephemeral: true });
    if (i.user.id !== OWNER_ID) return i.reply({ content: 'Only the owner can use this.', ephemeral: true });
    await i.deferReply({ ephemeral: true });
    try {
      const changes = parseChanges(i.options.getString('changes'));
      const base = i.options.getString('url') || currentUrl;
      if (!base) throw new Error('No saved avatar yet. Run once with the url option, or set BASE_URL in Railway.');
      const url = applyChanges(base, changes);
      await saveAvatar(buildPayload(url), BITMOJI_TOKEN);
      currentUrl = url;
      return i.editReply(`Saved to your Bitmoji. Changed: ${Object.keys(changes).join(', ')}`);
    } catch (e) {
      return i.editReply(`Error: ${e.message}`);
    }
  }
  if (i.commandName !== 'bitmoji') return;
  try {
    const changes = parseChanges(i.options.getString('changes'));
    const out = applyChanges(i.options.getString('url'), changes);
    await i.reply({ content: `Updated ${Object.keys(changes).join(', ')}:\n${out}`, ephemeral: true });
  } catch (e) {
    await i.reply({ content: `Error: ${e.message}`, ephemeral: true });
  }
});

client.login(token);
