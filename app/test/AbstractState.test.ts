import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import DefaultState from '../src/state/DefaultState.js'
import DBListener from '../src/state/db/types/DBListener.js'
import { tempDir } from './helpers.js'

describe('AbstractState', () =>
	{
		it('keeps the state in memory without a state file', async () =>
			{
				const state = new DefaultState()
				await state.setState(db => { db.count = 1 })
				expect(state.db.count).toBe(1)
			})

		it('creates the state file and its directory', () =>
			{
				const stateFile = path.join(tempDir(), 'data', 'nested', 'state.json')
				new DefaultState(stateFile)
				expect(JSON.parse(fs.readFileSync(stateFile, 'utf8'))).toEqual({ listeners: {} })
			})

		it('persists changes and loads them back', async () =>
			{
				const stateFile = path.join(tempDir(), 'state.json')
				const state = new DefaultState(stateFile)
				await state.setState(db => { db.guilds = { g1: { roles: ['r1'], greeting: null } } })

				const reloaded = new DefaultState(stateFile)
				expect(reloaded.db.guilds).toEqual({ g1: { roles: ['r1'], greeting: null } })
			})

		it('rejects when the state cannot be saved', async () =>
			{
				const dir = tempDir()
				const state = new DefaultState(path.join(dir, 'state.json'))
				fs.rmSync(dir, { recursive: true })
				fs.writeFileSync(dir, '') // A file where the directory should be
				await expect(state.setState(db => { db.x = 1 })).rejects.toThrow()
			})

		it('writes a serialized backup of the loaded state', async () =>
			{
				const dir = tempDir()
				const stateFile = path.join(dir, 'state.json')
				const state = new DefaultState(stateFile)
				await state.setState(db => { db.listeners.set('l1', new DBListener({ type: 'message' } as any)) })

				new DefaultState(stateFile)
				const backup = JSON.parse(fs.readFileSync(`${stateFile}.bak`, 'utf8'))
				expect(backup.listeners.l1).toMatchObject({ type: 'message' })
			})
	})

describe('state backups', () =>
	{
		/** Start a bot state n times on the same state file, returns the backup files */
		function restart(times: number, maxBackups?: number): string[]
		{
			const dir = tempDir()
			const stateFile = path.join(dir, 'state.json')
			for (let i = 0; i < times; ++i)
				new DefaultState(stateFile, 'utf8', maxBackups)
			return fs.readdirSync(dir).filter(file => file !== 'state.json').sort()
		}

		it('keeps every backup by default', () =>
			{
				expect(restart(4)).toEqual(['state.json.bak', 'state.json.bak.1', 'state.json.bak.2'])
			})

		it('keeps only the most recent backups', () =>
			{
				expect(restart(6, 3)).toEqual(['state.json.bak', 'state.json.bak.3', 'state.json.bak.4'])
				expect(restart(4, 1)).toEqual(['state.json.bak'])
			})

		it('writes no backup when disabled', () =>
			{
				expect(restart(3, 0)).toEqual([])
			})
	})
