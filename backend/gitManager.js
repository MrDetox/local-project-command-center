const { exec } = require('child_process');

class GitManager {
    pullLatest(cwd) {
        return new Promise((resolve, reject) => {
            exec('git pull', { cwd }, (error, stdout, stderr) => {
                if (error) {
                    return reject(error);
                }

                const isAlreadyUpToDate = stdout.includes('Already up to date.');

                resolve({
                    updated: !isAlreadyUpToDate,
                    output: stdout,
                    errorOutput: stderr
                });
            });
        });
    }
}

module.exports = new GitManager();
