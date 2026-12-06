import * as Discord from 'discord.js'
import { describe, expect, it, vi } from 'vitest'

import AbstractCommand from '../src/commands/AbstractCommand.js'
import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

class TestCommand extends AbstractCommand
{
	public constructor(id: string, bot: Mel)
	{
		super(id, bot)
		this.name = 'test'
		this.permissions = new Discord.PermissionsBitField(Discord.PermissionFlagsBits.ManageChannels)
		this.applicationCommands.add(new Discord.SlashCommandBuilder().setName('test').setDescription('Test')
			.addSubcommand(sub => sub.setName('sub').setDescription('Sub')))
	}

	public override async onCommandInteraction(): Promise<void>
	{
		throw new Error('command failed')
	}
}

function setup()
{
	const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
	bot.commands.add(TestCommand)
	return { bot, command: bot.commands.get('TestCommand') as TestCommand }
}

/** A mocked chat input command interaction, an instance of discord.js's CommandInteraction */
function fakeInteraction(state: { replied?: boolean, deferred?: boolean, permissions?: bigint[] } = {})
{
	const interaction = Object.create(Discord.ChatInputCommandInteraction.prototype)
	Object.assign(interaction, {
			commandName: 'test',
			replied: state.replied ?? false,
			deferred: state.deferred ?? false,
			memberPermissions: new Discord.PermissionsBitField(state.permissions ?? [Discord.PermissionFlagsBits.ManageChannels]),
			reply: vi.fn(async () => ({})),
			followUp: vi.fn(async () => ({})),
		})
	return interaction as Discord.ChatInputCommandInteraction & { reply: ReturnType<typeof vi.fn>, followUp: ReturnType<typeof vi.fn> }
}

describe('AbstractCommand', () =>
	{
		it('replies privately with the error message when a command fails', async () =>
			{
				const { bot } = setup()
				const interaction = fakeInteraction()
				await bot.commands.onCommandInteraction(interaction)
				expect(interaction.reply).toHaveBeenCalledWith({
						content: 'There was an error while executing this command!',
						flags: Discord.MessageFlags.Ephemeral,
					})
			})

		it('follows up when the command already replied before failing', async () =>
			{
				const { bot } = setup()
				const interaction = fakeInteraction({ deferred: true })
				await bot.commands.onCommandInteraction(interaction)
				expect(interaction.reply).not.toHaveBeenCalled()
				expect(interaction.followUp).toHaveBeenCalled()
			})

		it('denies members without the required permissions', async () =>
			{
				const { bot, command } = setup()
				const run = vi.spyOn(command, 'onCommandInteraction')
				const interaction = fakeInteraction({ permissions: [] })
				await bot.commands.onCommandInteraction(interaction)
				expect(run).not.toHaveBeenCalled()
				expect(interaction.reply).toHaveBeenCalledWith(expect.objectContaining({ content: 'You are not allowed to execute this command.' }))
			})

		it('accepts builders with subcommands as application commands', () =>
			{
				const { command } = setup()
				const [json] = [...command.applicationCommands].map(builder => builder.toJSON())
				expect(json).toMatchObject({ name: 'test', options: [{ name: 'sub' }] })
			})
	})
