const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, applyChanges, buildPayload, saveAvatar, fetchAvatar } = require('./bitmoji');

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('Set DISCORD_TOKEN in your environment.'); process.exit(1); }

const command = new SlashCommandBuilder()
  .setName('bitmoji')
  .setDescription('Swap item IDs in a Bitmoji builder URL')
  .addStringOption(o => o.setName('url').setDescription('The sdk.bitmoji.com/web-builder URL').setRequired(true))
  .addStringOption(o => o.setName('changes').setDescription('e.g. hat=1234 top=5678 hair=999').setRequired(true));

const ITEMS = ['hat', 'hair', 'top', 'bottom', 'footwear', 'outerwear', 'brow', 'eye', 'ear', 'nose', 'mouth', 'jaw'];

const saveCommand = new SlashCommandBuilder()
  .setName('bitmoji-save')
  .setDescription('Change items on your Bitmoji account (owner only). Fill in only what you want to change.');
for (const name of ITEMS) {
  saveCommand.addIntegerOption(o => o.setName(name).setDescription(`New ${name} ID`).setMinValue(0));
}
saveCommand.addStringOption(o => o.setName('other').setDescription('Anything else, e.g. hat_tone1=123 hair_tone=456'));
saveCommand.addStringOption(o => o.setName('url').setDescription('Optional: use this builder URL as the starting look instead of the current one'));

// Settings live in memory (seeded from env vars; /bitmoji-setup can change them).
const state = {
  owner: process.env.OWNER_ID || null,
  token: process.env.BITMOJI_TOKEN || null,
  url: process.env.BASE_URL || null,
};

const setupCommand = new SlashCommandBuilder()
  .setName('bitmoji-setup')
  .setDescription('Set your Bitmoji token (first user becomes owner)')
  .addStringOption(o => o.setName('token').setDescription('Your bitmoji_bsauth_token cookie value'))
  .addStringOption(o => o.setName('url').setDescription('Your current sdk.bitmoji.com/web-builder URL'));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  const rest = new REST({ version: '10' }).setToken(token);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [command.toJSON(), saveCommand.toJSON(), setupCommand.toJSON()] });
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  if (i.commandName === 'bitmoji-setup') {
    if (!state.owner) state.owner = i.user.id;
    if (i.user.id !== state.owner) return i.reply({ content: 'Only the owner can use this.', ephemeral: true });
    try {
      const token = i.options.getString('token');
      const url = i.options.getString('url');
      if (url) applyChanges(url, {}); // validates host and format
      if (token) state.token = token.trim();
      if (url) state.url = url;
    } catch (e) {
      return i.reply({ content: `Error: ${e.message}`, ephemeral: true });
    }
    return i.reply({ content: `Owner: you. Token: ${state.token ? 'set' : 'missing'}. Avatar URL: ${state.url ? 'set' : 'missing'}.`, ephemeral: true });
  }
  if (i.commandName === 'bitmoji-save') {
    if (!state.owner || !state.token) return i.reply({ content: 'Not set up yet. Run /bitmoji-setup with your token.', ephemeral: true });
    if (i.user.id !== state.owner) return i.reply({ content: 'Only the owner can use this.', ephemeral: true });
    await i.deferReply({ ephemeral: true });
    try {
      const changes = {};
      for (const name of ITEMS) {
        const v = i.options.getInteger(name);
        if (v !== null) changes[name] = String(v);
      }
      const other = i.options.getString('other');
      if (other) Object.assign(changes, parseChanges(other));
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const urlOpt = i.options.getString('url');
      let payload;
      if (urlOpt) {
        payload = buildPayload(applyChanges(urlOpt, changes));
      } else {
        payload = await fetchAvatar(state.token); // always starts from your real current look
        for (const [k, v] of Object.entries(changes)) payload.option_ids[k] = Number(v);
      }
      await saveAvatar(payload, state.token);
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
