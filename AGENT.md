# AGENT.md — Atlassian Jira CLI for AI Agents

This document explains how to use the Atlassian Jira CLI as an AI agent.

## Overview

The `atlassian` CLI provides access to Jira Cloud REST API for issue tracking, project management, and agile workflows.

## Prerequisites

```bash
atlassian config set --email <email> --token <token> --domain <domain>
```

Get an API token at: https://id.atlassian.com/manage-profile/security/api-tokens

## All Commands

### Config

```bash
atlassian config set --email you@example.com --token YOUR_TOKEN --domain yourcompany
atlassian config show
```

### Issues

```bash
atlassian issue get PROJ-123                      # Get issue details
atlassian issue search "project = PROJ"           # Search with JQL
atlassian issue search "assignee = currentUser()" --max 100
atlassian issue assign PROJ-123 <accountId>       # Assign issue
atlassian issue comment PROJ-123 "Comment text"   # Add comment
```

### Projects

```bash
atlassian project list                            # List all projects
atlassian project get PROJ                        # Get project details
```

### User

```bash
atlassian user                                    # Get current user info
```

### Boards

```bash
atlassian board list                              # List agile boards
atlassian board sprints 123                       # Get sprints for board
```

## Tips for Agents

1. Always use `--json` when parsing results programmatically
2. Use JQL for advanced issue searches
3. The `accountId` field is needed for user operations
4. Issue keys are in format: PROJECT-123
5. All timestamps are in ISO 8601 format
