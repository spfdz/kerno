Target {{installer_target}}
Unicode {{unicode}}
ManifestDPIAware true
; Add in `dpiAwareness` `PerMonitorV2` to manifest for Windows 10 1607+ (note this should not affect lower versions since they should be able to ignore this and pick up `dpiAware` `true` set by `ManifestDPIAware true`)
; Currently undocumented on NSIS's website but is in the Docs folder of source tree, see
; https://github.com/kichik/nsis/blob/5fc0b87b819a9eec006df4967d08e522ddd651c9/Docs/src/attributes.but#L286-L300
; https://github.com/tauri-apps/tauri/pull/10106
ManifestDPIAwareness PerMonitorV2

!if "{{compression}}" == "none"
  SetCompress off
!else
  ; Set the compression algorithm. We default to LZMA.
  SetCompressor /SOLID "{{compression}}"
!endif

; Keep above !include to stay ahead of any plugin command
; see https://github.com/tauri-apps/tauri/pull/15422#discussion_r3289239624
{{#if signed_plugins_path}}
!addplugindir "{{signed_plugins_path}}"
{{else}}
{{#each additional_plugins_paths}}
!addplugindir "{{this}}"
{{/each}}
{{/if}}

; Kerno: modern system font for every page
SetFont "Segoe UI" 9

!include MUI2.nsh
!include FileFunc.nsh
!include x64.nsh
!include WordFunc.nsh
!include "FileAssociation.nsh"
!include "Win\COM.nsh"
!include "Win\Propkey.nsh"
!include "Win\RestartManager.nsh"
!include "StrFunc.nsh"
${StrCase}
${StrLoc}

; The tauri directory, i.e. the one holding `tauri.conf.json`. Defined here
; rather than with the other defines below because the installer hooks are
; included on the next line and a hook can only use what is already defined,
; and pointing at a file kept next to the config is what a hook needs it for:
;   !define MUI_UNICON "${TAURIDIR}\nsis\uninstall.ico"
{{#if tauri_dir}}
!define TAURIDIR "{{tauri_dir}}"
{{/if}}

{{#if installer_hooks}}
!include "{{installer_hooks}}"
{{/if}}

!define MANUFACTURER "{{manufacturer}}"
!define PRODUCTNAME "{{product_name}}"
!define VERSION "{{version}}"
!define VERSIONWITHBUILD "{{version_with_build}}"
!define HOMEPAGE "{{homepage}}"
!define INSTALLMODE "{{install_mode}}"
!define LICENSE "{{license}}"
!define INSTALLERICON "{{installer_icon}}"
!define SIDEBARIMAGE "{{sidebar_image}}"
!define HEADERIMAGE "{{header_image}}"
!define UNINSTALLERICON "{{uninstaller_icon}}"
!define UNINSTALLERHEADERIMAGE "{{uninstaller_header_image}}"
!define MAINBINARYNAME "{{main_binary_name}}"
!define MAINBINARYSRCPATH "{{main_binary_path}}"
!define BUNDLEID "{{bundle_id}}"
!define COPYRIGHT "{{copyright}}"
!define OUTFILE "{{out_file}}"
!define ARCH "{{arch}}"
!define ALLOWDOWNGRADES "{{allow_downgrades}}"
!define DISPLAYLANGUAGESELECTOR "{{display_language_selector}}"
!define INSTALLWEBVIEW2MODE "{{install_webview2_mode}}"
!define WEBVIEW2INSTALLERARGS "{{webview2_installer_args}}"
!define WEBVIEW2BOOTSTRAPPERPATH "{{webview2_bootstrapper_path}}"
!define WEBVIEW2INSTALLERPATH "{{webview2_installer_path}}"
!define MINIMUMWEBVIEW2VERSION "{{minimum_webview2_version}}"
!define WINDOWSUNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall"
!define UNINSTKEY "${WINDOWSUNINSTKEY}\${PRODUCTNAME}"
!define MANUKEY "Software\${MANUFACTURER}"
!define MANUPRODUCTKEY "${MANUKEY}\${PRODUCTNAME}"
!define UNINSTALLERSIGNCOMMAND "{{uninstaller_sign_cmd}}"
!define ESTIMATEDSIZE "{{estimated_size}}"
!define STARTMENUFOLDER "{{start_menu_folder}}"

# additional plugins
;
; Keep above the includes below, they use plugin commands
!addplugindir "${ADDITIONALPLUGINSPATH}"

; Command line arguments without the executable path
Var InstallerArgs

; Command line flags, set to 1 when the flag was passed to the installer
Var PassiveMode    ; /P
Var UpdateMode     ; /UPDATE
Var NoShortcutMode ; /NS

; Start menu folder picked in the start menu page,
; also used by the uninstaller to find the shortcut to delete
Var AppStartMenuFolder

; Uninstall registry key of a previous WiX installation,
; empty when we are not migrating away from WiX
Var WixUninstallKey

; Install directory of a previous installation, read from the registry
Var PreviousInstallDir

; Main binary name of a previous installation, read from the registry.
; We used to use the product name as main binary name,
; so this is not necessarily `${MAINBINARYNAME}.exe`
Var OldMainBinaryName

; Install directory passed with `/D=`, empty if there is none.
; Kept because `MULTIUSER_INIT` overwrites $INSTDIR when install mode is `both`
Var CmdLineInstallDir

; Version of a previous installation, empty if there is none
Var ExistingVersion

; How ${VERSION} compares to the version of a previous installation,
; 0 if equal, 1 if we are upgrading and -1 if we are downgrading
Var VersionCompareResult

; Macros and variables only, with no instructions and no dependency on installer
; state, so that they stay safe to include from anywhere in a template
!include "console.nsh"
!include "context.nsh"
!include "dpi.nsh"
!include "process.nsh"
!include "shell.nsh"

; Functions built on top of the macros above
!include "shortcuts.nsh"

Name "${PRODUCTNAME}"
BrandingText "${COPYRIGHT}"
OutFile "${OUTFILE}"

; We don't actually use this value as default install path,
; it's just for nsis to append the product name folder in the directory selector
; https://nsis.sourceforge.io/Reference/InstallDir
!define PLACEHOLDER_INSTALL_DIR "placeholder\${PRODUCTNAME}"
InstallDir "${PLACEHOLDER_INSTALL_DIR}"

VIProductVersion "${VERSIONWITHBUILD}"
VIAddVersionKey "ProductName" "${PRODUCTNAME}"
VIAddVersionKey "FileDescription" "${PRODUCTNAME}"
VIAddVersionKey "LegalCopyright" "${COPYRIGHT}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"

; Uninstaller signing command
!if "${UNINSTALLERSIGNCOMMAND}" != ""
  !uninstfinalize '${UNINSTALLERSIGNCOMMAND}'
!endif

; Handle install mode, `perUser`, `perMachine` or `both`
!if "${INSTALLMODE}" == "perMachine"
  RequestExecutionLevel admin
!endif

!if "${INSTALLMODE}" == "currentUser"
  RequestExecutionLevel user
!endif

!if "${INSTALLMODE}" == "both"
  !define MULTIUSER_MUI
  !define MULTIUSER_INSTALLMODE_INSTDIR "${PRODUCTNAME}"
  !define MULTIUSER_INSTALLMODE_COMMANDLINE
  !if "${ARCH}" == "x64"
    !define MULTIUSER_USE_PROGRAMFILES64
  !else if "${ARCH}" == "arm64"
    !define MULTIUSER_USE_PROGRAMFILES64
  !endif
  !define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_KEY "${UNINSTKEY}"
  !define MULTIUSER_INSTALLMODE_DEFAULT_REGISTRY_VALUENAME "CurrentUser"
  !define MULTIUSER_INSTALLMODEPAGE_SHOWUSERNAME
  !define MULTIUSER_INSTALLMODE_FUNCTION SetMultiUserInstallLocation
  !define MULTIUSER_EXECUTIONLEVEL Highest
  !include MultiUser.nsh
!endif

; Installer icon, unless an installer hook already defined one
!if "${INSTALLERICON}" != ""
  !ifndef MUI_ICON
    !define MUI_ICON "${INSTALLERICON}"
  !endif
!endif

; Kerno: the pictures of the window live next to the one given as sidebar
!searchreplace KDIR "${SIDEBARIMAGE}" "ui-panel-100.bmp" ""
!include nsDialogs.nsh
!include WinMessages.nsh
!include /CHARSET=UTF8 "${KDIR}kerno-ui.nsh"
!insertmacro KernoUI ""
!insertmacro KernoUI "un."
!define MUI_CUSTOMFUNCTION_GUIINIT KGuiInit
!define MUI_CUSTOMFUNCTION_UNGUIINIT un.KGuiInit
Caption "${PRODUCTNAME}"
SubCaption 0 " "
SubCaption 1 " "
SubCaption 2 " "
SubCaption 3 " "
SubCaption 4 " "
UninstallCaption "${PRODUCTNAME}"
UninstallSubCaption 0 " "
UninstallSubCaption 1 " "
UninstallSubCaption 2 " "
AutoCloseWindow true

; Uninstaller icon, unless an installer hook already defined one
!if "${UNINSTALLERICON}" != ""
  !ifndef MUI_UNICON
    !define MUI_UNICON "${UNINSTALLERICON}"
  !endif
!endif

; Define registry key to store installer language
!define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
!define MUI_LANGDLL_REGISTRY_KEY "${MANUPRODUCTKEY}"
!define MUI_LANGDLL_REGISTRY_VALUENAME "Installer Language"

; Installer pages, must be ordered as they appear
; 1. Kerno: one page to install, update or repair, see KernoHome below

; 3. Install mode (if it is set to `both`)
!if "${INSTALLMODE}" == "both"
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !insertmacro MULTIUSER_PAGE_INSTALLMODE
!endif

; 2. Looking for an earlier installation. Its page is not shown: an update goes
;    over the earlier version, and the notes are never in the program's folder
!include "pages\reinstall.nsh"
; Kerno: "Local AI" page of the installer.
; Recommends a model from the computer's RAM and downloads it during setup
; with Windows' own curl, into the folder where Kerno looks for models.
; If the download cannot finish, Kerno resumes it the first time it opens.

Var KernoRAM
Var KernoModel
Var KernoVoice
Var KernoVoiceRec
Var KernoHasAI
Var KernoHasVoice
Var KernoTotal
Var KernoList1   ; the two lists of the extras
Var KernoList2
Var KernoState   ; new, old (an update), same or newer
Var KernoDesk    ; shortcut on the desktop
Var KernoPath
Var KernoBox

!define KERNO_MODELS "$LOCALAPPDATA\${BUNDLEID}\models"
!define KERNO_BIG_FILE "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
!define KERNO_BIG_URL "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
!define KERNO_BIG_MB 2497
!define KERNO_SMALL_FILE "Qwen3-1.7B-Q4_K_M.gguf"
!define KERNO_SMALL_URL "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf"
!define KERNO_SMALL_MB 1107
!define KERNO_VOICE_FILE "ggml-large-v3-turbo-q5_0.bin"
!define KERNO_VOICE_URL "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin"
!define KERNO_VOICE_MB 574
!define KERNO_VOICES_FILE "ggml-small-q5_1.bin"
!define KERNO_VOICES_URL "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin"
!define KERNO_VOICES_MB 190
!define KERNO_CARDS "SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}"

; Looks at the computer to know which models suit it: memory and graphics card.
Function KernoLookAtPC
  ; MEMORYSTATUSEX: dwLength, dwMemoryLoad, ullTotalPhys, ...
  System::Call "*(i 64, i 0, l 0, l 0, l 0, l 0, l 0, l 0, l 0) p.r1"
  System::Call "kernel32::GlobalMemoryStatusEx(p r1) i.r0"
  System::Call "*$1(i, i, l .r2)"
  System::Free $1
  ; bytes to GB, rounded (a "16 GB" laptop reports a little less)
  System::Int64Op $2 + 536870912
  Pop $2
  System::Int64Op $2 / 1073741824
  Pop $KernoRAM
  ; The large voice model is quick on a graphics card with 3 GB or more. The
  ; ones inside Intel processors are slower than the processor itself.
  StrCpy $KernoVoiceRec "voz-ligera"
  ${If} $KernoRAM >= 8
    ${For} $3 0 9
      StrCpy $4 ""
      ReadRegStr $4 HKLM "${KERNO_CARDS}\000$3" "DriverDesc"
      StrCpy $5 $4 5
      ${If} $4 != ""
      ${AndIf} $5 != "Intel"
        StrCpy $6 0
        System::Call 'advapi32::RegGetValueW(p 0x80000002, w "${KERNO_CARDS}\000$3", w "HardwareInformation.qwMemorySize", i 0xffff, p 0, *l .r6, *i 8) i.r7'
        ${If} $7 == 0
          System::Int64Op $6 / 1048576
          Pop $6
          ${If} $6 >= 3000
            StrCpy $KernoVoiceRec "voz"
          ${EndIf}
        ${EndIf}
      ${EndIf}
    ${Next}
  ${EndIf}
FunctionEnd

; ---------- 1. install, update or repair ----------
Function KernoHome
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  ReadRegStr $ExistingUninstallString SHCTX "${UNINSTKEY}" "UninstallString"
  ReadRegStr $ExistingVersion SHCTX "${UNINSTKEY}" "DisplayVersion"
  StrCpy $KernoState "new"
  ${If} $ExistingUninstallString != ""
    StrCpy $KernoState "old"
    ${If} $ExistingVersion != ""
      nsis_tauri_utils::SemverCompare "${VERSION}" $ExistingVersion
      Pop $VersionCompareResult
      ${If} $VersionCompareResult = 0
        StrCpy $KernoState "same"
      ${ElseIf} $VersionCompareResult = -1
        StrCpy $KernoState "newer"
      ${EndIf}
    ${EndIf}
  ${EndIf}
  ${If} $KernoDesk == ""
    StrCpy $KernoDesk 1
  ${EndIf}

  StrCpy $R2 "$(kernoGo)"
  ${If} $KernoState == "new"
    StrCpy $R3 "$(kernoHomeTitle)"
    StrCpy $R4 "$(kernoHomeText)"
  ${ElseIf} $KernoState == "old"
    StrCpy $R3 "$(kernoUpTitle)"
    StrCpy $R4 "$(kernoUpText)"
    StrCpy $R2 "$(kernoUp)"
  ${ElseIf} $KernoState == "same"
    StrCpy $R3 "$(kernoSameTitle)"
    StrCpy $R4 "$(kernoSameText)"
    StrCpy $R2 "$(kernoSame)"
  ${Else}
    StrCpy $R3 "$(kernoNewerTitle)"
    StrCpy $R4 "$(kernoNewerText)"
    StrCpy $R2 "$(kernoInstall)"
  ${EndIf}
  Call KPage

  ${If} $KernoState == "new"
    ${KText} 48 190 372 18 "$(kernoWhere)" $KF4 ${KUI_GREY}
    ${KText} 48 210 290 20 "$INSTDIR" $KF2 ${KUI_INK}
    StrCpy $KernoPath $0
    ${NSD_AddStyle} $KernoPath 0x8000
    ${KPx} $1 364
    ${KPx} $2 210
    ${KPx} $3 58
    ${KPx} $4 20
    ${NSD_CreateLink} $1 $2 $3 $4 "$(kernoChange)"
    Pop $0
    SendMessage $0 ${WM_SETFONT} $KF2 1
    SetCtlColors $0 ${KUI_BLUE} 0xFFFFFF
    ${NSD_OnClick} $0 KernoFolder
    ${KPx} $1 48
    ${KPx} $2 252
    ${KPx} $3 372
    ${KPx} $4 22
    ${NSD_CreateCheckbox} $1 $2 $3 $4 "$(createDesktop)"
    Pop $KernoBox
    SendMessage $KernoBox ${WM_SETFONT} $KF2 1
    SetCtlColors $KernoBox ${KUI_INK} 0xFFFFFF
    ${If} $KernoDesk = 1
      ${NSD_Check} $KernoBox
    ${EndIf}
  ${ElseIf} $KernoState == "same"
    ${KPx} $1 48
    ${KPx} $2 190
    ${KPx} $3 200
    ${KPx} $4 22
    ${NSD_CreateLink} $1 $2 $3 $4 "$(uninstallApp)"
    Pop $0
    SendMessage $0 ${WM_SETFONT} $KF2 1
    SetCtlColors $0 ${KUI_BLUE} 0xFFFFFF
    ${NSD_OnClick} $0 KernoRemove
  ${EndIf}
  ${KText} 48 340 372 18 "$(kernoVersion) ${VERSION}  ·  $(kernoFree)" $KF4 ${KUI_GREY}

  StrCpy $R0 1
  Call KSet
  StrCpy $R2 ""
  StrCpy $R0 2
  Call KSet
  StrCpy $R0 3
  Call KSet
  nsDialogs::Show
FunctionEnd

Function KernoFolder
  Pop $0
  nsDialogs::SelectFolderDialog "$(kernoPick)" "$INSTDIR"
  Pop $0
  ${If} $0 == error
  ${OrIf} $0 == ""
    Return
  ${EndIf}
  ; always in a folder of its own: when uninstalling, that folder is emptied
  ${GetFileName} "$0" $1
  ${If} $1 != "${PRODUCTNAME}"
    StrCpy $2 $0 1 -1
    ${If} $2 != "\"
      StrCpy $0 "$0\"
    ${EndIf}
    StrCpy $0 "$0${PRODUCTNAME}"
  ${EndIf}
  StrCpy $INSTDIR $0
  ${NSD_SetText} $KernoPath "$INSTDIR"
FunctionEnd

Function KernoRemove
  Pop $0
  Exec "$ExistingUninstallString"
  SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
FunctionEnd

Function KernoHomeLeave
  Call KPageEnd
  ${If} $KernoState == "new"
    ${NSD_GetState} $KernoBox $KernoDesk
    ; better to know now that the folder cannot be used
    ClearErrors
    CreateDirectory "$INSTDIR"
    FileOpen $0 "$INSTDIR\kerno-test.tmp" w
    ${If} ${Errors}
      MessageBox MB_OK|MB_ICONINFORMATION "$(kernoNoFolder)"
      GetFunctionAddress $0 KHover
      nsDialogs::CreateTimer $0 60
      Abort
    ${EndIf}
    FileClose $0
    Delete "$INSTDIR\kerno-test.tmp"
  ${EndIf}
FunctionEnd

; ---------- 2. dictation and KernoAI ----------
; Kerno itself is small and works without them, and both can be added or
; removed later from Settings.
; What will be downloaded with what is chosen now.
Function KernoSum
  StrCpy $0 0
  ${If} $KernoHasVoice != 1
    SendMessage $KernoList1 ${CB_GETCURSEL} 0 0 $1
    ${If} $1 = 1
      IntOp $0 $0 + ${KERNO_VOICES_MB}
    ${ElseIf} $1 = 2
      IntOp $0 $0 + ${KERNO_VOICE_MB}
    ${EndIf}
  ${EndIf}
  ${If} $KernoHasAI != 1
    SendMessage $KernoList2 ${CB_GETCURSEL} 0 0 $1
    ${If} $1 = 1
      IntOp $0 $0 + ${KERNO_SMALL_MB}
    ${ElseIf} $1 = 2
      IntOp $0 $0 + ${KERNO_BIG_MB}
    ${EndIf}
  ${EndIf}
  ${If} $0 = 0
    ${NSD_SetText} $KernoTotal "$(kernoAINothing)"
  ${ElseIf} $0 < 1000
    ${NSD_SetText} $KernoTotal "$(kernoAITotal) $0 MB. $(kernoAIOnce)"
  ${Else}
    ; 3071 MB -> 3,1 GB
    IntOp $0 $0 + 50
    IntOp $1 $0 / 1000
    IntOp $2 $0 % 1000
    IntOp $2 $2 / 100
    ${NSD_SetText} $KernoTotal "$(kernoAITotal) $1$(kernoDot)$2 GB. $(kernoAIOnce)"
  ${EndIf}
FunctionEnd

Function KernoSumClick
  Pop $0
  Call KernoSum
FunctionEnd

; one extra: name, what it is and its list, at the height Y. $R5 light, $R6 precise
!macro KernoExtra Y NAME SUB HAS LIST
  IntOp $5 ${Y} + 0
  ${KText} 48 $5 372 20 "${NAME}" $KF3 ${KUI_INK}
  IntOp $5 ${Y} + 21
  ${KText} 48 $5 372 18 "${SUB}" $KF4 ${KUI_GREY}
  IntOp $5 ${Y} + 43
  ${If} ${HAS} = 1
    ${KText} 48 $5 372 20 "$(kernoHas)" $KF4 ${KUI_BLUE}
  ${Else}
    ${KPx} $1 48
    ${KPx} $2 $5
    ${KPx} $3 372
    ${KPx} $4 160
    ${NSD_CreateDropList} $1 $2 $3 $4 ""
    Pop ${LIST}
    SendMessage ${LIST} ${WM_SETFONT} $KF2 1
    ${NSD_CB_AddString} ${LIST} "$(kernoAINone)"
    ${NSD_CB_AddString} ${LIST} "$R5"
    ${NSD_CB_AddString} ${LIST} "$R6"
    ${NSD_OnChange} ${LIST} KernoSumClick
  ${EndIf}
!macroend

Function KernoAIPage
  ${If} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
    Abort
  ${EndIf}
  StrCpy $KernoHasAI 0
  StrCpy $KernoHasVoice 0
  ${If} ${FileExists} "${KERNO_MODELS}\${KERNO_BIG_FILE}"
  ${OrIf} ${FileExists} "${KERNO_MODELS}\${KERNO_SMALL_FILE}"
  ${OrIf} ${FileExists} "${KERNO_MODELS}\Qwen3-4B-Instruct-2507-IQ4_XS.gguf"
    StrCpy $KernoHasAI 1
    StrCpy $KernoModel "none"
  ${EndIf}
  ${If} ${FileExists} "${KERNO_MODELS}\${KERNO_VOICE_FILE}"
  ${OrIf} ${FileExists} "${KERNO_MODELS}\${KERNO_VOICES_FILE}"
    StrCpy $KernoHasVoice 1
    StrCpy $KernoVoice "none"
  ${EndIf}
  ; An update only updates: the extras are in Settings.
  ${If} $KernoState != "new"
    StrCpy $KernoModel "none"
    StrCpy $KernoVoice "none"
    Abort
  ${EndIf}
  ; Everything is already there: nothing to ask.
  ${If} $KernoHasAI = 1
  ${AndIf} $KernoHasVoice = 1
    Abort
  ${EndIf}
  ${If} $KernoRAM == ""
    Call KernoLookAtPC
  ${EndIf}
  ${If} $KernoVoice == ""
    StrCpy $KernoVoice $KernoVoiceRec
  ${EndIf}
  StrCpy $R3 "$(kernoAITitle)"
  StrCpy $R4 "$(kernoAISub)"
  Call KPage

  StrCpy $R5 "$(kernoVoiceSmall)"
  StrCpy $R6 "$(kernoVoiceBig)"
  ${If} $KernoVoiceRec == "voz"
    StrCpy $R6 "$R6   ·   $(kernoAIRec)"
  ${Else}
    StrCpy $R5 "$R5   ·   $(kernoAIRec)"
  ${EndIf}
  !insertmacro KernoExtra 160 "$(kernoVoice)" "$(kernoVoiceSub)" $KernoHasVoice $KernoList1
  StrCpy $R5 "$(kernoAISmall)"
  StrCpy $R6 "$(kernoAIBig)"
  ${If} $KernoRAM >= 8
    StrCpy $R6 "$R6   ·   $(kernoAIRec)"
  ${Else}
    StrCpy $R5 "$R5   ·   $(kernoAIRec)"
  ${EndIf}
  !insertmacro KernoExtra 250 "$(kernoAIName)" "$(kernoAIHeadSub)" $KernoHasAI $KernoList2

  ${If} $KernoHasVoice != 1
    StrCpy $1 0
    ${If} $KernoVoice == "voz-ligera"
      StrCpy $1 1
    ${ElseIf} $KernoVoice == "voz"
      StrCpy $1 2
    ${EndIf}
    SendMessage $KernoList1 ${CB_SETCURSEL} $1 0
  ${EndIf}
  ${If} $KernoHasAI != 1
    StrCpy $1 0
    ${If} $KernoModel == "ligero"
      StrCpy $1 1
    ${ElseIf} $KernoModel == "avanzado"
      StrCpy $1 2
    ${EndIf}
    SendMessage $KernoList2 ${CB_SETCURSEL} $1 0
  ${EndIf}
  ${KText} 48 340 372 36 "" $KF4 ${KUI_GREY}
  StrCpy $KernoTotal $0
  Call KernoSum

  StrCpy $R0 1
  StrCpy $R2 "$(kernoInstall)"
  Call KSet
  StrCpy $R0 3
  StrCpy $R2 "$(kernoBack)"
  Call KSet
  StrCpy $R0 2
  StrCpy $R2 ""
  Call KSet
  nsDialogs::Show
FunctionEnd

Function KernoAIPageLeave
  Call KPageEnd
  ${If} $KernoHasVoice != 1
    SendMessage $KernoList1 ${CB_GETCURSEL} 0 0 $0
    StrCpy $KernoVoice "none"
    ${If} $0 = 1
      StrCpy $KernoVoice "voz-ligera"
    ${ElseIf} $0 = 2
      StrCpy $KernoVoice "voz"
    ${EndIf}
  ${EndIf}
  ${If} $KernoHasAI != 1
    SendMessage $KernoList2 ${CB_GETCURSEL} 0 0 $0
    StrCpy $KernoModel "none"
    ${If} $0 = 1
      StrCpy $KernoModel "ligero"
    ${ElseIf} $0 = 2
      StrCpy $KernoModel "avanzado"
    ${EndIf}
  ${EndIf}
FunctionEnd

; ---------- 3. progress and 4. ready ----------
Function KernoRunning
  StrCpy $R3 "$(kernoRunTitle)"
  ${If} $KernoState == "old"
  ${OrIf} $UpdateMode = 1
    StrCpy $R3 "$(kernoRunUp)"
  ${EndIf}
  StrCpy $R4 "$(kernoRunText)"
  ${If} $UpdateMode = 1
    StrCpy $R4 "$(kernoRunBack)"
  ${EndIf}
  Call KProgress
FunctionEnd

Function KernoDone
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  StrCpy $R3 "$(kernoFinishTitle)"
  StrCpy $R4 "$(kernoFinishText)"
  ${If} $KernoState == "old"
    StrCpy $R3 "$(kernoDoneUp)"
    StrCpy $R4 "$(kernoDoneUpText)"
  ${EndIf}
  Call KPage
  StrCpy $R0 1
  StrCpy $R2 "$(kernoOpen)"
  Call KSet
  StrCpy $R0 2
  StrCpy $R2 "$(kernoClose)"
  Call KSet
  StrCpy $R0 3
  StrCpy $R2 ""
  Call KSet
  nsDialogs::Show
FunctionEnd

Function KernoDoneLeave
  Call KPageEnd
  Call RunMainBinary
FunctionEnd

; ---------- downloads ----------
; Runs inside the install section, after the app files are in place.
Function KernoDownloadModel
  StrCpy $R0 "${KERNO_MODELS}"
  ${If} $KernoVoice == "voz"
  ${OrIf} $KernoVoice == "voz-ligera"
    CreateDirectory "$R0"
    ; Kerno reads this on first launch and, if needed, finishes the download.
    FileOpen $0 "$R0\voice-choice.txt" w
    FileWrite $0 "$KernoVoice"
    FileClose $0
    StrCpy $R4 "$(kernoVoice)"
    ${If} $KernoVoice == "voz"
      StrCpy $R1 "${KERNO_VOICE_FILE}"
      StrCpy $R2 "${KERNO_VOICE_URL}"
      StrCpy $R3 ${KERNO_VOICE_MB}
    ${Else}
      StrCpy $R1 "${KERNO_VOICES_FILE}"
      StrCpy $R2 "${KERNO_VOICES_URL}"
      StrCpy $R3 ${KERNO_VOICES_MB}
    ${EndIf}
    Call KernoFetch
  ${EndIf}
  ${If} $KernoModel == "avanzado"
  ${OrIf} $KernoModel == "ligero"
    CreateDirectory "$R0"
    FileOpen $0 "$R0\choice.txt" w
    FileWrite $0 "$KernoModel"
    FileClose $0
    StrCpy $R4 "$(kernoAIName)"
    ${If} $KernoModel == "avanzado"
      StrCpy $R1 "${KERNO_BIG_FILE}"
      StrCpy $R2 "${KERNO_BIG_URL}"
      StrCpy $R3 ${KERNO_BIG_MB}
    ${Else}
      StrCpy $R1 "${KERNO_SMALL_FILE}"
      StrCpy $R2 "${KERNO_SMALL_URL}"
      StrCpy $R3 ${KERNO_SMALL_MB}
    ${EndIf}
    Call KernoFetch
  ${EndIf}
FunctionEnd

; Downloads $R2 (about $R3 MB) to $R0\$R1, showing how it goes. $R4 is its name.
Function KernoFetch
  ${If} ${FileExists} "$R0\$R1"
    Return
  ${EndIf}
  ${IfNot} ${FileExists} "$SYSDIR\curl.exe"
    DetailPrint "$R4: $(kernoDlLater)"
    Return
  ${EndIf}
  ; the same name Kerno uses, so that it can go on from there
  ${GetBaseName} "$R1" $R5
  StrCpy $R5 "$R5.part"

  Delete "$R0\dl-ok.flag"
  Delete "$R0\dl-fail.flag"
  ExecShell "open" "$SYSDIR\cmd.exe" '/c ""$SYSDIR\curl.exe" -L --fail --silent --retry 3 --retry-delay 2 --connect-timeout 20 -C - -o "$R0\$R5" "$R2" && move /y "$R0\$R5" "$R0\$R1" >nul && type nul > "$R0\dl-ok.flag" || type nul > "$R0\dl-fail.flag""' SW_HIDE

  FindWindow $5 "#32770" "" $HWNDPARENT
  GetDlgItem $6 $5 1004
  SendMessage $6 ${PBM_SETRANGE32} 0 1000
  DetailPrint "$(kernoDlStart) $R4"
  SetDetailsPrint textonly
  StrCpy $9 0
  ${Do}
    Sleep 500
    ${If} ${FileExists} "$R0\dl-ok.flag"
      ${Break}
    ${EndIf}
    ${If} ${FileExists} "$R0\dl-fail.flag"
      ${Break}
    ${EndIf}
    ; size of the partial file, in MB (64-bit safe)
    StrCpy $8 0
    System::Call 'kernel32::CreateFileW(w "$R0\$R5", i 0x80, i 7, p 0, i 3, i 0, p 0) p.r7'
    ${If} $7 P<> -1
      System::Call 'kernel32::GetFileSizeEx(p r7, *l .r8)'
      System::Call 'kernel32::CloseHandle(p r7)'
      System::Int64Op $8 / 1000000
      Pop $8
    ${EndIf}
    IntOp $4 $8 * 1000
    IntOp $4 $4 / $R3
    ${If} $4 > 995
      StrCpy $4 995
    ${EndIf}
    SendMessage $6 ${PBM_SETPOS} $4 0
    IntOp $2 $4 / 10
    DetailPrint "$R4:  $8 MB / $R3 MB  ($2 %)"
  ${Loop}
  SetDetailsPrint both
  Delete "$R0\dl-ok.flag"
  ${If} ${FileExists} "$R0\dl-fail.flag"
    Delete "$R0\dl-fail.flag"
    DetailPrint "$R4: $(kernoDlLater)"
  ${Else}
    SendMessage $6 ${PBM_SETPOS} 1000 0
    DetailPrint "$R4: $(kernoDlDone)"
  ${EndIf}
FunctionEnd

Page custom KernoHome KernoHomeLeave
Page custom KernoAIPage KernoAIPageLeave

; Start menu folder: the one of the configuration, without asking
!define MUI_PAGE_CUSTOMFUNCTION_PRE Skip
!if "${STARTMENUFOLDER}" != ""
  !define MUI_STARTMENUPAGE_DEFAULTFOLDER "${STARTMENUFOLDER}"
!endif
!insertmacro MUI_PAGE_STARTMENU Application $AppStartMenuFolder

!define MUI_PAGE_CUSTOMFUNCTION_SHOW KernoRunning
!insertmacro MUI_PAGE_INSTFILES

Page custom KernoDone KernoDoneLeave

Function RunMainBinary
  nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" ""
FunctionEnd

; Uninstaller Pages
!include "pages\uninstall-confirm.nsh"

Function un.KernoHome
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  StrCpy $R3 "$(kernoUnTitle)"
  StrCpy $R4 "$(kernoUnText)"
  Call un.KPage
  ${KPx} $1 48
  ${KPx} $2 190
  ${KPx} $3 372
  ${KPx} $4 22
  ${NSD_CreateCheckbox} $1 $2 $3 $4 "$(kernoUnAll)"
  Pop $DeleteAppDataCheckbox
  SendMessage $DeleteAppDataCheckbox ${WM_SETFONT} $KF2 1
  SetCtlColors $DeleteAppDataCheckbox ${KUI_INK} 0xFFFFFF
  ${If} $DeleteAppDataCheckboxState = 1
    ${NSD_Check} $DeleteAppDataCheckbox
  ${EndIf}
  ${KText} 68 214 352 36 "$(kernoUnAllSub)" $KF4 ${KUI_GREY}
  StrCpy $R0 1
  StrCpy $R2 "$(kernoUn)"
  Call un.KSet
  StrCpy $R0 2
  StrCpy $R2 "$(kernoCancel)"
  Call un.KSet
  StrCpy $R0 3
  StrCpy $R2 ""
  Call un.KSet
  nsDialogs::Show
FunctionEnd
Function un.KernoHomeLeave
  Call un.KPageEnd
  ${NSD_GetState} $DeleteAppDataCheckbox $DeleteAppDataCheckboxState
FunctionEnd
Function un.KernoRunning
  StrCpy $R3 "$(kernoUnRun)"
  StrCpy $R4 ""
  Call un.KProgress
FunctionEnd
Function un.KernoDone
  ${If} $PassiveMode = 1
    Abort
  ${EndIf}
  StrCpy $R3 "$(kernoUnDone)"
  StrCpy $R4 "$(kernoUnDoneText)"
  ${If} $DeleteAppDataCheckboxState = 1
    StrCpy $R4 "$(kernoUnDoneAll)"
  ${EndIf}
  Call un.KPage
  StrCpy $R0 1
  StrCpy $R2 "$(kernoClose)"
  Call un.KSet
  StrCpy $R2 ""
  StrCpy $R0 2
  Call un.KSet
  StrCpy $R0 3
  Call un.KSet
  nsDialogs::Show
FunctionEnd
Function un.KernoDoneLeave
  Call un.KPageEnd
FunctionEnd

UninstPage custom un.KernoHome un.KernoHomeLeave
!define MUI_PAGE_CUSTOMFUNCTION_SHOW un.KernoRunning
!insertmacro MUI_UNPAGE_INSTFILES
UninstPage custom un.KernoDone un.KernoDoneLeave

;Languages
; PageReinstall reads the misspelled `choowHowToInstall` as a fallback, and makensis warns
; about a language string that is read but never set, so default it to an empty string for
; every language. This runs before the language files are included, so a custom language
; file that only defines the old spelling overrides the default and the fallback shows its
; text. `0` as the language id means the language inserted right above.
; TODO: remove the `choowHowToInstall` fallback in a future major version
{{#each languages}}
!insertmacro MUI_LANGUAGE "{{this}}"
LangString choowHowToInstall 0 ""
{{/each}}
!insertmacro MUI_RESERVEFILE_LANGDLL

; Kerno texts
!ifdef LANG_SPANISH
LangString kernoHomeTitle ${LANG_SPANISH} "Instala Kerno"
LangString kernoHomeText ${LANG_SPANISH} "Notas rápidas y privadas, sin cuentas. Todo lo que escribas se queda en este ordenador."
LangString kernoWhere ${LANG_SPANISH} "Se instalará en"
LangString kernoChange ${LANG_SPANISH} "Cambiar"
LangString kernoPick ${LANG_SPANISH} "Elige dónde instalar Kerno."
LangString kernoNoFolder ${LANG_SPANISH} "No se puede escribir en esa carpeta. Elige otra."
LangString kernoVersion ${LANG_SPANISH} "Versión"
LangString kernoFree ${LANG_SPANISH} "Gratis y de código abierto"
LangString kernoGo ${LANG_SPANISH} "Continuar"
LangString kernoInstall ${LANG_SPANISH} "Instalar"
LangString kernoBack ${LANG_SPANISH} "Atrás"
LangString kernoCancel ${LANG_SPANISH} "Cancelar"
LangString kernoClose ${LANG_SPANISH} "Cerrar"
LangString kernoOpen ${LANG_SPANISH} "Abrir Kerno"
LangString kernoUpTitle ${LANG_SPANISH} "Actualiza Kerno"
LangString kernoUpText ${LANG_SPANISH} "Tienes la versión $ExistingVersion. Pasarás a la ${VERSION} y tus notas seguirán como están."
LangString kernoUp ${LANG_SPANISH} "Actualizar"
LangString kernoSameTitle ${LANG_SPANISH} "Kerno ya está instalado"
LangString kernoSameText ${LANG_SPANISH} "Tienes la última versión, la ${VERSION}. Si algo no funciona bien, reinstálalo: tus notas no se tocan."
LangString kernoSame ${LANG_SPANISH} "Reinstalar"
LangString kernoNewerTitle ${LANG_SPANISH} "Tienes un Kerno más nuevo"
LangString kernoNewerText ${LANG_SPANISH} "Está instalada la versión $ExistingVersion y esta es la ${VERSION}. Lo mejor es quedarte con la que tienes."
LangString kernoRunTitle ${LANG_SPANISH} "Instalando Kerno"
LangString kernoRunUp ${LANG_SPANISH} "Actualizando Kerno"
LangString kernoRunText ${LANG_SPANISH} "Puedes seguir usando el ordenador."
LangString kernoRunBack ${LANG_SPANISH} "Se vuelve a abrir al terminar."
LangString kernoCopy ${LANG_SPANISH} "Copiando archivos"
LangString kernoFinishTitle ${LANG_SPANISH} "Kerno está listo"
LangString kernoFinishText ${LANG_SPANISH} "Escribe / dentro de una nota para ver todo lo que puede hacer."
LangString kernoDoneUp ${LANG_SPANISH} "Kerno está al día"
LangString kernoDoneUpText ${LANG_SPANISH} "Ya tienes la versión ${VERSION}. Tus notas siguen donde estaban."
LangString kernoAITitle ${LANG_SPANISH} "Dictado y KernoAI"
LangString kernoAISub ${LANG_SPANISH} "Son opcionales. Puedes añadirlos o quitarlos cuando quieras en Ajustes."
LangString kernoVoice ${LANG_SPANISH} "Dictado"
LangString kernoVoiceSub ${LANG_SPANISH} "Habla y Kerno lo escribe, en 99 idiomas."
LangString kernoAIName ${LANG_SPANISH} "KernoAI"
LangString kernoAIHeadSub ${LANG_SPANISH} "Escribe, resume y responde sobre tus notas, sin internet."
LangString kernoHas ${LANG_SPANISH} "Ya instalado"
LangString kernoVoiceBig ${LANG_SPANISH} "Preciso   ·   ${KERNO_VOICE_MB} MB"
LangString kernoVoiceSmall ${LANG_SPANISH} "Ligero   ·   ${KERNO_VOICES_MB} MB"
LangString kernoAIRec ${LANG_SPANISH} "Recomendado"
LangString kernoAINone ${LANG_SPANISH} "Ahora no"
LangString kernoAISmall ${LANG_SPANISH} "Ligero   ·   1,1 GB"
LangString kernoAIBig ${LANG_SPANISH} "Preciso   ·   2,5 GB"
LangString kernoAINothing ${LANG_SPANISH} "No se descargará nada más."
LangString kernoAITotal ${LANG_SPANISH} "Se descargarán"
LangString kernoAIOnce ${LANG_SPANISH} "Solo una vez."
LangString kernoDot ${LANG_SPANISH} ","
LangString kernoDlStart ${LANG_SPANISH} "Descargando:"
LangString kernoDlDone ${LANG_SPANISH} "listo."
LangString kernoDlLater ${LANG_SPANISH} "terminará de descargarse la primera vez que abras Kerno."
LangString kernoUnTitle ${LANG_SPANISH} "Desinstalar Kerno"
LangString kernoUnText ${LANG_SPANISH} "Tus notas se quedan en este ordenador, por si vuelves."
LangString kernoUn ${LANG_SPANISH} "Desinstalar"
LangString kernoUnAll ${LANG_SPANISH} "Borrar también mis notas"
LangString kernoUnAllSub ${LANG_SPANISH} "Se borran para siempre las notas, las copias y lo descargado para KernoAI y el dictado."
LangString kernoUnRun ${LANG_SPANISH} "Desinstalando Kerno"
LangString kernoUnDone ${LANG_SPANISH} "Kerno se ha desinstalado"
LangString kernoUnDoneText ${LANG_SPANISH} "Si vuelves a instalarlo, encontrarás tus notas como las dejaste."
LangString kernoUnDoneAll ${LANG_SPANISH} "También se han borrado tus notas y las descargas."
!endif
!ifdef LANG_ENGLISH
LangString kernoHomeTitle ${LANG_ENGLISH} "Install Kerno"
LangString kernoHomeText ${LANG_ENGLISH} "Fast, private notes, with no account. Everything you write stays on this computer."
LangString kernoWhere ${LANG_ENGLISH} "It will be installed in"
LangString kernoChange ${LANG_ENGLISH} "Change"
LangString kernoPick ${LANG_ENGLISH} "Choose where to install Kerno."
LangString kernoNoFolder ${LANG_ENGLISH} "That folder cannot be written to. Choose another one."
LangString kernoVersion ${LANG_ENGLISH} "Version"
LangString kernoFree ${LANG_ENGLISH} "Free and open source"
LangString kernoGo ${LANG_ENGLISH} "Continue"
LangString kernoInstall ${LANG_ENGLISH} "Install"
LangString kernoBack ${LANG_ENGLISH} "Back"
LangString kernoCancel ${LANG_ENGLISH} "Cancel"
LangString kernoClose ${LANG_ENGLISH} "Close"
LangString kernoOpen ${LANG_ENGLISH} "Open Kerno"
LangString kernoUpTitle ${LANG_ENGLISH} "Update Kerno"
LangString kernoUpText ${LANG_ENGLISH} "You have version $ExistingVersion. You will move to ${VERSION} and your notes will stay as they are."
LangString kernoUp ${LANG_ENGLISH} "Update"
LangString kernoSameTitle ${LANG_ENGLISH} "Kerno is already installed"
LangString kernoSameText ${LANG_ENGLISH} "You have the latest version, ${VERSION}. If something is not working well, reinstall it: your notes are not touched."
LangString kernoSame ${LANG_ENGLISH} "Reinstall"
LangString kernoNewerTitle ${LANG_ENGLISH} "You have a newer Kerno"
LangString kernoNewerText ${LANG_ENGLISH} "Version $ExistingVersion is installed and this one is ${VERSION}. It is best to keep the one you have."
LangString kernoRunTitle ${LANG_ENGLISH} "Installing Kerno"
LangString kernoRunUp ${LANG_ENGLISH} "Updating Kerno"
LangString kernoRunText ${LANG_ENGLISH} "You can keep using your computer."
LangString kernoRunBack ${LANG_ENGLISH} "It opens again when it finishes."
LangString kernoCopy ${LANG_ENGLISH} "Copying files"
LangString kernoFinishTitle ${LANG_ENGLISH} "Kerno is ready"
LangString kernoFinishText ${LANG_ENGLISH} "Type / inside a note to see everything it can do."
LangString kernoDoneUp ${LANG_ENGLISH} "Kerno is up to date"
LangString kernoDoneUpText ${LANG_ENGLISH} "You now have version ${VERSION}. Your notes are where they were."
LangString kernoAITitle ${LANG_ENGLISH} "Dictation and KernoAI"
LangString kernoAISub ${LANG_ENGLISH} "Both are optional. You can add or remove them any time in Settings."
LangString kernoVoice ${LANG_ENGLISH} "Dictation"
LangString kernoVoiceSub ${LANG_ENGLISH} "Speak and Kerno writes it, in 99 languages."
LangString kernoAIName ${LANG_ENGLISH} "KernoAI"
LangString kernoAIHeadSub ${LANG_ENGLISH} "Writes, summarises and answers about your notes, offline."
LangString kernoHas ${LANG_ENGLISH} "Already installed"
LangString kernoVoiceBig ${LANG_ENGLISH} "Precise   ·   ${KERNO_VOICE_MB} MB"
LangString kernoVoiceSmall ${LANG_ENGLISH} "Light   ·   ${KERNO_VOICES_MB} MB"
LangString kernoAIRec ${LANG_ENGLISH} "Recommended"
LangString kernoAINone ${LANG_ENGLISH} "Not now"
LangString kernoAISmall ${LANG_ENGLISH} "Light   ·   1.1 GB"
LangString kernoAIBig ${LANG_ENGLISH} "Precise   ·   2.5 GB"
LangString kernoAINothing ${LANG_ENGLISH} "Nothing else will be downloaded."
LangString kernoAITotal ${LANG_ENGLISH} "This will download"
LangString kernoAIOnce ${LANG_ENGLISH} "Only once."
LangString kernoDot ${LANG_ENGLISH} "."
LangString kernoDlStart ${LANG_ENGLISH} "Downloading:"
LangString kernoDlDone ${LANG_ENGLISH} "ready."
LangString kernoDlLater ${LANG_ENGLISH} "it will finish downloading the first time you open Kerno."
LangString kernoUnTitle ${LANG_ENGLISH} "Uninstall Kerno"
LangString kernoUnText ${LANG_ENGLISH} "Your notes stay on this computer, in case you come back."
LangString kernoUn ${LANG_ENGLISH} "Uninstall"
LangString kernoUnAll ${LANG_ENGLISH} "Delete my notes too"
LangString kernoUnAllSub ${LANG_ENGLISH} "Notes, backups and what was downloaded for KernoAI and dictation are deleted forever."
LangString kernoUnRun ${LANG_ENGLISH} "Uninstalling Kerno"
LangString kernoUnDone ${LANG_ENGLISH} "Kerno has been uninstalled"
LangString kernoUnDoneText ${LANG_ENGLISH} "If you install it again, you will find your notes as you left them."
LangString kernoUnDoneAll ${LANG_ENGLISH} "Your notes and the downloads have been deleted too."
!endif
{{#each language_files}}
  !include "{{this}}"
{{/each}}

Function .onInit
  ${GetParameters} $InstallerArgs
  ${GetOptions} $InstallerArgs "/P" $PassiveMode
  ${IfNot} ${Errors}
    StrCpy $PassiveMode 1
  ${EndIf}

  ${GetOptions} $InstallerArgs "/NS" $NoShortcutMode
  ${IfNot} ${Errors}
    StrCpy $NoShortcutMode 1
  ${EndIf}

  ${GetOptions} $InstallerArgs "/UPDATE" $UpdateMode
  ${IfNot} ${Errors}
    StrCpy $UpdateMode 1
  ${EndIf}

  !if "${DISPLAYLANGUAGESELECTOR}" == "true"
    !insertmacro MUI_LANGDLL_DISPLAY
  !endif

  !insertmacro SetContext

  ${If} $INSTDIR != "${PLACEHOLDER_INSTALL_DIR}"
    ; Remember the install dir passed with `/D=`,
    ; `MULTIUSER_INIT` overwrites $INSTDIR when install mode is `both`
    StrCpy $CmdLineInstallDir $INSTDIR
  ${Else}
    ; Set default install location
    !if "${INSTALLMODE}" == "perMachine"
      ${If} ${RunningX64}
        !if "${ARCH}" == "x64"
          StrCpy $INSTDIR "$PROGRAMFILES64\${PRODUCTNAME}"
        !else if "${ARCH}" == "arm64"
          StrCpy $INSTDIR "$PROGRAMFILES64\${PRODUCTNAME}"
        !else
          StrCpy $INSTDIR "$PROGRAMFILES32\${PRODUCTNAME}"
        !endif
      ${Else}
        StrCpy $INSTDIR "$PROGRAMFILES\${PRODUCTNAME}"
      ${EndIf}
    !else if "${INSTALLMODE}" == "currentUser"
      StrCpy $INSTDIR "$LOCALAPPDATA\${PRODUCTNAME}"
    !endif

    Call RestorePreviousInstallLocation
  ${EndIf}


  !if "${INSTALLMODE}" == "both"
    !insertmacro MULTIUSER_INIT
  !endif

  ; Abort downgrades if they are disabled, in the modes that skip the reinstall page choice:
  ; silent, passive and update
  !if "${ALLOWDOWNGRADES}" == "false"
  ${If} ${Silent}
  ${OrIf} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
    ; Compare with the same installation the reinstall page would: a WiX one first
    Call FindWixInstall
    ${If} $WixSearchResult != ""
      ReadRegStr $ExistingVersion HKLM "$WixSearchResult" "DisplayVersion"
    ${Else}
      ReadRegStr $ExistingVersion SHCTX "${UNINSTKEY}" "DisplayVersion"
    ${EndIf}
    nsis_tauri_utils::SemverCompare "${VERSION}" $ExistingVersion
    Pop $VersionCompareResult
    ; If downgrading
    ${If} $VersionCompareResult = -1
      ${If} ${Silent}
        !insertmacro WriteErrorToConsole "$(silentDowngrades)"
      ${Else}
        MessageBox MB_ICONSTOP "$(silentDowngrades)"
      ${EndIf}
      Abort
    ${EndIf}
  ${EndIf}
  !endif
FunctionEnd

; Sections run in the order they are declared,
; so this has to stay above `Section Install`
!include "webview2.nsh"

; Size of the installation in KB and the amount of files and directories
; it contains, only the size is used but `${GetSize}` needs all three
Var InstalledSize
Var InstalledFileCount
Var InstalledDirCount

Section Install
  SetDetailsPrint textonly
  DetailPrint "$(kernoCopy)"
  SetDetailsPrint none
  SetOutPath $INSTDIR

  !ifmacrodef NSIS_HOOK_PREINSTALL
    !insertmacro NSIS_HOOK_PREINSTALL
  !endif

  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"

  ; Kerno may still be closing: wait, up to 20 seconds, until Windows lets go of its files
  ${For} $R6 1 80
    ${IfNot} ${FileExists} "$INSTDIR\${MAINBINARYNAME}.exe"
      ${Break}
    ${EndIf}
    ClearErrors
    FileOpen $0 "$INSTDIR\${MAINBINARYNAME}.exe" a
    ${IfNot} ${Errors}
      FileClose $0
      ${Break}
    ${EndIf}
    Sleep 250
  ${Next}
  ClearErrors

  SetDetailsPrint textonly
  DetailPrint "$(kernoCopy)"
  SetDetailsPrint none
  ; Copy main executable
  File "${MAINBINARYSRCPATH}"

  ; The engines of an earlier version: a mix of old and new files could fail
  RMDir /r "$INSTDIR\resources"

  ; Copy resources
  {{#each resources_dirs}}
    CreateDirectory "$INSTDIR\\{{this}}"
  {{/each}}
  {{#each resources}}
    File /a "/oname={{this.[1]}}" "{{no-escape @key}}"
  {{/each}}

  ; Copy external binaries
  {{#each binaries}}
    File /a "/oname={{this}}" "{{no-escape @key}}"
  {{/each}}

  ; Create file associations
  {{#each file_associations as |association| ~}}
    {{#each association.ext as |ext| ~}}
      {{#with (association-description association.description ext) as |description| ~}}
         !insertmacro APP_ASSOCIATE "{{ext}}" "{{or association.name ext}}" "{{description}}" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0" "Open with ${PRODUCTNAME}" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
      {{/with}}
    {{/each}}
  {{/each}}

  ; Register deep links
  {{#each deep_link_protocols as |protocol| ~}}
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}" "URL Protocol" ""
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}" "" "URL:${BUNDLEID} protocol"
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}\DefaultIcon" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\",0"
    WriteRegStr SHCTX "Software\Classes\\{{protocol}}\shell\open\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
  {{/each}}

  ; Create uninstaller
  WriteUninstaller "$INSTDIR\uninstall.exe"

  ; Save $INSTDIR in registry for future installations
  WriteRegStr SHCTX "${MANUPRODUCTKEY}" "" $INSTDIR

  !if "${INSTALLMODE}" == "both"
    ; Save install mode to be selected by default for the next installation such as updating
    ; or when uninstalling
    WriteRegStr SHCTX "${UNINSTKEY}" $MultiUser.InstallMode 1
  !endif

  ; Remove old main binary if it doesn't match new main binary name
  ReadRegStr $OldMainBinaryName SHCTX "${UNINSTKEY}" "MainBinaryName"
  ${If} $OldMainBinaryName != ""
  ${AndIf} $OldMainBinaryName != "${MAINBINARYNAME}.exe"
    Delete "$INSTDIR\$OldMainBinaryName"
  ${EndIf}

  ; Save current MAINBINARYNAME for future updates
  WriteRegStr SHCTX "${UNINSTKEY}" "MainBinaryName" "${MAINBINARYNAME}.exe"

  ; Registry information for add/remove programs
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayName" "${PRODUCTNAME}"
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayIcon" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\""
  WriteRegStr SHCTX "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr SHCTX "${UNINSTKEY}" "Publisher" "${MANUFACTURER}"
  WriteRegStr SHCTX "${UNINSTKEY}" "InstallLocation" "$\"$INSTDIR$\""
  WriteRegStr SHCTX "${UNINSTKEY}" "UninstallString" "$\"$INSTDIR\uninstall.exe$\""
  WriteRegDWORD SHCTX "${UNINSTKEY}" "NoModify" "1"
  WriteRegDWORD SHCTX "${UNINSTKEY}" "NoRepair" "1"

  ${GetSize} "$INSTDIR" "/M=uninstall.exe /S=0K /G=0" $InstalledSize $InstalledFileCount $InstalledDirCount
  IntOp $InstalledSize $InstalledSize + ${ESTIMATEDSIZE}
  IntFmt $InstalledSize "0x%08X" $InstalledSize
  WriteRegDWORD SHCTX "${UNINSTKEY}" "EstimatedSize" "$InstalledSize"

  !if "${HOMEPAGE}" != ""
    WriteRegStr SHCTX "${UNINSTKEY}" "URLInfoAbout" "${HOMEPAGE}"
    WriteRegStr SHCTX "${UNINSTKEY}" "URLUpdateInfo" "${HOMEPAGE}"
    WriteRegStr SHCTX "${UNINSTKEY}" "HelpLink" "${HOMEPAGE}"
  !endif

  ; Create start menu shortcut
  !insertmacro MUI_STARTMENU_WRITE_BEGIN Application
    Call CreateOrUpdateStartMenuShortcut
  !insertmacro MUI_STARTMENU_WRITE_END

  ; Create desktop shortcut: if it was asked for, or in silent and passive installers
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    Call CreateOrUpdateDesktopShortcut
  ${ElseIf} $KernoState == "new"
  ${AndIf} $KernoDesk = 1
    Call CreateOrUpdateDesktopShortcut
  ${EndIf}

  ; Windows keeps the icons it has already seen: tell it that they may be new
  System::Call "shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)"
  SetDetailsPrint both

  ; Kerno: download the AI model chosen in the installer
  Call KernoDownloadModel

  !ifmacrodef NSIS_HOOK_POSTINSTALL
    !insertmacro NSIS_HOOK_POSTINSTALL
  !endif

  ; Auto close this page for passive mode
  ${If} $PassiveMode = 1
    SetAutoClose true
  ${EndIf}
SectionEnd

; Arguments passed with the `/ARGS` flag,
; forwarded to the app when it is started by the installer
Var LaunchArgs

Function .onInstSuccess
  ; Check for `/R` flag only in silent and passive installers because
  ; GUI installer has a toggle for the user to (re)start the app
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    ${GetParameters} $InstallerArgs
    ${GetOptions} $InstallerArgs "/R" $LaunchArgs
    ${IfNot} ${Errors}
      ${GetOptions} $InstallerArgs "/ARGS" $LaunchArgs
      ; this installer never runs as administrator, so Kerno opens as the same person
      Exec '"$INSTDIR\${MAINBINARYNAME}.exe" $LaunchArgs'
    ${EndIf}
  ${EndIf}
FunctionEnd

Function un.onInit
  !insertmacro SetContext

  !if "${INSTALLMODE}" == "both"
    !insertmacro MULTIUSER_UNINIT
  !endif

  !insertmacro MUI_UNGETLANGUAGE

  ${un.GetParameters} $InstallerArgs
  ${GetOptions} $InstallerArgs "/P" $PassiveMode
  ${IfNot} ${Errors}
    StrCpy $PassiveMode 1
  ${EndIf}

  ${GetOptions} $InstallerArgs "/UPDATE" $UpdateMode
  ${IfNot} ${Errors}
    StrCpy $UpdateMode 1
  ${EndIf}

  ; Delete app data without user interaction (e.g. in silent or passive mode),
  ; also pre-checks the `Delete app data` check box in interactive mode
  ${GetOptions} $InstallerArgs "/DELETEAPPDATA" $DeleteAppDataCheckboxState
  ${IfNot} ${Errors}
    StrCpy $DeleteAppDataCheckboxState 1
  ${EndIf}
FunctionEnd

{{#if deep_link_protocols}}
; Command a deep link protocol is registered to open,
; used to check whether the protocol belongs to this app
Var DeepLinkCommand
{{/if}}

Section Uninstall

  !ifmacrodef NSIS_HOOK_PREUNINSTALL
    !insertmacro NSIS_HOOK_PREUNINSTALL
  !endif

  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"

  ; Delete the app directory and its content from disk
  ; Copy main executable
  Delete "$INSTDIR\${MAINBINARYNAME}.exe"

  ; Delete resources
  {{#each resources}}
    Delete "$INSTDIR\\{{this.[1]}}"
  {{/each}}

  ; Delete external binaries
  {{#each binaries}}
    Delete "$INSTDIR\\{{this}}"
  {{/each}}

  ; Delete app associations
  {{#each file_associations as |association| ~}}
    {{#each association.ext as |ext| ~}}
      !insertmacro APP_UNASSOCIATE "{{ext}}" "{{or association.name ext}}"
    {{/each}}
  {{/each}}

  ; Delete deep links
  {{#each deep_link_protocols as |protocol| ~}}
    ReadRegStr $DeepLinkCommand SHCTX "Software\Classes\\{{protocol}}\shell\open\command" ""
    ${If} $DeepLinkCommand == "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
      DeleteRegKey SHCTX "Software\Classes\\{{protocol}}"
    ${EndIf}
  {{/each}}


  ; Delete uninstaller
  Delete "$INSTDIR\uninstall.exe"

  {{#each resources_ancestors}}
  RMDir /REBOOTOK "$INSTDIR\\{{this}}"
  {{/each}}
  RMDir "$INSTDIR"

  ; Remove shortcuts if not updating
  ${If} $UpdateMode <> 1
    !insertmacro DeleteAppUserModelId

    ; Remove start menu shortcut
    !insertmacro MUI_STARTMENU_GETFOLDER Application $AppStartMenuFolder
    !insertmacro IsShortcutTarget "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro UnpinShortcut "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk"
      Delete "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk"
      RMDir "$SMPROGRAMS\$AppStartMenuFolder"
    ${EndIf}
    !insertmacro IsShortcutTarget "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro UnpinShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk"
      Delete "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    ${EndIf}

    ; Remove desktop shortcuts
    !insertmacro IsShortcutTarget "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    Pop $ShortcutTargetMatches
    ${If} $ShortcutTargetMatches = 1
      !insertmacro UnpinShortcut "$DESKTOP\${PRODUCTNAME}.lnk"
      Delete "$DESKTOP\${PRODUCTNAME}.lnk"
    ${EndIf}
  ${EndIf}

  ; Remove registry information for add/remove programs
  !if "${INSTALLMODE}" == "both"
    DeleteRegKey SHCTX "${UNINSTKEY}"
  !else if "${INSTALLMODE}" == "perMachine"
    DeleteRegKey HKLM "${UNINSTKEY}"
  !else
    DeleteRegKey HKCU "${UNINSTKEY}"
  !endif

  ; Removes the Autostart entry for ${PRODUCTNAME} from the HKCU Run key if it exists.
  ; This ensures the program does not launch automatically after uninstallation if it exists.
  ; If it doesn't exist, it does nothing.
  ; We do this when not updating (to preserve the registry value on updates)
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${PRODUCTNAME}"
  ${EndIf}

  ; Delete app data if the checkbox is selected
  ; and if not updating
  ${If} $DeleteAppDataCheckboxState = 1
  ${AndIf} $UpdateMode <> 1
    ; Clear the install location $INSTDIR from registry
    DeleteRegKey SHCTX "${MANUPRODUCTKEY}"
    DeleteRegKey /ifempty SHCTX "${MANUKEY}"

    ; Clear the install language from registry
    DeleteRegValue HKCU "${MANUPRODUCTKEY}" "Installer Language"
    DeleteRegKey /ifempty HKCU "${MANUPRODUCTKEY}"
    DeleteRegKey /ifempty HKCU "${MANUKEY}"

    SetShellVarContext current
    RmDir /r "$APPDATA\${BUNDLEID}"
    RmDir /r "$LOCALAPPDATA\${BUNDLEID}"
  ${EndIf}

  !ifmacrodef NSIS_HOOK_POSTUNINSTALL
    !insertmacro NSIS_HOOK_POSTUNINSTALL
  !endif

  ; Auto close if passive mode or updating
  ${If} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
    SetAutoClose true
  ${EndIf}
  SetAutoClose true
SectionEnd

!if "${INSTALLMODE}" == "both"
Function SetMultiUserInstallLocation
  ; MultiUser defaults to the installer's Program Files folder. Use the app's
  ; architecture when a native x64 installer contains a 32-bit application.
  !if "${ARCH}" == "x86"
    ${If} $MultiUser.InstallMode == "AllUsers"
      StrCpy $INSTDIR "$PROGRAMFILES32\${PRODUCTNAME}"
    ${EndIf}
  !endif

  Call RestorePreviousInstallLocation
FunctionEnd
!endif

Function RestorePreviousInstallLocation
  ; Install dir passed with `/D=` takes precedence
  ${If} $CmdLineInstallDir != ""
    StrCpy $INSTDIR $CmdLineInstallDir
    Return
  ${EndIf}

  Call GetPreviousInstallLocation
  StrCmp $PreviousInstallDir "" +2 0
    StrCpy $INSTDIR $PreviousInstallDir
FunctionEnd

Function GetPreviousInstallLocation
  ; The registered uninstaller path does not depend on the publisher, which may
  ; have changed since the previous installation. Strip its surrounding quotes.
  ReadRegStr $PreviousInstallDir SHCTX "${UNINSTKEY}" "UninstallString"
  StrCpy $PreviousInstallDir $PreviousInstallDir -1 1
  ${GetParent} $PreviousInstallDir $PreviousInstallDir
FunctionEnd

Function Skip
  Abort
FunctionEnd


Function SkipIfPassive
  ${IfThen} $PassiveMode = 1  ${|} Abort ${|}
FunctionEnd
Function un.SkipIfPassive
  ${IfThen} $PassiveMode = 1  ${|} Abort ${|}
FunctionEnd
