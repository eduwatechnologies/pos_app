const fs = require('fs');
const path = require('path');

const source = path.resolve(__dirname, 'node_modules', 'lightningcss-wasm');
const dest = path.resolve(__dirname, 'node_modules', 'lightningcss', 'pkg');

console.log('Setting up LightningCSS WASM...');

if (fs.existsSync(source)) {
    try {
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        
        const files = fs.readdirSync(source);
        files.forEach(file => {
            const srcFile = path.join(source, file);
            const destFile = path.join(dest, file);
            if (fs.statSync(srcFile).isFile()) {
                fs.copyFileSync(srcFile, destFile);
            }
        });
        console.log('LightningCSS WASM setup complete.');
    } catch (error) {
        console.error('Error setting up LightningCSS WASM:', error);
    }
} else {
    console.warn('LightningCSS WASM package not found. Skipping setup.');
}

// Patch lightningcss/node/index.js to force use of wasm-node.cjs
const lightningIndex = path.resolve(__dirname, 'node_modules', 'lightningcss', 'node', 'index.js');
if (fs.existsSync(lightningIndex)) {
    try {
        let content = fs.readFileSync(lightningIndex, 'utf8');
        const oldCode = 'module.exports = require(`../pkg`);';
        const newCode = 'module.exports = require(`../pkg/wasm-node.cjs`);';
        
        if (content.includes(oldCode)) {
            content = content.replace(oldCode, newCode);
            fs.writeFileSync(lightningIndex, content);
            console.log('Patched lightningcss/node/index.js');
        } else if (content.includes('wasm-node.cjs')) {
            console.log('lightningcss/node/index.js already patched');
        } else {
            console.warn('Could not find code to patch in lightningcss/node/index.js');
        }
    } catch (error) {
        console.error('Error patching lightningcss/node/index.js:', error);
    }
}
