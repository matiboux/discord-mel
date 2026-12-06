import Mel from '../Mel.js'
import Service from './AbstractService.js'

/** A service class, possibly abstract, to look up its instance */
type ServiceClass<T extends Service> = abstract new (...args: any[]) => T

class ServicesManager
{
	protected services: Map<string, Service> = new Map<string, Service>()

	public readonly bot: Mel

	public constructor(bot: Mel)
	{
		this.bot = bot
	}

	/**
	 * Get a service by name, by instance, or by class: the first service that is
	 * an instance of the class, typed as such
	 */
	public get<T extends Service>(service: ServiceClass<T>): T | undefined
	public get(service: Service | string): Service | undefined
	public get(service: Service | string | ServiceClass<Service>): Service | undefined
	{
		return this.find(service)
	}

	/**
	 * Get a service like {@link get}, throwing if there is none
	 */
	public require<T extends Service>(service: ServiceClass<T>): T
	public require(service: Service | string): Service
	public require(service: Service | string | ServiceClass<Service>): Service
	{
		const instance = this.find(service)
		if (instance === undefined)
		{
			throw new Error(`Service not found: ${typeof service === 'string' ? service : service.name}`)
		}

		return instance
	}

	protected find(service: Service | string | ServiceClass<Service>): Service | undefined
	{
		if (typeof service === 'string')
		{
			return this.services.get(service)
		}

		if (typeof service === 'function')
		{
			return [...this.services.values()].find(instance => instance instanceof service)
		}

		return this.services.get(service.name)
	}

	public add(service: Service): this
	{
		this.services.set(service.name, service)
		return this
	}

	public remove(service: Service | string): this
	{
		const serviceName = typeof service === 'string' ? service : service.name
		const serviceObject = this.services.get(serviceName)
		if (serviceObject !== undefined)
		{
			// Disable and remove the service
			serviceObject.disable()
			this.services.delete(serviceName)
		}

		return this
	}

	public enable(service: Service | string): Service | undefined
	{
		return this.get(service)?.enable()
	}

	public disable(service: Service | string): Service | undefined
	{
		return this.get(service)?.disable()
	}

	/**
	 * Disable all enabled services
	 */
	public disableAll(): this
	{
		this.services.forEach(service =>
			{
				if (service.isEnabled())
					service.disable()
			})
		return this
	}
}

export default ServicesManager
