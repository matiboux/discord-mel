import Mel from '../Mel.js'
import Logger from '../logger/Logger.js'
import Translator from '../Translator.js'

class Hook
{
	public readonly name: string

	private callbacks: Function[][] = []

	private bot?: Mel
	private logger: Logger
	private translator: Translator

	public constructor(name: string, bot?: Mel)
	{
		this.name = name;

		this.bot = bot
		this.logger = this.bot?.logger || new Logger()
		this.translator = this.bot?.translator || new Translator()
	}

	public add(callback: Function, priority = 10): Hook
	{
		if (!Array.isArray(this.callbacks[priority]))
		{
			this.callbacks[priority] = []
		}

		this.callbacks[priority].push(callback)
		return this
	}

	public remove(callback: Function, priority = 10): void
	{
		if (!Array.isArray(this.callbacks[priority]))
		{
			return
		}

		this.callbacks[priority] = this.callbacks[priority].filter(cb => cb !== callback)
	}

	public execute(...args: any[]): void
	{
		if (this.callbacks.length > 0)
		{
			this.callbacks.forEach(callbacks =>
			{
				callbacks.forEach(callback =>
				{
					// Isolate callbacks so that one failing does not prevent the others from running,
					// and so that rejected promises from async callbacks are not left unhandled
					try
					{
						const result = callback.apply(null, args)
						if (result instanceof Promise)
						{
							result.catch(error => this.onCallbackError(error))
						}
					}
					catch (error)
					{
						this.onCallbackError(error)
					}
				})
			})
		}
		else
		{
			this.logger.debug(this.translator.translate('hooks.empty', {
					'%name%': this.name,
				}), 'Hook')
		}
	}

	protected onCallbackError(error: unknown): void
	{
		this.logger.error(this.translator.translate('hooks.callback_error', {
				'%name%': this.name,
			}), 'Hook', error instanceof Error ? error : new Error(String(error)))
	}

	public get callback(): (...args: any[]) => void
	{
		return this.execute.bind(this)
	}
}

export default Hook
