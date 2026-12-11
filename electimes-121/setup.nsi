Unicode true
!include "MUI2.nsh"
Name "전기신문 오피스 1.0.21 누적 업데이트"
OutFile "ElectimesOffice-Update-1.0.21-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\ElectimesOffice"
InstallDirRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ElectimesOffice" "InstallLocation"
SetCompressor zlib
VIProductVersion "1.0.21.0"
VIAddVersionKey "ProductName" "전기신문 오피스"
VIAddVersionKey "FileDescription" "전기신문 오피스 누적 업데이트"
VIAddVersionKey "FileVersion" "1.0.21"
VIAddVersionKey "LegalCopyright" "See bundled product notices"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_LANGUAGE "Korean"
Section
  IfFileExists "$INSTDIR\Electimes Office.exe" 0 wrong
  IfFileExists "$INSTDIR\resources\app.asar" 0 wrong
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  File "release.json"
  File "apply.ps1"
  SetOutPath "$PLUGINSDIR\payload"
  File /r "payload\*"
  SetOutPath "$PLUGINSDIR"
  DetailPrint "파일 확인 및 업데이트 중"
  ClearErrors
  ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$PLUGINSDIR\apply.ps1" -InstallDir "$INSTDIR"' $0
  IfErrors failure
  StrCmp $0 4 wrong
  StrCmp $0 5 busy
  StrCmp $0 0 0 failure
  ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ElectimesOffice" "InstallLocation"
  StrCmp $1 "$INSTDIR" 0 done
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ElectimesOffice" "DisplayVersion" "1.0.21"
  Goto done
wrong:
  MessageBox MB_OK|MB_ICONSTOP "전기신문 오피스 1.0.18~1.0.21 설치 폴더를 선택해 주세요." /SD IDOK
  SetErrorLevel 4
  Abort
busy:
  MessageBox MB_OK|MB_ICONEXCLAMATION "전기신문 오피스를 완전히 종료하고 다시 실행해 주세요. 설치 폴더의 쓰기 권한도 확인해 주세요." /SD IDOK
  SetErrorLevel 5
  Abort
failure:
  MessageBox MB_OK|MB_ICONSTOP "업데이트를 완료하지 못했습니다. 오류 기록은 임시 폴더의 ElectimesOffice-Update-121.log에서 확인할 수 있습니다." /SD IDOK
  SetErrorLevel 6
  Abort
done:
SectionEnd
