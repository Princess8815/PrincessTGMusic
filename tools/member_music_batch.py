#!/usr/bin/env python3
"""Prepare and review private PrincessTG watermarked music copies. Never deploys."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.parse import parse_qs, unquote, urlencode, urlsplit

ROOT = Path(__file__).resolve().parent
PILOT = ROOT / "member_music_watermark.py"
INDEX = "https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/audioIndex"
OBJECT_ROOT = "/v0/b/music-and-poetry.firebasestorage.app/o/"
VERSION = "princesstg-signal-v1"
REPORT = "watermark-review.json"
VALID_ID = re.compile(r"[a-z0-9][a-z0-9-]{0,79}")
VALID_SUM = re.compile(r"[a-f0-9]{64}")
MAX_INPUT = 64 * 1024 * 1024
MAX_OUTPUT = 24 * 1024 * 1024
MEDIA_EXTENSIONS = {".wav", ".mp3", ".m4a", ".flac", ".aiff", ".ogg", ".opus"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def atomic_json(path, value):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as stream:
        temp = Path(stream.name)
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write("\n")
    try:
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def track_title(raw):
    return re.sub(r"[\[\]\x00-\x1f\x7f]", " ", raw).strip()[:160] or "Untitled track"


def track_id(title, key):
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:55].rstrip("-")
    return (slug or "track") + "-" + hashlib.sha256(key.encode("utf-8")).hexdigest()[:16]


def public_url(url):
    if not isinstance(url, str):
        return False
    p = urlsplit(url)
    return (p.scheme == "https" and p.netloc == "firebasestorage.googleapis.com"
            and p.path.startswith(OBJECT_ROOT) and not p.fragment)

def public_object(url):
    if not public_url(url):
        raise ValueError("Unsupported playback object.")
    path = urlsplit(url).path
    value = unquote(path[len(OBJECT_ROOT):])
    if (not value.lower().endswith(".mp3") or len(value) > 1024
        or any(c in value for c in ("\\", "\x00", "\r", "\n"))
        or any(p in {".", "..", ""} for p in value.split("/"))):
        raise ValueError("Playback replacement accepts only named MP3 objects, never WAV backups.")
    return value


def curl(url, output=None, max_bytes=MAX_INPUT):
    args = ["curl", "--silent", "--show-error", "--fail", "--proto", "=https",
            "--connect-timeout", "15", "--max-time", "180",
            "--max-filesize", str(max_bytes), "--retry", "2"]
    if output is not None:
        args += ["--output", str(output)]
    proc = subprocess.run([*args, "--", url], capture_output=True, check=False)
    if proc.returncode:
        # Signed public storage URLs should never be included in reports.
        raise RuntimeError("Catalog fetch failed (curl exit " + str(proc.returncode) + ").")
    return proc.stdout


def public_tracks(load=curl):
    token, seen, tracks = "", set(), {}
    for _ in range(100):
        query = {"pageSize": 200}
        if token:
            query["pageToken"] = token
        payload = json.loads(load(INDEX + "?" + urlencode(query), max_bytes=3_000_000))
        for row in payload.get("documents", []):
            f = row.get("fields", {})
            path = f.get("path", {}).get("stringValue", "")
            url = f.get("url", {}).get("stringValue")
            if not re.fullmatch(r"audio/[^/\\]+\.mp3", path, re.IGNORECASE) or ".." in path:
                continue
            if path in tracks:
                continue
            title = track_title(path.rsplit("/", 1)[-1][:-4])
            tracks[path] = {"id": track_id(title, path), "title": title, "url": url if public_url(url) else None}
        token = payload.get("nextPageToken")
        if not token:
            return list(tracks.values())
        if not isinstance(token, str) or token in seen:
            raise ValueError("Invalid catalog pagination; no partial list will be processed.")
        seen.add(token)
    raise ValueError("Catalog pagination limit exceeded.")


def local_tracks(folder, excluded):
    folder = folder.resolve()
    excluded = excluded.resolve()
    if folder == excluded:
        raise ValueError("Use a separate staging folder, not the original music folder.")
    tracks = []
    for path in sorted(folder.rglob("*")):
        if path.is_symlink() or not path.is_file() or path.suffix.lower() not in MEDIA_EXTENSIONS:
            continue
        if path.resolve().is_relative_to(excluded):
            continue
        title = track_title(path.stem)
        tracks.append({"id": track_id(title, path.relative_to(folder).as_posix()), "title": title, "file": path})
    return tracks


def run_pilot(source, narration, target):
    env = {**os.environ, "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1"}
    proc = subprocess.run([sys.executable, str(PILOT), str(source), str(narration), str(target)],
                          capture_output=True, text=True, env=env, timeout=900)
    try:
        model_report = json.loads(proc.stdout[proc.stdout.index("{"):])
    except (ValueError, json.JSONDecodeError):
        model_report = {}
    if not model_report:
        detail = next((s for s in reversed(proc.stderr.splitlines()) if "Error:" in s), "")
        if "No module named" in detail:
            raise RuntimeError("Missing AudioSeal dependencies; install torch, torchaudio, numpy and audioseal.")
        raise RuntimeError("AudioSeal did not complete the pilot. Check dependencies and media input.")
    return model_report


def prepare_track(track, narration, folder, pilot=run_pilot):
    item = {k: track[k] for k in ("id", "title")}
    try:
        with tempfile.TemporaryDirectory(prefix="ptg-watermark-", dir=folder) as work:
            scratch = Path(work)
            source = track.get("file")
            if source is None:
                if not public_url(track.get("url")):
                    raise ValueError("Public catalog link is missing or is not a PrincessTG storage URL.")
                source = scratch / "source.mp3"
                curl(track["url"], source)
            if not 0 < source.stat().st_size <= MAX_INPUT:
                raise ValueError("Input must be between 1 byte and 64 MiB.")
            candidate = scratch / "candidate.mp3"
            model = pilot(source, narration, candidate)
            item["checks"] = model.get("samples")
            item["quality"] = model.get("quality")
            item["originalBytes"] = source.stat().st_size
            item["originalSha256"] = digest(source)
            if model.get("signalTestPassed") is not True or model.get("watermarkVersion") != VERSION:
                raise ValueError("Signal failed the pilot detection checks.")
            if not candidate.is_file() or not 0 < candidate.stat().st_size <= MAX_OUTPUT:
                raise ValueError("Candidate exceeds player size limits or is missing.")
            sha = digest(candidate)
            if model.get("sha256") != sha:
                raise ValueError("Candidate hash differs from the pilot report.")
            key = f"candidate-watermarked/{track['id']}-{sha}.mp3"
            output = folder / key
            if output.exists() and digest(output) != sha:
                raise ValueError("A different file already occupies this candidate path.")
            if not output.exists():
                candidate.replace(output)
            return {**item, "status": "candidate", "sha256": sha, "candidateBytes": output.stat().st_size, "candidateKey": key,
                    "watermarkVersion": VERSION, "requiresHumanListening": True,
                    "rightsCleared": False, "ownerApproved": False}
    except subprocess.TimeoutExpired:
        reason = "Watermark pilot exceeded its time limit."
    except (OSError, RuntimeError, ValueError) as e:
        reason = str(e) if not isinstance(e, OSError) else type(e).__name__
    return {**item, "status": "failed", "reason": reason}


def checked_candidate(folder, row):
    ident, sha, version = row.get("id"), row.get("sha256"), row.get("watermarkVersion")
    if (not isinstance(ident, str) or not VALID_ID.fullmatch(ident) or not isinstance(sha, str)
        or not VALID_SUM.fullmatch(sha) or version != VERSION or row.get("status") != "candidate"):
        return None
    expected = f"candidate-watermarked/{ident}-{sha}.mp3"
    source = folder / expected
    if (row.get("candidateKey") != expected or source.is_symlink() or source.parent.is_symlink()
        or not source.is_file() or not 0 < source.stat().st_size <= MAX_OUTPUT
        or digest(source) != sha):
        return None
    return source


def reviewed_candidates(folder, review_json):
    approval = read_json(review_json)
    if approval.get("schema") != 1 or not isinstance(approval.get("tracks"), list):
        raise ValueError("Invalid review file.")
    report = read_json(folder / REPORT)
    results = {r["id"]: r for r in report["tracks"]}
    entries, chosen, sources = [], set(), []
    for review in approval["tracks"]:
        ident, sha = review.get("id"), review.get("sha256")
        if ident in chosen or review.get("rightsCleared") is not True or review.get("listeningPassed") is not True:
            raise ValueError("Every selected track needs unique, explicit rights and listening approval.")
        row = results.get(ident) or {}
        source = checked_candidate(folder, row)
        if not source or sha != row["sha256"]:
            raise ValueError("An approved track is missing or its verified hash has changed.")
        chosen.add(ident)
        object_key = f"approved-watermarked/{ident}-{sha}.mp3"
        entries.append({"id": ident, "title": row["title"], "rightsCleared": True, "ownerApproved": True,
                        "watermarkVerified": True, "watermarkVersion": VERSION, "format": "mp3",
                        "sha256": sha, "objectKey": object_key})
        sources.append((source, object_key))
    if not entries:
        raise ValueError("No reviewed tracks were selected for the manifest.")
    if len(entries) > 1000:
        raise ValueError("Maximum 1000 tracks per private preview catalog.")
    return entries, sources


def write_manifest(folder, review_json, asset_root):
    if asset_root.resolve() == folder.resolve() or asset_root.exists() and any(asset_root.iterdir()):
        raise ValueError("Use a new or empty asset folder separate from staging and originals.")
    entries, sources = reviewed_candidates(folder, review_json)
    asset_root.mkdir(parents=True, exist_ok=True)
    (asset_root / "approved-watermarked").mkdir()
    for source, key in sources:
        with (asset_root / key).open("xb") as stream:
            stream.write(source.read_bytes())
    atomic_json(asset_root / "approved-music.json", {"schema": 1, "tracks": entries})
    return len(entries)


def write_reference(folder, review_json, output, inventory=public_tracks):
    """Create a private manifest pointing at the same existing playback objects.

    The consumer MUST verify SHA-256 against the fetched bytes and reject an
    unmarked/stale object. This command does not copy a file or publish.
    """
    if output.exists() or output.name != "approved-firebase-music.json":
        raise ValueError("Use a new private output named approved-firebase-music.json.")
    entries, _ = reviewed_candidates(folder, review_json)
    index = {track["id"]: track for track in inventory()}
    for entry in entries:
        url = (index.get(entry["id"]) or {}).get("url")
        path = public_object(url)
        query = parse_qs(urlsplit(url).query, keep_blank_values=True)
        tokens = query.get("token", [])
        if (query.get("alt") != ["media"] or set(query) != {"alt", "token"}
            or len(tokens) != 1 or not re.fullmatch(r"[A-Za-z0-9_-]{8,200}", tokens[0])):
            raise ValueError("Current playback link is missing a supported Firebase download token.")
        entry.update(firebasePath=path, firebaseUrl=url)
    output.parent.mkdir(parents=True, exist_ok=True)
    # Container temporary files use restrictive permissions. Do not upload to a public bucket.
    atomic_json(output, {"schema": 1, "tracks": entries})
    return len(entries)


def run_batch(tracks, staging, narration, workers, limit):
    staging.mkdir(parents=True, exist_ok=True)
    (staging / "candidate-watermarked").mkdir(exist_ok=True)
    if (staging / "candidate-watermarked").is_symlink():
        raise ValueError("Candidate directory cannot be a symlink.")
    report_path = staging / REPORT
    old = read_json(report_path).get("tracks", []) if report_path.exists() else []
    state = {r["id"]: r for r in old if r.get("id")}
    todo = [r for r in tracks if not checked_candidate(staging, state.get(r["id"], {}))]
    if limit:
        todo = todo[:limit]
    with ThreadPoolExecutor(max_workers=workers) as executor:
        for result in executor.map(lambda r: prepare_track(r, narration, staging), todo):
            state[result["id"]] = result
            atomic_json(report_path, {"schema": 1, "discovered": len(tracks), "tracks": list(state.values())})
            print(f"{result['status']}: {result['title']}", flush=True)
    active = [state.get(t["id"], {}) for t in tracks]
    counts = {status: sum(r.get("status", "pending") == status for r in active) for status in ("candidate", "failed", "pending")}
    print(json.dumps({"discovered": len(tracks), **counts, "requiresReview": True}, indent=2), flush=True)
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="mode", required=True)
    prepare = sub.add_parser("prepare", help="Make verified, unpublished copies. Does not approve licensing.")
    sources = prepare.add_mutually_exclusive_group(required=True)
    sources.add_argument("--public-catalog", action="store_true", help="Read only the public PrincessTG Firebase catalog.")
    sources.add_argument("--source-dir", type=Path, help="Directory of PrincessTG masters.")
    prepare.add_argument("--staging", required=True, type=Path)
    prepare.add_argument("--narration", required=True, type=Path, help="Representative, rights-cleared narration for the listening-condition test.")
    prepare.add_argument("--workers", type=int, choices=range(1, 5), default=1, metavar="1-4")
    prepare.add_argument("--limit", type=int, default=0, help="Process up to this many outstanding tracks; 0 means all.")
    listing = sub.add_parser("inventory", help="Count public site tracks without downloading media.")
    listing.add_argument("--titles", action="store_true")
    approve = sub.add_parser("approve", help="Build the private staging manifest from a separate explicit review file.")
    approve.add_argument("--staging", required=True, type=Path)
    approve.add_argument("--review", required=True, type=Path)
    approve.add_argument("--assets", required=True, type=Path)
    reference = sub.add_parser("reference", help="Make a private one-copy Firebase manifest; do not deploy.")
    reference.add_argument("--staging", required=True, type=Path)
    reference.add_argument("--review", required=True, type=Path)
    reference.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.mode == "inventory":
            tracks = public_tracks()
            print(json.dumps({"count": len(tracks), "usableLinks": sum(bool(t["url"]) for t in tracks),
                              **({"tracks": [{k: t[k] for k in ("id", "title")} for t in tracks]} if args.titles else {})},
                             ensure_ascii=False, indent=2))
        elif args.mode == "approve":
            print(json.dumps({"approved": write_manifest(args.staging, args.review, args.assets), "published": False}))
        elif args.mode == "reference":
            print(json.dumps({"referenced":write_reference(args.staging, args.review, args.output),"published":False}))
        else:
            if args.limit < 0 or not args.narration.is_file():
                parser.error("Supply a real narration file and a nonnegative limit.")
            if args.source_dir and not args.source_dir.is_dir():
                parser.error("Source directory not found.")
            tracks = public_tracks() if args.public_catalog else local_tracks(args.source_dir, args.staging)
            if not tracks:
                parser.error("No PrincessTG audio sources were found.")
            # Avoid downloading the whole catalog if the required model runtime cannot load.
            import importlib.util
            missing = [name for name in ("torch", "torchaudio", "numpy", "audioseal") if not importlib.util.find_spec(name)]
            if missing:
                parser.error("Missing Python dependencies: " + ", ".join(missing))
            counts = run_batch(tracks, args.staging, args.narration.resolve(), args.workers, args.limit)
            if counts["failed"]:
                raise SystemExit(2)
    except (ValueError, RuntimeError, OSError, KeyError, TypeError) as e:
        parser.error(str(e))


if __name__ == "__main__":
    main()

