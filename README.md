# Fyysikkospeksi Taulubot

🎭 Telegram bot for adding a Fyysikkospeksi related frame to user's profile picture.

This is a Cloudflare Workers implementation of the Fyysikkospeksi Taulubot, originally created by [fyysikkokilta](https://github.com/fyysikkokilta/fyysikkospeksi-taulubot).

## Features

- Add Fyysikkospeksi frames to profile pictures
- Two frame types: normal and above (colorized)
- Automatic image processing and resizing
- Finnish language interface
- Local frame images included in `/images` directory

## Commands

- `/start` - Welcome message and instructions
- `/normal` - Use normal frame
- `/above` - Use colorized frame above

## Usage

1. Send `/start` to begin
2. Send a photo or use a frame command
3. Receive your photo with the Fyysikkospeksi frame!

## Deployment

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/your-username/fyysikkospeksi-taulubot)

### Manual Deployment

1. Set your `SECRET_TELEGRAM_API_TOKEN` in Cloudflare Workers secrets
2. Deploy with `wrangler deploy`

## Development

```bash
npm install
npm run dev
```

## License

MIT License - Pictures: CC0-1.0
