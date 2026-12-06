import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import Mel from '../src/Mel.js'
import { configDir } from './helpers.js'

const command = (name: string, enabled = true) => `export default class ${name} {
	static enabled = ${enabled}
	constructor(id, bot) { this.id = id; this.bot = bot; this.applicationCommands = new Set() }
}
`

describe('commandsDir', () =>
	{
		it('loads the command files before the bot can log in', async () =>
			{
				const appPath = configDir({ commandsDir: 'commands' })
				const dir = path.join(appPath, 'commands')
				fs.mkdirSync(dir)
				fs.writeFileSync(path.join(dir, 'a.mjs'), command('ACommand'))
				fs.writeFileSync(path.join(dir, 'b.ts'), command('BCommand').replace('(id, bot)', '(id: string, bot: unknown)'))
				fs.writeFileSync(path.join(dir, 'c.js'), command('Disabled', false))
				fs.writeFileSync(path.join(dir, 'd.mjs'), 'throw new Error("broken command file")\n')
				fs.writeFileSync(path.join(dir, 'e.d.ts'), 'export {}\n')
				fs.writeFileSync(path.join(dir, 'notes.txt'), 'not a command\n')

				const bot = new Mel({ appPath, logLevel: 'FATAL' })
				await expect(bot.commandsLoaded).resolves.toBe(true)
				expect([...bot.commands.keys()]).toEqual(['ACommand', 'BCommand'])
			})

		it('resolves to false without a commands directory', async () =>
			{
				const bot = new Mel({ appPath: configDir({}), logLevel: 'FATAL' })
				await expect(bot.commandsLoaded).resolves.toBe(false)
			})

		it('resolves to false when the directory does not exist', async () =>
			{
				const bot = new Mel({ appPath: configDir({ commandsDir: 'missing' }), logLevel: 'FATAL' })
				await expect(bot.commandsLoaded).resolves.toBe(false)
			})
	})
