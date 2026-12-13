const { Client, GatewayIntentBits, MessageFlags, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');
const { scan, restorePending, formatResults, MAX_IDS } = require('./scanner');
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

const itemOption = o => o.setName('item').setDescription('Which item').setRequired(true)
  .addChoices(...ITEMS.map(name => ({ name, value: name })));
const scanCommand = new SlashCommandBuilder()
  .setName('bitmoji-scan')
  .setDescription(`Test up to ${MAX_IDS} IDs for one item, then put your avatar back`)
  .addStringOption(itemOption)
  .addIntegerOption(o => o.setName('from').setDescription('First ID').setRequired(true).setMinValue(0))
  .addIntegerOption(o => o.setName('to').setDescription('Last ID').setRequired(true).setMinValue(0));
const stopCommand = new SlashCommandBuilder().setName('bitmoji-stop').setDescription('Stop the running scan');
const resultsCommand = new SlashCommandBuilder()
  .setName('bitmoji-results')
  .setDescription('Show which IDs Bitmoji accepted and rejected')
  .addStringOption(itemOption);

let busy = false; // one save or scan at a time, so they don't overwrite each other
let stopRequested = false;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('clientReady', async () => {
  const rest = new REST({ version: '10' }).setToken(discordToken);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [setup, save, scanCommand, stopCommand, resultsCommand].map(c => c.toJSON()) });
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

  if (i.commandName === 'bitmoji-stop' || i.commandName === 'bitmoji-results') {
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    if (i.commandName === 'bitmoji-results') {
      const item = i.options.getString('item');
      return reply(i, formatResults(item, store.results(item)));
    }
    if (!busy) return reply(i, 'Nothing is running.');
    stopRequested = true;
    return reply(i, 'Stopping after the current ID, then putting your avatar back.');
  }

  if (i.commandName === 'bitmoji-scan') {
    if (!state.owner || !state.token) return reply(i, 'Not set up yet. Run /bitmoji-setup with your token.');
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    const item = i.options.getString('item');
    const from = i.options.getInteger('from');
    const to = i.options.getInteger('to');
    if (to < from || to - from >= MAX_IDS) return reply(i, `Pick a range of 1 to ${MAX_IDS} IDs.`);
    if (busy) return reply(i, 'A save or scan is already running.');
    busy = true;
    stopRequested = false;
    const token = state.token;
    const api = { fetchAvatar, saveAvatar };
    const forgetToken = () => { if (state.token === token) { state.token = null; persist(); } };
    try {
      await i.deferReply({ flags: MessageFlags.Ephemeral });
      await restorePending({ api, store, token });
      await reply(i, `Scanning ${item} ${from}-${to}. Use /bitmoji-stop to cancel.`);
      const r = await scan({
        api, store, token, item, from, to,
        shouldStop: () => stopRequested,
        onProgress: async ({ tested, total }) => {
          if (tested % 5 === 0) await reply(i, `Scanning ${item}: ${tested}/${total} done.`).catch(() => {});
        },
      });
      if (r.authError) forgetToken();
      const back = r.restored ? `Your ${item} is back to ${r.before}.` : `**Your ${item} was NOT put back.** It was ${r.before}. Set it with /bitmoji-save.`;
      return await reply(i, `${r.stopped ? `Stopped early: ${r.stopped}` : 'Scan finished.'} Tested ${r.tested}: ${r.counts.accepted} accepted, ${r.counts.rejected} rejected, ${r.counts.unknown} unknown.\n${back}\nSee /bitmoji-results item:${item}`);
    } catch (e) {
      if (e.auth) forgetToken();
      return await reply(i, `Error: ${e.message}`);
    } finally {
      busy = false;
    }
  }

  if (i.commandName === 'bitmoji-save') {
    if (!state.owner || !state.token) return reply(i, 'Not set up yet. Run /bitmoji-setup with your token.');
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    if (busy) return reply(i, 'A save or scan is already running.');
    busy = true;
    try {
      await i.deferReply({ flags: MessageFlags.Ephemeral });
      const changes = {};
      for (const name of ITEMS) {
        const v = i.options.getInteger(name);
        if (v !== null) changes[name] = v;
      }
      Object.assign(changes, parseChanges(i.options.getString('other') ?? ''));
      if (!Object.keys(changes).length) throw new Error('Pick at least one thing to change.');
      const payload = await fetchAvatar(state.token); // starts from your real current look
      Object.assign(payload.option_ids, changes);
      const result = await saveAvatar(payload, state.token);
      // Read it back to confirm Bitmoji really applied the change.
      await new Promise(r => setTimeout(r, 1500));
      const after = (await fetchAvatar(state.token)).option_ids;
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      const version = result.avatar_version_uuid ? ` Version ${result.avatar_version_uuid.slice(0, 8)}.` : '';
      if (missed.length) return reply(i, `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.${version}`);
      if (store.getPending()?.item in changes) store.setPending(null); // your new choice beats an unfinished scan's restore
      return reply(i, `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.${version} If Snapchat still looks the same, close and reopen Snapchat to refresh it.`);
    } catch (e) {
      if (e.auth) {
        state.token = null;
        persist();
        return reply(i, 'Your Bitmoji token is no longer valid. Run /bitmoji-setup with a fresh one.');
      }
      return reply(i, `Error: ${e.message}`);
    } finally {
      busy = false;
    }
  }
});

client.login(discordToken);
