#!/usr/bin/env bash

set -euo pipefail

base_branch="main"
work_branch="dev"

fail() {
	printf 'Error: %s\n' "$1" >&2
	exit 1
}

require_command() {
	command -v "$1" >/dev/null 2>&1 || fail "Missing required command: $1"
}

ensure_clean_worktree() {
	if [[ -n "$(git status --porcelain)" ]]; then
		fail "The working tree has uncommitted changes. Commit or stash them first."
	fi
}

current_branch() {
	git branch --show-current
}

start_pr_branch() {
	ensure_clean_worktree

	git fetch origin
	if git show-ref --verify --quiet "refs/heads/$work_branch"; then
		fail "Local branch '$work_branch' already exists. Switch to it or finish its PR first."
	fi

	if git ls-remote --exit-code --heads origin "$work_branch" >/dev/null 2>&1; then
		fail "Remote branch 'origin/$work_branch' already exists. Finish or remove it first."
	fi

	git switch "$base_branch"
	git pull --ff-only origin "$base_branch"
	git switch -c "$work_branch"
	printf "Created '%s' from the latest '%s'.\n" "$work_branch" "$base_branch"
}

create_pr() {
	ensure_clean_worktree

	[[ "$(current_branch)" == "$work_branch" ]] || \
		fail "Run this command from the '$work_branch' branch."

	if [[ "$(git rev-list --count "$base_branch..$work_branch")" -eq 0 ]]; then
		fail "Branch '$work_branch' has no commits ahead of '$base_branch'."
	fi

	git push --set-upstream origin "$work_branch"

	local pr_url
	pr_url="$(gh pr list --base "$base_branch" --head "$work_branch" --state open --json url --jq '.[0].url')"
	if [[ -n "$pr_url" ]]; then
		printf 'An open PR already exists: %s\n' "$pr_url"
		return
	fi

	gh pr create --base "$base_branch" --head "$work_branch" --fill
}

merge_pr() {
	ensure_clean_worktree

	local pr_url
	pr_url="$(gh pr list --base "$base_branch" --head "$work_branch" --state open --json url --jq '.[0].url')"
	[[ -n "$pr_url" ]] || fail "No open PR from '$work_branch' to '$base_branch' was found."

	gh pr merge "$work_branch" --merge --delete-branch

	git switch "$base_branch"
	git pull --ff-only origin "$base_branch"

	printf "Merged %s and synchronized local '%s'.\n" "$pr_url" "$base_branch"
}

usage() {
	cat <<'EOF'
Usage: bash scripts/pr.sh <command>

Commands:
  start   Update main and create a fresh dev branch
  create  Push dev and create a PR, or show the existing open PR
  merge   Merge the dev PR, delete dev, and synchronize main
EOF
}

require_command git

repository_root="$(git rev-parse --show-toplevel 2>/dev/null)" || fail "Not inside a Git repository."
cd "$repository_root"

case "${1:-}" in
	start)
		start_pr_branch
		;;
	create)
		require_command gh
		create_pr
		;;
	merge)
		require_command gh
		merge_pr
		;;
	*)
		usage
		exit 1
		;;
esac
