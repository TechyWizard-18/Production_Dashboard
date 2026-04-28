# 📦 SAP DASHBOARD - DEPLOYMENT GUIDE

**For deploying on another laptop**

---

## 🚀 QUICK START (5 Minutes)

### **Step 1: Copy Files to Target Laptop**

Copy entire folder: `D:\new sap dashboard\` to target laptop

Example: `C:\Users\YourUser\SAP-Dashboard\`

### **Step 2: Install Node.js** (if not already installed)

Download from: https://nodejs.org/
- Minimum version: 14.x
- Recommended: LTS (18.x or 20.x)
- Check: Run `node --version` in command prompt

### **Step 3: Configure Database Connection**

Option A (Easy - Interactive):
```batch
node setup-config.js
```
Answer the prompts with your SAP B1 server details

Option B (Manual):
Create `.env` file in project folder with:
```
DB_HOST=your_server_ip
DB_PORT=1433
DB_NAME=your_db_name
DB_USER=your_username
DB_PASSWORD=your_password
PORT=3000
```

### **Step 4: Install Dependencies**

```batch
npm install
```

### **Step 5: Start the Application**

**Option A (Simple):**
```batch
start-dashboard.bat
```

**Option B (Command Line):**
```batch
npm start
```

### **Step 6: Access Dashboard**

Open browser and go to:
```
http://localhost:3000
```

---

## 📋 WHAT YOU NEED

### **Minimum Requirements:**
- Windows 7 or later (or Mac/Linux)
- Node.js 14+ installed
- Network access to SAP B1 SQL Server
- 500 MB free disk space

### **Network Requirements:**
- Access to SAP Business One SQL Server
- Port 1433 (SQL Server default) accessible
- Port 3000 (or custom port) available

---

## 📁 FILE STRUCTURE

```
SAP-Dashboard/
├── server.js ..................... Main backend server
├── package.json .................. Project dependencies
├── .env .......................... Database credentials (CREATE THIS)
├── start-dashboard.bat ........... Easy launch script
├── setup-config.js ............... Configuration wizard
├── launcher.js ................... Alternative launcher
├── public/
│   ├── index.html ............... Main UI
│   ├── app.js ................... Frontend logic
│   ├── data.js .................. API calls
│   ├── styles.css ............... Styling
│   └── ...
├── sql/
│   └── owor_query.sql ........... Sample SQL query
└── node_modules/ ................ Dependencies (auto-created)
```

---

## 🔧 CONFIGURATION DETAILS

### **Database Connection (.env file)**

```env
# SQL Server Connection
DB_HOST=192.168.1.100          # Your SAP server IP
DB_PORT=1433                   # SQL Server port
DB_NAME=SBO_Production         # Your SAP database name
DB_USER=sa                     # Database user
DB_PASSWORD=YourPassword       # Database password

# Application Settings
PORT=3000                      # Web server port
```

### **Finding Your Database Details:**

1. Open SAP Business One
2. Go to: Tools → System Initialization → General
3. Look for "Database Details"
4. Note the Server, Database Name, and User

---

## 🚨 TROUBLESHOOTING

### **"Cannot find module"**
```bash
Solution: Run npm install
```

### **"Error connecting to database"**
- Check .env file exists and has correct credentials
- Verify network connection to SAP server
- Confirm firewall allows port 1433
- Test connection: ping your_server_ip

### **"Port 3000 already in use"**
- Change PORT in .env to 3001, 3002, etc.
- Or kill process using port 3000

### **"Node.js not found"**
- Install Node.js from https://nodejs.org
- Add to PATH environment variable
- Restart command prompt

### **"Dashboard not loading"**
- Check http://localhost:3000 (not https)
- Check browser console for errors (F12)
- Check server logs in command prompt

---

## 📊 LAUNCHING OPTIONS

### **Option 1: Batch File (Easiest)**
Double-click: `start-dashboard.bat`

**Pros:** Easy, one-click launch
**Cons:** Command window stays open

### **Option 2: Command Line**
```bash
npm start
```

**Pros:** Can see real-time logs
**Cons:** Need command prompt knowledge

### **Option 3: Background Service**
Create Windows Scheduled Task to run `start-dashboard.bat` at startup

---

## 🔐 SECURITY NOTES

⚠️ **Important:**
- `.env` file contains credentials - keep it private!
- Don't share `.env` file via email/cloud
- Use strong database passwords
- Restrict dashboard access on network if needed

---

## 📞 SUPPORT

### **Common Issues:**

| Issue | Solution |
|-------|----------|
| Blank page | Clear browser cache (Ctrl+Shift+Del) |
| No data showing | Check database credentials |
| Slow loading | Check network/server performance |
| Port error | Change PORT in .env |

### **Getting Help:**

1. Check error messages in command prompt
2. Verify .env configuration
3. Check network connectivity
4. Review server logs

---

## 🎯 VERIFICATION CHECKLIST

After setup, verify:

- [ ] Node.js installed (`node --version`)
- [ ] .env file created with credentials
- [ ] npm install completed successfully
- [ ] Server starts without errors
- [ ] Dashboard accessible at http://localhost:3000
- [ ] Can see data from SAP database
- [ ] All KPI cards showing numbers
- [ ] Filters working
- [ ] Can click on orders for details
- [ ] CSV export working

---

## 📦 CREATING DISTRIBUTION PACKAGE

To package for multiple machines:

1. Delete `node_modules` folder (saves space)
2. Zip entire folder: `SAP-Dashboard.zip`
3. Share via:
   - USB drive
   - Email (if <25MB)
   - Network share
   - Cloud storage (OneDrive, etc.)

Recipients then:
1. Extract zip
2. Run `setup-config.js`
3. Run `npm install`
4. Run `start-dashboard.bat`

---

## 🚀 ADVANCED SETUP

### **Running on Different Port:**
Edit `.env`:
```env
PORT=8080
```
Then access: http://localhost:8080

### **Running on Network:**
Allow access from other computers:

1. Get your machine IP: `ipconfig` (look for IPv4)
2. Machines on same network access:
```
http://192.168.1.100:3000
```

### **Scheduled Startup (Windows):**
1. Open Task Scheduler
2. Create Basic Task
3. Trigger: At startup
4. Action: Start program `start-dashboard.bat`
5. Advanced: Check "Run only when user is logged in"

---

## 📊 SYSTEM REQUIREMENTS

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| OS | Windows 7 | Windows 10/11 |
| RAM | 2 GB | 4 GB |
| Disk | 500 MB | 1 GB |
| Node.js | 14.x | 18.x LTS |
| Port | 1 free | 1-3 free |

---

## ✅ DEPLOYMENT CHECKLIST

- [ ] Node.js installed on target machine
- [ ] All files copied to target folder
- [ ] .env file created with correct credentials
- [ ] npm install completed
- [ ] Database connection verified
- [ ] Dashboard accessible
- [ ] Data loading correctly
- [ ] Users trained on usage

---

**Version:** 1.0  
**Last Updated:** April 20, 2026  
**Support:** Contact admin for database credentials

