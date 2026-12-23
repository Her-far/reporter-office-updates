import hashlib
import json
from pathlib import Path
patch = Path('ElectimesOffice-Update-1.0.25-x64.exe')
feed = {
    'product': 'electimes-office', 'platform': 'win32-x64',
    'version': '1.0.25', 'build': 125, 'minBuild': 118, 'maxBuild': 124,
    'notes': [
        'HWP·HWPX에서 한글을 입력할 때 같은 줄을 반복해서 그리는 작업을 줄였습니다. DOCX는 글꼴과 도구 모음 갱신 범위를 줄였습니다.',
        '스프레드시트에서 셀을 편집하거나 영역을 선택할 때 통합 문서 전체를 불필요하게 읽는 작업을 줄였습니다.',
        'PDF는 페이지 정보와 양식 정보를 나누어 읽습니다. 프레젠테이션은 이미지 처리와 미리보기 수를 제한했습니다.',
        '마크다운·일반 텍스트·HTML의 입력 처리와 마인드맵·전자책의 반복 작업을 줄였습니다. 다른 탭으로 이동하면 일부 화면 갱신과 미리보기 작업을 줄입니다.',
        '전기신문 오피스 1.0.18~1.0.24에 적용할 수 있는 Windows 64비트 누적 업데이트입니다. 한글 입력 시험 패치를 적용한 1.0.24도 지원합니다.',
        '브라우저에서 설치할 때는 작업 중인 문서를 저장하고 오피스를 완전히 종료한 뒤 EXE 파일을 실행하세요.'
    ],
    'installer': {
        'url': 'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.25/' + patch.name,
        'size': patch.stat().st_size,
        'sha256': hashlib.sha256(patch.read_bytes()).hexdigest()
    }
}
Path('feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
