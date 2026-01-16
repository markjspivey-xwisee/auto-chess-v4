// Simple test to check for JS errors
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Simple static file server
function createServer(dir, port) {
    return new Promise((resolve) => {
        const mimeTypes = {
            '.html': 'text/html',
            '.js': 'text/javascript',
            '.css': 'text/css',
        };

        const server = http.createServer((req, res) => {
            let filePath = path.join(dir, req.url === '/' ? 'index.html' : req.url);
            const ext = path.extname(filePath);
            const contentType = mimeTypes[ext] || 'application/octet-stream';

            fs.readFile(filePath, (err, content) => {
                if (err) {
                    res.writeHead(404);
                    res.end('Not found: ' + filePath);
                } else {
                    res.writeHead(200, { 'Content-Type': contentType });
                    res.end(content);
                }
            });
        });

        server.listen(port, () => resolve(server));
    });
}

async function main() {
    const PORT = 8765;
    const projectDir = path.resolve(__dirname, '..', 'src');

    console.log(`Starting server for ${projectDir}...`);
    const server = await createServer(projectDir, PORT);
    console.log(`Server running at http://localhost:${PORT}\n`);

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();

    const errors = [];
    const logs = [];

    page.on('console', msg => {
        logs.push(`[${msg.type()}] ${msg.text()}`);
    });

    page.on('pageerror', error => {
        errors.push(error.message);
    });

    try {
        await page.goto(`http://localhost:${PORT}`, { waitUntil: 'networkidle' });

        // Wait a bit for scripts to run
        await page.waitForTimeout(2000);

        // Check what globals are available
        const globals = await page.evaluate(() => ({
            gameState: typeof window.gameState,
            shop: typeof window.shop,
            combat: typeof window.combat,
            gameLoop: typeof window.gameLoop,
            renderer: typeof window.renderer,
            placement: typeof window.placement,
            enemyAI: typeof window.enemyAI,
            createUnit: typeof window.createUnit
        }));

        console.log('=== GLOBALS ===');
        Object.entries(globals).forEach(([k, v]) => {
            console.log(`  ${k}: ${v}`);
        });

        console.log('\n=== CONSOLE LOGS ===');
        logs.forEach(l => console.log(`  ${l}`));

        console.log('\n=== ERRORS ===');
        if (errors.length === 0) {
            console.log('  No errors!');
        } else {
            errors.forEach(e => console.log(`  ERROR: ${e}`));
        }

    } finally {
        await browser.close();
        server.close();
    }
}

main().catch(console.error);
