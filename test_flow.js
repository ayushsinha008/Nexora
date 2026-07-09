const API = 'http://localhost:5000/api';

async function req(method, endpoint, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || res.statusText);
  return data;
}

async function runTest() {
  try {
    console.log('Registering User A...');
    const resA = await req('POST', '/auth/register', {
      name: 'User A', email: 'usera_' + Date.now() + '@test.com', password: 'password123'
    });
    const tokenA = resA.token;
    console.log('User A registered. Token:', tokenA.substring(0, 10) + '...');

    console.log('Registering User B...');
    const resB = await req('POST', '/auth/register', {
      name: 'User B', email: 'userb_' + Date.now() + '@test.com', password: 'password123'
    });
    const tokenB = resB.token;
    console.log('User B registered.');

    console.log('User A creating Project Alpha...');
    const projectRes = await req('POST', '/workspaces', { name: 'Project Alpha' }, tokenA);
    const projectId = projectRes._id;
    console.log('Project Alpha created with ID:', projectId);

    console.log('User A inviting User B...');
    const inviteRes = await req('POST', `/invitations/workspaces/${projectId}`, { email: resB.email, role: 'MEMBER' }, tokenA);
    const inviteId = inviteRes._id;
    console.log('Invitation created with ID:', inviteId);

    console.log('User B checking pending invitations...');
    const pendingRes = await req('GET', '/invitations', null, tokenB);
    console.log('Pending invitations:', pendingRes.length);
    if (pendingRes.length !== 1) throw new Error('Expected 1 pending invitation');

    console.log('User B accepting invitation...');
    await req('PATCH', `/invitations/${inviteId}/accept`, null, tokenB);
    console.log('Invitation accepted.');

    console.log('User B checking workspaces...');
    const workspacesRes = await req('GET', '/workspaces', null, tokenB);
    console.log('Workspaces:', workspacesRes.map(w => w.name));
    if (!workspacesRes.find(w => w.name === 'Project Alpha')) throw new Error('Project Alpha not found in User B workspaces');

    console.log('Test passed!');
  } catch (err) {
    console.error('Test failed:', err.message);
  }
}

runTest();
