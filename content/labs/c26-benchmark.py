"""Compare skeletons on the same simulated data. Node order is A, B, C, D."""
import numpy as np
from causallearn.search.ConstraintBased.PC import pc
from causallearn.search.ScoreBased.GES import ges
from causallearn.utils.PCUtils.BackgroundKnowledge import BackgroundKnowledge
from causallearn.graph.GraphNode import GraphNode

rng = np.random.default_rng(26)
a, b, u, v = rng.normal(size=(4, 800))
c = a + b + u
data = np.column_stack([a, b, c, c + v])
truth = {(0, 2), (1, 2), (2, 3)}
knowledge = BackgroundKnowledge().add_forbidden_by_node(GraphNode("D"), GraphNode("C"))
for name, graph in [
    ("PC", pc(data, node_names=list("ABCD"), show_progress=False).G),
    ("GES", ges(data)["G"]),
    ("PC with time order", pc(data, node_names=list("ABCD"), show_progress=False,
                              background_knowledge=knowledge).G),
]:
    edges = {(i, j) for i in range(4) for j in range(i+1, 4)
             if graph.graph[i, j] or graph.graph[j, i]}
    print(name, "extra", edges - truth, "missed", truth - edges)
    print(graph)
# Compare directions separately. GES labels the same columns X1 through X4.
