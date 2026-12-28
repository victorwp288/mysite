"""Check the numbers, contact address and editable results table used across the portfolio."""
import json
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
lab = root / "assets/lab"
data = json.loads((lab / "match.json").read_text())
steps = data["steps"]
assert len(steps) == 147
assert all(seat in (0, 1) and str(action) in data["actions"] for seat, action in steps)
assert sum(action == 51 for _, action in steps) == 31

outcomes = data["outcomes"]
pairs = Counter(outcomes[i:i + 2] for i in range(0, len(outcomes), 2))
assert pairs == {"WW": 83, "WL": 78, "LW": 78, "LL": 17}
wins = [outcomes[i::2].count("W") for i in range(2)]
assert wins == [161, 161]
for filename in ("index.html", "weiss-schwarz.html", "cv.html", "resume.txt", "resume.json"):
    content = (root / filename).read_text()
    assert str(len(outcomes)) in content and "840,219" in content and "trained" in content, filename
    if filename == "weiss-schwarz.html":
        assert f"{sum(wins)} of {len(outcomes)} games" in content, filename
    assert "victorwpetersen@gmail.com" in content, filename

with ZipFile(lab / "research-brief.pptx") as deck:
    slide = ElementTree.fromstring(deck.read("ppt/slides/slide2.xml"))
    table = slide.find(".//{*}tbl")
    rows = [[node.text for node in row.iterfind(".//{*}t")] for row in table.findall("{*}tr")]
    for seat, count in enumerate(wins, start=1):
        assert rows[seat] == [f"Seat {seat}", str(count), str(sum(pairs.values()))]
    slide = ElementTree.fromstring(deck.read("ppt/slides/slide3.xml"))
    assert f"{pairs['WL'] + pairs['LW']} of {sum(pairs.values())} pairs" in "".join(slide.itertext())

print("Replay, paired results, CV and editable slide table agree.")
