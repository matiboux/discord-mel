import js from '@eslint/js'
import globals from 'globals'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'

export default [
	{ ignores: ['dist/**', 'node_modules/**'] },
	js.configs.recommended,
	...tsPlugin.configs['flat/recommended'],
	{
		files: ['src/**/*.ts'],
		languageOptions: {
			parser: tsParser,
			ecmaVersion: 2021,
			sourceType: 'module',
			globals: { ...globals.node, ...globals.es2021 },
		},
		rules: {
			'no-mixed-spaces-and-tabs': 'warn',
			'prefer-spread': 'warn',
			'@typescript-eslint/no-empty-function': 'warn',
			'@typescript-eslint/no-namespace': 'warn',
			'@typescript-eslint/no-unsafe-function-type': 'warn',
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unused-vars': 'warn',
			'@typescript-eslint/no-unused-expressions': 'warn',
		},
	},
]
