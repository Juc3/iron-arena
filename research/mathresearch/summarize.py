"""Aggregate one or more complete 6-scenario duels.mjs CSVs on stdout.
Requires Python 3.10+. No third-party packages. Overlapping seeds are rejected.
"""
import csv
import sys
from collections import Counter, defaultdict

CAST = sys.argv[1:2] == ["--cast"]
if CAST:
    del sys.argv[1]
CASES = ("live bulk focus" if CAST else "live bulk danger matched tempered focus").split()
BUILD_COUNT = 20 if CAST else 55
CELLS = BUILD_COUNT * 10
FOES = "rook kilnback loomstalker trunnion ray".split()
COLUMNS = "scenario,policy,item,action,enemy,seed,result,ticks,taken,commits,hits,rolls,spent,foeStarts,foeHits,deferred"
assert len(sys.argv) > 1, "Pass complete trial CSV file(s)."
groups = defaultdict(Counter)
seen = set()
catalog = None
for path in sys.argv[1:]:
    base = {}
    builds = set()
    block_seeds = set()
    with open(path, encoding="utf-8", newline="") as handle:
        assert handle.readline().strip() == COLUMNS
        for line in handle:
            case, policy, item, action, foe, seed, outcome, *values = line.rstrip().split(",")
            assert policy in ("press", "react") and case in CASES and foe in FOES
            assert outcome in ("win", "loss", "timeout")
            key = policy, item, action, foe, int(seed)
            ticks, taken, commits, hits, rolls, spent, starts, foe_hits, deferred = map(int, values)
            assert 0 < ticks <= 5400 and (outcome != "timeout" or ticks == 5400)
            assert 0 <= taken <= (115 if case == "matched" else 106 if case == "tempered" else 100)
            role = "melee" if action in ("J", "K", "L") else "caster"
            if case == "live":
                assert key not in base
                builds.add((item, action))
                block_seeds.add(int(seed))
                base[key] = [outcome, ticks, taken, 0, tuple(values)]
            prior = base[key]
            assert case == CASES[prior[3]], (case, key)
            prior[3] += 1
            if case == "focus" and role == "melee":
                assert outcome == prior[0] and tuple(values) == prior[4]
            for scope, label in (("role", "all"), ("enemy", foe), ("action", action),
                                 ("item-action", item + "/" + action)):
                g = groups[case, policy, role, scope, label]
                g["n"] += 1
                g[outcome] += 1
                g["taken"] += taken
                g["spent"] += spent
                g["rolls"] += rolls
                g["foe_hits"] += foe_hits
                g["commits"] += commits
                g["contacts"] += hits
                g["starts"] += starts
                g["deferred"] += deferred
                if outcome == "win":
                    g[ticks] += 1
                if outcome == "win" and prior[0] == "win":
                    g["paired"] += 1
                    g["delta"] += ticks - prior[1]
                elif prior[0] == "win":
                    g["lost"] += 1
                elif outcome == "win":
                    g["gained"] += 1
    assert not seen.intersection(block_seeds), "Repeated seeds across inputs"
    seen.update(block_seeds)
    assert len(builds) == BUILD_COUNT and len(base) == len(block_seeds) * CELLS
    assert all(v[3] == len(CASES) for v in base.values())
    assert catalog is None or catalog == builds
    catalog = builds

def percentile(hist, numerator):
    # Nearest-rank quantile on winning duels only.
    rank = (hist["win"] * numerator + 99) // 100
    if not rank:
        return ""
    for t in sorted(k for k in hist if type(k) is int):
        rank -= hist[t]
        if rank <= 0:
            return round(t / 60, 3)
    raise ValueError("Incomplete win histogram")

w = csv.writer(sys.stdout, lineterminator="\n")
w.writerow("scenario,policy,role,scope,label,n,wins,losses,timeouts,win_pct,win_p50_s,win_p90_s,mean_taken,mean_spent,mean_rolls,mean_foe_hits,mean_commits,mean_contacts,mean_foe_starts,mean_deferred,lost_wins,gained_wins,both_won,paired_mean_delta_s".split(","))
for key, g in sorted(groups.items()):
    n = g["n"]
    assert n == g["win"] + g["loss"] + g["timeout"]
    assert g["win"] == g["paired"] + g["gained"]
    means = [round(g[k] / n, 3) for k in ("taken","spent","rolls","foe_hits","commits","contacts","starts","deferred")]
    w.writerow([*key,n,g["win"],g["loss"],g["timeout"],round(100*g["win"]/n,3),
                percentile(g,50),percentile(g,90),*means,g["lost"],g["gained"],g["paired"],
                round(g["delta"] / (60*g["paired"]),3) if g["paired"] else ""])
print("Validated", len(seen)*CELLS*len(CASES), "trials across", len(seen), "seed indices,", min(seen), "through", max(seen), file=sys.stderr)
