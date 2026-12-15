; Waits for the Companion's own tools before the installer writes over them (0.140.1).
;
; Windows refuses to write over a program that is running, or a library it has loaded. The Companion closes to update, but a tool
; it had started works on until it is done, so the installer met "Error opening file for writing" (the owner, 4 Dec 2026). A tool
; may be in the middle of building or installing a mod, so none is ended without the person's word. A silent install, which can't
; ask, ends them after a minute.
;
; Since 0.142.1 the Companion ends what only reads as it closes, so what is left is worth asking about soon: after ten seconds (the
; owner, 4 Dec 2026: "it needs to have a shorter timespan"). After a Yes it asks again each minute.
;
; scripts/installer.mjs puts this file in the installer's hooks. Keep it in plain ASCII.

!include LogicLib.nsh

; Looks before it first asks, half a second apart: ten seconds. Before it asks again, or when it can't ask: a minute. And once the tools
; were ended.
!define COMPANION_LOOKS_FIRST 20
!define COMPANION_LOOKS 120
!define COMPANION_LOOKS_ENDED 20

; $R9 becomes 1 when this program is running: Windows then refuses to open it for writing. Opening changes nothing in it.
!macro COMPANION_LOOK_AT PROGRAM
  ${If} ${FileExists} "${PROGRAM}"
    ClearErrors
    FileOpen $R8 "${PROGRAM}" a
    ${If} ${Errors}
      StrCpy $R9 1
    ${Else}
      FileClose $R8
    ${EndIf}
  ${EndIf}
!macroend

; Looks until none of the installed tools runs, at most $R7 times. $R9 is 1 when one still does.
Function CompanionToolsDone
  ${Do}
    StrCpy $R9 0
    !insertmacro COMPANION_LOOK_AT "$INSTDIR\runtime\python\python.exe"
    ; The daily safe copies run starts pythonw.exe, which holds the runtime's libraries open while python.exe stays free (0.193.0).
    !insertmacro COMPANION_LOOK_AT "$INSTDIR\runtime\python\pythonw.exe"
    FindFirst $R5 $R6 "$INSTDIR\runtime\tools\*"
    ${DoUntil} $R6 == ""
      ${If} $R6 != "."
      ${AndIf} $R6 != ".."
        FindFirst $R3 $R4 "$INSTDIR\runtime\tools\$R6\*.exe"
        ${DoUntil} $R4 == ""
          !insertmacro COMPANION_LOOK_AT "$INSTDIR\runtime\tools\$R6\$R4"
          FindNext $R3 $R4
        ${Loop}
        FindClose $R3
      ${EndIf}
      FindNext $R5 $R6
    ${Loop}
    FindClose $R5
    IntOp $R7 $R7 - 1
    ${If} $R9 = 0
    ${OrIf} $R7 <= 0
      ${ExitDo}
    ${EndIf}
    Sleep 500
  ${Loop}
  ClearErrors
FunctionEnd

; Ends what runs from the installed runtime folder, and nothing else. The folder travels in a variable: its name has a curly
; apostrophe, which PowerShell reads as a quotation mark. Win32_Process, since this installer is a 32-bit program and the tools
; are not.
Function CompanionEndTools
  System::Call 'kernel32::SetEnvironmentVariable(t "COMPANION_RUNTIME", t "$INSTDIR\runtime\")'
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "Get-CimInstance Win32_Process | Where-Object { $$_.ExecutablePath -and $$_.ExecutablePath.Replace('\\?\', '').StartsWith($$env:COMPANION_RUNTIME, [StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $$_.ProcessId -Force }"`
  Pop $R8
FunctionEnd

Function CompanionWaitForTools
  DetailPrint "Waiting for the Companion's tools to finish..."
  StrCpy $R7 ${COMPANION_LOOKS_FIRST}
  ${If} ${Silent}
    StrCpy $R7 ${COMPANION_LOOKS}
  ${EndIf}
  ${Do}
    Call CompanionToolsDone
    ${If} $R9 = 0
      ${ExitDo}
    ${EndIf}
    MessageBox MB_YESNO|MB_ICONQUESTION "One of the Companion's tools is still working, and the update can't go on until it is done.$\r$\n$\r$\nKeep waiting for it?$\r$\n$\r$\nYes: wait. Choose this if a mod was being built or installed.$\r$\nNo: end the tool and go on. This is safe if it was only reading." /SD IDNO IDYES companion_wait_on
    Call CompanionEndTools
    StrCpy $R7 ${COMPANION_LOOKS_ENDED}
    Call CompanionToolsDone
    ${ExitDo}
    companion_wait_on:
    StrCpy $R7 ${COMPANION_LOOKS}
  ${Loop}
FunctionEnd
