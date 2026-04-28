REM SAP Dashboard - Hidden Launcher (VBScript)
REM This file runs the dashboard without showing the command window
REM Just double-click it and the dashboard will start and open in browser

Set objFSO = CreateObject("Scripting.FileSystemObject")
Set objShell = CreateObject("WScript.Shell")
strCurDir = objFSO.GetParentFolderName(WScript.ScriptFullName)

' Check if RUN-DASHBOARD.bat exists
if not objFSO.FileExists(strCurDir & "\RUN-DASHBOARD.bat") then
    msgbox "ERROR: RUN-DASHBOARD.bat not found!" & vbCrLf & vbCrLf & "Please ensure this file is in the same folder as the dashboard.", vbCritical, "SAP Dashboard - Error"
    WScript.Quit
end if

' Run the batch file in hidden mode
objShell.Run strCurDir & "\RUN-DASHBOARD.bat", 1, false

' Wait a moment then show success message
WScript.Sleep 2000

