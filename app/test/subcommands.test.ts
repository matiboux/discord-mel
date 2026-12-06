import * as Discord from 'discord.js'
import { describe, expect, it, vi } from 'vitest'

import AbstractCommand from '../src/commands/AbstractCommand.js'
import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

const calls: string[] = []

class ConfigCommand extends AbstractCommand
{
	public constructor(id: string, bot: Mel)
	{
		super(id, bot)
		this.name = 'config'
		this.applicationCommands.add(new Discord.SlashCommandBuilder().setName('config').setDescription('Config')
			.addSubcommand(sub => sub.setName('show').setDescription('Show'))
			.addSubcommandGroup(group => group.setName('channel').setDescription('Channel')
				.addSubcommand(sub => sub.setName('add').setDescription('Add'))))
		this.addSubcommandHandler('show', this.show)
		this.addSubcommandHandler('channel add', async interaction => { calls.push(`channel add by ${interaction.user.id}`) })
	}

	private async show(interaction: Discord.ChatInputCommandInteraction): Promise<void>
	{
		// Handlers are called with the command as `this`
		calls.push(`show ${this.name} by ${interaction.user.id}`)
	}
}

function fakeInteraction(subcommand: string | null, group: string | null = null)
{
	const interaction = Object.create(Discord.ChatInputCommandInteraction.prototype)
	Object.assign(interaction, {
			commandName: 'config',
			type: Discord.InteractionType.ApplicationCommand,
			commandType: Discord.ApplicationCommandType.ChatInput,
			user: { id: 'u1' },
			replied: false,
			deferred: false,
			memberPermissions: new Discord.PermissionsBitField(),
			options: { getSubcommand: () => subcommand, getSubcommandGroup: () => group },
			reply: vi.fn(async () => ({})),
		})
	return interaction as Discord.ChatInputCommandInteraction & { reply: ReturnType<typeof vi.fn> }
}

describe('subcommand handlers', () =>
	{
		const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
		bot.commands.add(ConfigCommand)

		it('routes subcommands and grouped subcommands to their handler', async () =>
			{
				calls.length = 0
				await bot.commands.onCommandInteraction(fakeInteraction('show'))
				await bot.commands.onCommandInteraction(fakeInteraction('add', 'channel'))
				expect(calls).toEqual(['show config by u1', 'channel add by u1'])
			})

		it('fails like an erroring command when a subcommand has no handler', async () =>
			{
				const interaction = fakeInteraction('unknown')
				await bot.commands.onCommandInteraction(interaction)
				expect(interaction.reply).toHaveBeenCalledWith(expect.objectContaining({ content: 'There was an error while executing this command!' }))
			})
	})
