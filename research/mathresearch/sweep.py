"""Offline threshold calculator. Run with Python 3.10+ in any directory.

python sweep.py                    # table at 0–30% in one-point increments
python sweep.py 1.18 1.08 1.12 1.06  # enemy HP, enemy damage, player damage, player HP
"""
import csv
import sys
from fractions import Fraction as Q
from pathlib import Path

def rows(name):
    with Path(__file__).with_name(name + ".csv").open(encoding="utf-8") as f:
        return list(csv.DictReader(f))

def scaled(value, factor):
    # Positive half-up with exact decimal inputs. The reference game uses JS doubles.
    return max(1, int(value * factor + Q(1, 2)))

def ceil_div(a, b):
    return (a+b-1)//b

outgoing, incoming = rows("thresholds"), rows("incoming")
assert len(outgoing)==320 and len(incoming)==10

def compute(eh, ed, pd, ph):
    changes = []
    for row in outgoing:
        hp = int(row["base_hp"])
        hit = int(row["damage_per_hit"])
        count = int(row["hits_per_action"])
        base = ceil_div(hp, count*hit)
        assert base == int(row["actions"])
        new = ceil_div(scaled(hp,eh), count*scaled(hit,pd))
        changes.append((row["item"] == "cast",new-base))
    incoming_changes = []
    for row in incoming:
        hit = int(row["damage"])
        base = ceil_div(100,hit)
        assert base == int(row["lethal_hit"])
        incoming_changes.append(ceil_div(scaled(100,ph),scaled(hit,ed))-base)
    return [
        sum(delta>0 for c,delta in changes if not c),
        sum(delta<0 for c,delta in changes if not c),
        sum(delta>0 for c,delta in changes if c),
        sum(delta<0 for c,delta in changes if c),
        sum(delta<0 for delta in incoming_changes),
        sum(delta>0 for delta in incoming_changes),
        max(delta for _,delta in changes),
        min(delta for _,delta in changes),
    ]

assert compute(1,1,1,1) == [0]*8
assert compute(Q(5,4),1,1,1)[:4] == [250,0,19,0]
assert sum(compute(Q(5,4),1,Q(5,4),1)[:4]) == 9
writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow("case,enemy_hp,enemy_damage,hero_damage,hero_hp,melee_need_more,melee_need_fewer,casts_need_more,casts_need_fewer,enemy_lethal_sooner,enemy_lethal_later,max_action_delta,min_action_delta".split(","))
def report(name,*factors):
    writer.writerow([name,*[float(k) for k in factors],*compute(*factors)])

if len(sys.argv)==1:
    for pct in range(31):
        x = Q(100+pct,100)
        report("enemy", x,x,1,1)
        report("hero", 1,1,x,x)
        report("matched", x,x,x,x)
elif len(sys.argv)==5:
    factors = [Q(arg) for arg in sys.argv[1:]]
    if any(f <= 0 for f in factors):
        raise SystemExit("All factors must be positive.")
    report("custom", *factors)
else:
    raise SystemExit("Expected no arguments or four positive decimal multipliers.")
