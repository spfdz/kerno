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

; Installer sidebar image
!if "${SIDEBARIMAGE}" != ""
  !define MUI_WELCOMEFINISHPAGE_BITMAP "${SIDEBARIMAGE}"
  ; Kerno: pixel-exact images for each screen scale live next to sidebar.bmp
  !searchreplace KDIR "${SIDEBARIMAGE}" "sidebar.bmp" ""
  !define KERNO_CRISP
!endif

; Enable header images for installer and uninstaller pages when either image is configured.
!if "${HEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE
!else if "${UNINSTALLERHEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE
!endif

; Installer header image
!if "${HEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE_BITMAP "${HEADERIMAGE}"
  ; Kerno: logo on the right, page titles on the left
  !define MUI_HEADERIMAGE_RIGHT
!endif

; Uninstaller header image
!if "${UNINSTALLERHEADERIMAGE}" != ""
  !define MUI_HEADERIMAGE_UNBITMAP "${UNINSTALLERHEADERIMAGE}"
!endif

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
; 1. Welcome Page
; Kerno: own welcome texts
!define MUI_WELCOMEPAGE_TITLE "$(kernoWelcomeTitle)"
!define MUI_WELCOMEPAGE_TEXT "$(kernoWelcomeText)"
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!ifdef KERNO_CRISP
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW KernoWelcomeShow
  !define MUI_CUSTOMFUNCTION_GUIINIT KernoGuiInit
!endif
!insertmacro MUI_PAGE_WELCOME

; 2. License Page (if defined)
!if "${LICENSE}" != ""
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !insertmacro MUI_PAGE_LICENSE "${LICENSE}"
!endif

; 3. Install mode (if it is set to `both`)
!if "${INSTALLMODE}" == "both"
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !insertmacro MULTIUSER_PAGE_INSTALLMODE
!endif

; 4. Custom page to ask user if he wants to reinstall/uninstall
;    only if a previous installation was detected
!include "pages\reinstall.nsh"
; Kerno: "Local AI" page of the installer.
; Recommends a model from the computer's RAM and downloads it during setup
; with Windows' own curl, into the folder where Kerno looks for models.
; If the download cannot finish, Kerno resumes it the first time it opens.

!include nsDialogs.nsh
!include WinMessages.nsh

Var KernoRAM
Var KernoModel
Var KernoRec
Var KernoR1
Var KernoR2
Var KernoR3

!define KERNO_MODELS "$LOCALAPPDATA\${BUNDLEID}\models"
!define KERNO_BIG_FILE "Qwen3-4B-Instruct-2507-Q4_K_M"
!define KERNO_BIG_URL "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
!define KERNO_BIG_MB 2380
!define KERNO_SMALL_FILE "Qwen3-1.7B-Q4_K_M"
!define KERNO_SMALL_URL "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf"
!define KERNO_SMALL_MB 1060

Function KernoReadRAM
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
  ${If} $KernoRAM >= 8
    StrCpy $KernoRec "avanzado"
  ${Else}
    StrCpy $KernoRec "ligero"
  ${EndIf}
  ${If} $KernoModel == ""
    StrCpy $KernoModel $KernoRec
  ${EndIf}
FunctionEnd

Function KernoAIPage
  ${If} $PassiveMode = 1
  ${OrIf} $UpdateMode = 1
    Abort
  ${EndIf}
  ; A model is already there (reinstall or update): nothing to ask.
  ${If} ${FileExists} "${KERNO_MODELS}\${KERNO_BIG_FILE}.gguf"
  ${OrIf} ${FileExists} "${KERNO_MODELS}\${KERNO_SMALL_FILE}.gguf"
    StrCpy $KernoModel "none"
    Abort
  ${EndIf}
  Call KernoReadRAM
  !insertmacro MUI_HEADER_TEXT "$(kernoAITitle)" "$(kernoAISub)"
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  CreateFont $3 "Segoe UI" 9 700

  ${NSD_CreateLabel} 0 0 100% 22u "$(kernoAIIntro) $KernoRAM GB."
  Pop $0

  StrCpy $4 ""
  ${If} $KernoRec == "avanzado"
    StrCpy $4 "   ·   $(kernoAIRec)"
  ${EndIf}
  ${NSD_CreateRadioButton} 0 28u 100% 12u "$(kernoAIBig)$4"
  Pop $KernoR1
  SendMessage $KernoR1 ${WM_SETFONT} $3 1
  ${NSD_CreateLabel} 12u 41u 95% 10u "$(kernoAIBigSub)"
  Pop $0

  StrCpy $4 ""
  ${If} $KernoRec == "ligero"
    StrCpy $4 "   ·   $(kernoAIRec)"
  ${EndIf}
  ${NSD_CreateRadioButton} 0 58u 100% 12u "$(kernoAISmall)$4"
  Pop $KernoR2
  SendMessage $KernoR2 ${WM_SETFONT} $3 1
  ${NSD_CreateLabel} 12u 71u 95% 10u "$(kernoAISmallSub)"
  Pop $0

  ${NSD_CreateRadioButton} 0 88u 100% 12u "$(kernoAINone)"
  Pop $KernoR3
  SendMessage $KernoR3 ${WM_SETFONT} $3 1
  ${NSD_CreateLabel} 12u 101u 95% 10u "$(kernoAINoneSub)"
  Pop $0

  ${NSD_CreateLabel} 0 122u 100% 20u "$(kernoAIFoot)"
  Pop $0
  SetCtlColors $0 808086 transparent

  ${If} $KernoModel == "avanzado"
    ${NSD_Check} $KernoR1
  ${ElseIf} $KernoModel == "none"
    ${NSD_Check} $KernoR3
  ${Else}
    ${NSD_Check} $KernoR2
  ${EndIf}
  nsDialogs::Show
FunctionEnd

Function KernoAIPageLeave
  ${NSD_GetState} $KernoR1 $0
  ${NSD_GetState} $KernoR3 $1
  ${If} $0 == ${BST_CHECKED}
    StrCpy $KernoModel "avanzado"
  ${ElseIf} $1 == ${BST_CHECKED}
    StrCpy $KernoModel "none"
  ${Else}
    StrCpy $KernoModel "ligero"
  ${EndIf}
FunctionEnd

; Runs inside the install section, after the app files are in place.
Function KernoDownloadModel
  ${If} $KernoModel == ""
  ${OrIf} $KernoModel == "none"
    Return
  ${EndIf}
  ${If} $KernoModel == "avanzado"
    StrCpy $R1 "${KERNO_BIG_FILE}"
    StrCpy $R2 "${KERNO_BIG_URL}"
    StrCpy $R3 ${KERNO_BIG_MB}
  ${Else}
    StrCpy $R1 "${KERNO_SMALL_FILE}"
    StrCpy $R2 "${KERNO_SMALL_URL}"
    StrCpy $R3 ${KERNO_SMALL_MB}
  ${EndIf}
  StrCpy $R0 "${KERNO_MODELS}"
  CreateDirectory "$R0"
  ; Kerno reads this on first launch: it selects the model and, if needed,
  ; finishes the download itself.
  FileOpen $0 "$R0\choice.txt" w
  FileWrite $0 "$KernoModel"
  FileClose $0
  ${If} ${FileExists} "$R0\$R1.gguf"
    Return
  ${EndIf}
  ${IfNot} ${FileExists} "$SYSDIR\curl.exe"
    DetailPrint "$(kernoDlLater)"
    Return
  ${EndIf}

  Delete "$R0\dl-ok.flag"
  Delete "$R0\dl-fail.flag"
  ExecShell "open" "$SYSDIR\cmd.exe" '/c ""$SYSDIR\curl.exe" -L --fail --silent --retry 3 --retry-delay 2 --connect-timeout 20 -C - -o "$R0\$R1.part" "$R2" && move /y "$R0\$R1.part" "$R0\$R1.gguf" >nul && type nul > "$R0\dl-ok.flag" || type nul > "$R0\dl-fail.flag""' SW_HIDE

  FindWindow $5 "#32770" "" $HWNDPARENT
  GetDlgItem $6 $5 1004
  SendMessage $6 ${PBM_SETRANGE32} 0 1000
  DetailPrint "$(kernoDlStart)"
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
    System::Call 'kernel32::CreateFileW(w "$R0\$R1.part", i 0x80, i 7, p 0, i 3, i 0, p 0) p.r7'
    ${If} $7 P<> -1
      System::Call 'kernel32::GetFileSizeEx(p r7, *l .r8)'
      System::Call 'kernel32::CloseHandle(p r7)'
      System::Int64Op $8 / 1048576
      Pop $8
    ${EndIf}
    IntOp $4 $8 * 1000
    IntOp $4 $4 / $R3
    ${If} $4 > 995
      StrCpy $4 995
    ${EndIf}
    SendMessage $6 ${PBM_SETPOS} $4 0
    IntOp $2 $4 / 10
    DetailPrint "$(kernoDlProgress) $8 MB / $R3 MB  ($2 %)"
  ${Loop}
  SetDetailsPrint both
  Delete "$R0\dl-ok.flag"
  ${If} ${FileExists} "$R0\dl-fail.flag"
    Delete "$R0\dl-fail.flag"
    DetailPrint "$(kernoDlLater)"
  ${Else}
    SendMessage $6 ${PBM_SETPOS} 1000 0
    DetailPrint "$(kernoDlDone)"
  ${EndIf}
FunctionEnd

Page custom PageReinstall PageLeaveReinstall

; 5. Choose install directory page
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!insertmacro MUI_PAGE_DIRECTORY

; Kerno: choose the local AI model
Page custom KernoAIPage KernoAIPageLeave

; 6. Start menu shortcut page
!if "${STARTMENUFOLDER}" != ""
  !define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
  !define MUI_STARTMENUPAGE_DEFAULTFOLDER "${STARTMENUFOLDER}"
!else
  !define MUI_PAGE_CUSTOMFUNCTION_PRE Skip
!endif
!insertmacro MUI_PAGE_STARTMENU Application $AppStartMenuFolder

; 7. Installation page
!insertmacro MUI_PAGE_INSTFILES

; 8. Finish page
;
; Don't auto jump to finish page after installation page,
; because the installation page has useful info that can be used debug any issues with the installer.
!define MUI_FINISHPAGE_NOAUTOCLOSE
; Use show readme button in the finish page as a button create a desktop shortcut
!define MUI_FINISHPAGE_SHOWREADME
!define MUI_FINISHPAGE_SHOWREADME_TEXT "$(createDesktop)"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION CreateOrUpdateDesktopShortcut
; Show run app after installation.
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION RunMainBinary
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
; Allow hooks to `!undef` or redefine the finish page defines above
!ifmacrodef NSIS_HOOK_PREFINISHPAGE
  !insertmacro NSIS_HOOK_PREFINISHPAGE
!endif
!define MUI_FINISHPAGE_TITLE "$(kernoFinishTitle)"
!define MUI_FINISHPAGE_TEXT "$(kernoFinishText)"
!ifdef KERNO_CRISP
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW KernoFinishShow
!endif
!insertmacro MUI_PAGE_FINISH

Function RunMainBinary
  nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" ""
FunctionEnd

; Uninstaller Pages
; 1. Confirm uninstall page
!include "pages\uninstall-confirm.nsh"
!define MUI_PAGE_CUSTOMFUNCTION_SHOW un.ConfirmShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE un.ConfirmLeave
!define MUI_PAGE_CUSTOMFUNCTION_PRE un.SkipIfPassive
!insertmacro MUI_UNPAGE_CONFIRM

; 2. Uninstalling Page
!insertmacro MUI_UNPAGE_INSTFILES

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
LangString kernoWelcomeTitle ${LANG_SPANISH} "Te damos la bienvenida a Kerno"
LangString kernoWelcomeText ${LANG_SPANISH} "Notas rápidas y privadas que ordenan solas tus tareas, fechas e ideas, y convierten lo que aprendes en tarjetas de repaso.$\r$\n$\r$\nSin cuentas y sin servidores: tus notas se quedan en este ordenador.$\r$\n$\r$\nLa instalación tarda unos segundos. Pulsa Siguiente para continuar."
LangString kernoFinishTitle ${LANG_SPANISH} "Kerno está listo"
LangString kernoFinishText ${LANG_SPANISH} "Kerno se ha instalado en tu ordenador.$\r$\n$\r$\nPara usar la IA local, ábrela en Ajustes › IA local. Solo hay que descargarla una vez."
LangString kernoAITitle ${LANG_SPANISH} "IA local"
LangString kernoAISub ${LANG_SPANISH} "Elige el modelo que usará Kerno. Funciona sin internet."
LangString kernoAIIntro ${LANG_SPANISH} "La IA de Kerno funciona dentro de tu ordenador: tus notas nunca salen de él. Hemos marcado el modelo que mejor va con tu equipo. Este ordenador tiene"
LangString kernoAIRec ${LANG_SPANISH} "Recomendado"
LangString kernoAIBig ${LANG_SPANISH} "Avanzado · Qwen3 4B · 2,5 GB"
LangString kernoAIBigSub ${LANG_SPANISH} "Más preciso, sobre todo con textos largos. Para 8 GB de RAM o más."
LangString kernoAISmall ${LANG_SPANISH} "Ligero · Qwen3 1.7B · 1,1 GB"
LangString kernoAISmallSub ${LANG_SPANISH} "Rápido y ligero. Para ordenadores con 4 GB de RAM o más."
LangString kernoAINone ${LANG_SPANISH} "Ahora no"
LangString kernoAINoneSub ${LANG_SPANISH} "Puedes activarla cuando quieras en Ajustes › IA local."
LangString kernoAIFoot ${LANG_SPANISH} "El modelo se descarga una sola vez durante la instalación. Puede tardar unos minutos según tu conexión."
LangString kernoDlStart ${LANG_SPANISH} "Descargando la IA local…"
LangString kernoDlProgress ${LANG_SPANISH} "Descargando la IA local:"
LangString kernoDlDone ${LANG_SPANISH} "IA local lista."
LangString kernoDlLater ${LANG_SPANISH} "La IA local terminará de descargarse la primera vez que abras Kerno."
!endif
!ifdef LANG_ENGLISH
LangString kernoWelcomeTitle ${LANG_ENGLISH} "Welcome to Kerno"
LangString kernoWelcomeText ${LANG_ENGLISH} "Fast, private notes that organize your tasks, dates and ideas on their own, and turn what you learn into flashcards.$\r$\n$\r$\nNo accounts and no servers: your notes stay on this computer.$\r$\n$\r$\nSetup takes a few seconds. Click Next to continue."
LangString kernoFinishTitle ${LANG_ENGLISH} "Kerno is ready"
LangString kernoFinishText ${LANG_ENGLISH} "Kerno has been installed on your computer.$\r$\n$\r$\nTo use the local AI, open Settings › Local AI. You only need to download it once."
LangString kernoAITitle ${LANG_ENGLISH} "Local AI"
LangString kernoAISub ${LANG_ENGLISH} "Choose the model Kerno will use. It works offline."
LangString kernoAIIntro ${LANG_ENGLISH} "Kerno's AI runs inside your computer: your notes never leave it. We have selected the model that suits your computer best. This computer has"
LangString kernoAIRec ${LANG_ENGLISH} "Recommended"
LangString kernoAIBig ${LANG_ENGLISH} "Advanced · Qwen3 4B · 2.5 GB"
LangString kernoAIBigSub ${LANG_ENGLISH} "More accurate, especially with long texts. For 8 GB of RAM or more."
LangString kernoAISmall ${LANG_ENGLISH} "Light · Qwen3 1.7B · 1.1 GB"
LangString kernoAISmallSub ${LANG_ENGLISH} "Fast and light. For computers with 4 GB of RAM or more."
LangString kernoAINone ${LANG_ENGLISH} "Not now"
LangString kernoAINoneSub ${LANG_ENGLISH} "You can turn it on any time in Settings › Local AI."
LangString kernoAIFoot ${LANG_ENGLISH} "The model is downloaded only once, during setup. It may take a few minutes depending on your connection."
LangString kernoDlStart ${LANG_ENGLISH} "Downloading the local AI…"
LangString kernoDlProgress ${LANG_ENGLISH} "Downloading the local AI:"
LangString kernoDlDone ${LANG_ENGLISH} "Local AI ready."
LangString kernoDlLater ${LANG_ENGLISH} "The local AI will finish downloading the first time you open Kerno."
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
  SetOutPath $INSTDIR

  !ifmacrodef NSIS_HOOK_PREINSTALL
    !insertmacro NSIS_HOOK_PREINSTALL
  !endif

  !insertmacro CheckIfAppIsRunning "$INSTDIR\${MAINBINARYNAME}.exe" "${PRODUCTNAME}"

  ; Copy main executable
  File "${MAINBINARYSRCPATH}"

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

  ; Create desktop shortcut for silent and passive installers
  ; because finish page will be skipped
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    Call CreateOrUpdateDesktopShortcut
  ${EndIf}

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
      nsis_tauri_utils::RunAsUser "$INSTDIR\${MAINBINARYNAME}.exe" "$LaunchArgs"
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


; ---------- Kerno: crisp images on scaled screens ----------
; Windows stretches bitmaps with a rough filter, which makes the logo look
; blurry at 125 % or 150 %. Instead, measure the real size of each image
; control and load the bitmap rendered for that exact size.
!ifdef KERNO_CRISP
!macro KernoMeasure HWND
  System::Call "*(i 0, i 0, i 0, i 0) p.r1"
  System::Call "user32::GetClientRect(p ${HWND}, p r1)"
  System::Call "*$1(i, i, i .r2, i .r3)"
  System::Free $1
!macroend
!macro KernoSide HWND OLDBMP
  !insertmacro KernoMeasure ${HWND}
  ${If} $3 <= 314
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside314.bmp"
  ${ElseIf} $3 <= 353
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside353.bmp"
  ${ElseIf} $3 <= 393
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside393.bmp"
  ${ElseIf} $3 <= 432
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside432.bmp"
  ${ElseIf} $3 <= 471
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside471.bmp"
  ${ElseIf} $3 <= 510
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside510.bmp"
  ${ElseIf} $3 <= 550
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside550.bmp"
  ${Else}
    File "/oname=$PLUGINSDIR\kside.bmp" "${KDIR}kside628.bmp"
  ${EndIf}
  ${If} $3 > 0
    ${NSD_FreeImage} ${OLDBMP}
    ${NSD_SetImage} ${HWND} "$PLUGINSDIR\kside.bmp" ${OLDBMP}
  ${EndIf}
!macroend
Function KernoWelcomeShow
  !insertmacro KernoSide $mui.WelcomePage.Image $mui.WelcomePage.Image.Bitmap
FunctionEnd
Function KernoFinishShow
  !insertmacro KernoSide $mui.FinishPage.Image $mui.FinishPage.Image.Bitmap
FunctionEnd
Function KernoGuiInit
  GetDlgItem $0 $HWNDPARENT 1046
  ${If} $0 != 0
    !insertmacro KernoMeasure $0
    ${If} $3 <= 57
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead57.bmp"
    ${ElseIf} $3 <= 64
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead64.bmp"
    ${ElseIf} $3 <= 71
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead71.bmp"
    ${ElseIf} $3 <= 78
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead78.bmp"
    ${ElseIf} $3 <= 86
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead86.bmp"
    ${ElseIf} $3 <= 100
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead100.bmp"
    ${Else}
      File "/oname=$PLUGINSDIR\khead.bmp" "${KDIR}khead114.bmp"
    ${EndIf}
    ${If} $3 > 0
      SetBrandingImage /IMGID=1046 "$PLUGINSDIR\khead.bmp"
    ${EndIf}
  ${EndIf}
FunctionEnd
!endif

Function SkipIfPassive
  ${IfThen} $PassiveMode = 1  ${|} Abort ${|}
FunctionEnd
Function un.SkipIfPassive
  ${IfThen} $PassiveMode = 1  ${|} Abort ${|}
FunctionEnd
