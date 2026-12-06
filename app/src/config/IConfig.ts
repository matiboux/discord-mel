import Global from './types/Global.js'
import Guild from './types/Guild.js'
import Guilds from './types/Guilds.js'
import ServicesConfigType from './types/ServicesConfigType.js'

interface IConfig
{
	[x: string]: any

	absPath: string

	token?: string

	logPath?: string
	logFile?: string
	logLevel?: string

	statePath?: string
	stateFile?: string
	/** Number of state backups kept, including the latest one (0 for none); unlimited if unset */
	stateBackups?: number

	translationsDir?: string
	defaultLanguage?: string

	commandsDir?: string

	/** Where application commands are registered: in each guild (default), or globally */
	commandsScope?: 'guild' | 'global'

	global: Global
	guildDefault: Guild
	guilds: Guilds

	services: ServicesConfigType
}

export default IConfig
