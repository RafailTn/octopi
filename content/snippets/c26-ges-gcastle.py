from castle.algorithms import GES

# the same P, Q, R, S data that PC was run on
ges = GES(criterion='bic')
ges.learn(pc_dataset)

GraphDAG(est_dag=ges.causal_matrix, true_dag=pc_dag)
plt.show()
