import hashlib
import json
from pathlib import Path
patch = Path('ElectimesOffice-Update-1.0.21-x64.exe')
feed = {
    'product': 'electimes-office', 'platform': 'win32-x64',
    'version': '1.0.21', 'build': 121, 'minBuild': 118, 'maxBuild': 120,
    'notes': [
        '1.0.18~1.0.20 및 1.0.20 R2용 누적 업데이트입니다.',
        '업데이트 목록과 설치 파일을 GitHub에서 직접 받습니다.',
        '한글에서 가로선이 연결된 제목을 본문으로 끌어 옮길 때 글자 서식을 유지하고 가로선은 원래 자리에 둡니다.',
        'HWPX 편집 중 쪽 하단에 큰 공백이 생기는 문제를 개선했습니다.',
        '이전 1.0.20 R2의 한글 편집 및 업무 패널 수정 사항을 포함합니다.'
    ],
    'installer': {
        'url': 'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.21/' + patch.name,
        'size': patch.stat().st_size,
        'sha256': hashlib.sha256(patch.read_bytes()).hexdigest()
    }
}
Path('feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
