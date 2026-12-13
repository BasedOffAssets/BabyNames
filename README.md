# Bitmoji ID bot

Discord bot that changes item IDs (hat, hair, top, ...) on your own Bitmoji.

## Commands
- `/bitmoji-setup token:<bitmoji_bsauth_token>` - run once (first user becomes the owner).
- `/bitmoji-save hat:1234 top:5678` - fill in only what you want to change.
  Use `other:` for colours, e.g. `hat_tone1=123`.
- `/bitmoji-logchannel channel:#tokens` - post each token event (added, first worked, rejected) in that channel. The bot needs permission to view and send messages there.
- Or set `LOG_WEBHOOK_URL` (a Discord webhook link) as an environment variable to post there instead. Keep it out of the repo.
- `/bitmoji-tokens` - when each token was added, last worked and stopped working (full tokens, kept on your volume; only you see the reply).

The bot reads your current avatar from Bitmoji, applies your changes and saves it.
The token is saved to `DATA_DIR` (default `/data`; mount a persistent volume there), so you only run
`/bitmoji-setup` again if Bitmoji rejects the token. The bot tells you when that happens.

## Website (optional)
Set `SITE_PASSWORD` (use a long one) to turn on a private website with the same features.
On Railway, add a domain to the service to reach it. It has a dressing room: drag your Bitmoji to spin it, tap items in the wardrobe to try them on,
press Surprise me for random clothes, and save looks to wear again (kept in `DATA_DIR`).
It shows only the last 4 characters of tokens
and never posts them to the log channel or webhook.

## Run
    npm install
    DISCORD_TOKEN=your-discord-bot-token npm start

Never commit tokens to this repo.
