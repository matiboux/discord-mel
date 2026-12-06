import fs from 'node:fs'
import path from 'node:path'

import * as Discord from 'discord.js'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Bot } from '../src/index.js'
import Mel from '../src/Mel.js'
import { configDir, silentLogger } from './helpers.js'

const { ApplicationFlags, GatewayIntentBits } = Discord

function createBot(options: Record<string, unknown> = {}, config: object = { token: 'token' })
{
	return new Mel({ appPath: configDir(config), configFile: 'config.json', logLevel: 'FATAL', ...options })
}

afterEach(() => { vi.unstubAllEnvs() })

describe('Mel', () =>
	{
		it('is exported as Bot', () =>
			{
				expect(Bot).toBe(Mel)
			})

		it('loads the config file from the application path', () =>
			{
				const bot = createBot({}, { token: 'abc', custom: { list: [1, 2] } })
				expect(bot.config.token).toBe('abc')
				expect((bot.config as any).custom).toEqual({ list: [1, 2] })
				expect((bot.config as any).appPath).toBeUndefined()
			})

		it('expands environment variables in the config file', () =>
			{
				vi.stubEnv('TEST_TOKEN', 'from-env')
				expect(createBot({}, { token: '${TEST_TOKEN}' }).config.token).toBe('from-env')
			})

		it('resolves the state file from the application path', () =>
			{
				const bot = createBot({}, { token: 'x', stateFile: 'data/state.json' })
				expect(fs.existsSync(path.join(bot.config.absPath, 'data/state.json'))).toBe(true)
			})

		it('passes intents to the discord.js client', () =>
			{
				const bot = createBot({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] })
				expect(bot.client.options.intents.bitfield).toBe(GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages)
			})

		it('still accepts intents in the discord.js client options', () =>
			{
				const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' }, { intents: [GatewayIntentBits.Guilds] })
				expect(bot.client.options.intents.has(GatewayIntentBits.Guilds)).toBe(true)
			})

		it('rejects with an error when starting without a token', async () =>
			{
				await expect(createBot({}, {}).start()).rejects.toThrow('no token')
			})

		describe('optional intents', () =>
			{
				async function resolve(flags: number)
				{
					const bot = createBot({ intents: [GatewayIntentBits.Guilds], optionalIntents: [GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMessages] })
					;(bot as any).rest = { get: async () => ({ flags }) }
					await (bot as any).resolveOptionalIntents()
					return bot.client.options.intents
				}

				it('drops privileged intents not enabled for the application', async () =>
					{
						const intents = await resolve(0)
						expect(intents.has(GatewayIntentBits.MessageContent)).toBe(false)
						expect(intents.has(GatewayIntentBits.GuildMessages)).toBe(true)
						expect(intents.has(GatewayIntentBits.Guilds)).toBe(true)
					})

				it.each([
					['full', ApplicationFlags.GatewayMessageContent],
					['limited', ApplicationFlags.GatewayMessageContentLimited],
				])('requests privileged intents with the %s flag', async (_, flag) =>
					{
						expect((await resolve(flag)).has(GatewayIntentBits.MessageContent)).toBe(true)
					})
			})

		it('runs the ready hook on the clientReady event', () =>
			{
				const bot = createBot()
				const ready = vi.fn()
				bot.hooks.get('ready').add(ready)
				bot.client.emit(Discord.Events.ClientReady, bot.client as Discord.Client<true>)
				expect(ready).toHaveBeenCalled()
			})
	})

describe('Mel options', () =>
	{
		it('uses the given logger as is', () =>
			{
				const logger = silentLogger()
				const bot = new Mel({ appPath: configDir({}), logger })
				expect(bot.logger).toBe(logger)
				expect(() => bot.logger.info('message')).not.toThrow()
			})

		it('overrides the config file with the config option', () =>
			{
				const bot = new Mel({ appPath: configDir({ token: 'file', prefix: '!' }), logLevel: 'FATAL', config: { token: 'option' } as any })
				expect(bot.config.token).toBe('option')
			})
	})
