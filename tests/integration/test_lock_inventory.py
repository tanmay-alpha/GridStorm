"""Every tracked ``uv.lock`` is either updated by Dependabot or a justified manual exception.

Offline (git + PyYAML). The reason for each directory is documented in docs/deployment/ci.md.
"""

from __future__ import annotations

import json
import re
import subprocess
import tomllib
from pathlib import PurePosixPath

import pytest
import yaml

from conftest import REPO_ROOT

#: Lockfiles Dependabot must not touch: committed artifacts record their sha256 as an input, so a
#: new lock is only valid together with regenerated artifacts.
MANUAL = {"workers/pandapower", "pipelines/network-import"}

#: (project, dependency, update types Dependabot must not propose). Each project caps the
#: dependency; Dependabot rewrites caps, so an ignore rule has to back every one of them.
GUARDED_CAPS = [
    ("packages/stormml", "scipy", {"major", "minor"}),
    ("packages/stormml", "pandapower", {"major", "minor", "patch"}),
    ("services/api", "sqlalchemy", {"major", "minor"}),
    ("workers/grid2op", "lightsim2grid", {"major", "minor"}),
    ("workers/grid2op", "pandas", {"major"}),
    ("workers/advisor", "pandas", {"major"}),
    ("workers/distribution", "pandas", {"major"}),
]


def _tracked(pattern: str) -> set[str]:
    cmd = ["git", "ls-files", "--", pattern]
    out = subprocess.run(cmd, cwd=REPO_ROOT, capture_output=True, text=True, check=True)
    return {str(PurePosixPath(line).parent) for line in out.stdout.splitlines()}


def _uv_update() -> dict:
    config = yaml.safe_load((REPO_ROOT / ".github" / "dependabot.yml").read_text("utf-8"))
    (update,) = [u for u in config["updates"] if u["package-ecosystem"] == "uv"]
    return update


def _managed() -> list[str]:
    return [d.strip("/") for d in _uv_update()["directories"]]


def _artifact_recorded_locks() -> set[str]:
    found = set()
    for path in (REPO_ROOT / "data" / "artifacts").glob("*/*.json"):
        if path.name != "index.json":
            for item in json.loads(path.read_text("utf-8"))["artifact"]["inputs"]:
                if item["path"].endswith("uv.lock"):
                    found.add(str(PurePosixPath(item["path"]).parent))
    return found


def test_every_lockfile_is_managed_or_a_manual_exception() -> None:
    tracked, managed = _tracked("*uv.lock"), _managed()
    assert tracked, "git lists no uv.lock"
    assert len(managed) == len(set(managed)), "directory listed twice in dependabot.yml"
    assert not tracked - set(managed) - MANUAL, "uv.lock neither managed nor a manual exception"
    assert not set(managed) - tracked, "dependabot.yml lists a directory without a uv.lock"
    assert not set(managed) & MANUAL, "artifact-dependent lock must not be updated automatically"


def test_manual_exceptions_are_exactly_the_artifact_recorded_locks() -> None:
    assert _artifact_recorded_locks() == MANUAL


def test_every_uv_project_is_locked_and_discovered_by_ci() -> None:
    tracked = _tracked("*uv.lock")
    assert _tracked("*pyproject.toml") == tracked
    ci = (REPO_ROOT / ".github" / "workflows" / "ci.yml").read_text("utf-8")
    roots = set(re.findall(r"(\w+)/\*/uv\.lock", ci))
    missed = {d for d in tracked if len(d.split("/")) != 2 or d.split("/")[0] not in roots}
    assert not missed, "the CI matrix does not discover these projects"


@pytest.mark.parametrize(("project", "name", "blocked"), GUARDED_CAPS)
def test_deliberate_caps_are_not_rewritten(project: str, name: str, blocked: set[str]) -> None:
    pyproject = tomllib.loads((REPO_ROOT / project / "pyproject.toml").read_text("utf-8"))
    ignored = {
        t.removeprefix("version-update:semver-")
        for rule in _uv_update()["ignore"]
        if rule["dependency-name"] == name
        for t in rule["update-types"]
    }
    assert blocked <= ignored, f"{project}: Dependabot may propose {name} {blocked - ignored}"
    if name != "pandapower":  # held back by the scipy cap, not by one of its own
        specs = [d for d in pyproject["project"]["dependencies"] if re.match(rf"{name}\b", d)]
        assert specs and all("<" in s for s in specs), f"{project} no longer caps {name}"
