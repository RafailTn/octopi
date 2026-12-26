# One targeting step: continuous outcome, linear fluctuation.
# Initial outcome model (it leaves out X1), predicted in both arms.
Q = LinearRegression().fit(np.column_stack([T, X2]), Y)
Q1 = Q.predict(np.column_stack([np.ones(n), X2]))
Q0 = Q.predict(np.column_stack([np.zeros(n), X2]))
QA = np.where(T == 1, Q1, Q0)

# Propensity score and clever covariate.
e = LogisticRegression().fit(X, T).predict_proba(X)[:, 1]
H = T / e - (1 - T) / (1 - e)

# Fluctuation parameter: residual ~ 0 + H (no intercept).
eps = np.sum(H * (Y - QA)) / np.sum(H ** 2)

# Update both predictions, then average the difference.
Q1_star = Q1 + eps / e
Q0_star = Q0 - eps / (1 - e)
ate = np.mean(Q1_star - Q0_star)
