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

		// Register slash commands in guilds
		this.mel.client.guilds.fetch()
			.then(guilds => guilds.forEach(guild => { this.registerGuildCommands(guild.id) }))
			.catch(error => this.mel.logger.warn(error))
	}

	public onGuildCreate(guild: Discord.Guild)
	{
		// Register slash commands in guilds joined after the bot is ready
		this.registerGuildCommands(guild.id)
	}

	protected registerGuildCommands(guildId: string)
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

		this.mel.rest.put(Routes.applicationGuildCommands(clientId, guildId),
		                  { body: slashCommands })
			.then(() =>
				{
					this.mel.logger.info(this.mel.translator.translate('commands.guild.registered', {
							'%count%': slashCommands.length
						}))
				})
			.catch(error =>
				{
					this.mel.logger.error(this.mel.translator.translate('commands.guild.fail', {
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
