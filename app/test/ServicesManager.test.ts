import { describe, expect, it } from 'vitest'

import { AbstractService } from '../src/index.js'
import Mel from '../src/Mel.js'
import ClockService from '../src/services/ClockService.js'
import { configDir } from './helpers.js'

class CounterService extends AbstractService
{
	public count = 0
}

describe('ServicesManager', () =>
	{
		const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
		bot.loadService('counter', CounterService, false)

		it('gets a service by class, typed as an instance of it', () =>
			{
				const counter = bot.services.get(CounterService)
				expect(counter).toBeInstanceOf(CounterService)
				expect(counter?.count).toBe(0)
				expect(bot.services.get(ClockService)).toBeInstanceOf(ClockService)
			})

		it('still gets a service by name', () =>
			{
				expect(bot.services.get('counter')).toBe(bot.services.get(CounterService))
			})

		it('returns undefined, or throws with require, for a missing service', () =>
			{
				class MissingService extends AbstractService {}
				expect(bot.services.get(MissingService)).toBeUndefined()
				expect(() => bot.services.require(MissingService)).toThrow('Service not found: MissingService')
				expect(bot.services.require(CounterService).count).toBe(0)
			})
	})
