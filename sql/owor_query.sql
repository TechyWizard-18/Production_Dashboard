-- ============================================================
-- SAP Business One - OWOR (Production Orders) Dashboard Query
-- ============================================================
-- This query fetches all relevant fields from the OWOR table
-- for the Production Orders Dashboard.
-- ============================================================

SELECT 
    T0."DocEntry",
    T0."DocNum",
    T0."Type",                    -- Production Order Type: S=Standard, D=Disassembly, P=Special
    T0."Status",                  -- P=Planned, L=Released, C=Closed
    T0."ItemCode",                -- Item Code of the produced item
    T0."ProdName",                -- Product/Item Description
    T0."PlannedQty",              -- Planned quantity to produce
    T0."CmpltQty",                -- Completed/Received quantity
    T0."RjctQty",                 -- Rejected quantity
    T0."Warehouse",               -- Warehouse code
    T0."PostDate",                -- Posting Date
    T0."DueDate",                 -- Due Date for the production order
    T0."StartDate",               -- Start Date
    T0."CreateDate",              -- Creation Date
    T0."UpdateDate",              -- Last Update Date
    T0."Priority",                -- Priority of the order (1=Low, 100=Urgent)
    T0."Remarks",                 -- Remarks/Comments
    T0."OcrCode",                 -- Distribution Rule (Cost Center)
    T0."Project",                 -- Project Code
    T0."UserSign",                -- User who created the order
    T0."OriginNum",               -- Origin document number
    T0."OriginType",              -- Origin document type
    
    -- Calculated Fields
    CASE 
        WHEN T0."PlannedQty" > 0 
        THEN ROUND((T0."CmpltQty" / T0."PlannedQty") * 100, 2)
        ELSE 0 
    END AS "CompletionPct",
    
    CASE 
        WHEN T0."Status" = 'C' THEN 'Closed'
        WHEN T0."Status" IN ('L', 'R') THEN 'Released'
        WHEN T0."Status" = 'P' THEN 'Planned'
        ELSE 'Unknown'
    END AS "StatusLabel",
    
    CASE 
        WHEN T0."Status" <> 'C' AND T0."DueDate" < CURRENT_DATE THEN 'Overdue'
        WHEN T0."Status" <> 'C' AND T0."DueDate" BETWEEN CURRENT_DATE AND ADD_DAYS(CURRENT_DATE, 3) THEN 'Due Soon'
        WHEN T0."Status" = 'C' THEN 'Closed'
        ELSE 'On Track'
    END AS "UrgencyFlag"

FROM 
    "OWOR" T0

-- Optional: Add WHERE clause for date range filtering
-- WHERE T0."PostDate" BETWEEN '2024-01-01' AND '2024-12-31'

ORDER BY 
    T0."DueDate" DESC,
    T0."DocNum" DESC;


-- ============================================================
-- KPI Summary Query
-- ============================================================

SELECT
    COUNT(*) AS "TotalOrders",
    SUM(CASE WHEN "Status" IN ('L', 'R') THEN 1 ELSE 0 END) AS "ReleasedOrders",
    SUM(CASE WHEN "Status" = 'C' THEN 1 ELSE 0 END) AS "ClosedOrders",
    SUM(CASE WHEN "Status" = 'P' THEN 1 ELSE 0 END) AS "PlannedOrders",
    SUM(CASE WHEN "Status" <> 'C' AND "DueDate" < CURRENT_DATE THEN 1 ELSE 0 END) AS "OverdueOrders",
    SUM("PlannedQty") AS "TotalPlannedQty",
    SUM("CmpltQty") AS "TotalCompletedQty",
    CASE 
        WHEN SUM("PlannedQty") > 0 
        THEN ROUND((SUM("CmpltQty") / SUM("PlannedQty")) * 100, 2)
        ELSE 0 
    END AS "OverallCompletionPct"
FROM "OWOR";
