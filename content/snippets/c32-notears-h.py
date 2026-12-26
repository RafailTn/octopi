import numpy as np
from scipy import linalg


def h(W):
    """NOTEARS acyclicity measure: zero exactly when W is a DAG."""
    d = W.shape[0]
    return np.trace(linalg.expm(W * W)) - d   # W * W: element-wise


# W[i, j] is the weight of the arrow i -> j.
pc_dag = np.array([      # P -> R, Q -> R, R -> S
    [0, 0, 1, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
    [0, 0, 0, 0],
])
dcg = np.array([         # 0 -> 1, 1 -> 0, 2 -> 1: a cycle
    [0, 1, 0],
    [1, 0, 0],
    [0, 1, 0],
])

print(h(pc_dag))   # 0.0
print(h(dcg))      # 1.086...
