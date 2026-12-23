import hashlib
import json
from pathlib import Path
patch = Path('ElectimesOffice-Update-1.0.23-x64.exe')
feed = {
    'product': 'electimes-office', 'platform': 'win32-x64',
    'version': '1.0.23', 'build': 123, 'minBuild': 118, 'maxBuild': 122,
    'notes': [
        '한글(HWP·HWPX)에서 여러 줄을 블록으로 지정하면 줄 사이에 흰 띠가 남지 않고 선택 색상이 이어집니다.',
        '문서의 줄간격과 인쇄 모양, 복사할 글자의 범위는 그대로 유지합니다. 표 편집과 200자 원고지 매수 표시 등 이전 수정 사항도 포함합니다.',
        'Windows 64비트용 누적 업데이트입니다. 전기신문 오피스 1.0.18~1.0.22에서 바로 설치할 수 있습니다.',
        '브라우저로 설치하는 경우 문서를 저장하고 오피스를 완전히 종료한 뒤 EXE 파일을 실행하세요.'
    ],
    'installer': {
        'url': 'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.23/' + patch.name,
        'size': patch.stat().st_size,
        'sha256': hashlib.sha256(patch.read_bytes()).hexdigest()
    }
}
Path('feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
