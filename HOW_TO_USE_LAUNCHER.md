# 🚀 SMART AUTO-LAUNCHER - USER GUIDE

**Click Once to Run Everything!**

---

## 📋 WHAT'S INCLUDED

### **RUN-DASHBOARD.bat** ⭐ (Main Launcher)
- Checks Node.js installation
- Verifies .env configuration
- Installs dependencies (if needed)
- Validates database connection
- Starts the server
- Opens browser automatically

**Time:** 30 seconds total

---

### **RUN-DASHBOARD.vbs** (Optional - Hidden Mode)
- Runs the launcher without command window
- Starts dashboard in background
- Opens browser automatically

**Note:** Use this if you don't want to see the command window

---

## 🎯 HOW TO USE

### **Method 1: Simple (Recommended)**

1. **Double-click:** `RUN-DASHBOARD.bat`
2. **Watch it work:**
   - ✅ Checks Node.js
   - ✅ Loads .env credentials
   - ✅ Installs dependencies
   - ✅ Verifies database
   - ✅ Starts server
   - ✅ Opens browser
3. **Done!** Dashboard opens automatically

**That's it! One click and everything runs!**

---

### **Method 2: Background (Optional)**

1. **Double-click:** `RUN-DASHBOARD.vbs`
2. **Done!** Dashboard starts without showing command window

---

## 📊 WHAT THE LAUNCHER DOES

### **Step-by-Step Process:**

```
[1/6] Check Node.js Installation
      └─ Verifies Node.js is installed
      └─ Shows version

[2/6] Check Configuration (.env)
      └─ Reads your database credentials
      └─ Displays: Server, Database, User, Port

[3/6] Check Dependencies
      └─ Looks for node_modules
      └─ Installs if missing (automatically)

[4/6] Verify Database Connection
      └─ Tests connection to SAP server
      └─ Shows if connection successful

[5/6] Start Server
      └─ Starts Express server
      └─ Server runs on configured port

[6/6] Open Browser
      └─ Automatically opens http://localhost:PORT
      └─ Shows 3,739 production orders
```

**Total time:** ~30 seconds

---

## 🔧 REQUIREMENTS

### **Before First Use:**

1. ✅ **Node.js installed** (from https://nodejs.org)
2. ✅ **.env file created** with your database details:

```env
DB_HOST=your_server_ip
DB_PORT=1433
DB_NAME=your_database_name
DB_USER=your_username
DB_PASSWORD=your_password
PORT=3000
```

3. ✅ **Network access** to SAP database server

**That's all you need!**

---

## 📝 .ENV FILE EXAMPLE

Create `.env` file in the same folder:

```env
DB_HOST=192.168.1.100
DB_PORT=1433
DB_NAME=SBO_Production
DB_USER=sa
DB_PASSWORD=MySecurePassword123
PORT=3000
```

**Save as:** `.env` (no extension, just .env)

---

## ✅ FIRST-TIME SETUP

### **Step 1: Install Node.js**
- Download from: https://nodejs.org
- Install with default settings
- Restart your computer

### **Step 2: Create .env File**
```
Right-click in folder → New → Text Document
Rename to: .env
Edit with Notepad
Add your database details (see example above)
Save
```

### **Step 3: Run the Launcher**
```
Double-click: RUN-DASHBOARD.bat
(or RUN-DASHBOARD.vbs for hidden mode)
```

### **Step 4: Done!**
```
Dashboard opens automatically in browser
Shows 3,739 production orders
```

---

## 🎯 WHAT YOU SEE

When you click the launcher:

```
╔════════════════════════════════════════════════════════════╗
║  SAP Dashboard - Initializing...                          ║
╚════════════════════════════════════════════════════════════╝

[1/6] Checking Node.js installation...
✅ Node.js found: v18.14.0

[2/6] Checking configuration file (.env)...
✅ Configuration loaded:
   Server: 192.168.1.100:1433
   Database: SBO_Production
   User: sa
   Port: 3000

[3/6] Checking dependencies...
✅ Dependencies found

[4/6] Verifying database connection...
✅ Database connection verified

[5/6] Starting SAP Dashboard server...
   Port: 3000

[6/6] Opening browser...

╔════════════════════════════════════════════════════════════╗
║  ✅ DASHBOARD STARTING                                     ║
╚════════════════════════════════════════════════════════════╝

🌐 Dashboard: http://localhost:3000

📊 Data: 3,739 production orders
🔍 Features: Filter, search, export to CSV

Press Ctrl+C to stop the server
```

Then browser opens automatically showing the dashboard!

---

## 🌐 ACCESSING THE DASHBOARD

Once launched, the browser automatically opens:

```
http://localhost:3000
```

You'll see:
- 📊 4 KPI cards
- 📈 3,739 production orders
- 🔍 Filters and search
- 💾 CSV export

---

## ⚠️ TROUBLESHOOTING

### **"Node.js not found"**
- Install from https://nodejs.org
- Restart computer
- Try launcher again

### **".env file not found"**
- Create `.env` file in same folder
- Add database credentials
- Try launcher again

### **"Database connection failed"**
- Check .env credentials are correct
- Verify network connection to SAP server
- Confirm firewall allows port 1433

### **"Port already in use"**
- Change PORT in .env to 3001, 3002, etc.
- Try launcher again

### **"Browser doesn't open"**
- Manually go to: http://localhost:3000
- Check if server is running (look for "Listening on port 3000" message)

---

## 💡 TIPS

### **Create Desktop Shortcut**
1. Right-click `RUN-DASHBOARD.bat`
2. Create shortcut
3. Move to Desktop
4. Double-click from Desktop to launch

### **Auto-Run at Startup**
1. Windows Start Menu
2. Search: "Task Scheduler"
3. Create Basic Task
4. Trigger: At startup
5. Action: Start `RUN-DASHBOARD.bat`

### **Run on Different Port**
Edit `.env`:
```env
PORT=8080
```
Then access: `http://localhost:8080`

### **Access from Other Computers**
Other computers on same network can access:
```
http://192.168.1.100:3000
```

---

## 🔐 SECURITY NOTES

⚠️ **Important:**
- `.env` contains passwords - keep private!
- Don't share `.env` file
- Don't commit `.env` to version control
- Use strong passwords in database

---

## 🎯 DAILY USAGE

### **Every day, just:**

1. **Double-click** `RUN-DASHBOARD.bat`
2. **Wait** 30 seconds
3. **See** dashboard auto-open in browser
4. **Use** to view production orders
5. **Press Ctrl+C** to stop when done

**That's it! No commands, no setup, just click!**

---

## 📞 GETTING HELP

If something doesn't work:

1. Check the error message in the command window
2. Read "Troubleshooting" section above
3. Verify .env file has correct credentials
4. Make sure Node.js is installed
5. Contact your admin for database details

---

## ✨ FEATURES INCLUDED

Once running, you get:

✅ **3,739 production orders** from SAP  
✅ **Real-time data** from your database  
✅ **Advanced filtering** by status, date, completion  
✅ **Search** by item code or project  
✅ **Export to CSV** for reports  
✅ **Component details** in popup modal  
✅ **Completion tracking** with progress bars  
✅ **Urgency indicators** (Overdue, Due Soon, On Track)  

---

## 🚀 SUMMARY

**Just:** `Double-click RUN-DASHBOARD.bat`

**The launcher will:**
1. ✅ Check everything automatically
2. ✅ Install missing dependencies
3. ✅ Start the server
4. ✅ Open browser
5. ✅ Show 3,739 production orders

**No command line needed, no setup needed!**

**Everything is automated!** 🎉

---

**Version:** 1.0  
**Created:** April 20, 2026  
**Status:** ✅ Ready to Use

**Just double-click and go!** 🚀

