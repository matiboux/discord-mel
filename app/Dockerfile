#syntax=docker/dockerfile:1

# This Dockerfile uses the service folder as context.


# ----------------
# Global
# ----------------

# --
# Global build arguments

ARG UID=1001


# --
# Upstream images

FROM node:24-slim AS node_upstream


# --
# Node base image

FROM node_upstream AS node_base

# Set app directory
WORKDIR /app

# Set home directory for cache
ENV HOME=/tmp


# --
# Build base stage

FROM node_base AS node_build_base

# Install pnpm
RUN --mount=type=cache,id=npm,target=/root/.npm \
	npm install -g pnpm@12


# ----------------
# Dependencies
# ----------------

# --
# Deps base stage

FROM node_build_base AS deps_base

# Copy build configuration
COPY --link ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml ./

# --
# Deps dev stage

FROM deps_base AS deps_dev

# Install dev dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
	pnpm install --frozen-lockfile


# --
# Deps prod stage

FROM deps_base AS deps_prod

# Install prod dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
	pnpm install --prod --frozen-lockfile


# ----------------
# CLI
# ----------------

# --
# CLI image

FROM node_build_base AS app_cli

# Build arguments
ARG UID

# Install sudo
# (hadolint: Ignore non-pinned apt package version)
# hadolint ignore=DL3008
RUN --mount=type=cache,sharing=locked,id=apt-cache,target=/var/cache/apt \
	--mount=type=cache,sharing=locked,id=apt-lib,target=/var/lib/apt \
	apt-get update && \
	apt-get install -y --no-install-recommends sudo && \
	echo '%sudo ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers

# Create user 'user' in group 'root' & 'sudo'
# (hadolint: Ignore unchecked pipe failures)
# hadolint ignore=DL4006
RUN USERNAME="$(getent passwd "${UID}" 2>/dev/null | cut -d: -f1 || true)"; \
	if [ -z "${USERNAME}" ]; then \
		useradd -lm -u "${UID}" -U -G 0,sudo user; \
	else \
		usermod -a -G 0,sudo "${USERNAME}"; \
	fi

# Run as created non-root user
USER ${UID}

# Mount source code
VOLUME /app

# Copy scripts
COPY --link --chmod=755 ./docker/cli-entrypoint.sh /usr/local/bin/app-cli-entrypoint

ENTRYPOINT [ "app-cli-entrypoint" ]
CMD []


# ----------------
# Source code
# ----------------

# --
# Source dev stage

FROM node_build_base AS source_dev

# Set runtime environment
ENV APP_ENV=dev
ENV NODE_ENV=development

# Copy dev dependencies
COPY --from=deps_dev --link /app/node_modules/ ./node_modules/

# Copy source code
COPY --link ./ ./


# --
# Source prod build stage

FROM source_dev AS source_prod_build

# Set runtime environment
ARG APP_ENV=prod
ENV APP_ENV=${APP_ENV}
ENV NODE_ENV=production

# Build application in dist/ directory
RUN pnpm run build


# ----------------
# Runtime
# ----------------

# --
# Dev image

FROM source_dev AS app_dev

# Start development server
CMD [ "pnpm", "run", "start-dev" ]


# --
# Prod image

FROM node_base AS app_prod

# Set runtime environment
ARG APP_ENV=prod
ENV APP_ENV=${APP_ENV}
ENV NODE_ENV=production

# Copy prod dependencies
COPY --from=deps_prod --link /app/node_modules/ ./node_modules/

# Copy package definition & built application files
COPY --from=source_prod_build --link /app/package.json ./
COPY --from=source_prod_build --link /app/dist/ ./dist/

# Start application
CMD [ "node", "." ]
