# Bitmoji ID bot

Discord bot that changes item IDs (hat, hair, top, ...) on your own Bitmoji.

## Commands
- `/bitmoji-setup token:<bitmoji_bsauth_token>` - run once (first user becomes the owner).
- `/bitmoji-save hat:1234 top:5678` - fill in only what you want to change.
  Use `other:` for colours, e.g. `hat_tone1=123`.

The bot reads your current avatar from Bitmoji, applies your changes, then opens the real
outfit editor in a headless browser and presses Save so the change goes live (a direct API
save only creates a draft). That needs Chromium, so deploy with the included Dockerfile.
The token is saved to `DATA_DIR` (default `/data`; mount a persistent volume there), so you only run
`/bitmoji-setup` again if Bitmoji rejects the token. The bot tells you when that happens.

## Run
    npm install
    DISCORD_TOKEN=your-discord-bot-token npm start

Never commit tokens to this repo.
