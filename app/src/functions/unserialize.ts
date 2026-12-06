function cloneArray(source: any[]): any[]
{
	return source.map(item =>
		{
			if (Array.isArray(item))
				return cloneArray(item)

			if (item !== null && typeof item === 'object')
				return unserialize({}, item)

			return item
		})
}

function unserialize(target: any, ...sources: any[]): any
{
	if (sources.length <= 0)
		return target

	target = Object(target)
	const source = sources.shift()

	if (typeof target.unserialize === 'function')
	{
		target.unserialize(source)
	}
	else if (source !== null && typeof source === 'object')
	{
		for (const key in source)
		{
			const value = source[key]

			if (Array.isArray(value))
			{
				// Arrays replace the target value instead of being merged into an object
				target[key] = cloneArray(value)
			}
			else if (value !== null && typeof value === 'object')
			{
				target[key] = target[key] !== undefined && target[key] !== null ? Object(target[key]) : {}
				unserialize(target[key], value)
			}
			else
			{
				// Scalars and null are assigned as is
				Object.assign(target, { [key]: value })
			}
		}
	}

	return unserialize(target, ...sources)
}

export default unserialize
