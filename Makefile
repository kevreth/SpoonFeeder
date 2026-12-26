.PHONY: coverage test check lint typecheck unit cdl cdl-facts cdl-copycheck cdl-similar

# Quality infrastructure (shared fragment). This is a TypeScript project, so it
# includes quality-ts.mk only; checks.mk is the Python developer-check fragment
# (ruff/mypy/pytest) and does not apply. lint, typecheck and check are defined
# below with the TypeScript recipes.
SRC_DIR   := src
TESTS_DIR := tests
SERVE_DEFINED := 1
QUALITY_MK := $(dir $(abspath $(lastword $(MAKEFILE_LIST))))tools/quality-ts.mk
include $(QUALITY_MK)

# Plain `make` runs lint, type-check and unit tests (no e2e; see `make test`).
.DEFAULT_GOAL := check

lint:
	npx eslint src --ext .vue,.js,.jsx,.cjs,.mjs,.ts,.tsx,.cts,.mts --ignore-pattern .gitignore

typecheck:
	yarn type-check

unit:
	npx vitest run --coverage --coverage.reportsDirectory=coverage

check: lint typecheck unit

# ACIS entry point: produces coverage/coverage-summary.json and exits 0 even
# if tests fail, so the pipeline can still score the repo.
coverage:
	npx vitest run --coverage --coverage.reportsDirectory=coverage || true

# Full suite including Cypress e2e.
test:
	yarn test:all

serve:
	quasar dev

# Narration clips for one course (PRD-023). Needs voice/requirements.txt in
# the environment of VOICE_PYTHON.
VOICE_COURSE ?= history
VOICE_PYTHON ?= python3
voice:
	VOICE_EXPORT=$(VOICE_COURSE) npx vitest run src/ts/test/narration/voiceExport.test.ts
	$(VOICE_PYTHON) voice/generate.py $(VOICE_COURSE)
	$(VOICE_PYTHON) voice/align.py $(VOICE_COURSE)

# CDL courses (PRD-025). cdl rewrites each state's course.yml from the shared
# material; cdl-facts prints the fact table; cdl-copycheck looks for manual text
# and cdl-similar for close paraphrase (set MANUALS_DIR if the manuals are elsewhere).
CDL_TEST := npx vitest run src/ts/test/course/cdl.test.ts
cdl:
	CDL_WRITE=1 $(CDL_TEST)
cdl-facts:
	CDL_TABLE=1 $(CDL_TEST)
cdl-copycheck:
	CDL_COPYCHECK=1 $(CDL_TEST)
# Our sentences beside the closest manual sentences, most alike first, to be read
# before a stage is merged (PRD-027). CDL_SIMILAR is `all` or state codes (wa,ca).
CDL_SIMILAR ?= wa
cdl-similar:
	CDL_SIMILAR=$(CDL_SIMILAR) $(CDL_TEST)
