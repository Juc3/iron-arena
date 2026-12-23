"""Compare Glass Choir under movement rules and start positions with paired seeds.

python position.py /tmp/cast.csv /tmp/close.csv /tmp/kite.csv /tmp/wall.csv /tmp/runway.csv /tmp/line.csv > /tmp/position.csv
"""
import csv
import sys
from collections import defaultdict
from math import ceil
from statistics import mean

assert len(sys.argv) == 7, "Expected Cast, close, kite, wall, runway, line CSVs"
out = csv.writer(sys.stdout, lineterminator="\n")
out.writerow("scenario,policy,action,movement,n,wins,losses,timeouts,win_pct,win_p50_s,mean_taken,mean_enemy_attacks,mean_deferred,contacts_per_commit,lost_wins,gained_wins,both_won,paired_mean_delta_s".split(","))
base = {}
for path, mode in zip(sys.argv[1:], ["cast","close","kite","wall","runway","line"]):
    rows = {}
    group = defaultdict(list)
    with open(path, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["item"] != "glass-choir" or r["scenario"] not in ("live","bulk"):
                continue
            key = r["scenario"], r["policy"], r["action"], r["enemy"], int(r["seed"])
            assert key not in rows
            rows[key] = r
            group[key[:3]].append(key)
    if mode == "cast":
        base = rows
    assert base.keys()==rows.keys() and len(group)==16
    if mode=="close":
        # control: the normal Waltz stopping distance is already 2.35 - .12
        assert all(r==base[key] for key,r in rows.items() if key[2]=="waltz")
    for g,keys in sorted(group.items()):
        wins = [k for k in keys if rows[k]["result"]=="win"]
        prior = [k for k in keys if base[k]["result"]=="win"]
        both = set(wins) & set(prior)
        losses = sum(rows[k]["result"]=="loss" for k in keys)
        times = sorted(int(rows[k]["ticks"]) for k in wins)
        median = round(times[ceil(len(wins)/2)-1]/60,3) if wins else ""
        means = [round(mean(int(rows[k][v]) for k in keys),3) for v in ("taken","foeStarts","deferred")]
        ratio = sum(int(rows[k]["hits"]) for k in keys) / sum(int(rows[k]["commits"]) for k in keys)
        delta = mean(int(rows[k]["ticks"])-int(base[k]["ticks"]) for k in both)/60 if both else None
        out.writerow([*g,mode,len(keys),len(wins),losses,len(keys)-len(wins)-losses,round(100*len(wins)/len(keys),3),
                      median,*means,round(ratio,3),len(prior)-len(both),len(wins)-len(both),len(both),
                      round(delta,3) if both else ""])
