import type { BitFieldResolvable, GatewayIntentsString } from 'discord.js'

import Logger from '../logger/Logger.js'
import IConfig from './IConfig.js'

interface IOptions
{
	[x: string]: any

	/** Path of the application, other relative paths are resolved from it */
	absPath?: string
	/** Alias of absPath */
	appPath?: string

	/** Gateway intents, shortcut for the intents of the discord.js client options */
	intents?: BitFieldResolvable<GatewayIntentsString, number>

	/**
	 * Gateway intents requested only if available to the application.
	 * Privileged intents not enabled in the Discord developer portal are dropped
	 * with a warning instead of making the login fail.
	 */
	optionalIntents?: BitFieldResolvable<GatewayIntentsString, number>

	/** Configuration, overriding the values of the config file */
	config?: Partial<IConfig>
	configPath?: string
	/** Config file, relative to absPath. null to use no config file (e.g. in tests) */
	configFile?: string | null

	logger?: Logger
	logPath?: string
	logFile?: string
	logLevel?: string

	statePath?: string
	stateFile?: string

	translationsDir?: string
	defaultLanguage?: string

	commandsDir?: string
	prefix?: string

	/**
	 * Handle process events: log unhandled promise rejections, stop the bot
	 * on SIGINT and SIGTERM, and on uncaught exceptions after logging them
	 */
	handleProcessEvents?: boolean
}

export default IOptions
