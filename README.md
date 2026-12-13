# Bitmoji ID bot

Discord bot that changes item IDs (hat, hair, top, ...) on your own Bitmoji.

## Commands
- `/bitmoji-setup token:<bitmoji_bsauth_token>` - run once (first user becomes the owner).
- `/bitmoji-save hat:1234 top:5678` - fill in only what you want to change.
  Use `other:` for colours, e.g. `hat_tone1=123`.
- `/bitmoji-scan item:hat from:100 to:149` - try up to 50 IDs, then put your item back.
- `/bitmoji-results item:hat` - which IDs were accepted, rejected or unknown.
- `/bitmoji-stop` - stop a running scan.

"Accepted" means Bitmoji stored the ID, not that it shows in Snapchat.
Scripted access is against Snap's terms and could get your account restricted.

The bot reads your current avatar from Bitmoji, applies your changes and saves it.
The token is saved to `DATA_DIR` (default `/data`; mount a persistent volume there), so you only run
`/bitmoji-setup` again if Bitmoji rejects the token. The bot tells you when that happens.

## Run
    npm install
    DISCORD_TOKEN=your-discord-bot-token npm start

Never commit tokens to this repo.
