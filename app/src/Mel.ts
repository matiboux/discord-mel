import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'

import * as Discord from 'discord.js'
import { REST } from '@discordjs/rest'

import __abspath from './__abspath.js'
import AbstractCommand from './commands/AbstractCommand.js'
import CommandsCollection from './commands/CommandsCollection.js'
import IOptions from './config/IOptions.js'
import Options from './config/Options.js'
import Translator from './Translator.js'
import Services from './Services.js'
import AbstractState from './state/AbstractState.js'
import IBaseDB from './state/db/IBaseDB.js'
import Logger from './logger/Logger.js'
import HooksManager from './hooks/HooksManager.js'
import DefaultConfig from './config/DefaultConfig.js'
import unserialize from './functions/unserialize.js'
import ReadyEventSubscriber from './events/ReadyEventSubscriber.js'
import EventSubscriber from './events/EventSubscriber.js'
import InteractionCreateEventSubscriber from './events/InteractionCreateEventSubscriber.js'
import MessageCreateEventSubscriber from './events/MessageCreateEventSubscriber.js'
import ErrorEventSubscriber from './events/ErrorEventSubscriber.js'
import ServicesManager from './services/ServicesManager.js'
import Service from './services/Service.js'
import ClockService from './services/ClockService.js'
import ListenersManager from './listeners/ListenersManager.js'
import { url } from 'inspector'

class Mel
{
	public static IntentsBitField = Discord.IntentsBitField

	public static Services = Services

	public static readonly defaultOptions: IOptions = new Options(
		{
			absPath: __abspath,
			configFile: 'config.json',
		})

	public readonly startTimestamp: number

	public config: DefaultConfig

	public logger: Logger

	public translator: Translator

	public client: Discord.Client

	public rest: REST | null = null

	public state: AbstractState<IBaseDB>

	public readonly commands: CommandsCollection

	/** Resolves once the commands of the commands directory are loaded */
	public readonly commandsLoaded: Promise<boolean>

	public readonly hooks: HooksManager

	public readonly services: ServicesManager

	public readonly listeners: ListenersManager

	/** Intents added at login only if available, see {@link IOptions.optionalIntents} */
	public readonly optionalIntents: Discord.IntentsBitField

	/** Listeners added to the process, removed when the bot stops */
	protected processListeners: [event: string, listener: (...args: any[]) => void][] = []

	protected stopping?: Promise<void>

	/** Application flags required to use each privileged intent */
	public static readonly privilegedIntentFlags: [Discord.GatewayIntentBits, number][] = [
		[
			Discord.GatewayIntentBits.GuildPresences,
			Discord.ApplicationFlags.GatewayPresence | Discord.ApplicationFlags.GatewayPresenceLimited,
		],
		[
			Discord.GatewayIntentBits.GuildMembers,
			Discord.ApplicationFlags.GatewayGuildMembers | Discord.ApplicationFlags.GatewayGuildMembersLimited,
		],
		[
			Discord.GatewayIntentBits.MessageContent,
			Discord.ApplicationFlags.GatewayMessageContent | Discord.ApplicationFlags.GatewayMessageContentLimited,
		],
	]

	public constructor(userOptions: IOptions, discordJsOptions?: Discord.ClientOptions)
	{
		// Client options are passed as is to discord.js, keep them out of the Mel options
		const { intents, optionalIntents, ...melOptions } = userOptions
		this.optionalIntents = new Discord.IntentsBitField(optionalIntents ?? 0)
		const clientOptions: Discord.ClientOptions = {
			...discordJsOptions,
			intents: intents ?? discordJsOptions?.intents ?? [],
		}

		const options = new Options(Mel.defaultOptions, melOptions)
		if (options.appPath)
		{
			options.absPath = options.appPath
		}
		delete options.appPath

		// Process events are handled by the bot, they are not configuration
		const handleProcessEvents = options.handleProcessEvents === true
		delete options.handleProcessEvents

		this.startTimestamp = Date.now()

		// Load configuration
		this.config = new Mel.Services.Config()
		if (!options.configPath && options.configFile)
		{
			options.configPath = path.join(options.absPath, options.configFile)
		}
		this.config.loadConfigFile(options.configPath)

		const optionConfig = options.config
		const optionLogger = options.logger

		// Merge configuration with options
		delete options.config
		delete options.logger
		unserialize(this.config, options)

		// Override configuration
		if (optionConfig)
		{
			unserialize(this.config, optionConfig)
		}

		// Initialize logger
		if (optionLogger !== undefined)
		{
			this.logger = optionLogger
		}
		else
		{
			if (!this.config.logPath && this.config.logFile)
				this.config.logPath = path.join(this.config.absPath, this.config.logFile)
			this.logger = new Logger(this.config.logPath)
		}

		if (this.config.logLevel !== undefined)
		{
			this.logger.setLevel(this.config.logLevel)
		}

		// Load src and user translations
		this.translator = new Translator(this)
		this.translator.addTranslations(path.join(__abspath, "../translations"), this.config.defaultLanguage)
		if (this.config.translationsDir)
		{
			this.translator.addTranslations(path.join(this.config.absPath, this.config.translationsDir))
		}

		// Load state
		if (!this.config.statePath && this.config.stateFile)
		{
			this.config.statePath = path.join(this.config.absPath, this.config.stateFile)
		}
		this.state = new Mel.Services.State(this.config.statePath)

		// Initialize client
		this.client = new Discord.Client(clientOptions)

		// Initialize commands manager
		this.commands = new CommandsCollection(this)

		// Initialize hooks manager
		this.hooks = new HooksManager(this)

		// Initialize services manager
		this.services = new ServicesManager(this)

		// Initialize services manager
		this.listeners = new ListenersManager(this)

		// Load commands, awaited before logging in
		this.commandsLoaded = this.reloadCommands()

		// Load Mel event subscribers
		this.loadEventSubscriber(ReadyEventSubscriber)
		this.loadEventSubscriber(InteractionCreateEventSubscriber)
		this.loadEventSubscriber(MessageCreateEventSubscriber)
		this.loadEventSubscriber(ErrorEventSubscriber)

		// Attach Discord client events to hooks
		let discordRegisteredEvents = 0
		Array.of(
			'apiRequest',
			'apiResponse',
			'applicationCommandCreate',
			'applicationCommandDelete',
			'applicationCommandUpdate',
			'channelCreate',
			'channelDelete',
			'channelPinsUpdate',
			'channelUpdate',
			'debug',
			'emojiCreate',
			'emojiDelete',
			'emojiUpdate',
			'error',
			'guildBanAdd',
			'guildBanRemove',
			'guildCreate',
			'guildDelete',
			'guildIntegrationsUpdate',
			'guildMemberAdd',
			'guildMemberAvailable',
			'guildMemberRemove',
			'guildMembersChunk',
			'guildMemberUpdate',
			'guildUnavailable',
			'guildUpdate',
			'interactionCreate',
			'invalidated',
			'invalidRequestWarning',
			'inviteCreate',
			'inviteDelete',
			'messageCreate',
			'messageDelete',
			'messageDeleteBulk',
			'messageReactionAdd',
			'messageReactionRemove',
			'messageReactionRemoveAll',
			'messageReactionRemoveEmoji',
			'messageUpdate',
			'presenceUpdate',
			'rateLimit',
			'roleCreate',
			'roleDelete',
			'roleUpdate',
			'shardDisconnect',
			'shardError',
			'shardReady',
			'shardReconnecting',
			'shardResume',
			'stageInstanceCreate',
			'stageInstanceDelete',
			'stageInstanceUpdate',
			'stickerCreate',
			'stickerDelete',
			'stickerUpdate',
			'threadCreate',
			'threadDelete',
			'threadListSync',
			'threadMembersUpdate',
			'threadMemberUpdate',
			'threadUpdate',
			'typingStart',
			'userUpdate',
			'voiceStateUpdate',
			'warn',
			'webhookUpdate',
		).forEach(eventName =>
			{
				this.client.on(eventName, this.hooks.get(eventName).callback)
				++discordRegisteredEvents
			})

		// discord.js renamed 'ready' to 'clientReady' (the old name is deprecated and removed in v15),
		// keep firing the 'ready' hook that subscribers and services rely on
		this.client.on(Discord.Events.ClientReady, this.hooks.get('ready').callback)
		++discordRegisteredEvents

		this.logger.info(this.translator.translate('events.discordjs.attached', {
				'%count%': discordRegisteredEvents,
			}))

		// Load Mel services
		this.loadService('clock', ClockService, 'ready')

		if (handleProcessEvents)
		{
			this.handleProcessEvents()
		}
	}

	/**
	 * Stop the bot: disable services, save the state and disconnect from Discord.
	 * Calling it again returns the same promise.
	 */
	public stop(): Promise<void>
	{
		this.stopping ??= (async () =>
			{
				for (const [event, listener] of this.processListeners)
				{
					process.off(event, listener)
				}
				this.processListeners = []

				this.services.disableAll()

				if (this.config.statePath)
				{
					await this.state.save().catch(error => this.logger.error(error, 'Mel'))
				}

				await this.client.destroy()
				this.logger.info(this.translator.translate('process.stopped'), 'Mel')
			})()

		return this.stopping
	}

	/**
	 * Log unhandled promise rejections, and stop the bot on termination signals
	 * and on uncaught exceptions (after which the process cannot safely continue)
	 */
	protected handleProcessEvents(): void
	{
		const listen = (event: string, listener: (...args: any[]) => void) =>
			{
				process.on(event, listener)
				this.processListeners.push([event, listener])
			}

		listen('unhandledRejection', (reason: unknown) =>
			{
				this.logger.error(this.translator.translate('process.unhandled_rejection'), 'Process',
					reason instanceof Error ? reason : new Error(String(reason)))
			})

		listen('uncaughtException', (error: Error) =>
			{
				this.logger.fatal(this.translator.translate('process.uncaught_exception'), 'Process', error)
				this.stop().finally(() => process.exit(1))
			})

		for (const signal of ['SIGINT', 'SIGTERM'])
		{
			listen(signal, () =>
				{
					this.logger.info(this.translator.translate('process.signal', {
							'%signal%': signal,
						}), 'Process')
					this.stop().finally(() => process.exit(0))
				})
		}
	}

	/**
	 * Start the client
	 *
	 * @param {string|undefined} token
	 */
	public start(token?: string)
	{
		if (!token)
		{
			token = this.config.token
		}

		if (!token)
		{
			const error = new Error(this.translator.translate('login.no_token'))
			this.logger.error(error.message)
			return Promise.reject(error)
		}

		this.rest = new REST({ version: '10' }).setToken(token)
		const loginToken = token
		return this.commandsLoaded
			.then(() => this.resolveOptionalIntents())
			.then(() => this.client.login(loginToken))
			.catch(error =>
				{
					this.logger.error(this.translator.translate('login.fail', {
							'%reason%': error.message
						}))
					return Promise.reject(error)
				})
	}

	/**
	 * Add the optional intents available to the application to the client intents
	 */
	protected async resolveOptionalIntents(): Promise<void>
	{
		if (this.optionalIntents.bitfield === 0 || !this.rest)
		{
			return
		}

		// Fetch the application flags to know which privileged intents are enabled
		const applicationFlags = await this.rest.get(Discord.Routes.currentApplication())
			.then(application => (application as Discord.APIApplication).flags ?? 0)
			.catch(error =>
				{
					this.logger.warn(this.translator.translate('intents.optional.fetch_fail'), 'Mel', error)
					return 0
				})

		const grantedIntents = new Discord.IntentsBitField(this.client.options.intents)
		for (const intent of this.optionalIntents.toArray())
		{
			const bit = Discord.GatewayIntentBits[intent]
			const privileged = Mel.privilegedIntentFlags.find(([privilegedBit]) => privilegedBit === bit)
			if (privileged && (applicationFlags & privileged[1]) === 0)
			{
				this.logger.warn(this.translator.translate('intents.optional.unavailable', {
						'%intent%': intent,
					}), 'Mel')
				continue
			}

			grantedIntents.add(bit)
		}

		// discord.js reads the intents from the client options when connecting
		this.client.options.intents = grantedIntents.freeze()
	}

	/**
	 * Reload commands
	 *
	 * @param {string|null} dirpath
	 * @returns {boolean}
	 */
	private async reloadCommands(dirpath: string | null = null): Promise<boolean>
	{
		if (!dirpath && this.config.commandsDir)
		{
			dirpath = path.join(this.config.absPath, this.config.commandsDir)
		}

		if (!dirpath)
		{
			return false
		}

		// Clear list of commands
		this.commands.clear()

		let files: string[]
		try
		{
			// JavaScript modules, and TypeScript ones for runtimes that can import them
			files = fs.readdirSync(dirpath)
				.filter(file => /\.[cm]?[jt]s$/.test(file) && !/\.d\.[cm]?ts$/.test(file))
				.sort()
		}
		catch (error: any)
		{
			if (error.code === 'ENOENT')
			{
				this.logger.warn(this.translator.translate('commands.dir.not_found', {
						'%dir%': dirpath
					}))
			}
			else
			{
				this.logger.error(error)
			}
			return false
		}

		// Load commands one after the other, so that the order is stable
		for (const file of files)
		{
			try
			{
				const { default: commandClass }: { default: typeof AbstractCommand | undefined } = await import(pathToFileURL(path.join(dirpath, file)).href)

				if (commandClass && commandClass.enabled)
				{
					this.logger.debug(this.translator.translate('commands.load', {
							'%file%': file,
							'%name%': commandClass.name,
						}), 'Mel')

					this.commands.add(commandClass)
				}
				else
				{
					this.logger.debug(this.translator.translate('commands.loadignore', {
							'%name%': file,
						}), 'Mel')
				}
			}
			catch (error: any)
			{
				this.logger.error(this.translator.translate('commands.load_fail', {
						'%file%': file,
					}), 'Mel', error)
			}
		}

		this.logger.info(this.translator.translate('commands.loaded', {
				'%count%': this.commands.size
			}))

		return true
	}

	public loadEventSubscriber(eventSubscriberClass: EventSubscriber)
	{
		const eventSubscriber = new eventSubscriberClass(this)

		if (!eventSubscriber.enabled)
		{
			return
		}

		let subcribedHooks = 0

		Object.entries(eventSubscriber.getSubscribedEvents())
			.forEach(([eventName, handlers]) =>
				{
					handlers.forEach(handler =>
						{
							if (typeof handler === 'string')
							{
								const method = (eventSubscriber as any)[handler]
								if (method !== undefined)
								{
									this.hooks.get(eventName).add(
										method.bind(eventSubscriber),
										)
								}
							}
							else
							{
								const method = (eventSubscriber as any)[handler.methodName]
								if (method !== undefined)
								{
									this.hooks.get(eventName).add(
										method.bind(eventSubscriber),
										handler.priority,
										)
								}
							}
						})

					++subcribedHooks
				})

		this.logger.info(this.translator.translate('events.subscriber.loaded', {
				'%name%': eventSubscriberClass.name,
				'%count%': subcribedHooks,
			}))
	}

	public loadService(serviceName: string, serviceClass: Service, enableOnHook?: string, hookPriority?: number): void
	public loadService(serviceName: string, serviceClass: Service, enableNow?: boolean): void
	public loadService(serviceName: string, serviceClass: Service, enableNowOrHook?: string | boolean, hookPriority?: number): void
	{
		// Get the service configuration
		const serviceConfig = this.config.services.get(serviceName)

		const service = new serviceClass(serviceName, serviceConfig, this)
		this.services.add(service)

		if (enableNowOrHook === true)
		{
			// Force enabling the service immediately
			service.enable()
		}
		else if (enableNowOrHook !== false && (serviceConfig === undefined || serviceConfig.enabled === true))
		{
			if (enableNowOrHook)
			{
				// Enable service on fired hook
				this.hooks.get(enableNowOrHook).add(service.enable.bind(service), hookPriority)
			}
			else
			{
				// Apply the default behavior and enable the service immediately
				service.enable()
			}
		}

		this.logger.info(this.translator.translate('services.loaded', {
				'%name%': serviceClass.name,
			}), 'Services')
	}
}

export default Mel
