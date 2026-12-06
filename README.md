# Mel Discord bot framework

![npm discord-mel package version](https://img.shields.io/npm/v/discord-mel?style=flat-square)
![npm discord-mel package license](https://img.shields.io/npm/l/discord-mel?style=flat-square)

<img src="https://discordapp.com/assets/e4923594e694a21542a489471ecffa50.svg" width="200" />

Modulable Discord bot framework (WIP)


## Get started

Use the framework in your dicord bot project:
```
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

Other discord.js client options can be passed as the second argument of the constructor.

Intents listed in `optionalIntents` are requested only if they are available to the application:
privileged intents (such as `MessageContent`) that are not enabled in the Discord developer portal
are dropped with a warning instead of making the login fail.
Check `bot.client.options.intents` once started to know which ones were granted.

You'll need to create the `config.json`.
See the [`config.default.json`](config.default.json) file as an example.

String values in the configuration file can reference environment variables
with `${VAR}` or `${VAR:-default}`, so that secrets stay out of the file:
```json
{
  "token": "${DISCORD_TOKEN}"
}
```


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
