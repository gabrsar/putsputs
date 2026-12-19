.DEFAULT_GOAL := build
.PHONY: build test dev deploy commit lab

export PUTSPUTS_COMMIT_MESSAGE := $(value MSG)

build test dev deploy commit:
	node scripts/project.cjs $@

lab:
	npm --prefix lab-src run build
