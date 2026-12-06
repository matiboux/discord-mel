import * as Discord from 'discord.js'
import { describe, expect, it, vi } from 'vitest'

import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

describe('client events', () =>
	{
		const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })

		it.each(Object.values(Discord.Events).filter(event => event !== Discord.Events.Raw))('runs the %s hook', event =>
			{
				const callback = vi.fn()
				bot.hooks.get(event).add(callback)
				bot.client.emit(event as any, 'argument')
				expect(callback).toHaveBeenCalledWith('argument')
			})

		it('does not forward raw gateway packets', () =>
			{
				expect(bot.client.listenerCount(Discord.Events.Raw)).toBe(0)
			})
	})
