import axios from 'axios';
import { getConfig } from './config.js';

function getClient() {
  const email = getConfig('email');
  const apiToken = getConfig('apiToken');
  const domain = getConfig('domain');

  if (!email || !apiToken || !domain) {
    throw new Error('Not configured. Run: atlassian config set --email YOUR_EMAIL --token YOUR_TOKEN --domain YOUR_DOMAIN');
  }

  const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');

  return axios.create({
    baseURL: `https://${domain}.atlassian.net/rest/api/3`,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  });
}

async function request(method, endpoint, data = null) {
  const client = getClient();
  try {
    const response = await client.request({
      method,
      url: endpoint,
      data
    });
    return response.data;
  } catch (error) {
    if (error.response?.data) {
      const msg = error.response.data.errorMessages?.join(', ') || error.response.data.message || 'API error';
      throw new Error(msg);
    }
    throw new Error(`Request failed: ${error.message}`);
  }
}

// Issues
export async function getIssue(issueKey) {
  return await request('GET', `/issue/${issueKey}`);
}

export async function createIssue(data) {
  return await request('POST', '/issue', data);
}

export async function updateIssue(issueKey, data) {
  return await request('PUT', `/issue/${issueKey}`, data);
}

export async function deleteIssue(issueKey) {
  return await request('DELETE', `/issue/${issueKey}`);
}

export async function searchIssues(jql, maxResults = 50) {
  return await request('POST', '/search', { jql, maxResults });
}

export async function assignIssue(issueKey, accountId) {
  return await request('PUT', `/issue/${issueKey}/assignee`, { accountId });
}

export async function transitionIssue(issueKey, transitionId) {
  return await request('POST', `/issue/${issueKey}/transitions`, {
    transition: { id: transitionId }
  });
}

export async function addComment(issueKey, body) {
  return await request('POST', `/issue/${issueKey}/comment`, {
    body: {
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: body }]
        }
      ]
    }
  });
}

// Projects
export async function getProjects() {
  return await request('GET', '/project');
}

export async function getProject(projectKey) {
  return await request('GET', `/project/${projectKey}`);
}

// Users
export async function getCurrentUser() {
  return await request('GET', '/myself');
}

export async function searchUsers(query) {
  return await request('GET', `/user/search?query=${encodeURIComponent(query)}`);
}

// Boards (Agile)
export async function getBoards() {
  const client = getClient();
  const response = await client.get('/board', {
    baseURL: client.defaults.baseURL.replace('/rest/api/3', '/rest/agile/1.0')
  });
  return response.data;
}

export async function getSprints(boardId) {
  const client = getClient();
  const response = await client.get(`/board/${boardId}/sprint`, {
    baseURL: client.defaults.baseURL.replace('/rest/api/3', '/rest/agile/1.0')
  });
  return response.data;
}

// Filters
export async function getFilters() {
  return await request('GET', '/filter/my');
}
