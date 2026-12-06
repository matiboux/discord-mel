import fs from 'fs'
import path from 'path'

import serialize from '../functions/serialize.js'
import unserialize from '../functions/unserialize.js'
import IBaseDB from './db/IBaseDB.js'

abstract class AbstractState<DB extends IBaseDB>
{
	public static readonly serialize = serialize
	public static readonly unserialize = unserialize

	protected stateFile?: string

	protected _db!: DB

	protected accessed = false

	/** Number of backups kept, including the latest one; unlimited if undefined */
	protected maxBackups?: number

	public constructor(stateFile?: string, charset: BufferEncoding = 'utf8', maxBackups?: number)
	{
		this.stateFile = stateFile
		this.maxBackups = maxBackups

		// Initialize properties
		this.initProperties()

		// Check for properties being initialized
		if (!this._db)
		{
			throw new Error('State database object is not defined')
		}

		// Create the storage file if it does not exist
		if (stateFile)
		{
			if (fs.existsSync(stateFile))
			{
				const db = JSON.parse(fs.readFileSync(stateFile, { encoding: charset }))
				unserialize(this._db, db)
				this.saveBackup(this._db)
			}
			else
			{
				this.accessed = true
				this.save()
			}
		}
	}

	/**
	 * Method to initialize the properties before the parent constructor is called
	 * It is required to initialize {@link _db} here.
	 */
	protected abstract initProperties(): void

	public get db(): DB
	{
		this.accessed = true
		return this._db
	}

	public async setState(callback: (state: DB) => void): Promise<void>
	{
		callback(this._db)

		// Save changes
		this.accessed = true
		if (this.stateFile)
			await this.save()
	}

	public async save(forceSave = false): Promise<void>
	{
		if (!this.stateFile)
			throw new Error('State file not found')

		if (!forceSave && !this.accessed)
			return; // No changes to save

		const data = JSON.stringify(serialize(this._db), null, '\t')

		// Save changes
		fs.mkdirSync(path.dirname(this.stateFile), { recursive: true })
		fs.writeFileSync(this.stateFile, data)
		this.accessed = false
	}

	public async saveBackup(db: DB = this._db): Promise<void>
	{
		if (!this.stateFile)
			throw new Error('State file not found')

		if (this.maxBackups !== undefined && this.maxBackups <= 0)
			return; // Backups are disabled

		const stateBasename = path.basename(this.stateFile)
		const stateBackupFile = this.stateFile + '.bak'
		const stateBackupBasename = stateBasename + '.bak'
		let backupExists = false
		const backupNumbers: number[] = []
		fs.readdirSync(path.dirname(this.stateFile))
			.forEach(file =>
				{
					if (file === stateBackupBasename)
					{
						backupExists = true
					}
					else if (file.startsWith(stateBasename + '.bak.'))
					{
						const backupNumber = parseInt(file.replace(/^.*\.bak\./, ''))
						if (!Number.isNaN(backupNumber))
							backupNumbers.push(backupNumber)
					}
				})
		backupNumbers.sort((a, b) => a - b)
		if (backupExists)
		{
			const backupNumber = (backupNumbers[backupNumbers.length - 1] ?? 0) + 1
			fs.renameSync(stateBackupFile, stateBackupFile + '.' + backupNumber)
			backupNumbers.push(backupNumber)
		}

		// Delete the oldest numbered backups, the new backup counting as one
		if (this.maxBackups !== undefined)
		{
			const excess = backupNumbers.length - (this.maxBackups - 1)
			for (const backupNumber of backupNumbers.slice(0, Math.max(0, excess)))
			{
				fs.rmSync(`${stateBackupFile}.${backupNumber}`, { force: true })
			}
		}

		// Save backup (serialize Map based types like when saving the state)
		const data = JSON.stringify(serialize(db), null, '\t')
		fs.writeFileSync(stateBackupFile, data)
	}
}

export default AbstractState
