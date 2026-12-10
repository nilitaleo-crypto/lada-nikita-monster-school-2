"""Check new WebP assets without reading old binary bundles or rewriting existing art."""
import argparse
from pathlib import Path
import subprocess
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("--base", default="")
p.add_argument("--head", default="HEAD")
args = p.parse_args()
files = {"images/magic-school/wednesday-gifts/accept-2.webp"}
if args.base and set(args.base) != {"0"}:
    result = subprocess.run(["git", "diff", "--name-only", "--diff-filter=ACMR", "-z", args.base, args.head, "--", "images"], capture_output=True)
    if result.returncode == 0:
        files.update(x.decode() for x in result.stdout.split(b"\0") if x.lower().endswith(b".webp"))
    else:
        print("Base unavailable; validating the known active reward asset")
for name in sorted(files):
    path = Path(name)
    assert path.is_file(), f"Missing {name}"
    with Image.open(path) as image:
        assert image.format == "WEBP", f"Invalid WebP {name}"
        image.load()
        assert image.width > 0 and image.height > 0
        if name.endswith("/accept-2.webp"):
            assert image.size == (1672, 941), f"Wrong reward size: {image.size}"
    assert path.stat().st_size <= 1536 * 1024, f"Oversized new WebP: {name}"
    print(f"ASSET PASS {name} {path.stat().st_size // 1024} KiB")
