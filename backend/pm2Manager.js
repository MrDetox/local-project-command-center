const pm2 = require('pm2');
const fs = require('fs/promises');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, 'apps-config.json');

class PM2Manager {
    connect() {
        return new Promise((resolve, reject) => {
            pm2.connect((err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }

    listApps() {
        return new Promise((resolve, reject) => {
            pm2.list(async (err, list) => {
                if (err) return reject(err);

                // Enrich with our custom config
                const configs = await this.readAllConfigs();

                const mappedList = list.map(app => {
                    const extraConfig = configs[app.name] || {};
                    return {
                        name: app.name,
                        pid: app.pid,
                        status: app.pm2_env.status,
                        cpu: app.monit ? app.monit.cpu : 0,
                        memory: app.monit ? app.monit.memory : 0,
                        restarts: app.pm2_env.restart_time,
                        uptime: app.pm2_env.pm_uptime,
                        cwd: app.pm2_env.pm_cwd,
                        port: extraConfig.port || null,
                        gitRepo: extraConfig.gitRepo || null
                    }
                });
                resolve(mappedList);
            });
        });
    }

    startApp(name) {
        return new Promise((resolve, reject) => {
            pm2.start(name, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }

    stopApp(name) {
        return new Promise((resolve, reject) => {
            pm2.stop(name, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }

    restartApp(name) {
        return new Promise((resolve, reject) => {
            pm2.restart(name, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }

    deleteApp(name) {
        return new Promise((resolve, reject) => {
            pm2.delete(name, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });
    }

    addApp(options) {
        return new Promise((resolve, reject) => {
            // Support passing args in the script string (e.g., "npm run start")
            const parts = options.script.match(/(?:[^\s"]+|"[^"]*")+/g) || [options.script];
            const command = parts[0];
            const args = parts.slice(1).map(p => p.replace(/^"|"$/g, ''));

            const pm2Options = {
                name: options.name,
                script: command,
                args: args,
                cwd: options.cwd,
            };

            if (options.interpreter) {
                pm2Options.interpreter = options.interpreter;
            }
            if (options.env) {
                pm2Options.env = options.env;
            }

            pm2.start(pm2Options, (err, apps) => {
                if (err) return reject(err);

                pm2.dump((err) => {
                    if (err) console.error("Error saving PM2 state:", err);
                    resolve(apps);
                });
            });
        });
    }

    async readAllConfigs() {
        try {
            const data = await fs.readFile(CONFIG_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (e) {
            if (e.code === 'ENOENT') return {};
            throw e;
        }
    }

    async getAppConfig(name) {
        const configs = await this.readAllConfigs();
        return configs[name];
    }

    async saveAppConfig(name, config) {
        const configs = await this.readAllConfigs();
        configs[name] = config;
        await fs.writeFile(CONFIG_FILE, JSON.stringify(configs, null, 2));
    }

    async removeAppConfig(name) {
        const configs = await this.readAllConfigs();
        delete configs[name];
        await fs.writeFile(CONFIG_FILE, JSON.stringify(configs, null, 2));
    }

}

module.exports = new PM2Manager();
