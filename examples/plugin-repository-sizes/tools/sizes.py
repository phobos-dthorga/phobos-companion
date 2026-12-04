"""How much room each repository takes: the example plugin for D'thorga Companion (docs/plugins.md).

The Companion starts this with its own Python and says, on standard input, what the person allowed it to know: here, where the
repositories are, how the plugin's settings stand, and what its own page asked for. It answers with one report, made with the tool
kit the Companion brings, and says how far it is as it works. The page draws from `data`; the Reports page draws the report.

One report is for Home as well: `data.home` holds up to three notes, and an empty list takes the last ones away. That one may run by
itself, once the person says how often.

It also has a job, which writes what it measured into a repository. A job is started twice: to say what it would do, and, once the
person has seen that and said yes, to do it.
"""
import argparse
import json
import os
import sys
from pathlib import Path

from phobos_modkit.progress import Progress
from phobos_modkit.report import Report, Table, envelope_text

MB = 1024 * 1024
KEPT = "docs/repository-size.md"


def size_of(folder):
    """The size of everything in a folder, in bytes. Links are not followed, so nothing is counted twice or outside it."""
    total = 0
    for place, folders, files in os.walk(folder):
        folders[:] = [name for name in folders if not os.path.islink(os.path.join(place, name))]
        for name in files:
            try:
                total += os.lstat(os.path.join(place, name)).st_size
            except OSError:
                pass  # a file that went while it was being counted
    return total


def parts_of(path, settings):
    """What a folder holds by name and size, the largest first."""
    parts = {}
    for entry in os.scandir(path):
        if entry.is_symlink() or (entry.name == ".git" and not settings["history"]):
            continue
        name = entry.name if entry.is_dir() else "files at its top"
        parts[name] = parts.get(name, 0) + (size_of(entry.path) if entry.is_dir() else entry.stat().st_size)
    return sorted(parts.items(), key=lambda part: -part[1])


def each(repositories, settings, top):
    """Every repository: its whole size, and its largest part."""
    rows, data, progress = [], [], Progress()
    for number, repository in enumerate(repositories, start=1):
        progress(f"Measuring {repository['name']}", number, len(repositories))
        try:
            parts = parts_of(repository["path"], settings)
        except OSError:
            rows.append((0, [repository["name"], "can't be read", "", ""]))
            continue
        whole = sum(size for _, size in parts)
        part, size = parts[0] if parts else ("nothing", 0)
        rows.append((whole, [repository["name"], f"{whole / MB:,.1f} MB", part, f"{size / MB:,.1f} MB"]))
        data.append({"name": repository["name"], "bytes": whole})
    rows.sort(key=lambda row: -row[0])
    report = Report("How much room each repository takes")
    report.lines.append(f"{len(rows)} repositories take {sum(size for size, _ in rows) / MB:,.1f} MB together.")
    report.section("Largest first", Table(["Repository", "Size", "Largest part", "Its size"],
                                          [row for _, row in rows[:top]], total=len(rows)))
    return report, {"repositories": sorted(data, key=lambda one: -one["bytes"])}


def large(repositories, settings):
    """Which repositories take more than the person's own limit, as a report and as one note for Home."""
    _, data = each(repositories, settings, 0)
    over = [one for one in data["repositories"] if one["bytes"] > settings["limit"] * MB]
    limit = f"{settings['limit']:,} MB"
    report = Report("Repositories over your limit")
    report.lines.append(f"{len(over)} of {len(data['repositories'])} take more than {limit}. The limit is in the plugin's settings.")
    if not over:
        return report, {"home": []}
    report.section("Over it, the largest first",
                   Table(["Repository", "Size"], [[one["name"], f"{one['bytes'] / MB:,.1f} MB"] for one in over]))
    names = ", ".join(one["name"] for one in over[:3]) + (f" and {len(over) - 3} more" if len(over) > 3 else "")
    title = "A repository is larger than you want" if len(over) == 1 else "Some repositories are larger than you want"
    return report, {"home": [{"title": title, "text": f"Over {limit}: {names}"[:200]}]}


def named(repositories, asked):
    """The repository the plugin's own page named: only one it was told of is read."""
    wanted = asked.get("repository") if isinstance(asked, dict) else None
    repository = next((one for one in repositories if one["name"] == wanted), None)
    if repository is None:
        raise SystemExit(f"there is no repository called {wanted!r} on your list")
    return repository


def inside(repositories, settings, asked, top):
    """One repository's parts, for the plugin's own page."""
    repository = named(repositories, asked)
    parts = parts_of(repository["path"], settings)
    report = Report(f"What is in {repository['name']}")
    report.section("Largest first", Table(["Part", "Size"], [[name, f"{size / MB:,.1f} MB"] for name, size in parts[:top]],
                                          total=len(parts)))
    return report, {"name": repository["name"], "parts": [{"name": name, "bytes": size} for name, size in parts[:top]]}


def plan(repositories, asked):
    """What the job would do, and nothing more: no file is written here. From its button in Settings, it is every repository."""
    chosen = repositories if asked is None else [named(repositories, asked)]
    names = [one["name"] for one in chosen]
    if not names:
        raise SystemExit("there are no repositories on your list")
    report = Report("A plan to write down what takes the room")
    return report, {"plan": {
        "does": [f"Measure {name}, and write a table of its largest parts into it." for name in names[:20]]
                + ([f"The same for {len(names) - 20} more."] if len(names) > 20 else []),
        "minutes": 30,
        "files": [{"repository": name, "path": KEPT} for name in names],
        "own": names,
    }}


def do(repositories, settings, job):
    """The job as it was planned. What it makes goes in the folder the Companion gave, and the Companion puts it in the repository."""
    progress, names = Progress(), job["plan"]["own"]
    for number, name in enumerate(names, start=1):
        progress(f"Measuring {name}", number, len(names))
        parts = parts_of(named(repositories, {"repository": name})["path"], settings)
        rows = [f"| {part.replace('|', '/')} | {size / MB:,.1f} MB |" for part, size in parts[:20]]
        made = Path(job["out"], name, KEPT)
        made.parent.mkdir(parents=True)
        made.write_text("\n".join([
            f"# What takes the room in {name}", "", f"{sum(size for _, size in parts) / MB:,.1f} MB in all, the largest parts first.",
            "", "| Part | Size |", "| --- | ---: |", *rows, ""]), encoding="utf-8")
    return Report("Written down"), {"said": [f"Each one's table is in {KEPT}."]}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("what", nargs="?", choices=["large", "inside", "write"])
    parser.add_argument("step", nargs="?", choices=["plan", "do"])
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--top", type=int, default=50)
    asked = parser.parse_args()
    told = json.load(sys.stdin)
    # Two games may share a repository; it is measured once.
    repositories = list({one["path"]: one for one in told["repositories"]}.values())
    settings = told["settings"]
    if asked.step == "plan":
        report, data = plan(repositories, told.get("input"))
    elif asked.step == "do":
        report, data = do(repositories, settings, told["job"])
    elif asked.what == "inside":
        report, data = inside(repositories, settings, told.get("input"), asked.top)
    elif asked.what == "large":
        report, data = large(repositories, settings)
    else:
        report, data = each(repositories, settings, asked.top)
    print(envelope_text("sizes", report, data=data))


if __name__ == "__main__":
    main()
