"""Collect representative frames from the live browser checks, without UI retouching."""
from pathlib import Path
import argparse, shutil
from PIL import Image
parser=argparse.ArgumentParser()
for group in ['keepers','guards','mobs','animated','register']:
    parser.add_argument('--'+group,type=Path,default=Path('/tmp/oct-'+group))
args=parser.parse_args()
out=Path(__file__).resolve().parents[1]/'docs/animation-gallery/scenes'
out.mkdir(parents=True,exist_ok=True)
for island in ['foundations','maths','modelling','causal']:
    for i in range(4):
        shutil.copyfile(args.animated/f'{island}-{i}.jpg',out/f'{island}-chamber-{i}.jpg')
    for i in range(3):
        shutil.copyfile(args.mobs/f'creature-{island}-{i}.jpg',out/f'{island}-creature-{i}.jpg')
    for i in range(8):
        Image.open(args.keepers/f'keeper-{island}-{i}.png').convert('RGB').save(out/f'{island}-keeper-{i}.webp',quality=92)
    for mode in ['desktop','mobile']:
        Image.open(args.guards/f'world-{island}-{mode}.png').convert('RGB').save(out/f'{island}-guardian-{mode}.webp',quality=92)
for f in args.guards.glob('guardian-*-passed.png'):
    shutil.copyfile(f,out/f.name)
for f in args.register.glob('register-*.png'):
    shutil.copyfile(f,out/f.name)
for boss in ['noise-gremlin','forking-paths-hydra','saddle-wyvern','overfit-kraken','confounder']:
    for suffix in ['start','390']:
        shutil.copyfile(args.animated/f'{boss}-{suffix}.jpg',out/f'{boss}-{suffix}.jpg')
