"""Package only the WeChat runtime. No third-party dependencies."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os
import shutil
import subprocess


def release():
    base = Path(__file__).resolve().parents[1]
    out = base.parent / "汽水飞车-微信小游戏.zip"
    names = ["game.js", "game.json", "project.config.json"]
    for folder in ("assets", "js"):
        names.extend(p.relative_to(base).as_posix() for p in sorted((base / folder).iterdir())
                     if p.is_file() and p.suffix in (".png", ".jpg", ".js"))
    with TemporaryDirectory(prefix="soda-verify-") as tmp:
        file = Path(tmp) / "runtime.zip"
        with ZipFile(file, "w", ZIP_DEFLATED, compresslevel=9) as archive:
            for name in names:
                archive.write(base / name, name)
        target = Path(tmp) / "extracted"
        with ZipFile(file) as archive:
            if archive.testzip() or archive.namelist() != names:
                raise RuntimeError("Archive verification failed")
            for name in names:
                if archive.read(name) != (base / name).read_bytes():
                    raise RuntimeError(name)
            archive.extractall(target)
        for config in ("game.json", "project.config.json"):
            json.loads((target / config).read_text(encoding="utf-8"))
        node = shutil.which("node")
        if node is None:
            raise RuntimeError("Node.js is required for the entry-point test")
        subprocess.run([node, str(base / "tests/wx-adapter.cjs")], cwd=target, check=True,
                       env=dict(os.environ, GAME_ROOT=str(target)))
        shutil.copyfile(file, out)
        if out.read_bytes() != file.read_bytes():
            raise RuntimeError("Output differs from the tested archive")
        (base / "docs").mkdir(exist_ok=True)
        shutil.copyfile(file, base / "docs" / "soda-rush-wechat.zip")
    print(f"Verified {len(names)} entries, {out.stat().st_size} bytes, {out}")


if __name__ == "__main__":
    release()
