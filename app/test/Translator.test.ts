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
	})
