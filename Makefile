.PHONY: setup dev test test-module1 test-module2

PYTHON ?= $(or $(firstword $(wildcard /opt/homebrew/bin/python3 /usr/local/bin/python3)),python3)

# Предпочитаем PostgreSQL 18 для дампов pgAdmin из экзаменационной среды.
PG18_DIRS := /Library/PostgreSQL/18/bin /opt/homebrew/opt/postgresql@18/bin /usr/local/opt/postgresql@18/bin /usr/lib/postgresql/18/bin
PG_BINDIR = $(or $(patsubst %/initdb,%,$(firstword $(wildcard $(addsuffix /initdb,$(PG18_DIRS))))),$(shell pg_config --bindir 2>/dev/null))

setup:
	@"$(PYTHON)" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else "Для Django нужен Python 3.10 или новее")'
	@if PATH="$(PG_BINDIR):$$PATH" sh -c 'command -v initdb && command -v pg_ctl && command -v psql' >/dev/null; then \
		echo "PostgreSQL уже установлен"; \
	elif command -v brew >/dev/null; then \
		brew install postgresql@18; \
	elif command -v apt-get >/dev/null; then \
		sudo apt-get update && sudo apt-get install -y postgresql libpq-dev; \
	else \
		echo "Установите PostgreSQL с утилитами initdb, pg_ctl и psql" >&2; exit 1; \
	fi
	"$(PYTHON)" -m venv Решение/.venv
	Решение/.venv/bin/python -m pip install -r Решение/requirements.txt
	npm --prefix tests ci
	cd tests && npx playwright install chromium --only-shell

test:
	cd tests && PATH="$(PG_BINDIR):$$PATH" npx playwright test

test-module1:
	cd tests && PATH="$(PG_BINDIR):$$PATH" npx playwright test module1

dev:
	cd Решение && .venv/bin/python manage.py runserver

test-module2:
	cd tests && PATH="$(PG_BINDIR):$$PATH" npx playwright test module2
