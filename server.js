/**
 * ============================================================
 * SAP B1 Production Orders Dashboard - Backend Server
 * ============================================================
 * Connects to SAP Business One SQL Server database,
 * fetches OWOR (Production Orders) data, and serves the
 * dashboard frontend.
 * ============================================================
 */

require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== SQL Server Configuration =====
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
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// ===== Database Connection Pool =====
let pool = null;

async function getPool() {
    if (!pool) {
        try {
            pool = await sql.connect(dbConfig);
            console.log('✅ Connected to SAP B1 SQL Server database');
        } catch (err) {
            console.error('❌ Database connection failed:', err.message);
            throw err;
        }
    }
    return pool;
}

// ===== API Routes =====

/**
 * GET /api/production-orders
 * Fetch all production orders from OWOR table
 */
app.get('/api/production-orders', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
            SELECT 
                T0.[DocEntry],
                T0.[DocNum],
                T0.[Type],
                T0.[Status],
                T0.[ItemCode],
                T0.[ProdName],
                T0.[PlannedQty],
                T0.[CmpltQty],
                T0.[RjctQty],
                T0.[Warehouse],
                CONVERT(varchar, T0.[PostDate], 23) AS [PostDate],
                CONVERT(varchar, T0.[DueDate], 23) AS [DueDate],
                CONVERT(varchar, T0.[StartDate], 23) AS [StartDate],
                CONVERT(varchar, T0.[CloseDate], 23) AS [CloseDate],
                CONVERT(varchar, T0.[CreateDate], 23) AS [CreateDate],
                CONVERT(varchar, T0.[UpdateDate], 23) AS [UpdateDate],
                T0.[Priority],
                T0.[Comments] AS [Remarks],
                T0.[OcrCode],
                T0.[Project],
                T0.[OriginNum],
                T0.[UserSign],
                ISNULL(T1.[LastPurPrc], 0) AS [Cost],
                CASE 
                    WHEN T0.[PlannedQty] > 0 
                    THEN ROUND((T0.[CmpltQty] * 1.0 / T0.[PlannedQty]) * 100, 2)
                    ELSE 0 
                END AS [CompletionPct]
            FROM [OWOR] T0
            LEFT JOIN [OITM] T1 ON T0.[ItemCode] = T1.[ItemCode]
            ORDER BY T0.[DueDate] DESC, T0.[DocNum] DESC
        `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Error fetching production orders:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch production orders',
            message: err.message
        });
    }
});

/**
 * GET /api/production-orders/kpi
 * Fetch KPI summary data
 */
app.get('/api/production-orders/kpi', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
            WITH ProjectStatus AS (
                SELECT 
                    [Project],
                    COUNT(*) AS OrderCount,
                    SUM(CASE WHEN [Status] = 'C' AND [CmpltQty] = [PlannedQty] THEN 1 ELSE 0 END) AS FulfilledOrderCount,
                    MAX(CASE WHEN [Status] <> 'C' AND [CmpltQty] < [PlannedQty] AND [DueDate] < GETDATE() THEN 1 ELSE 0 END) AS HasOverdueOrder,
                    SUM([PlannedQty]) AS TotalPlanned,
                    SUM([CmpltQty]) AS TotalCompleted
                FROM [OWOR]
                WHERE [Project] IS NOT NULL AND [Project] <> ''
                GROUP BY [Project]
            )
            SELECT
                COUNT(*) AS [TotalProjects],
                SUM(CASE WHEN HasOverdueOrder = 1 THEN 1 ELSE 0 END) AS [OverdueProjects],
                SUM(CASE WHEN FulfilledOrderCount = OrderCount THEN 1 ELSE 0 END) AS [FulfilledProjects],
                SUM(CASE WHEN HasOverdueOrder = 0 AND FulfilledOrderCount < OrderCount THEN 1 ELSE 0 END) AS [OnTrackProjects],
                (SELECT SUM([PlannedQty]) FROM [OWOR] WHERE [Project] IS NOT NULL AND [Project] <> '') AS [TotalPlannedQty],
                (SELECT SUM([CmpltQty]) FROM [OWOR] WHERE [Project] IS NOT NULL AND [Project] <> '') AS [TotalCompletedQty],
                CASE 
                    WHEN (SELECT SUM([PlannedQty]) FROM [OWOR] WHERE [Project] IS NOT NULL AND [Project] <> '') > 0 
                    THEN ROUND(((SELECT SUM([CmpltQty]) FROM [OWOR] WHERE [Project] IS NOT NULL AND [Project] <> '') * 1.0 / (SELECT SUM([PlannedQty]) FROM [OWOR] WHERE [Project] IS NOT NULL AND [Project] <> '')) * 100, 2)
                    ELSE 0 
                END AS [OverallCompletionPct]
            FROM ProjectStatus
        `);

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Error fetching KPIs:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch KPI data',
            message: err.message
        });
    }
});

/**
 * GET /api/production-orders/:docEntry
 * Fetch single production order detail with BOM components (WOR1)
 */
app.get('/api/production-orders/:docEntry', async (req, res) => {
    try {
        const pool = await getPool();
        const docEntry = parseInt(req.params.docEntry);

        // Main order
         const orderResult = await pool.request()
             .input('docEntry', sql.Int, docEntry)
             .query(`
                 SELECT 
                     T0.[DocEntry], T0.[DocNum], T0.[Type], T0.[Status],
                     T0.[ItemCode], T0.[ProdName], T0.[PlannedQty],
                     T0.[CmpltQty], T0.[RjctQty], T0.[Warehouse],
                     CONVERT(varchar, T0.[PostDate], 23) AS [PostDate],
                     CONVERT(varchar, T0.[DueDate], 23) AS [DueDate],
                     CONVERT(varchar, T0.[StartDate], 23) AS [StartDate],
                     CONVERT(varchar, T0.[CloseDate], 23) AS [CloseDate],
                     T0.[Priority], T0.[Comments] AS [Remarks], T0.[Project],
                     T0.[OcrCode], T0.[OriginNum],
                     ISNULL(T1.[LastPurPrc], 0) AS [Cost]
                 FROM [OWOR] T0
                 LEFT JOIN [OITM] T1 ON T0.[ItemCode] = T1.[ItemCode]
                 WHERE T0.[DocEntry] = @docEntry
             `);

        // BOM Components (WOR1)
        const componentsResult = await pool.request()
            .input('docEntry', sql.Int, docEntry)
            .query(`
                SELECT 
                    T1.[ItemCode], T1.[ItemName], T1.[BaseQty],
                    T1.[PlannedQty], T1.[IssuedQty], T1.[wareHouse],
                    T1.[ItemType]
                FROM [WOR1] T1
                WHERE T1.[DocEntry] = @docEntry
                ORDER BY T1.[VisOrder]
            `);

        if (orderResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Production order not found'
            });
        }

        res.json({
            success: true,
            data: {
                order: orderResult.recordset[0],
                components: componentsResult.recordset
            }
        });
    } catch (err) {
        console.error('Error fetching order detail:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch order details',
            message: err.message
        });
    }
});

/**
 * GET /api/progress-timeline/:docEntry
 * Fetch progress timeline showing what's been done
 */
app.get('/api/progress-timeline/:docEntry', async (req, res) => {
    try {
        const pool = await getPool();
        const docEntry = parseInt(req.params.docEntry);

        // Get main order timeline
        const timelineResult = await pool.request()
            .input('docEntry', sql.Int, docEntry)
            .query(`
                SELECT 
                    T0.[DocNum],
                    T0.[ItemCode],
                    T0.[ProdName],
                    T0.[Status],
                    T0.[PlannedQty],
                    T0.[CmpltQty],
                    T0.[RjctQty],
                    T0.[Project],
                    CONVERT(varchar, T0.[PostDate], 23) AS [PostDate],
                    CONVERT(varchar, T0.[StartDate], 23) AS [StartDate],
                    CONVERT(varchar, T0.[DueDate], 23) AS [DueDate],
                    CONVERT(varchar, T0.[UpdateDate], 23) AS [UpdateDate],
                    CONVERT(varchar, T0.[CloseDate], 23) AS [CloseDate],
                    CASE 
                        WHEN T0.[PlannedQty] > 0 
                        THEN ROUND((T0.[CmpltQty] * 1.0 / T0.[PlannedQty]) * 100, 2)
                        ELSE 0 
                    END AS [CompletionPct],
                    DATEDIFF(day, GETDATE(), T0.[DueDate]) AS [DaysRemaining],
                    T0.[Priority],
                    T0.[Comments] AS [Remarks]
                FROM [OWOR] T0
                WHERE T0.[DocEntry] = @docEntry
            `);

        if (timelineResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Order not found'
            });
        }

        const order = timelineResult.recordset[0];

        // Get component-level progress
        const componentsResult = await pool.request()
            .input('docEntry', sql.Int, docEntry)
            .query(`
                SELECT 
                    T1.[LineNum],
                    T1.[ItemCode],
                    T1.[ItemName],
                    T1.[PlannedQty],
                    T1.[IssuedQty],
                    CASE 
                        WHEN T1.[PlannedQty] > 0 
                        THEN ROUND((T1.[IssuedQty] * 1.0 / T1.[PlannedQty]) * 100, 2)
                        ELSE 0 
                    END AS [IssuedPct],
                    T1.[BaseQty],
                    CONVERT(varchar, T1.[StartDate], 23) AS [StartDate],
                    CONVERT(varchar, T1.[EndDate], 23) AS [EndDate]
                FROM [WOR1] T1
                WHERE T1.[DocEntry] = @docEntry
                ORDER BY T1.[VisOrder]
            `);

        // Build timeline events
        const events = [];
        if (order.PostDate) {
            events.push({
                date: order.PostDate,
                event: 'Order Created',
                icon: '📅',
                status: 'Created'
            });
        }
        if (order.StartDate) {
            events.push({
                date: order.StartDate,
                event: 'Production Started',
                icon: '🚀',
                status: 'Started'
            });
        }
        if (order.UpdateDate && order.UpdateDate !== order.PostDate) {
            events.push({
                date: order.UpdateDate,
                event: 'Last Update',
                icon: '🔄',
                status: 'Updated'
            });
        }
        if (order.DueDate) {
            events.push({
                date: order.DueDate,
                event: 'Due Date',
                icon: '📍',
                status: order.CompletionPct >= 100 ? 'On Time' : 'Pending'
            });
        }
        if (order.CloseDate) {
            events.push({
                date: order.CloseDate,
                event: 'Order Closed',
                icon: '✅',
                status: 'Closed'
            });
        }

        res.json({
            success: true,
            data: {
                order: {
                    docNum: order.DocNum,
                    itemCode: order.ItemCode,
                    prodName: order.ProdName,
                    status: order.Status,
                    project: order.Project || '(No Project)',
                    priority: order.Priority,
                    remarks: order.Remarks || '(None)',
                    progress: {
                        planned: order.PlannedQty,
                        completed: order.CmpltQty,
                        rejected: order.RjctQty,
                        remaining: order.PlannedQty - order.CmpltQty,
                        completionPct: order.CompletionPct,
                        daysRemaining: order.DaysRemaining
                    }
                },
                timeline: events,
                components: componentsResult.recordset
            }
        });
    } catch (err) {
        console.error('Error fetching progress timeline:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch progress timeline',
            message: err.message
        });
    }
});

/**
 * GET /api/service-calls
 * Fetch all service calls from OSCL table with complete information
 */
app.get('/api/service-calls', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
             SELECT 
                 T0.[callID],
                 T0.[subject],
                 T0.[customer],
                 T0.[custmrName],
                 T0.[itemCode],
                 T0.[itemName],
                 T0.[status],
                 T0.[priority],
                 CONVERT(varchar, T0.[createDate], 23) AS [createDate],
                 CONVERT(varchar, T0.[closeDate], 23) AS [closeDate],
                 CONVERT(varchar, T0.[closeDate], 23) AS [resolDate],
                 CONVERT(varchar, T0.[StartDate], 23) AS [StartDate],
                 CONVERT(varchar, T0.[EndDate], 23) AS [EndDate],
                 T0.[Duration],
                 T0.[technician] AS [tecnicianID],
                 ISNULL(T1.[firstName] + ' ' + ISNULL(T1.[lastName], ''), CAST(T0.[technician] AS varchar)) AS [technicianName],
                 T0.[origin],
                 ISNULL(T2.[Name], T0.[origin]) AS [originName],
                 T0.[problemTyp],
                 ISNULL(T3.[Name], '') AS [problemTypName],
                 T0.[assignee],
                 T0.[descrption] AS [description],
                 T0.[resolution],
                 T0.[BPPhone1],
                 T0.[BPCellular],
                 T0.[BPContact],
                 T0.[BPType],
                 T0.[Telephone],
                 T0.[BPE_Mail],
                 T0.[callType],
                 T0.[isEntitled],
                 T0.[U_Remarks] AS [remarks],
                 T0.[Attachment],
                 CONVERT(varchar, T0.[cntrctDate], 23) AS [cntrctDate],
                  T0.[BPShipCode],
                  T0.[BPBillCode],
                  ISNULL(T4.[Street], T0.[Street]) AS [Street],
                  ISNULL(T4.[Block], '') AS [Block],
                  ISNULL(T4.[City], T0.[City]) AS [City],
                  ISNULL(T4.[ZipCode], T0.[State]) AS [ZipCode],
                  ISNULL(T4.[Country], T0.[Country]) AS [Country],
                  CASE 
                      WHEN T0.[isEntitled] = 'Y' THEN 'Under Warranty'
                      WHEN T0.[isEntitled] = 'N' THEN 'Out of Warranty'
                      ELSE 'Unknown'
                  END AS [WarrantyStatus],
                  CASE 
                      WHEN T0.[status] = -1 THEN 'Closed'
                      WHEN T0.[status] = -3 THEN 'Open'
                      ELSE 'Pending'
                  END AS [StatusName],
                  CASE
                      WHEN T0.[priority] = 'H' THEN 'High'
                      WHEN T0.[priority] = 'M' THEN 'Medium'
                      WHEN T0.[priority] = 'L' THEN 'Low'
                      ELSE T0.[priority]
                  END AS [PriorityName]
              FROM [OSCL] T0
              LEFT JOIN [OHEM] T1 ON T0.[technician] = T1.[empID]
              LEFT JOIN [OSCO] T2 ON T0.[origin] = T2.[originID]
              LEFT JOIN [OSCP] T3 ON T0.[problemTyp] = T3.[prblmTypID]
              LEFT JOIN [CRD1] T4 ON T0.[customer] = T4.[CardCode] AND T0.[BPShipCode] = T4.[Address] AND T4.[AdresType] = 'S'
             ORDER BY T0.[createDate] DESC
         `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Error fetching service calls:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch service calls',
            message: err.message
        });
    }
});

/**
 * GET /api/service-calls/kpi
 * Fetch service calls KPI summary
 */
app.get('/api/service-calls/kpi', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
            SELECT
                COUNT(*) AS [TotalCalls],
                SUM(CASE WHEN [status] = -1 THEN 1 ELSE 0 END) AS [ClosedCalls],
                SUM(CASE WHEN [status] = -3 THEN 1 ELSE 0 END) AS [OpenCalls],
                SUM(CASE WHEN [priority] = 'H' THEN 1 ELSE 0 END) AS [HighPriorityCalls],
                SUM(CASE WHEN [priority] = 'M' THEN 1 ELSE 0 END) AS [MediumPriorityCalls],
                COUNT(DISTINCT [custmrName]) AS [UniqueCustomers],
                ROUND(AVG(CAST([Duration] AS FLOAT)), 0) AS [AvgResolutionTime]
            FROM [OSCL]
        `);

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Error fetching service calls KPI:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch service calls KPI',
            message: err.message
        });
    }
});

/**
 * GET /api/diagnostics/solutions-columns
 * Diagnostic endpoint to show column names and sample data
 */
app.get('/api/diagnostics/solutions-columns', async (req, res) => {
    try {
        const pool = await getPool();

        // Get OSLT columns
        const osltColumns = await pool.request().query(`
            SELECT COLUMN_NAME, DATA_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = 'OSLT'
            ORDER BY ORDINAL_POSITION
        `);

        // Get SCL1 columns
        const scl1Columns = await pool.request().query(`
            SELECT COLUMN_NAME, DATA_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = 'SCL1'
            ORDER BY ORDINAL_POSITION
        `);

        // Get sample data from OSLT
        const osltSample = await pool.request().query(`
            SELECT TOP 3 * FROM [OSLT]
        `);

        // Get sample data from SCL1 with OSLT join
        const scl1Sample = await pool.request().query(`
            SELECT TOP 3 T0.*, T1.*
            FROM [SCL1] T0
            LEFT JOIN [OSLT] T1 ON T0.[solutionID] = T1.[SltCode]
        `);

        res.json({
            success: true,
            osltTableColumns: osltColumns.recordset,
            scl1TableColumns: scl1Columns.recordset,
            osltSampleData: osltSample.recordset,
            scl1WithOsltSample: scl1Sample.recordset
        });
    } catch (err) {
        console.error('Error in diagnostics:', err.message);
        res.status(500).json({
            success: false,
            error: 'Diagnostic check failed',
            message: err.message
        });
    }
});

/**
 * GET /api/diagnostics/scl1-data
 * Show raw SCL1 and OSLT data for debugging
 */
app.get('/api/diagnostics/scl1-data', async (req, res) => {
    try {
        const pool = await getPool();

        // Get all SCL1 records with OSLT
        const result = await pool.request().query(`
            SELECT TOP 10 
                T0.*,
                T1.*
            FROM [SCL1] T0
            LEFT JOIN [OSLT] T1 ON T0.[solutionID] = T1.[SltCode]
        `);

        // Also get the column structure
        const osltInfo = await pool.request().query(`
            SELECT COLUMN_NAME, DATA_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = 'OSLT'
            ORDER BY ORDINAL_POSITION
        `);

        res.json({
            success: true,
            message: 'Raw SCL1 and OSLT data - check the data field to see all columns',
            data: result.recordset,
            osltColumns: osltInfo.recordset
        });
    } catch (err) {
        console.error('Error:', err.message);
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});

/**
 * GET /api/service-calls/solutions/:callID
 * Fetch solutions from SCL1 and OSLT tables for a specific service call
 */
app.get('/api/service-calls/solutions/:callID', async (req, res) => {
    try {
        const pool = await getPool();
        const callID = parseInt(req.params.callID);
        
        const result = await pool.request()
            .input('callID', sql.Int, callID)
            .query(`
                SELECT 
                    T1.[SltCode] AS [SolutionID],
                    T1.[Subject],
                    T1.[Symptom],
                    T1.[Cause],
                    T1.[Descriptio]
                FROM [SCL1] T0
                INNER JOIN [OSLT] T1 ON T0.[solutionID] = T1.[SltCode]
                WHERE T0.[srvcCallID] = @callID
                ORDER BY T0.[line]
            `);

        res.json({
            success: true,
            count: result.recordset.length,
            data: result.recordset
        });
    } catch (err) {
        console.error('Error fetching service call solutions:', err.message);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch service call solutions',
            message: err.message
        });
    }
});

// ===== Serve Frontend =====
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ===== Start Server =====
app.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════╗
  ║  SAP B1 Production Orders Dashboard     ║
  ║  Server running on http://localhost:${PORT} ║
  ╚══════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    if (pool) {
        await pool.close();
        console.log('Database connection closed');
    }
    process.exit(0);
});
