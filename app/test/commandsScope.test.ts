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
		this.applicationCommands.add(new Discord.SlashCommandBuilder().setName('ping').setDescription('Ping'))
	}
}

/** A bot that looks logged in, with its REST calls recorded */
function loggedInBot(config: object)
{
	const bot = new Mel({ appPath: configDir(config), logLevel: 'FATAL' })
	bot.commands.add(PingCommand)
	const put = vi.fn(async () => ({}))
	;(bot as any).rest = { put }
	;(bot.client as any).user = { id: 'app', tag: 'Bot#0001' }
	vi.spyOn(bot.client.guilds, 'fetch').mockResolvedValue(new Discord.Collection([['g1', { id: 'g1' }], ['g2', { id: 'g2' }]]) as any)
	return { bot, put }
}

describe('commandsScope', () =>
	{
		it('registers commands in each guild by default, and in guilds joined later', async () =>
			{
				const { bot, put } = loggedInBot({})
				bot.client.emit(Discord.Events.ClientReady, bot.client as Discord.Client<true>)
				await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(2))
				expect(put).toHaveBeenCalledWith('/applications/app/guilds/g1/commands', { body: [expect.objectContaining({ name: 'ping' })] })

				bot.client.emit(Discord.Events.GuildCreate, { id: 'g3' } as Discord.Guild)
				expect(put).toHaveBeenLastCalledWith('/applications/app/guilds/g3/commands', expect.anything())
			})

		it('registers commands once globally with the global scope', async () =>
			{
				const { bot, put } = loggedInBot({ commandsScope: 'global' })
				bot.client.emit(Discord.Events.ClientReady, bot.client as Discord.Client<true>)
				bot.client.emit(Discord.Events.GuildCreate, { id: 'g3' } as Discord.Guild)
				expect(put).toHaveBeenCalledTimes(1)
				expect(put).toHaveBeenCalledWith('/applications/app/commands', { body: [expect.objectContaining({ name: 'ping' })] })
				expect(bot.client.guilds.fetch).not.toHaveBeenCalled()
			})
	})
