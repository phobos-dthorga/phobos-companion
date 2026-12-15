; D'thorga Companion's installer hooks for the person's data (0.193.0). Tauri's NSIS installer includes the hooks file near its top
; (bundle.windows.nsis.installerHooks, set by scripts/installer.mjs) and runs its NSIS_HOOK_* macros at its own points.
;
; 1. The person's data folder is never deleted, and is copied first.
;    On 16 Dec 2026 reinstalling 0.191/0.192 emptied %LOCALAPPDATA%\org.phobosdthorga.companion: verdicts, history, screen notes,
;    shortcuts and settings.json. Tauri 2.12.4's installer.nsi deletes it in one place only: the uninstaller's "Delete the application
;    data" box (`RmDir /r "$APPDATA\${BUNDLEID}"` and `"$LOCALAPPDATA\${BUNDLEID}"`, when the box is ticked and it is no /UPDATE run).
;    A reinstall runs the uninstaller of the version already there, from the "already installed" page, before any install hook runs.
;    So:
;    - the installer copies the data folder as soon as its window opens (MUI_CUSTOMFUNCTION_GUIINIT), before that page, and again
;      before installing when it runs with no window (once a run);
;    - this version's own uninstaller copies it before uninstalling, and clears the box, so it never deletes the folder: a person who
;      ticked it is told the data was kept, and where.
;    The copies go to a dated folder in Documents\Dthorga Companion records\Before installs, outside every folder an uninstaller
;    removes (agent default: the tool kit's default records folder, 1.271.0; no apostrophe, so no shell reads it as a quote). The
;    browser cache (EBWebView) is left out, as the kit's records copies leave it out. Nothing is ever deleted from that folder.
;
; 2. A program still running the Companion's own Python held runtime\python\_bz2.pyd open on 16 Dec 2026 (the daily safe copies run,
;    started at 03:00 with pythonw.exe), and the installer stopped on "Error opening file for writing". The wait before writing the
;    runtime is scripts/installer-wait.nsh, which since 0.193.0 also looks at pythonw.exe.
;
; scripts/installer.mjs puts this file in the hooks file it writes, and calls DTHORGA_PREINSTALL and DTHORGA_PREUNINSTALL from Tauri's
; hooks there. Keep it in plain ASCII.

!define DTHORGA_DATA_ID "org.phobosdthorga.companion"
!define DTHORGA_COPIES "Dthorga Companion records\Before installs"

Var DthorgaDataCopied   ; 1 once this run copied the data folder
Var DthorgaCopyFolder   ; where it went

; Copies one data folder into $DthorgaCopyFolder\<name>; robocopy leaves a file it cannot open (exit 8 and up) and says so.
!macro DTHORGA_COPY_ONE SOURCE NAME
  ${If} ${FileExists} "${SOURCE}\*.*"
    nsExec::ExecToStack '"$SYSDIR\robocopy.exe" "${SOURCE}" "$DthorgaCopyFolder\${NAME}" /E /XD EBWebView /R:1 /W:1 /NP /NFL /NDL /NJH /NJS'
    Pop $0
    Pop $1
    ${If} $0 >= 8
      StrCpy $2 "1"
    ${EndIf}
  ${EndIf}
!macroend

; The copy itself, for the installer and the uninstaller alike. $2 is "1" when something could not be copied.
!macro DTHORGA_BACKUP_BODY
  Push $0
  Push $1
  Push $2
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  SetShellVarContext current
  StrCpy $2 "0"
  ${If} ${FileExists} "$LOCALAPPDATA\${DTHORGA_DATA_ID}\*.*"
  ${OrIf} ${FileExists} "$APPDATA\${DTHORGA_DATA_ID}\*.*"
    ${GetTime} "" "L" $3 $4 $5 $6 $7 $0 $1
    StrCpy $DthorgaCopyFolder "$DOCUMENTS\${DTHORGA_COPIES}\$5$4$3-$7$0$1"
    CreateDirectory "$DthorgaCopyFolder"
    !insertmacro DTHORGA_COPY_ONE "$LOCALAPPDATA\${DTHORGA_DATA_ID}" "Local"
    !insertmacro DTHORGA_COPY_ONE "$APPDATA\${DTHORGA_DATA_ID}" "Roaming"
    StrCpy $DthorgaDataCopied "1"
    ${If} $2 == "1"
      IfSilent dthorga_copy_quiet
        MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "Some of D'thorga Companion's records could not be copied to$\r$\n$DthorgaCopyFolder$\r$\n$\r$\nYour records stay where they are: this installer never deletes them. Press OK to go on, or Cancel to stop here." IDOK dthorga_copy_quiet
        Quit
      dthorga_copy_quiet:
    ${EndIf}
  ${EndIf}
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
  Pop $2
  Pop $1
  Pop $0
!macroend

Function DthorgaBackupData
  ${If} $DthorgaDataCopied != "1"
    !insertmacro DTHORGA_BACKUP_BODY
  ${EndIf}
FunctionEnd

Function un.DthorgaBackupData
  ${If} $DthorgaDataCopied != "1"
    !insertmacro DTHORGA_BACKUP_BODY
  ${EndIf}
FunctionEnd

; The installer's window opens: copy before the "already installed" page can run the old version's uninstaller.
Function DthorgaGuiInit
  Call DthorgaBackupData
FunctionEnd
!define MUI_CUSTOMFUNCTION_GUIINIT DthorgaGuiInit

; Before installing, for a run with no window, where GUIINIT never ran.
!macro DTHORGA_PREINSTALL
  Call DthorgaBackupData
!macroend

; Runs before Tauri's uninstaller looks at its "Delete the application data" box: copy, then clear the box, so it deletes nothing.
!macro DTHORGA_PREUNINSTALL
  Call un.DthorgaBackupData
  ${If} $DeleteAppDataCheckboxState = 1
    StrCpy $DeleteAppDataCheckboxState 0
    IfSilent dthorga_kept_quiet
      ${If} $DthorgaDataCopied == "1"
        MessageBox MB_OK|MB_ICONINFORMATION "D'thorga Companion keeps your records: its uninstaller never deletes them. They stay in$\r$\n$LOCALAPPDATA\${DTHORGA_DATA_ID}$\r$\nand a copy was made in$\r$\n$DthorgaCopyFolder$\r$\n$\r$\nDelete either folder yourself if you no longer want them."
      ${Else}
        MessageBox MB_OK|MB_ICONINFORMATION "D'thorga Companion keeps your records: its uninstaller never deletes them. Delete $LOCALAPPDATA\${DTHORGA_DATA_ID} yourself if you no longer want them."
      ${EndIf}
    dthorga_kept_quiet:
  ${EndIf}
!macroend
