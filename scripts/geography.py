"""Reduce local GeoNames AU.zip and Natural Earth admin-1 to non-personal display data."""

import json
import re
from pathlib import Path
from zipfile import ZipFile

places: set[str] = set()
with ZipFile(".local/AU.zip") as archive, archive.open("AU.txt") as file:
    for line in file:
        country, code, name, _, region, *_rest = line.decode().split("\t")
        if (
            country == "AU"
            and re.fullmatch("[0-9]{4}", code)
            and region in ("NSW", "WA", "ACT", "NT", "SA", "VIC", "TAS", "QLD")
        ):
            places.add(f"{code}\t{name}\t{region}")
Path("frontend/public/places.tsv").write_text(
    "\n".join(sorted(places)), encoding="utf8", newline="\n"
)


def path(ring: list[list[float]]) -> str:
    points = [(round((x - 112) * 8, 1), round((-y - 10) * 9, 1)) for x, y in ring]
    if len(points) < 5 or max(x for x, y in points) < 0 or min(x for x, y in points) > 340:
        return ""
    return "M" + " ".join(f"{x:g},{y:g}" for x, y in points) + "Z"


states = {}
for feature in json.loads(Path(".local/states.json").read_text(encoding="utf8"))["features"]:
    props = feature["properties"]
    if props["adm0_a3"] != "AUS":
        continue
    key = props["iso_3166_2"][3:]
    if not key.isalpha():
        continue
    geom = feature["geometry"]
    polys = geom["coordinates"]
    if geom["type"] == "Polygon":
        polys = [polys]
    states[key] = "".join(path(poly[0]) for poly in polys)
if len(states) != 8 or len(places) <= 10000:
    raise ValueError("Incomplete geography")
Path("frontend/map.json").write_text(json.dumps(states), encoding="utf8")
print(len(places), list(states))
