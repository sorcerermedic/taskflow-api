.PHONY: install test test-integration lint format build run stop seed db-up migrate clean

install:
	npm ci
	npx prisma generate

## Unit tests with coverage (no database needed)
test:
	npm run test:cov

## E2E tests against Postgres from docker-compose (starts only the postgres service)
test-integration:
	docker compose up -d --wait postgres
	DATABASE_URL=postgresql://taskflow:taskflow@localhost:5432/taskflow?schema=public npx prisma migrate deploy
	DATABASE_URL=postgresql://taskflow:taskflow@localhost:5432/taskflow?schema=public npm run test:integration

lint:
	npm run lint
	npm run format:check

format:
	npm run format

build:
	npm run build

## Start app + postgres (migrations run automatically on container start)
run:
	docker compose up --build

stop:
	docker compose down

## Seed the admin user into the running compose stack
seed:
	docker compose exec app node dist/prisma/seed.js

db-up:
	docker compose up -d --wait postgres

migrate:
	npx prisma migrate dev

clean:
	rm -rf dist coverage
