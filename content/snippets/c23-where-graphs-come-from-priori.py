from castle.algorithms import PC
from castle.common.priori_knowledge import PrioriKnowledge

# columns of X: 0 = A, 1 = B, 2 = C
pk = PrioriKnowledge(n_nodes=3)
pk.add_forbidden_edges([(2, 1)])  # the expert: C cannot cause B
pk.add_required_edges([...])      # arrows the expert is sure of

pc = PC(priori_knowledge=pk)
pc.learn(X)      # PC fits everything else around these edges
pc.causal_matrix
