"""Independent GEOS check of the animated footprint along every returned path."""
from pathlib import Path
import json
import math
import subprocess

import numpy as np
import shapely as geo

scenes = json.loads(subprocess.check_output(["node", str(Path(__file__).with_name("scenes.js"))]))
samples = routes = collisions = forced = solvable = 0
best_effort = fewest_effort = lower = 0
for record in scenes:
    room = record["s"]
    plans = record["plans"]
    if plans:
        solvable += 1
        if plans[0]["cost"]:
            forced += 1
            fewest = min(plans, key=lambda p: (len(p["remove"]), p["cost"]))
            best_effort += plans[0]["cost"]
            fewest_effort += fewest["cost"]
            lower += int(plans[0]["cost"] < fewest["cost"])
    for plan in plans:
        routes += 1
        keep = [geo.box(o["x"], o["y"], o["x"]+o["w"], o["y"]+o["h"])
                for i, o in enumerate(room["objects"]) if i not in plan["remove"]]
        wall = geo.box(0, 0, room["width"], room["height"])
        blocked = geo.union_all(keep)
        geo.prepare(wall)
        geo.prepare(blocked)
        a = room["length"]/2 + room["pad"]
        b = room["depth"]/2 + room["pad"]
        corners = np.array([[-a, -b], [a, -b], [a, b], [-a, b]])
        path = np.array(plan["path"], dtype=float)
        for p, q in zip(path, path[1:]):
            movement = np.linalg.norm(q[:2]-p[:2]) + math.hypot(a, b)*abs(math.radians(q[2]-p[2]))
            x, y, angle = np.linspace(p, q, 1+math.ceil(movement/.5)).T
            c = np.cos(np.radians(angle))[:, None]
            d = np.sin(np.radians(angle))[:, None]
            X = x[:, None] + corners[:, 0]*c - corners[:, 1]*d
            Y = y[:, None] + corners[:, 0]*d + corners[:, 1]*c
            bodies = geo.polygons(np.stack([X, Y], axis=-1))
            collisions += int(np.count_nonzero(~geo.contains_properly(wall, bodies) | geo.intersects(blocked, bodies)))
            samples += len(x)
print(json.dumps(dict(scenes=len(scenes), solvable=solvable, forced=forced, routes=routes, samples=samples,
                      collisions=collisions, fewer_effort_points=lower, min_effort=best_effort,
                      fewest_items_effort=fewest_effort), indent=2))
assert samples > 0 and collisions == 0
