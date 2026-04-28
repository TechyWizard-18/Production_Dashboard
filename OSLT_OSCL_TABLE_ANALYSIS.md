# OSLT और OSCL Tables - Data Analysis

## 📊 Overview

| Table | Purpose | Records | Type |
|-------|---------|---------|------|
| **OSLT** | Item-level Service/Support Details | 367 | Master data |
| **OSCL** | Service Call Logs & Tracking | 1,072 | Transaction data |

---

## 🔍 TABLE 1: OSLT (Solution List)

### Purpose:
**Solution tracking system** - यह एक knowledge base/solution database है machine issues और उनके solutions के लिए

### Key Columns:
- **SltCode**: Unique solution ID
- **ItemCode**: Machine/Equipment code (e.g., LMB4308C)
- **StatusNum**: Status number (-3, -1, etc.)
- **Subject**: समस्या का brief title
- **Symptom**: मशीन में क्या problem दिख रहा था
- **Cause**: समस्या का root cause
- **Descriptio**: विस्तृत description जो fix किया गया
- **Attachment**: Supporting files/documents

### Sample Data:
```
SltCode=1, ItemCode=LMB4308C
Subject: "Machine dismantle done"
Symptom: "Machine dismantle done"  
Cause: "Old machine need to install in kundli from Narela"
Description: "Old machine dismantled and installed in Kundli..."
```

### Data Type:
✅ **Reference/Knowledge Base** - यह एक होंगे के जैसे है जहाँ different problems और उनके solutions store होते हैं

---

## 🔍 TABLE 2: OSCL (Service Call Log)

### Purpose:
**Service Call tracking system** - Customer के लिए service calls को log और manage करता है

### Key Columns:

#### Call Details:
- **callID**: Unique call identifier
- **subject**: क्या problem report की गई
- **customer**: Customer code
- **custmrName**: Customer का नाम
- **itemCode**: किस machine के लिए call है
- **itemName**: Machine name (e.g., "Lombardi")

#### Status & Priority:
- **status**: Call की current status
- **priority**: H (High), M (Medium), L (Low)
- **callType**: Call की category
- **problemTyp**: Problem type

#### Timeline:
- **createDate**: Call कब log हुई
- **closeDate**: Call कब resolve हुई
- **StartDate/EndDate**: Technician visit के दिन
- **Duration**: कितना time लगा fix करने में

#### Resolution:
- **assignee**: किसे assign किया
- **technician**: कौन से technician गए
- **resolution**: क्या fix किया गया
- **descrption**: विस्तृत details

#### Customer Info:
- **Telephone, BPPhone1, BPCellular**: Contact numbers
- **BPShipCode, BPBillCode**: Address details
- **BPContact**: Contact person का नाम

### Sample Data:
```
Call#1: "Break down of machine" 
Customer: A & A Labels
Machine: Not specified initially
Status: -1 (Closed/Resolved)
Created: 20-Mar-2019
Closed: 03-May-2019
Technician: Assigned to ID 3
Resolution: "Issue resolved - Chiller tank refilled..."
```

### Data Type:
✅ **Transaction/Activity Log** - Real service calls को track करता है

---

## 🔗 Relationship Between Tables

```
OSLT (367 records) ← Knowledge Base
             ↑
             │ (Referenced by)
             │
OSCL (1,072 records) ← Service Calls
```

### Connection:
- **OSCL** में `itemCode` field होता है
- **OSLT** में भी `ItemCode` होता है  
- Same machine items दोनों tables में हो सकते हैं

---

## 📈 Data Summary

### OSLT Table:
- **Total Solutions**: 367
- **Common Items**: LMB4308C (Lombardi machine)
- **Data Range**: May 2019 onwards
- **Purpose**: When a machine has an issue, the solution details हैं यहाँ

### OSCL Table:
- **Total Service Calls**: 1,072
- **Data Range**: January 2019 - November 2021
- **Status Codes**: 
  - -1 = Closed/Resolved
  - -3 = In Progress/Open
- **Priority Levels**: H (High), M (Medium), L (Low)
- **Customers Tracked**: Multiple customers with names and contact info

---

## 💡 Use Cases

### OSLT को use करेंगे अगर:
- आप जानना चाहते हो कि एक particular machine issue का solution क्या था
- Historical issues और उनके fixes को track करना हो
- Knowledge base बनाना हो

### OSCL को use करेंगे अगर:
- Service calls को track करना हो
- Customer complaints को monitor करना हो
- Technician performance analyze करना हो
- Mean Time to Repair (MTTR) calculate करना हो
- Customer service history देखनी हो

---

## 🎯 Key Insights

| Metric | OSLT | OSCL |
|--------|------|------|
| प्रकार (Type) | Knowledge/Reference | Activity/Transaction |
| Focus | Solutions | Calls/Service incidents |
| Primary Use | Problem solver reference | Service tracking |
| Data Age | 2019 onwards | 2019-2021 |
| Example | "How to fix chiller error" | "Customer A called about chiller on 25-Mar" |


