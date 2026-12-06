import { describe, expect, it, vi } from 'vitest'

import Hook from '../src/hooks/Hook.js'
import { silentLogger } from './helpers.js'

function hookWithLogger()
{
	const logger = silentLogger()
	const error = vi.spyOn(logger, 'error')
	const hook = new Hook('test', { logger, translator: undefined } as any)
	return { hook, error }
}

describe('Hook', () =>
	{
		it('runs callbacks by priority with the given arguments', () =>
			{
				const { hook } = hookWithLogger()
				const calls: string[] = []
				hook.add((arg: string) => calls.push(`20:${arg}`), 20)
				hook.add((arg: string) => calls.push(`5:${arg}`), 5)
				hook.add((arg: string) => calls.push(`10:${arg}`))
				hook.execute('x')
				expect(calls).toEqual(['5:x', '10:x', '20:x'])
			})

		it('removes callbacks', () =>
			{
				const { hook } = hookWithLogger()
				const callback = vi.fn()
				hook.add(callback)
				hook.remove(callback)
				hook.execute()
				expect(callback).not.toHaveBeenCalled()
			})

		it('logs a throwing callback and still runs the next ones', () =>
			{
				const { hook, error } = hookWithLogger()
				const next = vi.fn()
				hook.add(() => { throw new Error('boom') })
				hook.add(next)
				expect(() => hook.execute()).not.toThrow()
				expect(next).toHaveBeenCalled()
				expect(error).toHaveBeenCalledTimes(1)
			})

		it('logs a rejected async callback', async () =>
			{
				const { hook, error } = hookWithLogger()
				hook.add(async () => { throw new Error('async boom') })
				hook.execute()
				await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(1))
			})
	})
