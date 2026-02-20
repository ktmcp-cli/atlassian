import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { getConfig, setConfig, isConfigured } from './config.js';
import {
  getIssue,
  createIssue,
  updateIssue,
  deleteIssue,
  searchIssues,
  assignIssue,
  transitionIssue,
  addComment,
  getProjects,
  getProject,
  getCurrentUser,
  searchUsers,
  getBoards,
  getSprints,
  getFilters
} from './api.js';

const program = new Command();

// ============================================================
// Helpers
// ============================================================

function printSuccess(message) {
  console.log(chalk.green('✓') + ' ' + message);
}

function printError(message) {
  console.error(chalk.red('✗') + ' ' + message);
}

function printTable(data, columns) {
  if (!data || data.length === 0) {
    console.log(chalk.yellow('No results found.'));
    return;
  }

  const widths = {};
  columns.forEach(col => {
    widths[col.key] = col.label.length;
    data.forEach(row => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      if (val.length > widths[col.key]) widths[col.key] = val.length;
    });
    widths[col.key] = Math.min(widths[col.key], 50);
  });

  const header = columns.map(col => col.label.padEnd(widths[col.key])).join('  ');
  console.log(chalk.bold(chalk.cyan(header)));
  console.log(chalk.dim('─'.repeat(header.length)));

  data.forEach(row => {
    const line = columns.map(col => {
      const val = String(col.format ? col.format(row[col.key], row) : (row[col.key] ?? ''));
      return val.substring(0, widths[col.key]).padEnd(widths[col.key]);
    }).join('  ');
    console.log(line);
  });

  console.log(chalk.dim(`\n${data.length} result(s)`));
}

function printJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

async function withSpinner(message, fn) {
  const spinner = ora(message).start();
  try {
    const result = await fn();
    spinner.stop();
    return result;
  } catch (error) {
    spinner.stop();
    throw error;
  }
}

function requireAuth() {
  if (!isConfigured()) {
    printError('Not configured.');
    console.log('\nRun the following to configure:');
    console.log(chalk.cyan('  atlassian config set --email YOUR_EMAIL --token YOUR_TOKEN --domain YOUR_DOMAIN'));
    console.log('\nGet an API token at: https://id.atlassian.com/manage-profile/security/api-tokens');
    process.exit(1);
  }
}

// ============================================================
// Program metadata
// ============================================================

program
  .name('atlassian')
  .description(chalk.bold('Atlassian Jira CLI') + ' - Issue tracking and project management from your terminal')
  .version('1.0.0');

// ============================================================
// CONFIG
// ============================================================

const configCmd = program.command('config').description('Manage CLI configuration');

configCmd
  .command('set')
  .description('Set configuration values')
  .option('--email <email>', 'Atlassian account email')
  .option('--token <token>', 'Atlassian API token')
  .option('--domain <domain>', 'Jira domain (e.g., yourcompany)')
  .action((options) => {
    if (options.email) {
      setConfig('email', options.email);
      printSuccess('Email set');
    }
    if (options.token) {
      setConfig('apiToken', options.token);
      printSuccess('API token set');
    }
    if (options.domain) {
      setConfig('domain', options.domain);
      printSuccess('Domain set');
    }
    if (!options.email && !options.token && !options.domain) {
      printError('No options provided. Use --email, --token, or --domain');
    }
  });

configCmd
  .command('show')
  .description('Show current configuration')
  .action(() => {
    const email = getConfig('email');
    const token = getConfig('apiToken');
    const domain = getConfig('domain');
    console.log(chalk.bold('\nAtlassian Jira CLI Configuration\n'));
    console.log('Email:  ', email || chalk.red('not set'));
    console.log('Token:  ', token ? chalk.green(token.substring(0, 4) + '...' + token.slice(-4)) : chalk.red('not set'));
    console.log('Domain: ', domain ? chalk.green(domain + '.atlassian.net') : chalk.red('not set'));
    console.log('');
  });

// ============================================================
// ISSUES
// ============================================================

const issueCmd = program.command('issue').description('Manage Jira issues');

issueCmd
  .command('get <key>')
  .description('Get an issue by key')
  .option('--json', 'Output as JSON')
  .action(async (key, options) => {
    requireAuth();
    try {
      const data = await withSpinner(`Fetching issue ${key}...`, () => getIssue(key));

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold(`\n${data.key}: ${data.fields.summary}\n`));
      console.log('Status:     ', chalk.cyan(data.fields.status.name));
      console.log('Type:       ', data.fields.issuetype.name);
      console.log('Priority:   ', data.fields.priority?.name || 'None');
      console.log('Assignee:   ', data.fields.assignee?.displayName || 'Unassigned');
      console.log('Reporter:   ', data.fields.reporter?.displayName || 'Unknown');
      console.log('Created:    ', data.fields.created);
      console.log('Updated:    ', data.fields.updated);
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

issueCmd
  .command('search <jql>')
  .description('Search issues with JQL')
  .option('--max <num>', 'Maximum results', '50')
  .option('--json', 'Output as JSON')
  .action(async (jql, options) => {
    requireAuth();
    try {
      const data = await withSpinner('Searching issues...', () =>
        searchIssues(jql, parseInt(options.max))
      );

      if (options.json) {
        printJson(data);
        return;
      }

      const issues = data.issues || [];
      printTable(issues, [
        { key: 'key', label: 'Key' },
        { key: 'fields', label: 'Summary', format: (f) => f.summary },
        { key: 'fields', label: 'Status', format: (f) => f.status.name },
        { key: 'fields', label: 'Assignee', format: (f) => f.assignee?.displayName || 'Unassigned' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

issueCmd
  .command('assign <key> <accountId>')
  .description('Assign an issue to a user')
  .action(async (key, accountId) => {
    requireAuth();
    try {
      await withSpinner(`Assigning ${key}...`, () => assignIssue(key, accountId));
      printSuccess(`Issue ${key} assigned`);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

issueCmd
  .command('comment <key> <text>')
  .description('Add a comment to an issue')
  .action(async (key, text) => {
    requireAuth();
    try {
      await withSpinner(`Adding comment to ${key}...`, () => addComment(key, text));
      printSuccess('Comment added');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// PROJECTS
// ============================================================

const projectCmd = program.command('project').description('Manage projects');

projectCmd
  .command('list')
  .description('List all projects')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    try {
      const data = await withSpinner('Fetching projects...', () => getProjects());

      if (options.json) {
        printJson(data);
        return;
      }

      printTable(data, [
        { key: 'key', label: 'Key' },
        { key: 'name', label: 'Name' },
        { key: 'projectTypeKey', label: 'Type' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

projectCmd
  .command('get <key>')
  .description('Get project details')
  .option('--json', 'Output as JSON')
  .action(async (key, options) => {
    requireAuth();
    try {
      const data = await withSpinner(`Fetching project ${key}...`, () => getProject(key));

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold(`\n${data.key}: ${data.name}\n`));
      console.log('Type:       ', data.projectTypeKey);
      console.log('Lead:       ', data.lead?.displayName || 'None');
      console.log('Description:', data.description || 'None');
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// USER
// ============================================================

program
  .command('user')
  .description('Get current user info')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    try {
      const data = await withSpinner('Fetching user info...', () => getCurrentUser());

      if (options.json) {
        printJson(data);
        return;
      }

      console.log(chalk.bold('\nCurrent User\n'));
      console.log('Name:       ', data.displayName);
      console.log('Email:      ', data.emailAddress);
      console.log('Account ID: ', data.accountId);
      console.log('Timezone:   ', data.timeZone);
      console.log('');
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// BOARDS
// ============================================================

const boardCmd = program.command('board').description('Manage Agile boards');

boardCmd
  .command('list')
  .description('List all boards')
  .option('--json', 'Output as JSON')
  .action(async (options) => {
    requireAuth();
    try {
      const data = await withSpinner('Fetching boards...', () => getBoards());

      if (options.json) {
        printJson(data);
        return;
      }

      const boards = data.values || [];
      printTable(boards, [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'type', label: 'Type' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

boardCmd
  .command('sprints <boardId>')
  .description('Get sprints for a board')
  .option('--json', 'Output as JSON')
  .action(async (boardId, options) => {
    requireAuth();
    try {
      const data = await withSpinner(`Fetching sprints for board ${boardId}...`, () => getSprints(boardId));

      if (options.json) {
        printJson(data);
        return;
      }

      const sprints = data.values || [];
      printTable(sprints, [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'state', label: 'State' }
      ]);
    } catch (error) {
      printError(error.message);
      process.exit(1);
    }
  });

// ============================================================
// Parse
// ============================================================

program.parse(process.argv);

if (process.argv.length <= 2) {
  program.help();
}
