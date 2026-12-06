.PHONY: help install update build test lint lint-fix lint-docker audit secrets ci

help:
	@printf '%s\n' \
		'install     Install dependencies' \
		'update      Update dependencies' \
		'build       Build the application' \
		'test        Run the tests' \
		'lint        Lint source code' \
		'lint-fix    Lint source code and apply fixes' \
		'lint-docker Lint Dockerfiles' \
		'audit       Audit Node dependencies' \
		'secrets     Scan git history for secrets' \
		'ci          Run build, test, lint, audit, and secrets scan'

install:
	@cd app && pnpm install --frozen-lockfile

update:
	@cd app && pnpm update

build:
	@cd app && pnpm run build

test:
	@cd app && pnpm run test

lint:
	@sh scripts/check_node_lint.sh

lint-fix:
	@sh scripts/check_node_lint.sh --fix

lint-docker:
	@sh scripts/check_docker_lint.sh

audit:
	@sh scripts/check_node_audit.sh

secrets:
	@sh scripts/check_secrets_scan.sh

ci: build test lint lint-docker audit secrets
