# Mel Discord bot framework

![npm discord-mel package version](https://img.shields.io/npm/v/discord-mel?style=flat-square)
![npm discord-mel package license](https://img.shields.io/npm/l/discord-mel?style=flat-square)

<img src="https://discordapp.com/assets/e4923594e694a21542a489471ecffa50.svg" width="200" />

Modulable Discord bot framework (WIP)


## Get started

Use the framework in your Discord bot project:
```sh
npm i discord-mel
```

And then get started with this code:
```js
import { Bot, Discord } from 'discord-mel'

const bot = new Bot({
	appPath: import.meta.dirname,
	configFile: 'config.json',
	intents: [ Discord.GatewayIntentBits.Guilds ],
})

// Start the bot
bot.start()
```

You'll need to create the `config.json`.
See the [`config.default.json`](app/config.default.json) file as an example.


## Guide

### Bot options

| Option | Description |
| --- | --- |
| `appPath` | Path of the application: relative paths of the options and the config are resolved from it |
| `configFile` | Config file, relative to `appPath` (`config.json` by default), or `null` for no config file |
| `configPath` | Absolute path of the config file, instead of `configFile` |
| `config` | Configuration values, overriding the ones of the config file |
| `intents` | Gateway intents of the discord.js client |
| `optionalIntents` | Intents requested only if available, see [Intents](#intents) |
| `logger`, `logLevel` | Logger to use, or level of the default logger (`DEBUG`, `INFO`, `WARN`, `ERROR`, `FATAL`) |
| `handleProcessEvents` | Log unhandled promise rejections, and stop the bot on `SIGINT`, `SIGTERM` and uncaught exceptions |

Other discord.js client options can be passed as the second argument of the constructor.

`bot.start()` loads the commands and logs in. `bot.stop()` disables the services, saves the state and
disconnects from Discord.

### Intents

Intents listed in `optionalIntents` are requested only if they are available to the application:
privileged intents (such as `MessageContent`) that are not enabled in the Discord developer portal
are dropped with a warning instead of making the login fail.
Check `bot.client.options.intents` once started to know which ones were granted.

### Configuration

| Key | Description |
| --- | --- |
| `token` | Bot token |
| `stateFile` | File where the state is saved, relative to `appPath`. Without it, the state is only kept in memory |
| `stateBackups` | Number of state backups kept, including the latest one (`0` for none). Unlimited by default |
| `logLevel`, `logFile` | Log level, and file where logs are also written |
| `commandsDir` | Directory to load commands from, relative to `appPath` |
| `commandsScope` | Where slash commands are registered: in each guild (`"guild"`, default) or globally (`"global"`) |
| `global.messageCommands`, `global.prefix` | Whether messages starting with the prefix (`!` by default) run commands |

Other keys are the application's, available on `bot.config` (see [Typing](#typing-config-and-state)).

String values in the configuration file can reference environment variables
with `${VAR}` or `${VAR:-default}`, so that secrets stay out of the file:
```json
{
  "token": "${DISCORD_TOKEN}"
}
```

### Event subscribers

Subscribers run methods on discord.js client events, through the bot's hooks.
Errors they throw, or promises they reject, are logged without stopping the other subscribers.

```ts
import { AbstractEventSubscriber, type Discord, type SubscribedEventsType } from 'discord-mel'

export default class WelcomeSubscriber extends AbstractEventSubscriber
{
	public getSubscribedEvents(): SubscribedEventsType
	{
		return { guildMemberAdd: ['onGuildMemberAdd'] }
	}

	public async onGuildMemberAdd(member: Discord.GuildMember): Promise<void>
	{
		this.mel.logger.info(`${member.user.tag} joined ${member.guild.name}`)
	}
}

bot.loadEventSubscriber(WelcomeSubscriber)
```

### Commands

Commands declare their slash commands with discord.js builders. discord-mel registers them when the bot is
ready, and runs the command after checking `guildOnly` and the member's `permissions`.
Subcommands are routed to handlers, by name or by `"group name"`:

```ts
import { AbstractCommand, Discord, type Mel } from 'discord-mel'

export default class NotesCommand extends AbstractCommand
{
	public static override readonly enabled = true

	public constructor(id: string, bot: Mel)
	{
		super(id, bot)
		this.name = 'notes'
		this.guildOnly = true
		this.applicationCommands.add(new Discord.SlashCommandBuilder()
			.setName('notes').setDescription('Notes')
			.addSubcommand(sub => sub.setName('list').setDescription('List notes')))
		this.addSubcommandHandler('list', this.list)
	}

	// guildOnly commands can type the interaction as cached
	private async list(interaction: Discord.ChatInputCommandInteraction<'cached'>): Promise<void>
	{
		await interaction.reply(`Notes of ${interaction.guild.name}`)
	}
}

bot.commands.add(NotesCommand)
```

Commands can also be loaded from `commandsDir`: each file default-exports a command class with `enabled` set to true.
Without subcommand handlers, override `onCommandInteraction()` instead.

### State

`bot.state.db` holds the state, and `bot.state.setState()` changes it and saves it to `stateFile`:

```ts
await bot.state.setState(db => { db.counter = (db.counter ?? 0) + 1 })
```

### Services

Services hold application logic shared by subscribers and commands.
Load them on the bot, and get them back by class, typed:

```ts
import { AbstractService } from 'discord-mel'

class CounterService extends AbstractService
{
	public count = 0
}

bot.loadService('counter', CounterService, true)

// Anywhere the bot is available (this.mel in subscribers, this.bot in commands)
const counter = bot.services.require(CounterService) // or services.get(), possibly undefined
```

### Typing config and state

Declare the application's config keys and state shape on discord-mel's types, so that `bot.config` and
`bot.state.db` are typed everywhere:

```ts
declare module 'discord-mel'
{
	interface AbstractConfig
	{
		greeting?: string
	}

	interface IBaseDB
	{
		counter?: number
	}
}
```

### Testing

A bot can be built without any file, to test subscribers, commands and services with a real bot:

```ts
const bot = new Bot({ configFile: null, config: { greeting: 'Hi' }, logLevel: 'FATAL' })
```

Without `stateFile`, the state is kept in memory. The bot does not connect to Discord until `start()`.


## Development

Use this command to run the bot locally for development:

```sh
docker compose watch
# or: docker compose up -d
```

Using `watch`, you'll benefit from file changes watching for sync & rebuild.

Use [DockerC](https://github.com/matiboux/dockerc) for shortened commands: `dockerc - @w`.


## License

Copyright (c) 2020-2026 [Matiboux](https://github.com/matiboux) ([matiboux.me](https://matiboux.me))

Licensed under the [MIT License](https://opensource.org/license/MIT). You can see a copy in the [LICENSE](LICENSE) file.
