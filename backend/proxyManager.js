const httpProxy = require('http-proxy');
const pm2Manager = require('./pm2Manager');

class ProxyManager {
    constructor() {
        this.proxy = httpProxy.createProxyServer({});

        this.proxy.on('error', (err, req, res) => {
            console.error('Proxy Error:', err);
            if (!res.headersSent) {
                res.writeHead(502, { 'Content-Type': 'text/plain' });
            }
            res.end('Bad Gateway: App is likely down or port is incorrect.');
        });
    }

    async routeRequest(req, res) {
        const appName = req.params.appName;
        if (!appName) {
            return res.status(400).send('App name required');
        }

        try {
            const config = await pm2Manager.getAppConfig(appName);
            if (!config || !config.port) {
                return res.status(404).send('App or Port configuration not found.');
            }

            // Route standard request
            this.proxy.web(req, res, { target: `http://localhost:${config.port}` });
        } catch (err) {
            console.error("Failed to route request", err);
            res.status(500).send('Internal Server Error');
        }
    }
}

module.exports = new ProxyManager();
