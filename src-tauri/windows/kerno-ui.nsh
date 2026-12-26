; The look of Kerno's installer and uninstaller: one white window with the blue
; panel on the left, big titles and its own buttons. Everything is measured in
; pixels of a screen at 100 % and scaled to the real one.
; The buttons are real buttons (keyboard, Enter and screen readers work): only
; their picture is ours, with the text drawn on top by Windows.

!define KUI_W 760
!define KUI_H 480
!define KUI_X 300
!define KUI_PW 136
!define KUI_SW 112
!define KUI_BLUE 0x0071E3
!define KUI_INK 0x1D1D1F
!define KUI_GREY 0x5F5F66

Var KDpi     ; dots per inch of the screen
Var KPic     ; which set of pictures: 100, 125, 150...
Var KPanel   ; the blue panel
Var KTitle   ; title of the page that shows progress
Var KF1      ; fonts: title, text, strong and small
Var KF2
Var KF3
Var KF4
Var KFb      ; font of the buttons
Var KHot     ; button under the mouse
Var KBit1    ; picture that each button has now
Var KBit2
Var KBit3
Var KDlg     ; page being shown

; pixels at 100 % -> pixels here
!macro KPx OUT V
  IntOp ${OUT} ${V} * $KDpi
  IntOp ${OUT} ${OUT} + 48
  IntOp ${OUT} ${OUT} / 96
!macroend
!define KPx "!insertmacro KPx"

; a label: x y width height, text, font, colour. Leaves it in $0
!macro KText X Y W H TEXT FONT COLOUR
  ${KPx} $1 ${X}
  ${KPx} $2 ${Y}
  ${KPx} $3 ${W}
  ${KPx} $4 ${H}
  ${NSD_CreateLabel} $1 $2 $3 $4 "${TEXT}"
  Pop $0
  SendMessage $0 ${WM_SETFONT} ${FONT} 1
  SetCtlColors $0 ${COLOUR} 0xFFFFFF
!macroend
!define KText "!insertmacro KText"

!macro KernoUI un
; ---------- the window ----------
Function ${un}KGuiInit
  StrCpy $KDpi 0
  System::Call "user32::GetDpiForWindow(p $HWNDPARENT) i .r0"
  ${If} $0 > 0
    StrCpy $KDpi $0
  ${Else}
    System::Call "user32::GetDC(p 0) p .r1"
    System::Call "gdi32::GetDeviceCaps(p r1, i 88) i .r0"
    System::Call "user32::ReleaseDC(p 0, p r1)"
    StrCpy $KDpi $0
  ${EndIf}
  ${If} $KDpi < 96
    StrCpy $KDpi 96
  ${EndIf}
  InitPluginsDir
  ${If} $KDpi <= 96
    !insertmacro KPics 100
  ${ElseIf} $KDpi <= 120
    !insertmacro KPics 125
  ${ElseIf} $KDpi <= 144
    !insertmacro KPics 150
  ${ElseIf} $KDpi <= 168
    !insertmacro KPics 175
  ${ElseIf} $KDpi <= 192
    !insertmacro KPics 200
  ${ElseIf} $KDpi <= 216
    !insertmacro KPics 225
  ${ElseIf} $KDpi <= 240
    !insertmacro KPics 250
  ${Else}
    !insertmacro KPics 300
  ${EndIf}

  ; heights in pixels, so that they match the window whatever the settings are
  !insertmacro KFont $KF1 27 600 "Segoe UI Semibold"
  !insertmacro KFont $KF2 15 400 "Segoe UI"
  !insertmacro KFont $KF3 15 600 "Segoe UI Semibold"
  !insertmacro KFont $KF4 13 400 "Segoe UI"
  !insertmacro KFont $KFb 14 600 "Segoe UI Semibold"

  ; everything that the classic wizard draws, out
  !insertmacro KHide 1028
  !insertmacro KHide 1256
  !insertmacro KHide 1034
  !insertmacro KHide 1035
  !insertmacro KHide 1036
  !insertmacro KHide 1037
  !insertmacro KHide 1038
  !insertmacro KHide 1039
  !insertmacro KHide 1045
  !insertmacro KHide 1046
  SetCtlColors $HWNDPARENT "" 0xFFFFFF

  ; size of the window with its frame, in the middle of the screen
  System::Call "*(i 0, i 0, i 0, i 0) p .r9"
  System::Call "user32::GetWindowRect(p $HWNDPARENT, p r9)"
  System::Call "*$9(i .r1, i .r2, i .r3, i .r4)"
  System::Call "user32::GetClientRect(p $HWNDPARENT, p r9)"
  System::Call "*$9(i, i, i .r5, i .r6)"
  IntOp $3 $3 - $1
  IntOp $3 $3 - $5
  IntOp $4 $4 - $2
  IntOp $4 $4 - $6
  ${KPx} $5 ${KUI_W}
  ${KPx} $6 ${KUI_H}
  IntOp $3 $3 + $5
  IntOp $4 $4 + $6
  System::Call "user32::SystemParametersInfoW(i 48, i 0, p r9, i 0)"
  System::Call "*$9(i .r1, i .r2, i .r5, i .r6)"
  System::Free $9
  IntOp $1 $1 + $5
  IntOp $1 $1 - $3
  IntOp $1 $1 / 2
  IntOp $2 $2 + $6
  IntOp $2 $2 - $4
  IntOp $2 $2 / 2
  System::Call "user32::SetWindowPos(p $HWNDPARENT, p 0, i r1, i r2, i r3, i r4, i 0x14)"

  ; the panel
  ${KPx} $3 ${KUI_X}
  ${KPx} $4 ${KUI_H}
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "Kerno", i 0x5400000E, i 0, i 0, i r3, i r4, p $HWNDPARENT, p 0, p 0, p 0) p .r0'
  StrCpy $KPanel $0
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\panel.bmp", i 0, i r3, i r4, i 0x10) p .r1'
  SendMessage $KPanel 0x172 0 $1

  ; where the pages go
  GetDlgItem $0 $HWNDPARENT 1018
  ${KPx} $1 ${KUI_X}
  IntOp $3 ${KUI_W} - ${KUI_X}
  ${KPx} $3 $3
  ${KPx} $4 384
  System::Call "user32::SetWindowPos(p r0, p 0, i r1, i 0, i r3, i r4, i 0x14)"

  !insertmacro KButton 1
  !insertmacro KButton 2
  !insertmacro KButton 3
  ; the dotted frame of the focus appears when Tab is used, not before
  SendMessage $HWNDPARENT 0x127 0x10001 0
FunctionEnd

; ---------- the buttons ----------
; $R0 button (1, 2 or 3), $R1 picture (p0, p1, s0, s1): draws its text on it
Function ${un}KPaint
  Push $0
  Push $1
  Push $2
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  GetDlgItem $0 $HWNDPARENT $R0
  StrCpy $5 $R1 1
  ${If} $5 == "p"
    ${KPx} $3 ${KUI_PW}
    StrCpy $6 0xFFFFFF
  ${Else}
    ${KPx} $3 ${KUI_SW}
    StrCpy $6 0x1F1D1D
  ${EndIf}
  ${KPx} $4 36
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\$R1.bmp", i 0, i r3, i r4, i 0x10) p .r1'
  System::Call "gdi32::CreateCompatibleDC(p 0) p .r2"
  System::Call "gdi32::SelectObject(p r2, p r1) p .r5"
  System::Call "gdi32::SelectObject(p r2, p $KFb) p .r7"
  System::Call "gdi32::SetBkMode(p r2, i 1)"
  System::Call "gdi32::SetTextColor(p r2, i r6)"
  System::Call "user32::GetWindowTextW(p r0, w .r6, i 200)"
  System::Call "*(i 0, i 0, i r3, i r4) p .r8"
  System::Call "user32::DrawTextW(p r2, w r6, i -1, p r8, i 0x25)"
  System::Free $8
  System::Call "gdi32::SelectObject(p r2, p r7)"
  System::Call "gdi32::SelectObject(p r2, p r5)"
  System::Call "gdi32::DeleteDC(p r2)"
  SendMessage $0 0xF7 0 $1
  ${If} $R0 = 1
    StrCpy $2 $KBit1
    StrCpy $KBit1 $1
  ${ElseIf} $R0 = 2
    StrCpy $2 $KBit2
    StrCpy $KBit2 $1
  ${Else}
    StrCpy $2 $KBit3
    StrCpy $KBit3 $1
  ${EndIf}
  ${If} $2 != ""
    System::Call "gdi32::DeleteObject(p r2)"
  ${EndIf}
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

; $R0 button, $R2 text ("" hides it): the blue one on the right, the other beside
Function ${un}KSet
  GetDlgItem $0 $HWNDPARENT $R0
  ${If} $R2 == ""
    ShowWindow $0 0
    Return
  ${EndIf}
  SendMessage $0 ${WM_SETTEXT} 0 "STR:$R2"
  EnableWindow $0 1
  ShowWindow $0 5
  StrCpy $R1 "s0"
  ${If} $R0 = 1
    StrCpy $R1 "p0"
  ${EndIf}
  Call ${un}KPaint
FunctionEnd

; the button under the mouse, a little darker
Function ${un}KHover
  System::Call "*(i 0, i 0) p .r9"
  System::Call "user32::GetCursorPos(p r9)"
  System::Call "*$9(l .r1)"
  System::Free $9
  System::Call "user32::WindowFromPoint(l r1) p .r2"
  StrCpy $3 0
  GetDlgItem $0 $HWNDPARENT 1
  ${If} $2 P= $0
    StrCpy $3 1
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 2
  ${If} $2 P= $0
    StrCpy $3 2
  ${EndIf}
  GetDlgItem $0 $HWNDPARENT 3
  ${If} $2 P= $0
    StrCpy $3 3
  ${EndIf}
  ${If} $3 = $KHot
    Return
  ${EndIf}
  StrCpy $4 $KHot
  StrCpy $KHot $3
  ${If} $4 > 0
    StrCpy $R0 $4
    StrCpy $R1 "s0"
    ${If} $4 = 1
      StrCpy $R1 "p0"
    ${EndIf}
    Call ${un}KPaint
  ${EndIf}
  ${If} $3 > 0
    StrCpy $R0 $3
    StrCpy $R1 "s1"
    ${If} $3 = 1
      StrCpy $R1 "p1"
    ${EndIf}
    Call ${un}KPaint
  ${EndIf}
FunctionEnd

; a white page, with the title $R3 and the text $R4 under it
Function ${un}KPage
  nsDialogs::Create 1018
  Pop $KDlg
  SetCtlColors $KDlg "" 0xFFFFFF
  StrCpy $KHot 0
  ${KText} 48 60 372 38 "$R3" $KF1 ${KUI_INK}
  ${KText} 48 104 372 66 "$R4" $KF2 ${KUI_GREY}
  GetFunctionAddress $0 ${un}KHover
  nsDialogs::CreateTimer $0 60
FunctionEnd

Function ${un}KPageEnd
  GetFunctionAddress $0 ${un}KHover
  nsDialogs::KillTimer $0
FunctionEnd

; the page that shows progress: the same bar as in Kerno, thin and blue
Function ${un}KProgress
  FindWindow $5 "#32770" "" $HWNDPARENT
  IntOp $3 ${KUI_W} - ${KUI_X}
  ${KPx} $3 $3
  ${KPx} $4 384
  System::Call "user32::SetWindowPos(p r5, p 0, i 0, i 0, i r3, i r4, i 0x16)"
  SetCtlColors $5 "" 0xFFFFFF
  GetDlgItem $0 $5 1016
  ShowWindow $0 0
  GetDlgItem $0 $5 1027
  ShowWindow $0 0

  ${KPx} $1 48
  ${KPx} $2 60
  ${KPx} $3 372
  ${KPx} $4 38
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "$R3", i 0x50000080, i r1, i r2, i r3, i r4, p r5, p 0, p 0, p 0) p .r0'
  StrCpy $KTitle $0
  SendMessage $0 ${WM_SETFONT} $KF1 1
  SetCtlColors $0 ${KUI_INK} 0xFFFFFF
  ${KPx} $2 104
  ${KPx} $4 48
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "$R4", i 0x50000080, i r1, i r2, i r3, i r4, p r5, p 0, p 0, p 0) p .r0'
  SendMessage $0 ${WM_SETFONT} $KF2 1
  SetCtlColors $0 ${KUI_GREY} 0xFFFFFF

  GetDlgItem $6 $5 1004
  System::Call 'uxtheme::SetWindowTheme(p r6, w " ", w " ")'
  System::Call "user32::GetWindowLongW(p r6, i -20) i .r7"
  IntOp $7 $7 & 0xFFFDFDFF
  System::Call "user32::SetWindowLongW(p r6, i -20, i r7)"
  System::Call "user32::GetWindowLongW(p r6, i -16) i .r7"
  IntOp $7 $7 & 0xFF7FFFFF
  IntOp $7 $7 | 1
  System::Call "user32::SetWindowLongW(p r6, i -16, i r7)"
  SendMessage $6 0x409 0 0xE37100
  SendMessage $6 0x2001 0 0xEDE8E8
  ${KPx} $2 206
  ${KPx} $4 6
  System::Call "user32::SetWindowPos(p r6, p 0, i r1, i r2, i r3, i r4, i 0x34)"

  GetDlgItem $6 $5 1006
  ${KPx} $2 224
  ${KPx} $4 40
  System::Call "user32::SetWindowPos(p r6, p 0, i r1, i r2, i r3, i r4, i 0x14)"
  SendMessage $6 ${WM_SETFONT} $KF4 1
  SetCtlColors $6 ${KUI_GREY} 0xFFFFFF

  StrCpy $R2 ""
  StrCpy $R0 1
  Call ${un}KSet
  StrCpy $R0 2
  Call ${un}KSet
  StrCpy $R0 3
  Call ${un}KSet
FunctionEnd
!macroend

!macro KPics S
  StrCpy $KPic ${S}
  File "/oname=$PLUGINSDIR\panel.bmp" "${KDIR}ui-panel-${S}.bmp"
  File "/oname=$PLUGINSDIR\p0.bmp" "${KDIR}ui-p0-${S}.bmp"
  File "/oname=$PLUGINSDIR\p1.bmp" "${KDIR}ui-p1-${S}.bmp"
  File "/oname=$PLUGINSDIR\s0.bmp" "${KDIR}ui-s0-${S}.bmp"
  File "/oname=$PLUGINSDIR\s1.bmp" "${KDIR}ui-s1-${S}.bmp"
!macroend

!macro KFont OUT PX WEIGHT NAME
  ${KPx} $1 ${PX}
  IntOp $1 0 - $1
  System::Call 'gdi32::CreateFontW(i r1, i 0, i 0, i 0, i ${WEIGHT}, i 0, i 0, i 0, i 1, i 0, i 0, i 5, i 0, w "${NAME}") p .s'
  Pop ${OUT}
!macroend

!macro KHide ID
  GetDlgItem $0 $HWNDPARENT ${ID}
  ShowWindow $0 0
!macroend

; The button is 3 pixels bigger on each side and that edge, which Windows draws
; in its own style, is cut off and also covered with white strips.
!macro KStrip X Y W H
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "", i 0x54000006, i ${X}, i ${Y}, i ${W}, i ${H}, p $HWNDPARENT, p 0, p 0, p 0) p .s'
  Pop $R9
  System::Call "user32::SetWindowPos(p $R9, p 0, i 0, i 0, i 0, i 0, i 0x13)"
!macroend
!macro KButton ID
  GetDlgItem $0 $HWNDPARENT ${ID}
  System::Call 'uxtheme::SetWindowTheme(p r0, w " ", w " ")'
  System::Call "user32::GetWindowLongW(p r0, i -16) i .r7"
  IntOp $7 $7 | 0x04008080
  System::Call "user32::SetWindowLongW(p r0, i -16, i r7)"
  !if ${ID} == 1
    ${KPx} $3 ${KUI_PW}
    IntOp $1 ${KUI_W} - 40
    IntOp $1 $1 - ${KUI_PW}
    ${KPx} $1 $1
  !else
    ${KPx} $3 ${KUI_SW}
    IntOp $1 ${KUI_W} - 52
    IntOp $1 $1 - ${KUI_PW}
    IntOp $1 $1 - ${KUI_SW}
    ${KPx} $1 $1
  !endif
  ${KPx} $4 36
  IntOp $2 ${KUI_H} - 76
  ${KPx} $2 $2
  IntOp $1 $1 - 3
  IntOp $2 $2 - 3
  IntOp $5 $3 + 6
  IntOp $6 $4 + 6
  System::Call "user32::SetWindowPos(p r0, p 0, i r1, i r2, i r5, i r6, i 0x14)"
  IntOp $R7 $1 + $3
  IntOp $R7 $R7 + 3
  IntOp $R8 $2 + $4
  IntOp $R8 $R8 + 3
  !insertmacro KStrip r1 r2 r5 3
  !insertmacro KStrip r1 R8 r5 3
  !insertmacro KStrip r1 r2 3 r6
  !insertmacro KStrip R7 r2 3 r6
  IntOp $3 $3 + 3
  IntOp $4 $4 + 3
  System::Call "gdi32::CreateRectRgn(i 3, i 3, i r3, i r4) p .r8"
  System::Call "user32::SetWindowRgn(p r0, p r8, i 1)"
!macroend
