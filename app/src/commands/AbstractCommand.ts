import type {
	ContextMenuCommandBuilder,
	SlashCommandBuilder,
	SlashCommandOptionsOnlyBuilder,
	SlashCommandSubcommandsOnlyBuilder,
} from '@discordjs/builders'
import * as Discord from 'discord.js'
import { PermissionResolvable } from 'discord.js'

import Mel from '../Mel.js'
import AbstractHandler from '../listeners/handler/AbstractHandler.js'

// Builders returned by addSubcommand() or add*Option() chains are accepted too
type ApplicationCommand =
	| SlashCommandBuilder
	| SlashCommandOptionsOnlyBuilder
	| SlashCommandSubcommandsOnlyBuilder
	| ContextMenuCommandBuilder

type SubcommandHandler = (interaction: Discord.ChatInputCommandInteraction) => Promise<void>

class AbstractCommand
{
	public static readonly enabled: boolean = false

	public readonly id: string
	public readonly bot: Mel

	public name?: string
	public description?: string

	/** Command aliases for legacy commands */
	public readonly commandAliases: Set<string> = new Set<string>()

	/** Application commands (interactions) */
	public readonly applicationCommands: Set<ApplicationCommand> = new Set<ApplicationCommand>()

	/** Handlers of chat input subcommands, by "subcommand" or "group subcommand" name */
	public readonly subcommands: Map<string, SubcommandHandler> = new Map<string, SubcommandHandler>()

	/** Components (interactions) */
	public readonly componentIds: Set<string> = new Set<string>()

	public guildOnly = false
	public permissions: Discord.PermissionsBitField = new Discord.PermissionsBitField()

	/** Listerners handlers */
	public readonly handlers: Map<string, AbstractHandler | Map<string, AbstractHandler>> = new Map<string, AbstractHandler | Map<string, AbstractHandler>>()

	public constructor(id: string, bot: Mel)
	{
		this.id = id
		this.bot = bot
	}

	/**
	 * Check that the command in enabled in this context
	 * @param {Discord.Message | Discord.BaseInteraction} message
	 */
	public isEnabled(message: Discord.Message | Discord.BaseInteraction)
	{
		if (this.guildOnly && !message.guild)
		{
			// The command is guild only
			return false
		}

		return true
	}

	/**
	 * Check that the message author has required permissions
	 * @param {Discord.Message | Discord.BaseInteraction} message
	 */
	public isAllowed(message: Discord.Message | Discord.BaseInteraction)
	{
		// Allow if no permissions are required
		if (this.permissions.bitfield === 0n)
		{
			return true
		}

		// TODO: Verify which permissions to check
		// Currently: for messages we check guild permissions, for interactions we check channel permissions
		const permissions = (message instanceof Discord.Message ? message.member?.permissions : message.memberPermissions) ?? undefined

		// Allow if member has all required permissions
		// Check that no required permission is missing from the member permissions
		return permissions && permissions.missing(this.permissions).length <= 0
	}

	/**
	 * @param {Discord.Message} message
	 * @param {string} args
	 */
	public async onMessage(message: Discord.Message, args: string): Promise<void>
	{
		throw new Error('You have to implement the method onMessage!')
	}

	/**
	 * Run the handler of the subcommand, or override this method to handle the interaction
	 * @param {Discord.CommandInteraction} interaction
	 */
	public async onCommandInteraction(interaction: Discord.CommandInteraction): Promise<void>
	{
		if (interaction.isChatInputCommand())
		{
			const subcommand = interaction.options.getSubcommand(false)
			const group = interaction.options.getSubcommandGroup(false)
			const handler = subcommand !== null
				? this.subcommands.get(group !== null ? `${group} ${subcommand}` : subcommand)
				: undefined

			if (handler)
			{
				return handler.call(this, interaction)
			}
		}

		throw new Error('You have to implement the method onCommandInteraction, or add a handler for this subcommand!')
	}

	/**
	 * Handle a chat input subcommand with the given method
	 * @param {string} name Subcommand name, prefixed by its group name and a space if it has one
	 * @param handler Called with the interaction. For guildOnly commands, it can be typed as
	 *                ChatInputCommandInteraction<'cached'>, as other interactions are rejected.
	 */
	protected addSubcommandHandler<Interaction extends Discord.ChatInputCommandInteraction = Discord.ChatInputCommandInteraction>(
		name: string,
		handler: (interaction: Interaction) => Promise<void>,
	): this
	{
		this.subcommands.set(name, handler as SubcommandHandler)
		return this
	}

	public async onComponentInteraction(interaction: Discord.MessageComponentInteraction): Promise<void>
	{
		throw new Error('You have to implement the method onComponentInteraction!')
	}

	public async onAutocompleteInteraction(interaction: Discord.AutocompleteInteraction): Promise<void>
	{
		throw new Error('You have to implement the method onAutocompleteInteraction!')
	}

	/**
	 * @param {Discord.Message | Discord.BaseInteraction} object
	 */
	public async onNotEnabled(object: Discord.Message | Discord.BaseInteraction)
	{
		this.bot.logger.warn(this.bot.translator?.translate('commands.run.not_enabled', {
				'%name%': this.name
			}), this.constructor.name)
	}

	/**
	 * Reply with a message only visible to the user when possible
	 * (interactions get an ephemeral reply; messages cannot be ephemeral)
	 * @param {Discord.Message | Discord.CommandInteraction} object
	 * @param {string} content
	 */
	protected replyPrivately(object: Discord.Message | Discord.CommandInteraction, content: string)
	{
		const sent = (() =>
			{
				if (object instanceof Discord.Message)
					return object.reply({ content })

				// The command may have already replied or deferred before failing
				if (object.replied || object.deferred)
					return object.followUp({ content, flags: Discord.MessageFlags.Ephemeral })

				return object.reply({ content, flags: Discord.MessageFlags.Ephemeral })
			})()

		return sent.catch(error => this.bot.logger.warn(error, this.constructor.name))
	}

	/**
	 * @param {Discord.Message | Discord.BaseInteraction} object
	 * @param {boolean} reply
	 */
	public async onNotAllowed(object: Discord.Message | Discord.BaseInteraction, reply = true)
	{
		if (reply && (object instanceof Discord.Message
		              || object instanceof Discord.CommandInteraction))
		{
			const content = this.bot.translator?.translate('commands.reply.not_allowed')
			if (content)
				this.replyPrivately(object, content)
		}

		this.bot.logger.warn(this.bot.translator?.translate('commands.run.not_allowed', {
				'%name%': this.name
			}), this.constructor.name)
	}

	/**
	 * @param {Discord.Message | Discord.BaseInteraction} object
	 * @param {boolean} reply
	 */
	public async onError(object: Discord.Message | Discord.BaseInteraction, reply = true)
	{
		if (reply && (object instanceof Discord.Message
		              || object instanceof Discord.CommandInteraction))
		{
			const content = this.bot.translator?.translate('commands.reply.error')
			if (content)
				this.replyPrivately(object, content)
		}

		this.bot.logger.error(this.bot.translator?.translate('commands.run.error', {
				'%name%': this.name
			}), this.constructor.name)
	}
}

export default AbstractCommand
