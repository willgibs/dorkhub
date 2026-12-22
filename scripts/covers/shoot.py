#!/usr/bin/env python3
"""Shoots a cover in headless Blender, one render at a time on the graphics card. See README.md.

  shoot.py <topic> [--shape square,wide] [--state lit,dark] [--draft | --proof | --final] [--set a=1,b=2] [--border x0,y0,x1,y1] [--out <folder>] [--site]

draft: 900 px, 64 samples (seconds). proof: 1400 px, 256. final: the shape's full size, 1024 samples.
--flat: a picture made in numpy and only developed here (its scene says so). --cpu: leave the graphics card alone.
--site: put the finals where the page serves them, src/static/covers, at the sizes src/shared/covers.js names (needs cwebp).
"""
import argparse, contextlib, fcntl, json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '../../src/static/covers')
FULL = {'wide': 2400, 'square': 1600, 'hero': 2240, 'tall': 1750, 'strip': 2400}
SERVED = {'square': (1200, 1143), 'wide': (1788, 841), 'hero': (1600, 1143), 'tall': (960, 1400), 'strip': (1788, 536)}
# Will's other projects render on this Mac too and hold this lock while they do; it is only read here
SHARED = os.path.expanduser('~/local/ai/arkh-sandbox/ring-film/renders/.gpu.lock')

@contextlib.contextmanager
def alone(cpu):
    """Waits for the graphics card (or, with cpu, for the processor's one place)."""
    fd = os.open(SHARED, os.O_RDONLY) if not cpu and os.path.exists(SHARED) else os.open(os.path.join(tempfile.gettempdir(), f"cover-{'cpu' if cpu else 'gpu'}.lock"), os.O_CREAT | os.O_RDWR)
    try: fcntl.flock(fd, fcntl.LOCK_EX); yield
    finally: os.close(fd)

p = argparse.ArgumentParser(); p.add_argument('topic'); p.add_argument('--shape', default='square'); p.add_argument('--state', default='lit')
for f in ('draft', 'proof', 'final', 'keep', 'flat', 'cpu', 'site'): p.add_argument('--' + f, action='store_true')
p.add_argument('--samples', type=int); p.add_argument('--size', type=int); p.add_argument('--quality', type=int, default=86); p.add_argument('--set', default=''); p.add_argument('--border'); p.add_argument('--out', default=os.path.join(tempfile.gettempdir(), 'covers')); p.add_argument('--tag', default='')
a = p.parse_args(); out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True); code = 0
size, samples = (None, 1024) if a.final else (1400, 256) if a.proof else (900, 64)
for shape in a.shape.split(','):
    jobs = [(shape, st, f'{out}/{a.topic}-{shape}-{st}{a.tag}.png') for st in a.state.split(',')]
    cfg = dict(scene=f'{HERE}/{a.topic}.py', jobs=jobs, size=a.size or size or FULL[shape], samples=a.samples or (32 if a.flat else samples), opts=dict(kv.split('=', 1) for kv in a.set.split(',') if kv), keep=a.keep, border=[float(v) for v in a.border.split(',')] if a.border else None)
    cmd = ['/Applications/Blender.app/Contents/MacOS/Blender', '-b', '--factory-startup', '--python-exit-code', '1', '-P', f'{HERE}/kit.py', '--', json.dumps(cfg)]
    with (contextlib.nullcontext() if a.flat else alone(a.cpu)):
        r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, stdin=subprocess.DEVNULL, env={**os.environ, **({'KIT_CPU': '1'} if a.cpu or a.flat else {})})
    code = code or r.returncode; lines = r.stdout.splitlines()
    print('\n'.join(lines[-25:] if r.returncode else [l for l in lines if l.startswith('COVER')] or lines[-25:]))
    for _, st, png in jobs if a.site and not r.returncode else []:
        to = f'{SITE}/{a.topic}-{shape}-{st}.webp'; w, h = SERVED[shape]
        subprocess.run(['cwebp', '-quiet', '-q', str(a.quality), '-m', '6', '-resize', str(w), str(h), png, '-o', to], check=True); print(f'{os.path.relpath(to)} {os.path.getsize(to) // 1024} KB')
sys.exit(code)
