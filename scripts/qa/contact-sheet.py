"""Contact sheet for the muted homepage dailies. Never used by the site itself.
python3 scripts/qa/contact-sheet.py /absolute/path/to/captures desktop
"""
from pathlib import Path
from PIL import Image, ImageDraw
import sys
folder = Path(sys.argv[1]); kind = sys.argv[2] if len(sys.argv) > 2 else 'desktop'
names = ['cover', 'edge', 'homage', 'unwind', 'punchline', 'college', 'night', 'aurora', 'nyc', 'london', 'florence', 'landing']
w, h, cols = (480, 320, 4) if kind == 'desktop' else (234, 506, 4)
sheet = Image.new('RGB', (cols*w, ((len(names)+cols-1)//cols)*(h+28)), '#111525')
draw = ImageDraw.Draw(sheet)
for i, name in enumerate(names):
    im = Image.open(folder / f'{kind}-{name}.png').convert('RGB')
    expected = (1440, 960) if kind == 'desktop' else (390, 844)
    # Attached Chrome may capture its real 2x display density despite 1x page emulation.
    if abs(im.width / im.height - expected[0] / expected[1]) > .002:
        raise ValueError(f'{kind}-{name}: wrong aspect ratio, expected {expected}, got {im.size}')
    im.thumbnail((w, h))
    x, y = (i%cols)*w, (i//cols)*(h+28)
    sheet.paste(im, (x, y+28)); draw.text((x+8, y+8), f'{i+1:02} / {name.upper()}', fill='#fff0d5')
sheet.save(folder / f'{kind}-sheet.jpg', quality=90)
