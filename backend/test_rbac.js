const axios = require('axios');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const API_URL = 'http://localhost:5000/api';

let users = {
  OWNER: { email: 'owner@test.com', password: 'password', token: '', id: '' },
  ADMIN: { email: 'admin@test.com', password: 'password', token: '', id: '' },
  MEMBER: { email: 'member@test.com', password: 'password', token: '', id: '' },
  VIEWER: { email: 'viewer@test.com', password: 'password', token: '', id: '' },
  NONE: { email: 'none@test.com', password: 'password', token: '', id: '' },
  TOTAL_STRANGER: { email: 'stranger@test.com', password: 'password', token: '', id: '' }
};

let workspaceId = '';
let documentId = '';
let taskId = '';

const registerAndLogin = async (userKey) => {
  try {
    const user = users[userKey];
    await axios.post(`${API_URL}/auth/register`, { name: userKey, email: user.email, password: user.password });
  } catch (e) {
      // ignore if exists
  }
  const res = await axios.post(`${API_URL}/auth/login`, { email: users[userKey].email, password: users[userKey].password });
  users[userKey].token = res.data.token;
  users[userKey].id = res.data._id;
  console.log(`Registered and logged in ${userKey}`);
};

const makeRequest = async (userKey, method, url, data = null) => {
  try {
    const res = await axios({
      method,
      url: `${API_URL}${url}`,
      data,
      headers: { Authorization: `Bearer ${users[userKey].token}` }
    });
    return { status: res.status, data: res.data };
  } catch (e) {
    return e.response ? { status: e.response.status, data: e.response.data } : { status: 500, data: { message: e.message } };
  }
};

const runTests = async () => {
  console.log('--- STARTING RBAC TESTS ---');

  // 1. Setup Users
  for (const key of Object.keys(users)) {
    await registerAndLogin(key);
  }

  // 2. Owner creates Workspace and adds others
  console.log('\n--- Setup Workspace & Data ---');
  let res = await makeRequest('OWNER', 'POST', '/workspaces', { name: 'RBAC Test Workspace' });
  workspaceId = res.data._id;
  console.log(`Workspace created by OWNER: ${workspaceId}`);

  await makeRequest('OWNER', 'POST', `/workspaces/${workspaceId}/members`, { email: users.ADMIN.email, role: 'ADMIN' });
  await makeRequest('OWNER', 'POST', `/workspaces/${workspaceId}/members`, { email: users.MEMBER.email, role: 'MEMBER' });
  await makeRequest('OWNER', 'POST', `/workspaces/${workspaceId}/members`, { email: users.VIEWER.email, role: 'VIEWER' });
  console.log('Users added to workspace with correct roles.');

  res = await makeRequest('OWNER', 'POST', '/documents', { title: 'Test Doc', content: 'hello', workspaceId });
  documentId = res.data._id;
  
  res = await makeRequest('OWNER', 'POST', '/tasks', { title: 'Test Task', description: 'hello', priority: 'MEDIUM', status: 'TODO', workspaceId });
  taskId = res.data._id;

  console.log('\n--- Testing VIEWER ---');
  // Read should pass
  res = await makeRequest('VIEWER', 'GET', `/documents/${documentId}`);
  if (res.status !== 200) console.error('FAIL: VIEWER should be able to read document', res.status, res.data);
  else console.log('PASS: VIEWER read document');

  // Mutation should fail
  res = await makeRequest('VIEWER', 'PUT', `/documents/${documentId}`, { content: 'hacked' });
  if (res.status === 403) console.log('PASS: VIEWER blocked from editing document');
  else console.error('FAIL: VIEWER edited document!', res.status, res.data);

  res = await makeRequest('VIEWER', 'POST', '/tasks', { title: 'Bad Task', workspaceId });
  if (res.status === 403) console.log('PASS: VIEWER blocked from creating task');
  else console.error('FAIL: VIEWER created task!', res.status, res.data);

  console.log('\n--- Testing MEMBER ---');
  // Content creation should pass
  res = await makeRequest('MEMBER', 'POST', '/tasks', { title: 'Member Task', workspaceId });
  if (res.status === 201) console.log('PASS: MEMBER created task');
  else console.error('FAIL: MEMBER failed to create task', res.status, res.data);

  res = await makeRequest('MEMBER', 'PUT', `/documents/${documentId}`, { content: 'member edit' });
  if (res.status === 200) console.log('PASS: MEMBER edited document');
  else console.error('FAIL: MEMBER failed to edit document', res.status, res.data);

  // Management should fail
  res = await makeRequest('MEMBER', 'POST', `/workspaces/${workspaceId}/members`, { email: users.NONE.email, role: 'VIEWER' });
  if (res.status === 403) console.log('PASS: MEMBER blocked from adding members');
  else console.error('FAIL: MEMBER added member!', res.status, res.data);

  res = await makeRequest('MEMBER', 'DELETE', `/workspaces/${workspaceId}`);
  if (res.status === 403) console.log('PASS: MEMBER blocked from deleting workspace');
  else console.error('FAIL: MEMBER deleted workspace!', res.status, res.data);

  console.log('\n--- Testing ADMIN ---');
  res = await makeRequest('ADMIN', 'POST', `/workspaces/${workspaceId}/members`, { email: users.NONE.email, role: 'VIEWER' });
  if (res.status === 200) console.log('PASS: ADMIN added member');
  else console.error('FAIL: ADMIN failed to add member', res.status, res.data);

  res = await makeRequest('ADMIN', 'DELETE', `/workspaces/${workspaceId}`);
  if (res.status === 403) console.log('PASS: ADMIN blocked from deleting workspace');
  else console.error('FAIL: ADMIN deleted workspace!', res.status, res.data);

  console.log('\n--- Testing NON-MEMBER (Cross Workspace) ---');
  res = await makeRequest('TOTAL_STRANGER', 'GET', `/documents/${documentId}`);
  if (res.status === 403 || res.status === 404) console.log('PASS: NON-MEMBER blocked from reading document');
  else console.error('FAIL: NON-MEMBER read document!', res.status, res.data);

  res = await makeRequest('TOTAL_STRANGER', 'GET', `/workspaces/${workspaceId}`);
  if (res.status === 403 || res.status === 404) console.log('PASS: NON-MEMBER blocked from reading workspace');
  else console.error('FAIL: NON-MEMBER read workspace!', res.status, res.data);

  console.log('\n--- Testing OWNER ---');
  res = await makeRequest('OWNER', 'DELETE', `/workspaces/${workspaceId}`);
  if (res.status === 200) console.log('PASS: OWNER deleted workspace');
  else console.error('FAIL: OWNER failed to delete workspace', res.status, res.data);

  console.log('\n--- RBAC TESTS COMPLETE ---');
};

runTests();
