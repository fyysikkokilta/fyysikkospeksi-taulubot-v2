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

- `/help` - Show bot information and instructions
- `/taulu` - Process your profile picture with Fyysikkospeksi frame

## Usage

1. Send `/help` to see instructions
2. Send `/taulu` to get your profile picture with a Fyysikkospeksi frame
3. The bot automatically fetches your profile picture and adds the frame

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
