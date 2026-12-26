from catenets.models.torch import TARNet

# X: covariates, y: outcome, w: treatment (CATENets says w, not T)
tarnet = TARNet(
    n_unit_in=X.shape[1],   # number of input features
    binary_y=False,         # continuous outcome: squared-error loss
    n_units_r=8,            # width of the shared layers
    n_units_out_prop=32,    # width of the propensity layers
    nonlin='selu',
)
tarnet.fit(X=X_train, y=y_train, w=T_train)

# one predicted effect per unit: treated head minus control head
effect_pred = tarnet.predict(X=X_test).cpu().detach().numpy()
