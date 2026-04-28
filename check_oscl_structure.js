require('dotenv').config();
const sql = require('mssql');

const dbConfig = {
    server: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: { encrypt: false, trustServerCertificate: true }
};

(async () => {
    try {
        const pool = await sql.connect(dbConfig);

        console.log('\n╔═════════════════════════════════════════════════════════════╗');
        console.log('║  OSCL Table Structure & Sample Data                          ║');
        console.log('╚═════════════════════════════════════════════════════════════╝\n');

        // Get column info
        const columnsResult = await pool.request().query(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = 'OSCL'
            ORDER BY ORDINAL_POSITION
        `);

        console.log('📋 OSCL Table Columns:\n');
        columnsResult.recordset.forEach(col => {
            console.log(`   • ${col.COLUMN_NAME.padEnd(20)} | ${col.DATA_TYPE.padEnd(15)} | ${col.IS_NULLABLE}`);
        });

        // Get sample record
        console.log('\n\n📊 Sample Record (First Call):\n');
        const sampleResult = await pool.request().query(`
            SELECT TOP 1 * FROM [OSCL]
            ORDER BY callID
        `);

        if (sampleResult.recordset.length > 0) {
            const record = sampleResult.recordset[0];
            console.log('Key Fields:');
            console.log(`  callID: ${record.callID}`);
            console.log(`  subject: ${record.subject}`);
            console.log(`  custmrName: ${record.custmrName}`);
            console.log(`  itemName: ${record.itemName}`);
            console.log(`  technician: ${record.technician} (Type: ${typeof record.technician})`);
            console.log(`  assignee: ${record.assignee}`);
            console.log(`  status: ${record.status}`);
            console.log(`  priority: ${record.priority}`);
            console.log(`  isEntitled: ${record.isEntitled}`);
            console.log(`  U_Remarks: ${record.U_Remarks}`);
            console.log(`  descrption: ${(record.descrption || '(NULL)').substring(0, 100)}`);
            console.log(`  resolution: ${(record.resolution || '(NULL)').substring(0, 100)}`);
            console.log(`  BPContact: ${record.BPContact}`);
            console.log(`  BPPhone1: ${record.BPPhone1}`);
            console.log(`  BPCellular: ${record.BPCellular}`);
            console.log(`  BPE_Mail: ${record.BPE_Mail}`);
            console.log(`  createDate: ${record.createDate}`);
            console.log(`  closeDate: ${record.closeDate}`);
        }

        await pool.close();
    } catch (err) {
        console.error('❌ Error:', err.message);
    }
    process.exit(0);
})();

