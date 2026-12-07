import * as Discord from 'discord.js'
import { describe, expect, it, vi } from 'vitest'

import AbstractCommand from '../src/commands/AbstractCommand.js'
import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

class SearchCommand extends AbstractCommand
{
	public constructor(id: string, bot: Mel)
	{
		super(id, bot)
		this.name = 'search'
		this.permissions = new Discord.PermissionsBitField(Discord.PermissionFlagsBits.ManageChannels)
		this.applicationCommands.add(new Discord.SlashCommandBuilder().setName('search').setDescription('Search')
			.addStringOption(option => option.setName('query').setDescription('Query').setAutocomplete(true)))
	}

	public override async onAutocompleteInteraction(interaction: Discord.AutocompleteInteraction): Promise<void>
	{
		const query = interaction.options.getFocused()
		if (query === 'fail') throw new Error('Autocomplete failed')
		if (query === 'silent') return
		await interaction.respond([{ name: `${query} result`, value: query }])
	}
}

function fakeInteraction(focused: string, { commandName = 'search', permissions = [Discord.PermissionFlagsBits.ManageChannels] } = {})
{
	const interaction = Object.create(Discord.AutocompleteInteraction.prototype)
	Object.assign(interaction, {
			commandName,
			type: Discord.InteractionType.ApplicationCommandAutocomplete,
			memberPermissions: new Discord.PermissionsBitField(permissions),
			options: { getFocused: () => focused },
			responded: false,
			respond: vi.fn(async function (this: { responded: boolean }) { this.responded = true }),
		})
	return interaction as Discord.AutocompleteInteraction & { respond: ReturnType<typeof vi.fn> }
}

describe('autocomplete interactions', () =>
	{
		const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
		bot.commands.add(SearchCommand)

		it('are routed to the command', async () =>
			{
				const interaction = fakeInteraction('mel')
				await bot.commands.onAutocompleteInteraction(interaction)
				expect(interaction.respond).toHaveBeenCalledExactlyOnceWith([{ name: 'mel result', value: 'mel' }])
			})

		it('get no choices when the command fails or does not respond', async () =>
			{
				const error = vi.spyOn(bot.logger, 'error')
				for (const focused of ['fail', 'silent'])
				{
					const interaction = fakeInteraction(focused)
					await bot.commands.onAutocompleteInteraction(interaction)
					expect(interaction.respond).toHaveBeenCalledExactlyOnceWith([])
				}
				expect(error).toHaveBeenCalledOnce()
				error.mockRestore()
			})

		it('get no choices when the member is not allowed to run the command', async () =>
			{
				const interaction = fakeInteraction('mel', { permissions: [] })
				await bot.commands.onAutocompleteInteraction(interaction)
				expect(interaction.respond).toHaveBeenCalledExactlyOnceWith([])
			})

		it('get no choices for an unknown command', async () =>
			{
				const interaction = fakeInteraction('mel', { commandName: 'unknown' })
				await bot.commands.onAutocompleteInteraction(interaction)
				expect(interaction.respond).toHaveBeenCalledExactlyOnceWith([])
			})
	})
