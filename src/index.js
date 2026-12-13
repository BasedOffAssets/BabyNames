const { ChannelType, Client, GatewayIntentBits, MessageFlags, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { parseChanges, fetchAvatar, saveAvatar } = require('./bitmoji');
const store = require('./store');
const { startWeb } = require('./web');

const discordToken = process.env.DISCORD_TOKEN;
if (!discordToken) { console.error('Set DISCORD_TOKEN in your environment.'); process.exit(1); }

// Saved to disk so they survive restarts; /bitmoji-setup sets them.
const saved = store.load();
const state = {
  owner: saved.owner || process.env.OWNER_ID || null,
  token: saved.token || process.env.BITMOJI_TOKEN || null,
  logChannel: saved.logChannel || process.env.LOG_CHANNEL_ID || null,
};
if (state.token) store.logToken(state.token, 'added'); // no-op if it is already in the history
const persist = () => store.save({ owner: state.owner, token: state.token, logChannel: state.logChannel });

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

const tokenHistory = new SlashCommandBuilder()
  .setName('bitmoji-tokens')
  .setDescription('Show your Bitmoji tokens and when they were added, last worked and stopped working');

const logChannelCommand = new SlashCommandBuilder()
  .setName('bitmoji-logchannel')
  .setDescription('Post token events (added, first worked, rejected) to a channel')
  .addChannelOption(o => o.setName('channel').setDescription('Channel to post in').addChannelTypes(ChannelType.GuildText).setRequired(true));

// Posts the full token to the chosen channel. Returns an error message, or null if it worked.
async function postLog(text) {
  const webhook = process.env.LOG_WEBHOOK_URL; // set in Railway, never in the repo
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return null;
    } catch (e) {
      console.error(`Could not post to the log webhook: ${e.message}`);
      return `Could not post to the log webhook (${e.message}). Check LOG_WEBHOOK_URL.`;
    }
  }
  if (!state.logChannel) return null;
  try {
    const channel = await client.channels.fetch(state.logChannel);
    await channel.send({ content: text, allowedMentions: { parse: [] } });
    return null;
  } catch (e) {
    console.error(`Could not post to the log channel: ${e.message}`);
    return `Could not post in the log channel (${e.message}). Check the bot can see it and send messages there.`;
  }
}

const when = ms => `<t:${Math.floor(ms / 1000)}:f>`;
const showHistory = () => {
  const all = store.history().reverse();
  if (!all.length) return 'No tokens recorded yet. Run /bitmoji-setup.';
  const lines = all.map(e => {
    const parts = [`added ${when(e.addedAt)}`, e.lastOkAt ? `last worked ${when(e.lastOkAt)}` : 'never confirmed working'];
    parts.push(e.rejectedAt ? `**rejected** ${when(e.rejectedAt)} (HTTP ${e.status ?? '?'})` : 'still valid as far as I know');
    return `\`${e.token ?? e.fp}\`\n${parts.join(', ')}`;
  });
  // Discord replies are capped at 2000 characters, so show as many as fit, newest first.
  let out = '';
  let shown = 0;
  for (const line of lines) {
    if ((out + line).length > 1850) break;
    out += `${out ? '\n\n' : ''}${line}`;
    shown++;
  }
  return shown < lines.length ? `${out}\n\n(${lines.length - shown} older not shown)` : out;
};

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('clientReady', async () => {
  const rest = new REST({ version: '10' }).setToken(discordToken);
  await rest.put(Routes.applicationCommands(client.user.id), { body: [setup, save, tokenHistory, logChannelCommand].map(c => c.toJSON()) });
  console.log(`Logged in as ${client.user.tag}`);
});

const reply = (i, content) => (i.deferred ? i.editReply(content) : i.reply({ content, flags: MessageFlags.Ephemeral }));

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;

  if (i.commandName === 'bitmoji-setup') {
    if (!state.owner) state.owner = i.user.id;
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    state.token = i.options.getString('token').trim();
    store.logToken(state.token, 'added');
    const stored = persist();
    const logError = await postLog(`Token added: \`${state.token}\``);
    return reply(i, `Token saved${stored ? '' : ' (for now only: no storage volume, so it will be lost on restart)'}. You can use /bitmoji-save now.${logError ? `\n${logError}` : ''}`);
  }

  if (i.commandName === 'bitmoji-logchannel') {
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    if (process.env.LOG_WEBHOOK_URL) return reply(i, 'A webhook (LOG_WEBHOOK_URL) is set, so it is used instead of a channel.');
    state.logChannel = i.options.getChannel('channel').id;
    persist();
    const logError = await postLog('Token log channel set. Token events will be posted here.');
    return reply(i, logError ?? `Done. Token events will be posted in <#${state.logChannel}>.`);
  }

  if (i.commandName === 'bitmoji-tokens') {
    if (i.user.id !== state.owner) return reply(i, 'Only the owner can use this.');
    return reply(i, showHistory());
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
      const result = await saveAvatar(payload, state.token);
      // Read it back to confirm Bitmoji really applied the change.
      await new Promise(r => setTimeout(r, 1500));
      const after = (await fetchAvatar(state.token)).option_ids;
      const missed = Object.entries(changes).filter(([k, v]) => after[k] !== v).map(([k, v]) => `${k} (wanted ${v}, now ${after[k]})`);
      if (store.logToken(state.token, 'ok')) await postLog(`Token worked for the first time: \`${state.token}\``);
      const version = result.avatar_version_uuid ? ` Version ${result.avatar_version_uuid.slice(0, 8)}.` : '';
      if (missed.length) return reply(i, `Bitmoji accepted the save but did NOT apply: ${missed.join(', ')}.${version}`);
      return reply(i, `Bitmoji confirms: ${Object.keys(changes).join(', ')} changed.${version} If Snapchat still looks the same, close and reopen Snapchat to refresh it.`);
    } catch (e) {
      if (e.auth) {
        store.logToken(state.token, 'rejected', e.status);
        await postLog(`Token rejected (HTTP ${e.status}): \`${state.token}\``);
        state.token = null;
        persist();
        return reply(i, `Bitmoji rejected your token (HTTP ${e.status}). Run /bitmoji-setup with a fresh one. /bitmoji-tokens shows the history.`);
      }
      return reply(i, `Error: ${e.message}`);
    }
  }
});

if (process.env.SITE_PASSWORD) {
  startWeb({ password: process.env.SITE_PASSWORD, port: process.env.PORT || 3000, items: ITEMS, state, persist, store });
}

client.login(discordToken);
