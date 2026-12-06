import * as Discord from 'discord.js'
import { describe, expect, it, vi } from 'vitest'

import AbstractCommand from '../src/commands/AbstractCommand.js'
import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

class PingCommand extends AbstractCommand
{
	public constructor(id: string, bot: Mel)
	{
		super(id, bot)
		this.commandAliases.add('ping')
	}

	public override async onMessage(): Promise<void>
	{
		ran()
	}
}

const ran = vi.fn()

function setup()
{
	const bot = new Mel({ appPath: configDir({}), logLevel: 'DEBUG' })
	bot.logger.setStdout(false)
	bot.commands.add(PingCommand)
	const logs = {
		debug: vi.spyOn(bot.logger, 'debug').mockImplementation(() => {}),
		warn: vi.spyOn(bot.logger, 'warn').mockImplementation(() => {}),
	}
	return { bot, logs }
}

const message = Object.create(Discord.Message.prototype) as Discord.Message

describe('message commands', () =>
	{
		it('runs a known command', async () =>
			{
				const { bot, logs } = setup()
				await bot.commands.onMessage('ping', message, '')
				expect(ran).toHaveBeenCalled()
				expect(logs.warn).not.toHaveBeenCalled()
			})

		it('logs unknown commands at debug level only', async () =>
			{
				const { bot, logs } = setup()
				await bot.commands.onMessage('hello', message, '')
				expect(logs.warn).not.toHaveBeenCalled()
				expect(logs.debug).toHaveBeenCalledWith(expect.stringContaining('hello'), 'CommandsCollection')
			})
	})
