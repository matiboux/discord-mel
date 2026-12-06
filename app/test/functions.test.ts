import { describe, expect, it } from 'vitest'

import expandEnv from '../src/functions/expandEnv.js'
import serialize from '../src/functions/serialize.js'
import unserialize from '../src/functions/unserialize.js'

describe('unserialize', () =>
	{
		it('merges nested objects into the target', () =>
			{
				const target = { a: { x: 1 }, keep: true }
				unserialize(target, { a: { y: 2 } }, { b: 'b' })
				expect(target).toEqual({ a: { x: 1, y: 2 }, keep: true, b: 'b' })
			})

		it('keeps null values', () =>
			{
				const target: any = { a: 'value', b: { x: 1 } }
				unserialize(target, { a: null, b: null, c: null })
				expect(target).toEqual({ a: null, b: null, c: null })
			})

		it('replaces arrays instead of merging them', () =>
			{
				const target: any = { list: [1, 2, 3] }
				unserialize(target, { list: ['a', { b: 1 }, [2]] })
				expect(target.list).toEqual(['a', { b: 1 }, [2]])
				expect(Array.isArray(target.list)).toBe(true)
			})

		it('copies arrays instead of sharing them', () =>
			{
				const source = { list: [{ a: 1 }] }
				const target: any = unserialize({}, source)
				target.list[0].a = 2
				expect(source.list[0].a).toBe(1)
			})

		it('delegates to the unserialize method of the target', () =>
			{
				const map = Object.assign(new Map<string, number>(), {
						unserialize(object: Record<string, number>) { for (const key in object) map.set(key, object[key]); return map },
					})
				unserialize({ map }, { map: { a: 1 } })
				expect(map.get('a')).toBe(1)
			})
	})

describe('serialize', () =>
	{
		it('keeps null values and arrays', () =>
			{
				expect(serialize({ a: null, b: [1, { c: null }] })).toEqual({ a: null, b: [1, { c: null }] })
			})

		it('uses the serialize method of objects', () =>
			{
				expect(serialize({ a: { serialize: () => 'custom' } })).toEqual({ a: 'custom' })
			})
	})

describe('expandEnv', () =>
	{
		const env = { TOKEN: 'secret', EMPTY: '' }

		it('replaces variables in nested strings', () =>
			{
				expect(expandEnv({ token: '${TOKEN}', list: ['a${TOKEN}b'], n: 1, z: null }, env))
					.toEqual({ token: 'secret', list: ['asecretb'], n: 1, z: null })
			})

		it('uses the default value of unset or empty variables', () =>
			{
				expect(expandEnv('${MISSING:-fallback} ${EMPTY:-x} ${MISSING}', env)).toBe('fallback x ')
			})
	})
