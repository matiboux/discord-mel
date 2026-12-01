.PHONY: help install update build lint lint-fix lint-docker audit secrets ci

help:
	@printf '%s\n' \
		'install     Install dependencies' \
		'update      Update dependencies' \
		'build       Build the application' \
		'lint        Lint source code' \
		'lint-fix    Lint source code and apply fixes' \
		'lint-docker Lint Dockerfiles' \
		'audit       Audit Node dependencies' \
		'secrets     Scan git history for secrets' \
		'ci          Run build, lint, audit, and secrets scan'

install:
	@cd app && pnpm install --frozen-lockfile

update:
	@cd app && pnpm update

build:
	@cd app && pnpm run build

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

ci: build lint lint-docker audit secrets
