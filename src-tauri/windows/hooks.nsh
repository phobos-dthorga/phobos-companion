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
;    browser cache (EBWebView) is left out, as the kit's records copies leave it out. No installer ever deletes from that folder.
;
;    A copy holds only what cannot be made again or had elsewhere (0.249.0; the owner's cards of 1 Jan 2027, after 61 copies had taken
;    11.45 GB). Left out: the kept answers, copies opened with another program, the games' own tools (fetched again), plugins only
;    looked at, and the pictures and sounds AI services made for plugins, whose originals are kept on GitHub ("Leave out, and check
;    GitHub": Settings names any that is not there). The words those services answered, and the files a job replaced, are copied.
;    copy.ini, written last, says whether everything was copied. Settings keeps repeated files once and thins old copies
;    (src-tauri/src/install_copies.rs), and nothing here does either.
;
; 2. A program still running the Companion's own Python held runtime\python\_bz2.pyd open on 16 Dec 2026 (the daily safe copies run,
;    started at 03:00 with pythonw.exe), and the installer stopped on "Error opening file for writing". The wait before writing the
;    runtime is scripts/installer-wait.nsh, which since 0.193.0 also looks at pythonw.exe.
;
; scripts/installer.mjs puts this file in the hooks file it writes, and calls DTHORGA_PREINSTALL and DTHORGA_PREUNINSTALL from Tauri's
; hooks there. Keep it in plain ASCII.

!define DTHORGA_DATA_ID "org.phobosdthorga.companion"
!define DTHORGA_COPIES "Dthorga Companion records\Before installs"
; Where the data and the copies are. Only the test of this file (scripts/hooks.test.ts) names other folders.
!ifndef DTHORGA_LOCAL
  !define DTHORGA_LOCAL "$LOCALAPPDATA"
!endif
!ifndef DTHORGA_ROAMING
  !define DTHORGA_ROAMING "$APPDATA"
!endif
!ifndef DTHORGA_DOCUMENTS
  !define DTHORGA_DOCUMENTS "$DOCUMENTS"
!endif
; What AI services make for plugins: paid for, and kept on GitHub.
!define DTHORGA_MEDIA "*.png *.jpg *.jpeg *.webp *.gif *.wav *.mp3 *.ogg *.flac *.m4a *.opus"

Var DthorgaDataCopied   ; 1 once this run copied the data folder
Var DthorgaCopyFolder   ; where it went

; Copies one folder; robocopy leaves a file it cannot open (exit 8 and up), and nsExec says "error" when it never ran. WHICH is what to
; take and leave. A command is at most 1,023 letters in NSIS, so each names few full paths.
!macro DTHORGA_ROBOCOPY SOURCE TARGET WHICH
  ${If} ${FileExists} "${SOURCE}\*.*"
    nsExec::ExecToStack '"$SYSDIR\robocopy.exe" "${SOURCE}" "${TARGET}" ${WHICH} /R:1 /W:1 /NP /NFL /NDL /NJH /NJS'
    Pop $0
    Pop $1
    ${If} $0 == "error"
    ${OrIf} $0 >= 8
      StrCpy $2 "1"
    ${EndIf}
  ${EndIf}
!macroend

; Copies one data folder into $DthorgaCopyFolder\<name>, less what can be made again or is on GitHub.
!macro DTHORGA_COPY_ONE SOURCE NAME
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}" "$DthorgaCopyFolder\${NAME}" '/E /XD EBWebView "${SOURCE}\answers" "${SOURCE}\opened-copies" "${SOURCE}\game-tools" "${SOURCE}\plugins"'
  ; The games' own tools: which are installed, never the tools themselves (the folder's own files, and none below).
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}\game-tools" "$DthorgaCopyFolder\${NAME}\game-tools" ""
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}\plugins" "$DthorgaCopyFolder\${NAME}\plugins" '/E /XD "${SOURCE}\plugins\jobs" "${SOURCE}\plugins\kept" "${SOURCE}\plugins\looked"'
  ; Jobs: everything but what services answered, with the files a job replaced; then those answers, less the pictures and sounds.
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}\plugins\jobs" "$DthorgaCopyFolder\${NAME}\plugins\jobs" "/E /XD answers"
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}\plugins\jobs" "$DthorgaCopyFolder\${NAME}\plugins\jobs" "/E /XF ${DTHORGA_MEDIA}"
  !insertmacro DTHORGA_ROBOCOPY "${SOURCE}\plugins\kept" "$DthorgaCopyFolder\${NAME}\plugins\kept" "/E /XF ${DTHORGA_MEDIA}"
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
  ${If} ${FileExists} "${DTHORGA_LOCAL}\${DTHORGA_DATA_ID}\*.*"
  ${OrIf} ${FileExists} "${DTHORGA_ROAMING}\${DTHORGA_DATA_ID}\*.*"
    ${GetTime} "" "L" $3 $4 $5 $6 $7 $0 $1
    StrCpy $DthorgaCopyFolder "${DTHORGA_DOCUMENTS}\${DTHORGA_COPIES}\$5$4$3-$7$0$1"
    CreateDirectory "$DthorgaCopyFolder"
    !insertmacro DTHORGA_COPY_ONE "${DTHORGA_LOCAL}\${DTHORGA_DATA_ID}" "Local"
    !insertmacro DTHORGA_COPY_ONE "${DTHORGA_ROAMING}\${DTHORGA_DATA_ID}" "Roaming"
    ; Last, so a copy still being written has none (the kit's install_copies reads it).
    ${If} $2 == "1"
      WriteINIStr "$DthorgaCopyFolder\copy.ini" "copy" "whole" "no"
    ${Else}
      WriteINIStr "$DthorgaCopyFolder\copy.ini" "copy" "whole" "yes"
    ${EndIf}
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
