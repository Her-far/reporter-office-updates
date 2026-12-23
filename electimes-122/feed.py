import hashlib
import json
from pathlib import Path
patch = Path('ElectimesOffice-Update-1.0.22-x64.exe')
feed = {
    'product': 'electimes-office', 'platform': 'win32-x64',
    'version': '1.0.22', 'build': 122, 'minBuild': 118, 'maxBuild': 121,
    'notes': [
        'Windows 64비트용 누적 패치입니다. 전기신문 오피스 1.0.18~1.0.21에서 바로 설치할 수 있습니다. 수동 패치 R2~R5를 사용 중인 경우에도 적용됩니다.',
        '문서를 저장하고 오피스를 완전히 종료한 뒤 아래 EXE 파일을 실행하세요. 기존 설치 폴더를 확인하고 설치하면 됩니다.',
        '한글(HWP·HWPX)에서 표 전체나 선택한 셀을 잘라내고 붙여넣을 때 표 구조를 유지하도록 개선했습니다. 같은 문서의 다른 표에 붙여넣을 때 내용만 옮기거나 서식을 포함할 수 있습니다.',
        '한글과 DOCX 하단에 공백 포함 글자 수와 200자 원고지 매수를 함께 표시합니다. 선택 영역도 같은 기준으로 계산합니다. 예를 들어 공백 포함 2,460자는 원고지 12.3매입니다.',
        '특수문자 선택 창의 배치와 업데이트 설치 절차도 개선했습니다.'
    ],
    'installer': {
        'url': 'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.22/' + patch.name,
        'size': patch.stat().st_size,
        'sha256': hashlib.sha256(patch.read_bytes()).hexdigest()
    }
}
Path('feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
