const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

const API_URL = 'http://localhost:5000/api';

const run = async () => {
    try {
        const u1 = { email: 'n1@test.com', password: 'password', name: 'User 1' };
        const u2 = { email: 'n2@test.com', password: 'password', name: 'User 2' };

        // register 1 and 2
        await axios.post(`${API_URL}/auth/register`, u1).catch(() => {});
        await axios.post(`${API_URL}/auth/register`, u2).catch(() => {});

        const login1 = await axios.post(`${API_URL}/auth/login`, { email: u1.email, password: u1.password });
        const login2 = await axios.post(`${API_URL}/auth/login`, { email: u2.email, password: u2.password });

        const t1 = login1.data.token;
        const id1 = login1.data._id;
        const t2 = login2.data.token;
        const id2 = login2.data._id;

        const auth1 = { headers: { Authorization: `Bearer ${t1}` } };
        const auth2 = { headers: { Authorization: `Bearer ${t2}` } };

        // User 1 creates workspace
        const ws = await axios.post(`${API_URL}/workspaces`, { name: 'Notif WS' }, auth1);
        const wsId = ws.data._id;

        // User 1 invites User 2
        await axios.post(`${API_URL}/workspaces/${wsId}/members`, { email: u2.email, role: 'MEMBER' }, auth1);

        // User 1 creates task for User 2
        const task = await axios.post(`${API_URL}/tasks`, {
            title: 'Notif Task',
            description: 'desc',
            status: 'TODO',
            priority: 'HIGH',
            workspaceId: wsId,
            assignee: id2
        }, auth1);

        const taskId = task.data._id;

        // Wait a second for async events
        await new Promise(r => setTimeout(r, 1000));

        // Fetch user 2 notifications
        const notifs = await axios.get(`${API_URL}/notifications`, auth2);
        
        console.log(`User 2 has ${notifs.data.length} notifications:`);
        notifs.data.forEach(n => {
            console.log(`- [${n.type}] ${n.title}: ${n.message}`);
        });

        if (notifs.data.length >= 2) {
            console.log('PASS: Notifications generated successfully!');
        } else {
            console.error('FAIL: Missing notifications!');
        }

    } catch (e) {
        console.error('Test failed:', e.response?.data || e.message);
    }
};

run();
