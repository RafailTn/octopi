"""Helpers for build-time posterior precomputation with PyMC.

A lesson that needs a posterior too heavy for the browser adds tools/precompute/<lesson-id>.py, which
fits the model with fixed seeds and calls save(). The lesson then loads it with
    data: { post: 'precomputed/<lesson-id>' }
Run:  pixi run python tools/precompute/<lesson-id>.py
"""
import json, pathlib
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent

def load(name):
    """Load a content/data table (e.g. 'rethinking/reedfrogs') as a dict of numpy arrays / lists."""
    t = json.loads((ROOT / "content/data" / f"{name}.json").read_text())
    return {c: [r[i] for r in t["rows"]] for i, c in enumerate(t["columns"])}

def split_rhat(x):
    """x: (chains, draws) array."""
    h = x.shape[1] // 2
    parts = np.concatenate([x[:, :h], x[:, h:2 * h]], axis=0)
    n = parts.shape[1]
    W = parts.var(axis=1, ddof=1).mean(); B = n * parts.mean(axis=1).var(ddof=1)
    return float(np.sqrt(((n - 1) / n * W + B / n) / W)) if W > 0 else float("nan")

def posterior_arrays(idata, names):
    """Extract {name: (chains, draws, ...) ndarray} from a PyMC result (InferenceData or DataTree)."""
    post = idata["posterior"] if not hasattr(idata, "posterior") else idata.posterior
    return {k: np.asarray(post[k].values) for k in names}

def save(lesson_id, arrays, keep=500, extra=None, digits=5):
    """arrays: {name: (chains, draws, ...)}. Stores `keep` evenly thinned draws per variable
    (flattened over chains, trailing dimensions kept), plus mean, sd and the worst split R-hat."""
    out = {"draws": {}, "summary": {}, "n_draws": keep, "extra": extra or {}}
    for k, a in arrays.items():
        a = np.asarray(a, dtype=float)
        flat = a.reshape(a.shape[0] * a.shape[1], *a.shape[2:])
        idx = np.linspace(0, flat.shape[0] - 1, min(keep, flat.shape[0])).astype(int)
        cells = a.reshape(a.shape[0], a.shape[1], -1)
        rh = [split_rhat(cells[:, :, j]) for j in range(cells.shape[2])]
        out["draws"][k] = np.round(flat[idx], digits).tolist()
        out["summary"][k] = {"mean": np.round(flat.mean(axis=0), digits).tolist(), "sd": np.round(flat.std(axis=0, ddof=1), digits).tolist(), "rhat_max": round(float(np.nanmax(rh)), 4)}
    worst = max(v["rhat_max"] for v in out["summary"].values())
    out["rhat_max"] = worst
    path = ROOT / "content/precomputed" / f"{lesson_id}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, separators=(",", ":")))
    print(f"wrote {path.relative_to(ROOT)}  ({path.stat().st_size // 1024} KB, worst R-hat {worst})")
    if not worst < 1.02: raise SystemExit("R-hat too high: do not use this fit")
