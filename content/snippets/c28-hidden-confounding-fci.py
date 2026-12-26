from causallearn.search.ConstraintBased.FCI import fci

# w is a common cause of x and y, and is left out of the data
confounded_data = np.stack([x, y, z, q]).T

g, edges = fci(
    dataset=confounded_data,
    independence_test_method='fisherz'
)

# printed edges, with the variable names mapped back:
# X o-> Y
# X o-o Z
# Q o-> Y
