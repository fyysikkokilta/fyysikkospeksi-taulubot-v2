import TelegramBot, { TelegramExecutionContext } from '@codebam/cf-workers-telegram-bot'
import { Jimp } from 'jimp'

export interface Environment {
	SECRET_TELEGRAM_API_TOKEN: string
}

interface FrameData {
	name: string
	url: string
	position: 'normal' | 'above'
}

// Fyysikkospeksi frame data
const FRAMES: FrameData[] = [
	{
		name: 'normal',
		url: 'https://raw.githubusercontent.com/fyysikkokilta/fyysikkospeksi-taulubot/main/taulubot/images/frame.png',
		position: 'normal'
	},
	{
		name: 'above',
		url: 'https://raw.githubusercontent.com/fyysikkokilta/fyysikkospeksi-taulubot/main/taulubot/images/frame_above.png',
		position: 'above'
	}
]

export default {
	async fetch(request: Request, env: Environment, ctx: ExecutionContext): Promise<Response> {
		const bot = new TelegramBot(env.SECRET_TELEGRAM_API_TOKEN)

		await bot
			.on('start', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						await context.reply(
							'🎭 Tervetuloa Fyysikkospeksi Taulubottiin!\n\n' +
								'Lähetä minulle profiilikuvasi, niin lisään siihen Fyysikkospeksi-kehyksen!\n\n' +
								'Käytettävissä olevat kehykset:\n' +
								'• /normal - Tavallinen kehys\n' +
								'• /above - Värikäs kehys yläpuolelle\n\n' +
								'Lähetä kuva tai valitse komento!'
						)
						break
					default:
						break
				}
				return new Response('ok')
			})
			.on('normal', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						await context.reply('Lähetä profiilikuvasi, niin lisään siihen tavallisen kehyksen!')
						break
					default:
						break
				}
				return new Response('ok')
			})
			.on('above', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						await context.reply('Lähetä profiilikuvasi, niin lisään siihen värikkään kehyksen!')
						break
					default:
						break
				}
				return new Response('ok')
			})
			.on('photo', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						try {
							await context.reply('Käsittelen kuvaa...')

							// Get the largest photo from the message
							const message = context.update?.message
							const photos = message?.photo
							if (!photos || photos.length === 0) {
								await context.reply('Virhe: Kuvia ei löytynyt.')
								return new Response('ok')
							}

							const largestPhoto = photos.reduce((prev: any, current: any) =>
								(prev.file_size || 0) > (current.file_size || 0) ? prev : current
							)

							// Get file info and download the image
							const fileInfo = await context.getFile(largestPhoto.file_id)
							const fileData = (await fileInfo.json()) as { result: { file_path: string } }
							const imageUrl = `https://api.telegram.org/file/bot${env.SECRET_TELEGRAM_API_TOKEN}/${fileData.result.file_path}`

							// Process image with normal frame by default
							const processedImage = await processImageWithFrame(imageUrl, FRAMES[0])

							// Convert buffer to base64 for Telegram
							const base64Image = processedImage.toString('base64')
							const dataUrl = `data:image/png;base64,${base64Image}`

							// Send the processed image back
							await context.replyPhoto(dataUrl, '🎭 Profiilikuvasi Fyysikkospeksi-kehyksellä!')
						} catch (error) {
							console.error('Error processing image:', error)
							await context.reply('Virhe kuvan käsittelyssä. Yritä uudelleen.')
						}
						break
					default:
						break
				}
				return new Response('ok')
			})
			.handle(request.clone())

		return new Response('Fyysikkospeksi Taulubot is running!')
	}
}

async function processImageWithFrame(imageUrl: string, frameData: FrameData): Promise<Buffer> {
	try {
		// Load the user's profile picture
		const userImage = await Jimp.read(imageUrl)

		// Load the frame image
		const frameImage = await Jimp.read(frameData.url)

		// Resize user image to fit within the frame (maintaining aspect ratio)
		const frameWidth = frameImage.width
		const frameHeight = frameImage.height

		// Calculate the size for the user image to fit nicely in the frame
		const maxUserWidth = Math.floor(frameWidth * 0.7)
		const maxUserHeight = Math.floor(frameHeight * 0.7)

		userImage.resize({ w: maxUserWidth, h: maxUserHeight })

		// Calculate position to center the user image
		const x = Math.floor((frameWidth - userImage.width) / 2)
		const y = Math.floor((frameHeight - userImage.height) / 2)

		// Composite the user image onto the frame
		if (frameData.position === 'above') {
			// For "above" frame, place user image in the lower part
			const adjustedY = Math.floor(y + frameHeight * 0.1)
			frameImage.composite(userImage, x, adjustedY)
		} else {
			// For normal frame, center the image
			frameImage.composite(userImage, x, y)
		}

		// Convert to buffer
		return await frameImage.getBuffer('image/png')
	} catch (error) {
		console.error('Error in processImageWithFrame:', error)
		throw error
	}
}
