const { Client, GatewayIntentBits, MessageFlags, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');
const store = require('./store');

const discordToken = process.env.DISCORD_TOKEN;
if (!discordToken) { console.error('Set DISCORD_TOKEN in your environment.'); process.exit(1); }

// Saved to disk so they survive restarts; /bitmoji-setup sets them.
const saved = store.load();
const state = {
  owner: saved.owner || process.env.OWNER_ID || null,
  token: saved.token || process.env.BITMOJI_TOKEN || null,
};
const persist = () => store.save({ owner: state.owner, token: state.token });

// The exact 66 option_ids keys the bitmoji.com editor sends (from a real save request).
const EDITOR_KEYS = new Set([
  'brow', 'clothing_type', 'ear', 'eye', 'face_proportion', 'hair', 'hair_tone', 'jaw', 'mouth', 'nose', 'pupil_tone', 'skin_tone',
  ...['bottom', 'footwear', 'hat', 'outerwear', 'top'].flatMap(k => [k, ...Array.from({ length: k === 'hat' ? 9 : 10 }, (_, n) => `${k}_tone${n + 1}`)]),
]);

const ITEMS = ['hat', 'hair', 'top', 'bottom', 'footwear', 'outerwear', 'brow', 'eye', 'ear', 'nose', 'mouth', 'jaw'];

const setup = new SlashCommandBuilder()
  .setName('bitmoji-setup')
  .setDescription('Set your Bitmoji token (the first person to run this becomes the owner)')
  .addStringOption(o => o.setName('token').setDescription('Your bitmoji_bsauth_token cookie value').setRequired(true));

const save = new SlashCommandBuilder()
  .setName('bitmoji-save')
  .setDescription('Change items on your Bitmoji. Fill in only what you want to change.');
for (const name of ITEMS) {
  save.addIntegerOption(o => o.setName(name).setDescription(`New ${name} ID`).setMinValue(0));
}
save.addStringOption(o => o.setName('other').setDescription('Anything else, e.g. hat_tone1=123 hair_tone=456'));

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('clientReady', async () => {
  const rest = new REST({ version: '10' }).setToken(discordToken);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [setup.toJSON(), save.toJSON()] });
  console.log(`Logged in as ${client.user.tag}`);
});

const reply = (i, content) => (i.deferred ? i.editReply(content) : i.reply({ content, flags: MessageFlags.Ephemeral }));

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;

  if (i.commandName === 'bitmoji-setup') {
    if (!state.owner) state.owner = i.user.id;
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    state.token = i.options.getString('token').trim();
    const stored = persist();
    return reply(i, `Token saved${stored ? '' : ' (for now only: no storage volume, so it will be lost on restart)'}. You can use /bitmoji-save now.`);
  }

  if (i.commandName === 'bitmoji-save') {
    if (!state.owner || !state.token) return reply(i, 'Not set up yet. Run /bitmoji-setup with your token.');
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const changes = {};
      for (const name of ITEMS) {
        const v = i.options.getInteger(name);
        if (v !== null) changes[name] = v;
      }
      Object.assign(changes, parseChanges(i.options.getString('other') ?? ''));
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const payload = await fetchAvatar(state.token); // starts from your real current look
      Object.assign(payload.option_ids, changes);
      let result = await saveAvatar(payload, state.token);
      // Experiment: the editor's Save re-saves data that already exists, so save once more.
      await new Promise(r => setTimeout(r, 2000));
      result = await saveAvatar(payload, state.token);
      // What was sent for each changed item, including its colour (_tone) fields, to compare with the editor.
      const sent = Object.keys(payload.option_ids)
        .filter(k => Object.keys(changes).some(c => k === c || k.startsWith(`${c}_tone`)))
        .sort()
        .map(k => `${k}=${payload.option_ids[k]}`)
        .join(' ');
      // Read it back to confirm Bitmoji really applied the change.
      await new Promise(r => setTimeout(r, 1500));
      const after = (await fetchAvatar(state.token)).option_ids;
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      const keys = Object.keys(payload.option_ids);
      const extra = keys.filter(k => !EDITOR_KEYS.has(k));
      const missing = [...EDITOR_KEYS].filter(k => !keys.includes(k));
      const diff = `Fields: sent ${keys.length}, editor 66. Extra: ${extra.join(', ') || 'none'}. Missing: ${missing.join(', ') || 'none'}. Id: ${result.id}`;
      const version = result.avatar_version_uuid ? ` Version ${result.avatar_version_uuid.slice(0, 8)}.` : '';
      if (missed.length) return reply(i, `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.${version}`);
      return reply(i, `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.${version}\nSent: ${sent}\n${diff}`);
    } catch (e) {
      if (e.auth) {
        state.token = null;
        persist();
        return reply(i, 'Your Bitmoji token is no longer valid. Run /bitmoji-setup with a fresh one.');
      }
      return reply(i, `Error: ${e.message}`);
    }
  }
});

client.login(discordToken);
