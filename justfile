export PATH := './node_modules/.bin:' + env_var('PATH')
export NODE_OPTIONS := "--max-old-space-size=8192"

default:
    @just --list

compile:
    tsc --build
    tsc -p test/tsconfig.json

eslint *OPTIONS: compile
    eslint . '.github/**/*.{yml,yaml,json,md}' --max-warnings 0 {{OPTIONS}}

eslint-fix: (eslint '--fix')

lint-filename:
    ls-lint -config tool-configurations/ls-lint.yml

lint-dependencies:
    depcruise configs test/integration tool-configurations eslint.config.js packtory.config.js --config tool-configurations/dependency-cruiser.config.js

lint-unused-code:
    knip --config tool-configurations/knip.json

lint: eslint lint-filename lint-dependencies lint-unused-code

lint-fix: eslint-fix

test-unit: compile
    mocha --config mocha.unit.config.json

test-integration: compile
    mocha --config mocha.integration.config.json

test: test-unit test-integration

packtory-dry-run: compile
    packtory publish

packtory-publish: compile
    packtory publish --no-dry-run

release-gate: compile
    github-release-gate
