/**
 * ============================================================
 * SAP B1 Production Orders - Data Layer
 * ============================================================
 * Fetches real data from the backend API connected to
 * SAP Business One SQL Server (OWOR table).
 * ============================================================
 */

const API_BASE = window.location.origin;

/**
 * Fetch all production orders from the backend
 */
async function fetchProductionOrders() {
    try {
        const res = await fetch(`${API_BASE}/api/production-orders`);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const json = await res.json();

        if (!json.success) throw new Error(json.error || 'Unknown error');

        return json.data.map(row => ({
            DocEntry: row.DocEntry,
            DocNum: row.DocNum,
            Type: row.Type,
            Status: row.Status ? row.Status.trim() : 'P',
            ItemCode: row.ItemCode || '',
            ProdName: row.ProdName || '',
            PlannedQty: row.PlannedQty || 0,
            CmpltQty: row.CmpltQty || 0,
            RjctQty: row.RjctQty || 0,
            Warehouse: row.Warehouse || '',
            PostDate: row.PostDate || '',
            DueDate: row.DueDate || '',
            StartDate: row.StartDate || '',
            CloseDate: row.CloseDate || '',
            CreateDate: row.CreateDate || '',
            Priority: row.Priority || 0,
            Remarks: row.Remarks || '',
            Project: row.Project || '',
            OcrCode: row.OcrCode || '',
            OriginNum: row.OriginNum || null,
            Cost: row.Cost || 0
        }));
    } catch (err) {
        console.error('Failed to fetch production orders:', err);
        showConnectionError(err.message);
        return [];
    }
}

/**
 * Fetch KPI summary from the backend
 */
async function fetchKPISummary() {
    try {
        const res = await fetch(`${API_BASE}/api/production-orders/kpi`);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const json = await res.json();
        if (!json.success) throw new Error(json.error || 'Unknown error');
        return json.data;
    } catch (err) {
        console.error('Failed to fetch KPI data:', err);
        return null;
    }
}

/**
 * Fetch single order detail with BOM components
 */
async function fetchOrderDetail(docEntry) {
    try {
        const res = await fetch(`${API_BASE}/api/production-orders/${docEntry}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const json = await res.json();
        if (!json.success) throw new Error(json.error || 'Unknown error');
        return json.data;
    } catch (err) {
        console.error('Failed to fetch order detail:', err);
        return null;
    }
}

/**
 * Show connection error banner
 */
function showConnectionError(message) {
    const existing = document.getElementById('connectionError');
    if (existing) existing.remove();

    const banner = document.createElement('div');
    banner.id = 'connectionError';
    banner.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; z-index: 9999;
        background: linear-gradient(90deg, #dc2626, #b91c1c);
        color: white; padding: 12px 24px; font-size: 14px;
        display: flex; align-items: center; justify-content: center; gap: 10px;
        font-family: 'Inter', sans-serif; box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    `;
    banner.innerHTML = `
        <span style="font-size:18px">⚠️</span>
        <span><strong>Connection Error:</strong> ${message}. Check your .env config and ensure the server is running.</span>
        <button onclick="this.parentElement.remove()" style="
            background: rgba(255,255,255,0.2); border: none; color: white;
            padding: 4px 12px; border-radius: 4px; cursor: pointer; margin-left: 16px;
        ">Dismiss</button>
    `;
    document.body.prepend(banner);
}
