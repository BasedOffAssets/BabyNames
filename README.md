# Bitmoji ID bot

Discord bot that changes item IDs (hat, hair, top, ...) on your own Bitmoji.

## Commands
- `/bitmoji-setup token:<bitmoji_bsauth_token>` - run once (first user becomes the owner).
- `/bitmoji-save hat:1234 top:5678` - fill in only what you want to change.
  Use `other:` for colours, e.g. `hat_tone1=123`.

The bot reads your current avatar from Bitmoji, applies your changes and saves it.
Settings are kept in memory, so run `/bitmoji-setup` again after a restart.

## Run
    npm install
    DISCORD_TOKEN=your-discord-bot-token npm start

Never commit tokens to this repo.
