import hashlib
import json
from pathlib import Path
patch = Path('ElectimesOffice-Update-1.0.24-x64.exe')
feed = {
    'product': 'electimes-office', 'platform': 'win32-x64',
    'version': '1.0.24', 'build': 124, 'minBuild': 118, 'maxBuild': 123,
    'notes': [
        '한글(HWP·HWPX)에서 여러 줄을 선택하면 각 줄의 마지막 글자까지만 색을 칠합니다. 빈 문단은 줄 시작 위치에 짧게 표시합니다.',
        '자동 줄바꿈이 있는 문단에서 중간 줄이 빠지거나 줄 경계에 가는 틈이 생기는 문제를 수정했습니다. 글자 크기나 서식이 달라지는 부분도 실제 글자 위치를 따라 표시합니다.',
        '전기신문 오피스 1.0.18~1.0.23에 적용할 수 있는 Windows 64비트 누적 업데이트입니다. 표 편집과 200자 원고지 매수 표시도 포함합니다.',
        '브라우저에서 설치할 때는 작업 중인 문서를 저장하고 오피스를 완전히 종료한 뒤 EXE 파일을 실행하세요.'
    ],
    'installer': {
        'url': 'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.24/' + patch.name,
        'size': patch.stat().st_size,
        'sha256': hashlib.sha256(patch.read_bytes()).hexdigest()
    }
}
Path('feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
