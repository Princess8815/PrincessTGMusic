#!/usr/bin/env python3
"""Plan or execute reviewed in-place PrincessTG Firebase playback replacements.

Dry-run is the default. No URL, access token or Firebase download token is logged.
Never accepts arbitrary bucket names. Never deletes objects or modifies backup WAVs.
"""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import tempfile
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

from member_music_batch import (MAX_INPUT, REPORT, VERSION, atomic_json,
                                checked_candidate, curl, digest, public_object, public_tracks, read_json)

BUCKET = "music-and-poetry.firebasestorage.app"
API = "https://storage.googleapis.com"
ALLOWED_FIELDS = ("cacheControl", "contentType", "contentDisposition", "contentLanguage",
                  "contentEncoding", "customTime", "storageClass")

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

OPENER = build_opener(NoRedirect)


def request_json(url, token, *, data=None, content_type=None, opener=OPENER):
    h = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    if data is not None:
        h["Content-Type"] = content_type
    try:
        req = Request(url, data=data, headers=h)
        with opener.open(req, timeout=60) as response:
            return json.loads(response.read(131073).decode("utf-8"))
    except HTTPError as e:
        if e.code == 412:
            raise RuntimeError("Object generation or metadata changed; the write was rejected.") from None
        raise RuntimeError(f"Google Storage request rejected (HTTP {e.code}).") from None
    except (TimeoutError, URLError, ValueError):
        raise RuntimeError("Google Storage reply did not confirm the operation; inspect the live object before retrying.") from None


def get_metadata(name, token, transport=request_json):
    url = API + "/storage/v1/b/" + BUCKET + "/o/" + quote(name, safe="") + "?projection=full"
    return transport(url, token)


def swap_one(*, name, current, candidate, token, transport=request_json, boundary=None):
    generation, meta = str(current.get("generation", "")), str(current.get("metageneration", ""))
    if not generation.isdecimal() or not meta.isdecimal() or int(generation) <= 0 or int(meta) <= 0:
        raise ValueError("Storage omitted the object generation; refusing an unconditional write.")
    if current.get("name") != name or current.get("bucket") != BUCKET:
        raise ValueError("Storage metadata identifies a different object.")
    if current.get("temporaryHold") or current.get("eventBasedHold") or current.get("retention") or current.get("customerEncryption") or current.get("kmsKeyName"):
        raise ValueError("Object has a hold, retention policy, or customer encryption; manual migration required.")
    if current.get("contentEncoding") not in (None, "", "identity"):
        raise ValueError("Refusing to replace an encoded playback object with a raw MP3.")
    if current.get("contentType", "audio/mpeg") not in ("audio/mpeg", "audio/mp3", "application/octet-stream"):
        raise ValueError("Object does not have a supported playback content type.")
    custom = current.get("metadata", {})
    if not isinstance(custom, dict) or any(not isinstance(k, str) or not isinstance(v, str) for k, v in custom.items()):
        raise ValueError("Invalid existing object custom metadata.")
    acl = current.get("acl")
    if acl is not None and (not isinstance(acl, list) or any(not a.get("entity") or not a.get("role") for a in acl)):
        raise ValueError("Existing object has unsupported access metadata.")
    payload = candidate.read_bytes()
    # MD5 is the GCS upload integrity field; SHA-256 is checked independently.
    md5 = base64.b64encode(hashlib.md5(payload, usedforsecurity=False).digest()).decode()
    writable = {k: current[k] for k in ALLOWED_FIELDS if k in current}
    writable.update(name=name, metadata=custom.copy(), md5Hash=md5)
    writable.setdefault("contentType", "audio/mpeg")
    if acl:
        writable["acl"] = [{"entity": a["entity"], "role": a["role"]} for a in acl]
    boundary = boundary or "starlight-" + secrets.token_hex(28)
    prefix = ("--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n").encode()
    middle = ("\r\n--" + boundary + "\r\nContent-Type: audio/mpeg\r\n\r\n").encode()
    end = ("\r\n--" + boundary + "--\r\n").encode()
    content = prefix + json.dumps(writable, ensure_ascii=False).encode() + middle + payload + end
    query = urlencode({"uploadType": "multipart", "name": name, "projection": "full",
                       "ifGenerationMatch": generation, "ifMetagenerationMatch": meta})
    url = API + "/upload/storage/v1/b/" + BUCKET + "/o?" + query
    response = transport(url, token, data=content, content_type=f'multipart/related; boundary="{boundary}"')
    latest = get_metadata(name, token, transport)
    if (not response.get("generation") or response["generation"] != latest.get("generation")
        or str(latest["generation"]) == generation or latest.get("md5Hash") != md5
        or latest.get("metadata", {}) != custom or latest.get("contentType") != writable["contentType"]):
        raise RuntimeError("Upload may have completed, but object generation, content or metadata did not verify.")
    for field in ("cacheControl", "contentDisposition", "contentLanguage", "contentEncoding", "customTime", "storageClass"):
        if field in current and current[field] != latest.get(field):
            raise RuntimeError("Upload completed but playback object metadata changed; stop before further writes.")
    if acl:
        key = lambda a: (a["entity"], a["role"])
        if sorted(map(key, latest.get("acl", []))) != sorted(map(key, acl)):
            raise RuntimeError("Upload completed but object ACL changed; stop before further writes.")
    return latest


def get_token():
    token = os.environ.get("PRINCESSTG_GCS_ACCESS_TOKEN", "").strip()
    if token and not any(c.isspace() for c in token):
        return token
    try:
        proc = subprocess.run(["gcloud", "auth", "application-default", "print-access-token"],
                              capture_output=True, text=True, timeout=20, check=True)
    except (OSError, subprocess.SubprocessError):
        raise ValueError("No Google Storage write credentials are available. Planning requires no credentials.") from None
    token = proc.stdout.strip()
    if not token or any(c.isspace() for c in token):
        raise ValueError("Google Cloud did not return an access token.")
    return token


def approved_rows(folder, review_file, ids):
    review = read_json(review_file)
    if review.get("schema") != 1 or not isinstance(review.get("tracks"), list):
        raise ValueError("Invalid review.")
    approvals = {}
    for row in review["tracks"]:
        ident = row.get("id")
        if not isinstance(ident, str) or ident in approvals:
            raise ValueError("Duplicate or invalid review entry.")
        approvals[ident] = row
    if not ids:
        ids = list(approvals)
    if not ids or len(set(ids)) != len(ids):
        raise ValueError("Select at least one unique reviewed track.")
    results = {r["id"]: r for r in read_json(folder / REPORT)["tracks"]}
    items = []
    for ident in ids:
        row, review = results.get(ident, {}), approvals.get(ident, {})
        path = checked_candidate(folder, row)
        if not path or review.get("sha256") != row["sha256"] or review.get("listeningPassed") is not True:
            raise ValueError("Every live candidate must have passed listening review for its exact verified hash.")
        old_sha = row.get("originalSha256")
        if not isinstance(old_sha, str) or not re.fullmatch(r"[0-9a-f]{64}", old_sha):
            raise ValueError("Missing source verification hash; rerun the public playback preparation.")
        items.append((row, path))
    return items


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--staging", required=True, type=Path)
    parser.add_argument("--review", required=True, type=Path)
    parser.add_argument("--track", action="append", default=[])
    parser.add_argument("--apply", action="store_true", help="Actually replace the selected live MP3 objects.")
    parser.add_argument("--confirm", help="Required when applying: REPLACE_ONLY_LIVE_MP3S")
    parser.add_argument("--wav-backups-confirmed", action="store_true", help="Assert that the corresponding WAV masters are secured.")
    parser.add_argument("--receipt", type=Path, help="Append-safe per-track apply receipt; must be a new file.")
    args = parser.parse_args()
    try:
        if args.apply and (args.confirm != "REPLACE_ONLY_LIVE_MP3S" or not args.wav_backups_confirmed
                           or not args.receipt or args.receipt.exists()):
            parser.error("Apply requires a new receipt path, the explicit confirmation phrase and confirmed WAV backups.")
        items = approved_rows(args.staging, args.review, args.track)
        index = {r["id"]: r for r in public_tracks()}
        plan = []
        for row, candidate in items:
            entry = index.get(row["id"], {})
            if not entry.get("url"):
                raise ValueError("Reviewed track does not map to the current PrincessTG public catalog.")
            plan.append((row, candidate, entry["url"], public_object(entry["url"])))
        if len({p[3] for p in plan}) != len(plan):
            raise ValueError("Multiple reviewed tracks map to one object; review the catalog.")
        summaries = [{"id": r["id"], "title": r["title"], "originalBytes": r.get("originalBytes"),
                      "watermarkedBytes": candidate.stat().st_size, "sha256": r["sha256"]}
                     for r, candidate, _, _ in plan]
        if not args.apply:
            print(json.dumps({"apply": False, "objectCount": len(plan), "tracks": summaries}, ensure_ascii=False, indent=2))
            return
        token, results = get_token(), []
        for (row, candidate, public_url, name), summary in zip(plan, summaries):
            metadata = get_metadata(name, token)
            if digest(candidate) != row["sha256"]:
                raise ValueError("Reviewed candidate changed before upload.")
            with tempfile.TemporaryDirectory(prefix="ptg-playback-verify-") as folder:
                original, fetched = Path(folder) / "before.mp3", Path(folder) / "after.mp3"
                # Refuse stale source candidates. The generation precondition closes the race after this read.
                sep = "&" if "?" in public_url else "?"
                curl(public_url + sep + "ptgverify=" + secrets.token_hex(12), original, MAX_INPUT)
                expected_md5 = base64.b64encode(hashlib.md5(original.read_bytes(), usedforsecurity=False).digest()).decode()
                if digest(original) != row["originalSha256"] or expected_md5 != metadata.get("md5Hash"):
                    raise ValueError("Live original changed since qualification; stop and requalify it.")
                results.append({**summary, "beforeGeneration": metadata["generation"], "status": "applying"})
                atomic_json(args.receipt, {"watermarkVersion": VERSION, "tracks": results})
                latest = swap_one(name=name, current=metadata, candidate=candidate, token=token)
                curl(public_url + sep + "ptgverify=" + secrets.token_hex(12), fetched, MAX_INPUT)
                if digest(fetched) != row["sha256"]:
                    raise RuntimeError("Public Firebase playback did not serve the expected bytes; stop before further writes.")
                results[-1].update(afterGeneration=latest["generation"], status="verified")
                atomic_json(args.receipt, {"watermarkVersion": VERSION, "tracks": results})
                print(f"Verified existing playback link: {row['title']}", flush=True)
        print(json.dumps({"apply": True, "verified": len(results)}))
    except (ValueError, RuntimeError, OSError, KeyError, TypeError) as e:
        parser.error(str(e))


if __name__ == "__main__":
    main()

