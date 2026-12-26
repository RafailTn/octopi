"""Convert the public Statistical Rethinking CSVs (github.com/rmcelreath/rethinking, data/) to the
column-oriented JSON used by lessons. Usage: python -I tools/import-rethinking.py <dir with csv files>
"""
import csv, json, hashlib, pathlib, sys

src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parent.parent / "content/data/rethinking"
out.mkdir(parents=True, exist_ok=True)
KEEP = {
    "Trolley": ["response", "action", "intention", "contact", "edu", "age", "male", "id", "story"],
    "rugged": ["isocode", "country", "rugged", "rgdppc_2000", "cont_africa"],
    "bangladesh": None, "cherry_blossoms": None,
}
def conv(v):
    v = v.strip()
    if v in ("", "NA"): return None
    try:
        f = float(v); return int(f) if f.is_integer() and "." not in v and "e" not in v.lower() else f
    except ValueError: return v
manifest = {}
for f in sorted(src.glob("*.csv")):
    raw = f.read_bytes(); text = raw.decode("utf-8", errors="replace")
    rows = list(csv.reader(text.splitlines(), delimiter=";"))
    cols = [c.strip().strip('"') for c in rows[0]]
    keep = KEEP.get(f.stem) or cols
    idx = [cols.index(c) for c in keep]
    body = [r[1:] if len(r) == len(cols) + 1 else r for r in rows[1:]]      # some files carry an unnamed row-name column
    data = [[conv(r[i]) for i in idx] for r in body if len(r) == len(cols)]
    (out / f"{f.stem}.json").write_text(json.dumps({"columns": keep, "rows": data}, separators=(",", ":")))
    manifest[f.stem] = {"source": f"https://github.com/rmcelreath/rethinking/blob/master/data/{f.name}", "sha256": hashlib.sha256(raw).hexdigest(), "rows": len(data), "columns": keep}
(out / "MANIFEST.json").write_text(json.dumps(manifest, indent=1))
print({k: v["rows"] for k, v in manifest.items()})
