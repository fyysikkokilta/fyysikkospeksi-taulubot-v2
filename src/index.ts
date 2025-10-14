import TelegramBot, { TelegramExecutionContext } from '@codebam/cf-workers-telegram-bot'
import { Jimp } from 'jimp'
import { Buffer } from 'node:buffer'

export interface Environment {
	SECRET_TELEGRAM_API_TOKEN: string
	ASSETS: Fetcher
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
		url: '/frame.png',
		position: 'normal'
	},
	{
		name: 'above',
		url: '/frame_above.png',
		position: 'above'
	}
]

export default {
	async fetch(request: Request, env: Environment, ctx: ExecutionContext): Promise<Response> {
		const bot = new TelegramBot(env.SECRET_TELEGRAM_API_TOKEN)

		await bot
			.on('help', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						await context.reply(
							'🎭 Fyysikkospeksi Taulubot\n\n' +
								'Use the /taulu command to get your profile picture with a Fyysikkospeksi frame!\n\n' +
								'The bot automatically fetches your profile picture and adds the frame.'
						)
						break
					default:
						break
				}
				return new Response('ok')
			})
			.on('taulu', async function (context: TelegramExecutionContext) {
				switch (context.update_type) {
					case 'message':
						try {
							await context.reply('Processing your profile picture...')

							// Get user ID from the message
							const message = context.update?.message
							const user = message?.from
							if (!user?.id) {
								await context.reply('Error: User information not found.')
								return new Response('ok')
							}

							// Get user profile photos
							const profilePhotos = await getUserProfilePhotos(
								env.SECRET_TELEGRAM_API_TOKEN,
								user.id
							)
							if (!profilePhotos || profilePhotos.total_count === 0) {
								await context.reply(
									'Error: No profile pictures found. Please make sure you have a profile picture set.'
								)
								return new Response('ok')
							}

							// Get the largest profile photo
							const photos = profilePhotos.photos[0] // First photo set
							if (!photos || photos.length === 0) {
								await context.reply('Error: No profile photos available.')
								return new Response('ok')
							}

							const largestPhoto = photos.reduce((prev: any, current: any) =>
								(prev.file_size || 0) > (current.file_size || 0) ? prev : current
							)

							// Get file info using direct Telegram API call
							const fileInfoResponse = await fetch(
								`https://api.telegram.org/bot${env.SECRET_TELEGRAM_API_TOKEN}/getFile?file_id=${largestPhoto.file_id}`
							)
							const fileData = (await fileInfoResponse.json()) as {
								ok: boolean
								result: { file_path: string }
							}

							if (!fileData.ok) {
								throw new Error(`Failed to get file info: ${JSON.stringify(fileData)}`)
							}

							const imageUrl = `https://api.telegram.org/file/bot${env.SECRET_TELEGRAM_API_TOKEN}/${fileData.result.file_path}`

							// Process image with normal frame by default
							const processedImage = await processImageWithFrame(imageUrl, FRAMES[0], env, request)

							// Convert buffer to base64 for Telegram
							const base64Image = processedImage.toString('base64')
							const dataUrl = `data:image/png;base64,${base64Image}`

							// Send the processed image back
							await context.replyPhoto(
								dataUrl,
								'🎭 Your profile picture with Fyysikkospeksi frame!'
							)
						} catch (error) {
							console.error('Error processing profile photo:', error)
							let errorMessage = 'Error processing profile picture. Please try again.'

							if (error instanceof Error) {
								console.error('Error details:', error.message)
								console.error('Error stack:', error.stack)

								if (error.message.includes('Telegram API error')) {
									errorMessage = `Unable to access your profile picture: ${error.message}. Please make sure your profile picture is public and try again.`
								} else if (error.message.includes('HTTP error')) {
									errorMessage = `Network error occurred: ${error.message}. Please try again later.`
								} else {
									// Include the actual error message in user response
									errorMessage = `Error processing profile picture: ${error.message}. Please try again.`
								}
							} else {
								console.error('Unknown error type:', error)
								errorMessage = `Error processing profile picture: ${String(
									error
								)}. Please try again.`
							}

							await context.reply(errorMessage)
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

async function getUserProfilePhotos(token: string, userId: number): Promise<any> {
	try {
		const url = `https://api.telegram.org/bot${token}/getUserProfilePhotos?user_id=${userId}&limit=1`
		console.log('Fetching profile photos for user:', userId)
		console.log('API URL:', url.replace(token, 'TOKEN_HIDDEN'))

		const response = await fetch(url)

		if (!response.ok) {
			console.error('HTTP response not ok:', response.status, response.statusText)
			throw new Error(`HTTP error! status: ${response.status}`)
		}

		const data = (await response.json()) as {
			ok: boolean
			result: any
			error_code?: number
			description?: string
		}

		console.log('Telegram API response:', JSON.stringify(data, null, 2))

		if (!data.ok) {
			console.error('Telegram API error:', data.error_code, data.description)
			throw new Error(`Telegram API error: ${data.description}`)
		}

		console.log('Profile photos result:', JSON.stringify(data.result, null, 2))
		return data.result
	} catch (error) {
		console.error('Error fetching user profile photos:', error)
		if (error instanceof Error) {
			console.error('Error message:', error.message)
			console.error('Error stack:', error.stack)
		}
		throw error
	}
}

async function processImageWithFrame(
	imageUrl: string,
	frameData: FrameData,
	env: Environment,
	request: Request
) {
	try {
		// Load the user's profile picture
		const userImage = await Jimp.read(imageUrl)

		// Load the frame image from static assets using the original request as base
		const frameUrl = new URL(frameData.url, request.url)
		const frameResponse = await env.ASSETS.fetch(new Request(frameUrl))
		if (!frameResponse.ok) {
			throw new Error(
				`Failed to fetch frame image: ${frameResponse.status} ${frameResponse.statusText}`
			)
		}

		const frameImageBuffer = await frameResponse.arrayBuffer()
		const frameImage = await Jimp.read(Buffer.from(frameImageBuffer))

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
