.DEFAULT_GOAL := build
.PHONY: build test dev deploy commit

export PUTSPUTS_COMMIT_MESSAGE := $(value MSG)

build test dev deploy commit:
	node scripts/project.cjs $@
