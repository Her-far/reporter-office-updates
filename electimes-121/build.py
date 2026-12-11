"""Build the cumulative Windows patch using only the published GitHub 1.0.20 setup."""
import hashlib
import json
from pathlib import Path
import struct
import sys
import zlib

root = Path(__file__).resolve().parent
entries = json.loads((root / 'release.json').read_text(encoding='utf-8'))


def verify(data, expected, label):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f'Checksum mismatch for {label}')


def unpack_baseline(setup):
    verify(setup, 'dc9481dfbc2bd5ac8886cc8f065eac4eeaf3b2a212ad3c5569a4b60aae63a1ae', 'v120')
    # The 1.0.20 wrapper contains the original 1.0.18 installer uncompressed.
    base = setup[172289:301533608]
    verify(base, 'f28b131a69bc82c4c21f8e3da47beed3aafc310e7c513e7cc0a8f346bcc86c19', 'v118')
    Path('base118.exe').write_bytes(base)
    required = {entry['source'] for entry in entries}
    sources = {}
    pos = base.index(b'NullsoftInst') + 20
    while pos + 4 < len(base) and required:
        size = struct.unpack_from('<I', base, pos)[0]
        pos += 4
        end = pos + (size & 0x7fffffff)
        block = base[pos:end]
        pos = end
        if size >> 31:
            block = zlib.decompress(block, -15)
        digest = hashlib.sha256(block).hexdigest()
        if digest in required:
            sources[digest] = block
            required.remove(digest)
    if required:
        raise ValueError(f'Missing source blocks: {required}')
    return sources


def apply_delta(source, commands):
    # VPatch copy and literal records, stripped of the variable file timestamp.
    out = bytearray()
    i = 0
    while i < len(commands):
        code = commands[i]
        if code not in (1, 2, 3, 5, 6, 7):
            raise ValueError(f'Unknown delta record {code}')
        i += 1
        width = {1: 1, 2: 2, 3: 4}[code % 4]
        length = int.from_bytes(commands[i:i+width], 'little')
        i += width
        if code < 4:
            offset = struct.unpack_from('<I', commands, i)[0]
            i += 4
            out.extend(source[offset:offset+length])
        else:
            out.extend(commands[i:i+length])
            i += length
    return out


def build(setup):
    sources = unpack_baseline(setup.read_bytes())
    delta = zlib.decompress((root / 'payload.vpat.z').read_bytes())
    offset = 0
    for entry in entries:
        end = offset + entry['length']
        data = apply_delta(sources[entry['source']], delta[offset:end])
        offset = end
        verify(data, entry['sha256'], entry['path'])
        target = Path('payload') / entry['path']
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    if offset != len(delta):
        raise ValueError('Extra commands in payload')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
