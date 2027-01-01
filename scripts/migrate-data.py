"""Copy Comic Studio data without deleting or overwriting different files."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path


def digest(file):
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def migrate(profile, comics, resources, examples, target):
    pairs = []

    def include(source, destination):
        if source.is_file():
            pairs.append((source, destination))
        elif source.is_dir():
            for file in sorted(source.rglob("*")):
                if file.is_symlink():
                    raise ValueError(f"Symbolic link requires manual review: {file}")
                if file.is_file():
                    pairs.append((file, destination / file.relative_to(source)))

    for name in ("styles", "characters", "visual-solutions"):
        include(profile / name, target / "library" / name)
    include(profile / "ideas.json", target / "library/stories/ideas.json")
    include(resources / "styles", target / "library/styles/bundled")
    include(examples, target / "library/import-examples")
    for child in sorted(comics.iterdir()):
        if child.name == "exports":
            include(child, target / "exports/legacy")
        else:
            include(child, target / "projects" / child.name)

    # Check every collision before copying anything.
    for source, destination in pairs:
        if destination.exists() and digest(source) != digest(destination):
            raise ValueError(f"Destination differs: {destination}")
    records = json.loads((profile / "comic-library.json").read_text(encoding="utf-8-sig"))
    relocated = {}
    for root, metadata in records.items():
        source = Path(root)
        if not source.is_relative_to(comics):
            raise ValueError(f"Project outside source folder: {root}")
        relocated[str(target / "projects" / source.relative_to(comics))] = metadata
    registry = target / "catalog/projects.json"
    if registry.exists() and json.loads(registry.read_text(encoding="utf-8")) != relocated:
        raise ValueError(f"Destination registry differs: {registry}")

    entries = []
    for source, destination in pairs:
        destination.parent.mkdir(parents=True, exist_ok=True)
        if not destination.exists():
            shutil.copy2(source, destination)
        checksum = digest(source)
        if checksum != digest(destination):
            raise ValueError(f"Verification failed: {destination}")
        if destination.suffix == ".json":
            json.loads(destination.read_text(encoding="utf-8-sig"))
        entries.append({"source": str(source), "file": str(destination.relative_to(target)),
                        "sha256": checksum, "bytes": source.stat().st_size})
    registry.parent.mkdir(parents=True, exist_ok=True)
    registry.write_text(json.dumps(relocated, ensure_ascii=False, indent=2), encoding="utf-8")
    for name in ("library/visual-solutions/entries", "library/stories", "exports"):
        (target / name).mkdir(parents=True, exist_ok=True)
    report = {"sourceProfile": str(profile), "sourceProjects": str(comics),
              "files": entries, "projects": len(list((target / "projects").glob("*/manifest.json")))}
    (target / "catalog/migration.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Verified {len(entries)} files, {report['projects']} projects; originals retained.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("profile", "comics", "resources", "examples", "target"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    args = parser.parse_args()
    migrate(**{name: value.resolve() for name, value in vars(args).items()})
