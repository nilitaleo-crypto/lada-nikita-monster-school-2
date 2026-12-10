#!/usr/bin/env python3
"""Prepare one generated illustration for Tivvig; never overwrite the source."""
import argparse
from pathlib import Path
import tempfile
from PIL import Image, ImageOps

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--width", type=int, default=1672)
    p.add_argument("--height", type=int, default=941)
    p.add_argument("--keep-size", action="store_true", help="For transparent sprites or an existing exact-size asset")
    p.add_argument("--max-kb", type=int, default=1024)
    args = p.parse_args()
    if args.source.resolve() == args.output.resolve():
        p.error("Source and output must be different files")
    if args.output.suffix.lower() != ".webp":
        p.error("Output must be WebP")
    if min(args.width, args.height, args.max_kb) < 1:
        p.error("Dimensions and budget must be positive")
    with Image.open(args.source) as source:
        image = ImageOps.exif_transpose(source)
        if getattr(source, "n_frames", 1) != 1:
            p.error("Animated images are not supported")
        alpha = "A" in image.getbands() or "transparency" in image.info
        image = image.convert("RGBA" if alpha else "RGB")
        if not args.keep_size:
            image = ImageOps.fit(image, (args.width, args.height), Image.Resampling.LANCZOS)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
            target = Path(tmp) / "asset.webp"
            for quality in (88, 84, 80, 76, 72, 68, 64):
                image.save(target, format="WEBP", quality=quality, method=6)
                if target.stat().st_size <= args.max_kb * 1024:
                    break
            else:
                raise SystemExit("Image exceeds budget; original and existing target unchanged")
            with Image.open(target) as check:
                check.load()
                if check.size != image.size or (alpha and "A" not in check.getbands()):
                    raise SystemExit("Image verification failed")
            target.replace(args.output)
    print(f"{args.output}: {image.width}x{image.height}, {args.output.stat().st_size // 1024} KiB, quality={quality}")

if __name__ == "__main__":
    main()
