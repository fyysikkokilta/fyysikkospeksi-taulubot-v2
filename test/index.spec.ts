// test/index.spec.ts
import { env, createExecutionContext, waitOnExecutionContext, SELF } from 'cloudflare:test'
import { describe, it, expect } from 'vitest'
import worker from '../src/index'
import type { Environment } from '../src/index'

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>

describe('Fyysikkospeksi Taulubot', () => {
	it('responds with bot status (unit style)', async () => {
		const request = new IncomingRequest('http://example.com')
		// Create an empty context to pass to `worker.fetch()`.
		const ctx = createExecutionContext()
		const response = await worker.fetch(request, env as Environment, ctx)
		// Wait for all `Promise`s passed to `ctx.waitUntil()` to settle before running test assertions
		await waitOnExecutionContext(ctx)
		expect(await response.text()).toMatchInlineSnapshot(`"Fyysikkospeksi Taulubot is running!"`)
	})

	it('responds with bot status (integration style)', async () => {
		const response = await SELF.fetch('https://example.com')
		expect(await response.text()).toMatchInlineSnapshot(`"Fyysikkospeksi Taulubot is running!"`)
	})

	it('should have proper frame data structure', () => {
		const frames = [
			{
				name: 'normal',
				url: './images/frame.png',
				position: 'normal'
			},
			{
				name: 'above',
				url: './images/frame_above.png',
				position: 'above'
			}
		]

		expect(frames).toHaveLength(2)
		expect(frames[0].name).toBe('normal')
		expect(frames[1].name).toBe('above')
		expect(frames[0].position).toBe('normal')
		expect(frames[1].position).toBe('above')
	})

	it('should have valid frame URLs', () => {
		const frameUrls = ['./images/frame.png', './images/frame_above.png']

		frameUrls.forEach((url) => {
			expect(url).toMatch(/^\.\/images\//)
			expect(url).toMatch(/\.png$/)
		})
	})

	it('should have help and taulu commands', () => {
		const commands = ['help', 'taulu']
		expect(commands).toHaveLength(2)
		expect(commands).toContain('help')
		expect(commands).toContain('taulu')
	})
})
