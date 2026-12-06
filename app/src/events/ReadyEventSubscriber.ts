import type * as Discord from 'discord.js'
import { RESTPostAPIApplicationCommandsJSONBody, Routes } from 'discord-api-types/v9'

import SubscribedEventsType from './SubscribedEventsType.js'
import AbstractEventSubscriber from './AbstractEventSubscriber.js'

class ReadyEventSubscriber extends AbstractEventSubscriber
{
	public getSubscribedEvents(): SubscribedEventsType
	{
		return {
			'ready': [
				{
					methodName: 'onReady',
					priority: 10,
				},
			],
			'guildCreate': [
				{
					methodName: 'onGuildCreate',
					priority: 10,
				},
			],
		};
	}

	public onReady()
	{
		this.mel.logger.info(this.mel.translator.translate('login.ready', {
				'%user%': this.mel.client.user?.tag
			}))

		if (this.mel.config.commandsScope === 'global')
		{
			// Global commands are available in every guild, including the ones joined later
			this.registerCommands()
			return
		}

		// Register slash commands in guilds
		this.mel.client.guilds.fetch()
			.then(guilds => guilds.forEach(guild => { this.registerCommands(guild.id) }))
			.catch(error => this.mel.logger.warn(error))
	}

	public onGuildCreate(guild: Discord.Guild)
	{
		if (this.mel.config.commandsScope === 'global')
		{
			return
		}

		// Register slash commands in guilds joined after the bot is ready
		this.registerCommands(guild.id)
	}

	/**
	 * Register the application commands in a guild, or globally without guild
	 */
	protected registerCommands(guildId?: string)
	{
		const clientId = this.mel.client.user?.id
		if (!this.mel.rest || !clientId)
		{
			return
		}

		const slashCommands: RESTPostAPIApplicationCommandsJSONBody[] = []
		this.mel.commands.forEach(command =>
			{
				command.applicationCommands
					.forEach(slashCommand => { slashCommands.push(slashCommand.toJSON()) })
			})

		const [route, scope] = guildId !== undefined
			? [Routes.applicationGuildCommands(clientId, guildId), 'guild']
			: [Routes.applicationCommands(clientId), 'global']

		this.mel.rest.put(route, { body: slashCommands })
			.then(() =>
				{
					this.mel.logger.info(this.mel.translator.translate(`commands.${scope}.registered`, {
							'%count%': slashCommands.length
						}))
				})
			.catch(error =>
				{
					this.mel.logger.error(this.mel.translator.translate(`commands.${scope}.fail`, {
							'%count%': slashCommands.length
						}))

					if (error.code === 50001)
						this.mel.logger.error(this.mel.translator.translate('scopes.missing.applications.commands'))
					else
						this.mel.logger.error(error)
				})
	}
}

export default ReadyEventSubscriber
