#!/usr/bin/env python3
"""
Builds the bundled human-like voice clips for the Karachi NPC lines.

Every Urdu line in src/Npcs.js is spoken once by a male voice (ur-PK-AsadNeural)
and once by a female voice (ur-PK-UzmaNeural) with the edge-tts neural voices
(Microsoft Edge read-aloud), then re-encoded to a small mono MP3:

    public/audio/voice/m_<id>.mp3   male voice
    public/audio/voice/f_<id>.mp3   female voice
    public/audio/voice/index.json   { "<urdu text>": { "m": "...", "f": "..." } }

The game plays these clips instead of the robotic phone TTS engine.
Needs: pip install edge-tts  and  ffmpeg on PATH.
Run:   python3 scripts/make_voice_audio.py
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NPCS = os.path.join(ROOT, 'src', 'Npcs.js')
OUT = os.path.join(ROOT, 'public', 'audio', 'voice')
VOICES = {'m': 'ur-PK-AsadNeural', 'f': 'ur-PK-UzmaNeural'}
LINE_RE = re.compile(r"\{\s*ur:\s*'((?:[^'\\]|\\.)*)',\s*ro:\s*'((?:[^'\\]|\\.)*)'\s*\}")


def read_lines():
    src = open(NPCS, encoding='utf-8').read()
    seen, out = set(), []
    for m in LINE_RE.finditer(src):
        ur = m.group(1)
        if ur in seen:
            continue
        seen.add(ur)
        out.append((ur, m.group(2)))
    return out


def encode(src, dst):
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', '24000',
         '-codec:a', 'libmp3lame', '-b:a', '32k', dst],
        check=True,
    )


async def synth(edge_tts, sem, text, voice, dst):
    import edge_tts as et
    last = None
    for attempt in range(4):
        try:
            async with sem:
                fd, tmp = tempfile.mkstemp(suffix='.mp3')
                os.close(fd)
                try:
                    comm = et.Communicate(text, voice, rate='+0%', volume='+0%')
                    await comm.save(tmp)
                    if os.path.getsize(tmp) < 1200:
                        raise RuntimeError('empty clip')
                    encode(tmp, dst)
                finally:
                    try:
                        os.remove(tmp)
                    except OSError:
                        pass
            return True
        except Exception as e:  # noqa: BLE001
            last = e
            await asyncio.sleep(1.2 + attempt * 1.5)
    print(f'  FAILED {voice}: {text[:40]} -> {last}', flush=True)
    return False


async def main():
    import edge_tts as et
    os.makedirs(OUT, exist_ok=True)
    lines = read_lines()
    print(f'{len(lines)} unique lines', flush=True)
    index_path = os.path.join(OUT, 'index.json')
    index = {}
    if os.path.exists(index_path):
        index = json.load(open(index_path, encoding='utf-8'))
    sem = asyncio.Semaphore(4)
    jobs = []
    ok = 0
    for i, (ur, ro) in enumerate(lines):
        lid = f'l{i:03d}'
        entry = index.get(ur, {})
        for tag, voice in VOICES.items():
            name = f'{tag}_{lid}.mp3'
            dst = os.path.join(OUT, name)
            entry[tag] = name
            if os.path.exists(dst) and os.path.getsize(dst) > 1500:
                continue
            jobs.append(synth(et, sem, ur, voice, dst))
        index[ur] = entry
    print(f'{len(jobs)} clips to build', flush=True)
    if jobs:
        results = await asyncio.gather(*jobs)
        ok = sum(1 for r in results if r)
    # remove index entries whose files are missing
    for ur in list(index.keys()):
        if not all(os.path.exists(os.path.join(OUT, index[ur][t])) for t in ('m', 'f')):
            missing = [t for t in ('m', 'f') if not os.path.exists(os.path.join(OUT, index[ur][t]))]
            if len(missing) == 2:
                del index[ur]
    json.dump(index, open(index_path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'built {ok} new clips, {len(index)}/{len(lines)} lines indexed, {total / 1024:.0f} KB total', flush=True)


if __name__ == '__main__':
    asyncio.run(main())
