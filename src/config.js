import Conf from 'conf';

const config = new Conf({
  projectName: 'ktmcp-atlassian',
  schema: {
    email: {
      type: 'string',
      default: ''
    },
    apiToken: {
      type: 'string',
      default: ''
    },
    domain: {
      type: 'string',
      default: ''
    }
  }
});

export function getConfig(key) {
  return config.get(key);
}

export function setConfig(key, value) {
  config.set(key, value);
}

export function getAllConfig() {
  return config.store;
}

export function clearConfig() {
  config.clear();
}

export function isConfigured() {
  return !!config.get('email') && !!config.get('apiToken') && !!config.get('domain');
}

export default config;
