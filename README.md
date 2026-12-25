# Project worktrees

A DeepSeek Harness plugin for combining branches from multiple Git repositories into project workspaces and sharing their worktrees between projects.

Requires Git and a compatible DSH version (`^0.3.0-rc.4`). Download or copy the `.tgz` URL from the release and add it in DSH Plugins.

- [Published packages](https://github.com/xyyliuxyy/dsh-project-worktrees/releases)
- [中文使用说明](docs/DETAIL.zh.md) · [English details](docs/DETAIL.md)

## Local development

Use a dedicated worktree. Make `zod` and the three DSH peer dependencies available to Node in that worktree, then run `npm test` and `node -e "import('./index.js')"`. Local dependency links belong under the ignored `node_modules/`, not in Git.

Before switching, save the current plugin source and keep its directory intact. Install the absolute worktree path in DSH Plugins and verify the source, version and active project tools. Follow any restart instructions. To roll back, reinstall the saved source. A linked worktree includes uncommitted edits; running tests or reloading the plugin does not publish changes to GitHub.
