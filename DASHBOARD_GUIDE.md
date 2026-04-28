# 🎨 DASHBOARD BEHAVIOR GUIDE

## What You'll See When You Load the Dashboard

### 📊 The Table

You'll see a table with these columns (left to right):

```
┌──────┬─────────────────────┬────────────────┬────────┬─────────┬───────────┬──────────┬──────────┬───────────────────────┬─────────┐
│Doc # │ Product Name        │ Project        │ Status │Planned  │Completed │Progress  │Due Date  │ Cmpl. Date (SORTABLE) │Urgency  │
├──────┼─────────────────────┼────────────────┼────────┼─────────┼───────────┼──────────┼──────────┼───────────────────────┼─────────┤
│ 301  │ ANTISTATIC ASSEMBLY │USAR-530-DC...  │Released│    1    │    1      │  100%    │2026-04-15│  2026-03-27           │ ✅      │
│ 302  │ CANTILEVERED ROLLER │For Internal... │Released│    9    │    9      │  100%    │2026-04-16│  2026-03-27           │ ✅      │
│ 303  │ UNIVERSAL SLITTER   │(empty)         │Released│    1    │    0      │   0%     │2026-04-17│  (empty - not closed) │ 🟢      │
│ 304  │ SUPPORT ASSEMBLY    │USAR-430-IJ...  │Released│    5    │    3      │   60%    │2026-04-18│  2026-03-28           │ 🟡      │
│ 305  │ ROLLER ASSEMBLY     │(empty)         │ Closed │    2    │    2      │  100%    │2026-04-19│  2026-02-15           │ ✅      │
└──────┴─────────────────────┴────────────────┴────────┴─────────┴───────────┴──────────┴──────────┴───────────────────────┴─────────┘
```

### Key Features:

✅ **Project Column**: Shows project name where available (39% of records)
✅ **Cmpl. Date (Completion Date)**: Click header to sort ✨ NEW
⚠️  **Empty Cells**: Normal - database doesn't have data for all records
🟢 **Urgency Badges**: Shows status (✅ Fulfilled, 🟡 Due Soon, 🔴 Overdue, etc.)

---

## 🎯 Filters Section

### Status Filter Dropdown

When you click the Status filter, you'll see:

```
┌─────────────────────┐
│ All Statuses        │  ← 4,104 records
│ Planned             │  ← 0 records ⚠️ (No data)
│ Released            │  ← 3,738 records (R=292 + L=3,446)
│ Closed              │  ← 366 records
└─────────────────────┘
```

### Project Search

Type in the "Item Code / Product" field to search:
- By item code: "USAR-430"
- By product name: "ASSEMBLY"
- By project: "IJ-03" (searches all three)

### Date Filters

Filter by date range using "Date From" and "Date To"
Choose which date type:
- Due Date
- Posting Date

---

## 📈 KPI Cards (At Top)

You'll see 4 cards with numbers:

```
┌─────────────────┐  ┌──────────────────┐  ┌────────────────┐  ┌─────────────────┐
│      4,104      │  │      3,738       │  │       366      │  │   (calculated)  │
│ Total Orders    │  │Released Orders   │  │ Closed Orders  │  │Overdue Orders   │
└─────────────────┘  └──────────────────┘  └────────────────┘  └─────────────────┘
```

**Why these numbers?**
- **Total**: All orders in database
- **Released**: R (292) + L (3,446) = 3,738 orders
- **Closed**: C status only = 366 orders
- **Overdue**: Orders past due date that aren't completed
- **Planned**: Would show 0 (no P status in database)

---

## 📋 Data Distribution

### What Records Look Like

#### Record WITH Project:
```
DocNum: 761
Status: R (Released)
Project: USAR-330-IJ-IN-147  ← PROJECT SHOWS HERE
CloseDate: (null - not closed yet)
Completion: 0%
```

#### Record WITHOUT Project:
```
DocNum: 301200
Status: L (Released)
Project: (empty cell)  ← PROJECT MISSING
CloseDate: 2023-05-06
Completion: 100%
```

#### Record NOT YET CLOSED (Status R):
```
DocNum: 761
Status: R (Released but not closed)
CloseDate: (empty - null)  ← DATE MISSING BECAUSE NOT CLOSED
Completion: 0%
```

#### Record CLOSED (Status C):
```
DocNum: 92
Status: C (Closed)
CloseDate: 2026-03-27  ← DATE SHOWS BECAUSE CLOSED
Completion: 0% or higher
```

---

## 🔢 Record Status Breakdown

### Out of 4,104 total records:

**By Status:**
```
├─ Status 'R' (Released):    292 records (7%)
├─ Status 'L' (Released):  3,446 records (84%)
├─ Status 'C' (Closed):      366 records (9%)
└─ Status 'P' (Planned):       0 records (0%) ⚠️
```

**By CloseDate:**
```
├─ With CloseDate: 3,446 records (84%) - Mostly Status L
└─ NULL CloseDate:   658 records (16%) - Mostly Status R (not closed yet)
```

**By Project:**
```
├─ With Project: 1,617 records (39%)
└─ Without Project: 2,487 records (61%)
```

---

## 🎭 Column Descriptions

### Doc #
The production order document number
- Example: 301, 302, 303

### Product Name
The item being produced
- Example: "UNIVERSAL SLITTER REWINDER WITH DIECUT"
- Shows ItemCode below the name

### Project
The project this order belongs to
- Shows only if assigned in SAP B1
- Empty for ~61% of orders
- Examples: "USAR-430-IJ-IN", "SERVICE PARTS"

### Status
Current order status
- **P (Planned)**: Not started - 0 orders ⚠️
- **R (Released)**: Started but not completed - 292 orders
- **L (Released)**: Completed or in process - 3,446 orders
- **C (Closed)**: Finished - 366 orders

### Planned
Quantity planned to produce
- Example: 1, 5, 10, etc.

### Completed
Quantity actually completed
- Example: 0, 1, 5, 10

### Progress
Visual bar showing completion %
- 0% = Red bar
- 30-70% = Yellow bar
- 70%+ = Green bar
- 100% = Full green bar

### Due Date
When the order should be completed by
- Formatted as: "15 Apr 2026"

### Cmpl. Date ✨ NEW
When the order was actually completed (CloseDate)
- Shows date if order is closed
- Empty if still in progress
- **NOW SORTABLE** - Click header to sort!

### Urgency
Shows order urgency
- ✅ Fulfilled: Completed
- 🟢 On Track: Not overdue, not due soon
- 🟡 Due Soon: Due within 3 days
- 🔴 Overdue: Past due date but not completed
- — Closed: Order is closed

---

## 💡 Common Scenarios

### Scenario 1: Order Just Released
```
Status: R
CloseDate: (empty)
Completion: 0%
Reason: Started but not finished yet
```

### Scenario 2: Order In Progress
```
Status: L
CloseDate: (empty)
Completion: 45%
Reason: Being worked on, not yet complete
```

### Scenario 3: Order Completed
```
Status: L
CloseDate: 2026-03-27
Completion: 100%
Reason: Finished and closed
```

### Scenario 4: Order Closed/Shipped
```
Status: C
CloseDate: 2026-02-15
Completion: 100%
Reason: Officially closed in SAP
```

---

## 🔍 How to Use Each Feature

### Sort by Completion Date
1. Scroll right to "Cmpl. Date" column
2. Click the column header
3. Click again to reverse sort direction
4. Most recently completed appears first ✨

### Find Orders for a Project
1. Type project name in "Item Code / Product" search
2. Example: "USAR-430"
3. See all orders for that project
4. Scroll left/right to view all details

### Filter by Status
1. Click Status dropdown
2. Select "Released" to see R+L orders
3. Select "Planned" to see P orders (shows 0)
4. Select "Closed" to see C orders

### View Order Details
1. Click any row in the table
2. Modal pops up with full details
3. Includes BOM components if available
4. Shows all dates including CloseDate

---

## 📊 Dashboard Health Check

✅ **Everything Working If:**
- Cmpl. Date column visible
- Numbers match database counts
- Projects show where they exist
- Planned filter returns 0 records
- Sorts work when clicking headers

⚠️ **Expected Empty Data:**
- Planned category (P status)
- Project column (61% of records)
- Cmpl. Date (16% of records)

❌ **If Something's Wrong:**
- Check browser console (F12)
- Refresh page (Ctrl+F5)
- Run debug scripts: `node full_analysis.js`

---

## 🎉 You're Ready!

Your dashboard is fully functional and displaying your SAP B1 data correctly!

