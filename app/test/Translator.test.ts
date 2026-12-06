import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import Translator from '../src/Translator.js'

describe('Translator', () =>
	{
		const translator = new Translator()
		translator.addTranslations(path.join(import.meta.dirname, '../translations'))

		it('translates keys with arguments', () =>
			{
				expect(translator.translate('login.ready', { '%user%': 'Mel#0001' })).toBe('Logged in as Mel#0001!')
			})

		it('returns the key and its arguments when a translation is missing', () =>
			{
				expect(translator.translate('missing.key', { '%a%': 1 })).toBe("missing.key['%a%'='1']")
			})

		it('has a translation for every key used in the source code', () =>
			{
				const srcDir = path.join(import.meta.dirname, '../src')
				const keys = new Set<string>()
				for (const file of fs.readdirSync(srcDir, { recursive: true, encoding: 'utf8' }))
				{
					if (!file.endsWith('.ts')) continue
					const source = fs.readFileSync(path.join(srcDir, file), 'utf8')
					// Literal keys only: keys built with template literals are not checked
					for (const [, key] of source.matchAll(/\.translate\('([^']+)'/g))
						keys.add(key)
				}

				expect(keys.size).toBeGreaterThan(0)
				const missing = [...keys].filter(key => translator.translate(key) === key)
				expect(missing).toEqual([])
			})
	})
