#!/usr/bin/env node

/**
 * SAP Dashboard - Launcher Script
 * This script sets up and starts the dashboard server
 */

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║  SAP B1 Production Orders Dashboard - Launcher           ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
    console.log('⚠️  .env file not found!');
    console.log('\nPlease create a .env file with your database credentials:');
    console.log('────────────────────────────────────────────────────────');
    console.log(`
DB_HOST=your_server_ip_or_name
DB_PORT=1433
DB_NAME=your_database_name
DB_USER=your_username
DB_PASSWORD=your_password
PORT=3000
    `);
    console.log('────────────────────────────────────────────────────────\n');
    process.exit(1);
}

console.log('✅ Configuration file found');
console.log('📦 Starting server...\n');

// Start the server
const server = spawn('node', [path.join(__dirname, 'server.js')], {
    stdio: 'inherit',
    shell: true
});

server.on('error', (err) => {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
});

server.on('exit', (code) => {
    console.log(`\nServer stopped with code ${code}`);
    process.exit(code);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\nShutting down gracefully...');
    server.kill();
    process.exit(0);
});

