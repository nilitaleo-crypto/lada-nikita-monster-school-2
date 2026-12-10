"""Check new WebP assets without reading old binary bundles or rewriting existing art."""
import argparse
from pathlib import Path
import subprocess
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("--base", default="")
p.add_argument("--head", default="HEAD")
args = p.parse_args()
# Exact archived artwork restored without recompression; all new art keeps the normal budget.
restored = {"images/magic-school/wednesday-gifts/offer-3.webp":"2c7419c3f722264ba18c0aff7cdd1878272fd1d3","images/magic-school/wednesday-gifts/reject-3.webp":"cb73cc2dce0a19a621b615d700513d88b70bc322"}
files = {"images/magic-school/wednesday-gifts/accept-2.webp", *restored}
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
        if name.endswith("/accept-2.webp") or name in restored:
            assert image.size == (1672, 941), f"Wrong reward size: {image.size}"
    if path.stat().st_size > 1536 * 1024:
        assert name in restored and subprocess.check_output(["git", "hash-object", name], text=True).strip() == restored[name], f"Oversized new WebP: {name}"
    print(f"ASSET PASS {name} {path.stat().st_size // 1024} KiB")
