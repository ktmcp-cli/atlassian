![Banner](banner.svg)

> "Six months ago, everyone was talking about MCPs. And I was like, screw MCPs. Every MCP would be better as a CLI."
>
> — [Peter Steinberger](https://twitter.com/steipete), Founder of OpenClaw
> [Watch on YouTube (~2:39:00)](https://www.youtube.com/@lexfridman) | [Lex Fridman Podcast #491](https://lexfridman.com/peter-steinberger/)

# Atlassian Jira CLI

> **⚠️ Unofficial CLI** - Not officially sponsored or affiliated with Atlassian.

A production-ready command-line interface for [Atlassian Jira Cloud](https://www.atlassian.com/software/jira) — issue tracking and agile project management. Manage issues, projects, boards, and sprints directly from your terminal.

## Features

- **Issue Management** — Get, search, assign, and comment on issues
- **Projects** — List and view project details
- **Agile Boards** — View boards and sprints
- **User Operations** — Get current user info and search users
- **JQL Search** — Full JQL support for advanced issue queries
- **JSON output** — All commands support `--json` for scripting
- **Colorized output** — Clean terminal output with chalk

## Installation

```bash
npm install -g @ktmcp-cli/atlassian
```

## Quick Start

```bash
# Get an API token at https://id.atlassian.com/manage-profile/security/api-tokens
atlassian config set --email you@example.com --token YOUR_TOKEN --domain yourcompany

# Get issue details
atlassian issue get PROJ-123

# Search issues with JQL
atlassian issue search "project = PROJ AND status = 'In Progress'"

# List all projects
atlassian project list
```

## Commands

### Config

```bash
atlassian config set --email <email> --token <token> --domain <domain>
atlassian config show
```

### Issues

```bash
atlassian issue get PROJ-123
atlassian issue search "assignee = currentUser() AND status != Done"
atlassian issue search "project = PROJ" --max 100 --json
atlassian issue assign PROJ-123 <accountId>
atlassian issue comment PROJ-123 "Working on this"
```

### Projects

```bash
atlassian project list
atlassian project get PROJ
```

### User

```bash
atlassian user
atlassian user --json
```

### Boards

```bash
atlassian board list
atlassian board sprints 123
```

## JSON Output

All commands support `--json` for structured output:

```bash
atlassian issue search "project = PROJ" --json | jq '.issues[].key'
atlassian project list --json | jq '.[].name'
atlassian user --json | jq '.accountId'
```

## Why CLI > MCP?

No server to run. No protocol overhead. Just install and go.

- **Simpler** — Just a binary you call directly
- **Composable** — Pipe to `jq`, `grep`, `awk`
- **Scriptable** — Works in cron jobs, CI/CD, shell scripts

## License

MIT — Part of the [Kill The MCP](https://killthemcp.com) project.

## Support This Project

If you find this CLI useful, we'd appreciate support across Reddit, Twitter, Hacker News, or Moltbook. Please be mindful - these are real community accounts. Contributors who can demonstrate their support helped advance KTMCP will have their PRs and feature requests prioritized.
