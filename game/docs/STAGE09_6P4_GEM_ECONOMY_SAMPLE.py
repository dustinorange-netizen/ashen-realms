# Independent random draws among six types, 10000 simulated players per tier.
# Counts are base-gem equivalents: rank 2 = 3; rank 5 = 81.
# Unlimited free fusion/removal, all drops retained, one successful clear every day.
import json
import numpy as np
rng=np.random.default_rng(20261207)
N=10000
out=[]
for tier,ranks in [('normal',[1,1]),('hard',[1,1,1,2]),('elite',[1,1,1,1,2,2])]:
    counts=np.zeros((N,6),dtype=np.int32)
    hit=np.zeros((3,N),dtype=np.int32)
    ix=np.arange(N)
    for day in range(1,2001):
        for rank in ranks:counts[ix,rng.integers(0,6,N)]+=3**(rank-1)
        for i,condition in enumerate([(counts>=1).all(axis=1),(counts>=81).any(axis=1),(counts>=81).all(axis=1)]):
            hit[i,(hit[i]==0)&condition]=day
        if np.all(hit):break
    assert np.all(hit)
    out.append({'tier':tier,'base_equivalents_per_clear':sum(3**(r-1) for r in ranks),'players':N,'all_six_types_days_p10_median_p90':np.percentile(hit[0],[10,50,90]).tolist(),'first_five_star_days_p10_median_p90':np.percentile(hit[1],[10,50,90]).tolist(),'all_six_five_star_days_p10_median_p90':np.percentile(hit[2],[10,50,90]).tolist()})
print(json.dumps(out,indent=2))
