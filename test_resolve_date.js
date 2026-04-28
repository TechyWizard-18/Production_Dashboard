/**
 * Test script to check resolDate data in OSCL table
 * Run with: node test_resolve_date.js
 */

require('dotenv').config();
const sql = require('mssql');

const dbConfig = {
    server: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        requestTimeout: 30000
    }
};

async function testResolveDate() {
    let pool;
    try {
        pool = await sql.connect(dbConfig);
        console.log('✅ Connected to database\n');

        // Test 1: Check resolDate statistics
        console.log('📊 TEST 1: resolDate Statistics');
        console.log('─'.repeat(60));
        const statsResult = await pool.request().query(`
            SELECT
                COUNT(*) AS [TotalRecords],
                COUNT(CASE WHEN [resolDate] IS NOT NULL THEN 1 END) AS [NonNullResolDate],
                COUNT(CASE WHEN [resolDate] IS NULL THEN 1 END) AS [NullResolDate],
                MIN([resolDate]) AS [EarliestResolDate],
                MAX([resolDate]) AS [LatestResolDate],
                CAST(ROUND(COUNT(CASE WHEN [resolDate] IS NOT NULL THEN 1 END) * 100.0 / COUNT(*), 2) AS DECIMAL(5,2)) AS [PercentPopulated]
            FROM [OSCL]
        `);
        
        const stats = statsResult.recordset[0];
        console.log(`Total Records: ${stats.TotalRecords}`);
        console.log(`Records with resolDate: ${stats.NonNullResolDate}`);
        console.log(`Records without resolDate (NULL): ${stats.NullResolDate}`);
        console.log(`Data Population: ${stats.PercentPopulated}%`);
        console.log(`Earliest resolDate: ${stats.EarliestResolDate || 'NULL'}`);
        console.log(`Latest resolDate: ${stats.LatestResolDate || 'NULL'}`);

        // Test 2: Sample records with resolDate
        console.log('\n📋 TEST 2: Sample Records with resolDate\n');
        console.log('─'.repeat(60));
        const sampleResult = await pool.request().query(`
            SELECT TOP 10
                [callID],
                [subject],
                [custmrName],
                CONVERT(varchar, [createDate], 23) AS [createDate],
                CONVERT(varchar, [StartDate], 23) AS [StartDate],
                CONVERT(varchar, [resolDate], 23) AS [resolDate],
                CONVERT(varchar, [closeDate], 23) AS [closeDate],
                CASE 
                    WHEN [status] = -1 THEN 'Closed'
                    WHEN [status] = -3 THEN 'Open'
                    ELSE 'Pending'
                END AS [Status]
            FROM [OSCL]
            WHERE [resolDate] IS NOT NULL
            ORDER BY [createDate] DESC
        `);

        if (sampleResult.recordset.length > 0) {
            console.log(`Found ${sampleResult.recordset.length} records with resolDate:\n`);
            sampleResult.recordset.forEach((row, idx) => {
                console.log(`${idx + 1}. Call #${row.callID} - ${row.custmrName}`);
                console.log(`   Created: ${row.createDate}`);
                console.log(`   Started: ${row.StartDate}`);
                console.log(`   Resolved: ${row.resolDate}`);
                console.log(`   Closed: ${row.closeDate}`);
                console.log(`   Status: ${row.Status}\n`);
            });
        } else {
            console.log('⚠️ No records found with resolDate data');
        }

        // Test 3: Check by status
        console.log('\n📊 TEST 3: resolDate Distribution by Status\n');
        console.log('─'.repeat(60));
        const statusResult = await pool.request().query(`
            SELECT
                CASE 
                    WHEN [status] = -1 THEN 'Closed'
                    WHEN [status] = -3 THEN 'Open'
                    ELSE 'Pending'
                END AS [Status],
                COUNT(*) AS [Total],
                COUNT(CASE WHEN [resolDate] IS NOT NULL THEN 1 END) AS [WithResolDate],
                COUNT(CASE WHEN [resolDate] IS NULL THEN 1 END) AS [WithoutResolDate]
            FROM [OSCL]
            GROUP BY [status]
            ORDER BY [status]
        `);

        statusResult.recordset.forEach(row => {
            console.log(`Status: ${row.Status}`);
            console.log(`  Total: ${row.Total}`);
            console.log(`  With resolDate: ${row.WithResolDate}`);
            console.log(`  Without resolDate: ${row.WithoutResolDate}\n`);
        });

        // Test 4: Check for potential issues
        console.log('\n⚠️ TEST 4: Data Quality Check\n');
        console.log('─'.repeat(60));
        const qualityResult = await pool.request().query(`
            SELECT
                COUNT(CASE WHEN [resolDate] < [createDate] THEN 1 END) AS [ResolDate_Before_CreateDate],
                COUNT(CASE WHEN [resolDate] < [StartDate] THEN 1 END) AS [ResolDate_Before_StartDate],
                COUNT(CASE WHEN [resolDate] > GETDATE() THEN 1 END) AS [ResolDate_InFuture]
            FROM [OSCL]
            WHERE [resolDate] IS NOT NULL
        `);

        const quality = qualityResult.recordset[0];
        console.log(`Resolved date before created date: ${quality.ResolDate_Before_CreateDate}`);
        console.log(`Resolved date before start date: ${quality.ResolDate_Before_StartDate}`);
        console.log(`Resolved date in future: ${quality.ResolDate_InFuture}`);

        console.log('\n✅ TEST COMPLETE\n');
        
    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        if (pool) {
            await pool.close();
            console.log('Database connection closed');
        }
    }
}

testResolveDate();

