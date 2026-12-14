"""Join local JavaScript and CSS into one zero-network HTML file."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent


def web(filename):
    return (ROOT / "web" / filename).read_text(encoding="utf-8")


def build(out):
    text = web("index.html")
    for name, contents in {
        "CSS": web("design.css"),
        "ENGINE": web("plan.js"),
        "APP": "\n".join(web(n) for n in ("examples.js", "draw.js", "app.js")),
    }.items():
        marker = "/* " + name + " */"
        assert text.count(marker) == 1
        text = text.replace(marker, contents)
    out.parent.mkdir(exist_ok=True, parents=True)
    out.write_text(text, encoding="utf-8", newline="\n")
    print(out, out.stat().st_size)


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist/RoomThread.html")
