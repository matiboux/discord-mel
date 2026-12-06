const ENV_PATTERN = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g

/**
 * Recursively replace `${VAR}` and `${VAR:-default}` placeholders in strings
 * with values from the environment. Unset variables without a default become
 * an empty string.
 */
function expandEnv<T>(value: T, env: NodeJS.ProcessEnv = process.env): T
{
	if (typeof value === 'string')
	{
		return value.replace(ENV_PATTERN, (_match, name: string, defaultValue?: string) =>
			{
				const envValue = env[name]
				return envValue !== undefined && envValue !== '' ? envValue : (defaultValue ?? '')
			}) as T
	}

	if (Array.isArray(value))
	{
		return value.map(item => expandEnv(item, env)) as T
	}

	if (value !== null && typeof value === 'object')
	{
		const result: any = {}
		for (const [key, item] of Object.entries(value))
		{
			result[key] = expandEnv(item, env)
		}
		return result
	}

	return value
}

export default expandEnv
