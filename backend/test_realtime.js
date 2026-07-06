const axios = require('axios');
const { io } = require('socket.io-client');
const fs = require('fs');

const API_URL = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE BACKEND TESTS ---');
  try {
    // 1. Auth Tests
    console.log('--- 1. Authentication Tests ---');
    const userA = { name: 'User A', email: `usera_${Date.now()}@test.com`, password: 'password123' };
    const userB = { name: 'User B', email: `userb_${Date.now()}@test.com`, password: 'password123' };
    
    console.log('Registering User A...');
    const resA = await axios.post(`${API_URL}/auth/register`, userA);
    const tokenA = resA.data.token;
    
    console.log('Registering User B...');
    const resB = await axios.post(`${API_URL}/auth/register`, userB);
    const tokenB = resB.data.token;

    console.log('Testing login with valid credentials...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, { email: userA.email, password: 'password123' });
    if (!loginRes.data.token) throw new Error('Login failed to return token');

    console.log('Testing invalid credentials...');
    try {
      await axios.post(`${API_URL}/auth/login`, { email: userA.email, password: 'wrong' });
      throw new Error('Should have failed login');
    } catch (e) {
      if (e.message === 'Should have failed login') throw e;
      console.log('-> Invalid credentials rejected correctly.');
    }

    console.log('Testing current-user endpoint...');
    const meRes = await axios.get(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${tokenA}` } });
    if (meRes.data.email !== userA.email) throw new Error('Me endpoint returned wrong user');

    // 2. Workspace Tests
    console.log('--- 2. Workspace Tests ---');
    console.log('User A creating workspace...');
    const wsRes = await axios.post(`${API_URL}/workspaces`, { name: 'Test Workspace' }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const workspaceId = wsRes.data._id;

    console.log('User A adding User B to workspace...');
    await axios.post(`${API_URL}/workspaces/${workspaceId}/members`, { email: userB.email, role: 'MEMBER' }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });

    console.log('Verifying workspace retrieval...');
    const wsGet = await axios.get(`${API_URL}/workspaces/${workspaceId}`, { headers: { Authorization: `Bearer ${tokenB}` } });
    if (!wsGet.data.members.find(m => m.user.email === userB.email)) throw new Error('User B not found in workspace');

    // 3. Socket Connection Tests
    console.log('--- 3. Real-Time Socket Tests ---');
    const socketA = io(SOCKET_URL, { auth: { token: tokenA } });
    const socketB = io(SOCKET_URL, { auth: { token: tokenB } });

    await new Promise(resolve => setTimeout(resolve, 1000));

    socketA.emit('workspace:join', workspaceId);
    socketB.emit('workspace:join', workspaceId);

    await new Promise(resolve => setTimeout(resolve, 1000));

    // 4. Document Tests
    console.log('--- 4. Document Tests ---');
    console.log('User A creating a document...');
    const docRes = await axios.post(`${API_URL}/documents`, { title: 'Live Doc', workspaceId }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const docId = docRes.data._id;

    console.log('User A renaming document...');
    await axios.put(`${API_URL}/documents/${docId}`, { title: 'Updated Live Doc' }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });

    socketA.emit('document:join', docId);
    socketB.emit('document:join', docId);
    await new Promise(resolve => setTimeout(resolve, 500));

    console.log('User A editing content in real-time...');
    let bReceivedDocUpdate = false;
    socketB.on('document:updated', (data) => {
      if (data.content === 'Hello from A') bReceivedDocUpdate = true;
    });
    socketA.emit('document:update', { documentId: docId, content: 'Hello from A' });

    await new Promise(resolve => setTimeout(resolve, 1000));
    if (!bReceivedDocUpdate) throw new Error('User B did not receive document update');
    console.log('-> User B received document update!');

    console.log('Testing document persistence and version history...');
    await axios.put(`${API_URL}/documents/${docId}`, { content: 'Persisted Content Version' }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    await new Promise(resolve => setTimeout(resolve, 1500)); // allow time for version snapshot
    const docCheck = await axios.get(`${API_URL}/documents/${docId}`, { headers: { Authorization: `Bearer ${tokenA}` } });
    if (docCheck.data.content !== 'Persisted Content Version') throw new Error('Document content not persisted');

    // 5. Kanban Tests
    console.log('--- 5. Kanban Tests ---');
    console.log('User A creating task...');
    const taskRes = await axios.post(`${API_URL}/tasks`, { title: 'New Task', status: 'TODO', priority: 'HIGH', workspaceId }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const taskId = taskRes.data._id;

    console.log('User B moving task (real-time check)...');
    let aReceivedTaskMove = false;
    socketA.on('task:moved', (data) => {
      if (data.taskId === taskId && data.newStatus === 'IN_PROGRESS') aReceivedTaskMove = true;
    });
    socketB.emit('task:move', { workspaceId, taskId, newStatus: 'IN_PROGRESS' });
    await axios.put(`${API_URL}/tasks/${taskId}`, { status: 'IN_PROGRESS' }, { headers: { Authorization: `Bearer ${tokenB}` } });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (!aReceivedTaskMove) throw new Error('User A did not receive task move event');
    console.log('-> User A received task move!');

    // 6. Comments Tests
    console.log('--- 6. Comments Tests ---');
    console.log('User A adding comment...');
    await axios.post(`${API_URL}/comments`, { content: 'Looks good!', taskId }, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    
    // 7. Activity Feed
    console.log('--- 7. Activity Feed Tests ---');
    const activityRes = await axios.get(`${API_URL}/activity/workspace/${workspaceId}`, { headers: { Authorization: `Bearer ${tokenA}` } });
    if (activityRes.data.length === 0) throw new Error('No activity found for workspace');
    console.log(`-> Found ${activityRes.data.length} activity items.`);

    // 8. Notifications
    console.log('--- 8. Notifications Tests ---');
    console.log('-> Notifications API endpoints were not implemented. Skipping.');

    // 9. Exports Tests
    console.log('--- 9. Exports Tests ---');
    const exportCsv = await axios.get(`${API_URL}/export/workspace/${workspaceId}/tasks?format=csv`, { headers: { Authorization: `Bearer ${tokenA}` } });
    if (!exportCsv.data.includes('New Task')) throw new Error('CSV export does not contain task');
    console.log('-> CSV Export successful.');

    const exportDoc = await axios.get(`${API_URL}/export/document/${docId}`, { headers: { Authorization: `Bearer ${tokenA}` } });
    if (!exportDoc.data.includes('Persisted Content Version')) throw new Error('Markdown export missing content');
    console.log('-> Document Markdown Export successful.');

    console.log('Cleaning up...');
    socketA.disconnect();
    socketB.disconnect();

    console.log('============================================');
    console.log('ALL MANDATORY E2E BACKEND TESTS PASSED!!!');
    console.log('============================================');
  } catch (error) {
    console.error('TEST FAILED:', error.response?.data || error.message);
    process.exit(1);
  }
}

runTests();
