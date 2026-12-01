import AbstractConfigType from './AbstractConfigType.js'

class ServiceConfigType extends AbstractConfigType
{
    [x: string]: any;

	/**
	 * Whether or not the service is to be enabled.
	 */
	public enabled = true
}

export default ServiceConfigType
