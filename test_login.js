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
    const email = 'login_test_' + Date.now() + '@test.com';
    const password = 'password123';
    console.log('Registering...');
    await req('POST', '/auth/register', { name: 'Login Test', email, password });
    console.log('Registered.');

    console.log('Logging in...');
    const res = await req('POST', '/auth/login', { email, password });
    console.log('Login successful. Token:', res.token);

    console.log('Fetching /auth/me...');
    const meRes = await req('GET', '/auth/me', null, res.token);
    console.log('/auth/me successful. User:', meRes.email);
  } catch (err) {
    console.error('Test failed:', err.message);
  }
}

runTest();
