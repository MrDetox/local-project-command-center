require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const pm2Manager = require('./pm2Manager');
const gitManager = require('./gitManager');
const proxyManager = require('./proxyManager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

const path = require('path');

app.use(cors());
app.use(express.json());

// Serve Static Frontend
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// API Routes for PM2
app.get('/api/apps', async (req, res) => {
    try {
        const apps = await pm2Manager.listApps();
        res.json(apps);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/apps/:name/start', async (req, res) => {
    try {
        await pm2Manager.startApp(req.params.name);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/apps/:name/stop', async (req, res) => {
    try {
        await pm2Manager.stopApp(req.params.name);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/apps/:name/restart', async (req, res) => {
    try {
        await pm2Manager.restartApp(req.params.name);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/apps/add', async (req, res) => {
    const { name, script, cwd, interpreter, port, gitRepo } = req.body;
    try {
        // If a port is specified, we add it to the env.
        const env = port ? { PORT: port } : {};
        await pm2Manager.addApp({ name, script, cwd, interpreter, env });

        // Save to our custom config to keep track of git repos
        await pm2Manager.saveAppConfig(name, { gitRepo, port, cwd, script, interpreter });

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/apps/:name', async (req, res) => {
    try {
        await pm2Manager.deleteApp(req.params.name);
        await pm2Manager.removeAppConfig(req.params.name);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Git auto-update webhook or poll trigger
app.post('/api/apps/:name/pull', async (req, res) => {
    try {
        const config = await pm2Manager.getAppConfig(req.params.name);
        if (!config || !config.cwd) throw new Error('App config not found');

        const result = await gitManager.pullLatest(config.cwd);
        if (result.updated) {
            await pm2Manager.restartApp(req.params.name);
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Proxy routes - catch all
app.use('/proxy/:appName', (req, res) => {
    proxyManager.routeRequest(req, res);
});

// Socket.io for live logs
io.on('connection', (socket) => {
    console.log('Client connected for logs');
    // Log streaming logic will go here
});

// Catch-all to serve the frontend for any other routes (React Router)
app.use((req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

const PORT = process.env.MANAGER_PORT || 4000;

// Initialize PM2 connection
pm2Manager.connect().then(() => {
    server.listen(PORT, () => {
        console.log(`Manager Service running on port ${PORT}`);
    });
}).catch(err => {
    console.error("Failed to connect to PM2", err);
});
