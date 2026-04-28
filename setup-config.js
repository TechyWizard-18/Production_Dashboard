#!/usr/bin/env node

/**
 * SAP Dashboard - Interactive Configuration Setup
 * Run this to configure your database connection
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function setup() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  SAP Dashboard - Database Configuration Setup                  ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    console.log('Please enter your SAP B1 SQL Server database credentials:\n');

    const dbHost = await question('📍 Database Server (IP or hostname): ');
    const dbPort = await question('🔌 Database Port (default 1433): ') || '1433';
    const dbName = await question('🗄️  Database Name: ');
    const dbUser = await question('👤 Database Username: ');
    const dbPassword = await question('🔐 Database Password: ');
    const appPort = await question('🌐 Application Port (default 3000): ') || '3000';

    // Create .env file
    const envContent = `DB_HOST=${dbHost}
DB_PORT=${dbPort}
DB_NAME=${dbName}
DB_USER=${dbUser}
DB_PASSWORD=${dbPassword}
PORT=${appPort}
`;

    const envPath = path.join(__dirname, '.env');
    fs.writeFileSync(envPath, envContent);

    console.log('\n✅ Configuration saved to .env file\n');
    console.log('Your configuration:');
    console.log('─'.repeat(60));
    console.log(`  Server: ${dbHost}:${dbPort}`);
    console.log(`  Database: ${dbName}`);
    console.log(`  User: ${dbUser}`);
    console.log(`  Port: ${appPort}`);
    console.log('─'.repeat(60));
    console.log('\n✅ Setup complete!\n');
    console.log('Next steps:');
    console.log('  1. Run: npm install');
    console.log('  2. Run: npm start');
    console.log('  3. Open: http://localhost:' + appPort + '\n');

    rl.close();
}

// Check if .env already exists
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
    rl.question('⚠️  .env file already exists. Overwrite? (y/n): ', (answer) => {
        if (answer.toLowerCase() === 'y') {
            setup().catch(console.error);
        } else {
            console.log('Cancelled.');
            rl.close();
        }
    });
} else {
    setup().catch(console.error);
}

