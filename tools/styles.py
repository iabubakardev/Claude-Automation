"""List supported styles.  Usage: python tools/styles.py [--json]"""
import json
import sys

from common import load_styles

cat = load_styles()
if "--json" in sys.argv:
    print(json.dumps(cat["styles"], indent=2))
else:
    for i, s in enumerate(cat["styles"], 1):
        print(f"{i}. {s['name']}  [{s['id']}]  engine={s['engine']}  aspect={s['aspect']}")
        print(f"   {s['description']}")
        print(f"   Best for: {s['best_for']}\n")
