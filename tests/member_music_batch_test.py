import base64
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from member_music_batch import (REPORT, VERSION, atomic_json, checked_candidate, digest,
                                local_tracks, prepare_track, public_tracks, write_manifest)
from member_music_live_swap import BUCKET, public_object, swap_one


class MemberMusicBatchTests(unittest.TestCase):
    def test_catalog_uses_own_bucket_and_paginates(self):
        def load(url, **kw):
            self.assertIn("/documents/audioIndex?", url)
            fields = lambda path, url: {"fields": {"path": {"stringValue": path}, "url": {"stringValue": url}}}
            public = "https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/audio%2Fone.mp3?alt=media"
            return json.dumps({"documents": [fields("audio/One.mp3", public)],
                               **({} if "pageToken=" in url else {"nextPageToken": "page 2",
                                  "documents": [fields("audio/Two.mp3", "https://elsewhere.invalid/t.mp3")]})})
        a, b = public_tracks(load)
        self.assertIsNone(a["url"])
        self.assertEqual(public_object(b["url"]), "audio/one.mp3")
        with self.assertRaises(ValueError):
            public_object(b["url"].replace(".mp3", ".wav"))

    def test_copies_are_not_publishable_without_listening_and_rights_approval(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            original = root / "one.mp3"
            original.write_bytes(b"original")
            staging = root / "staging"
            (staging / "candidate-watermarked").mkdir(parents=True)
            track, = local_tracks(root, staging)
            def pilot(source, narration, target):
                self.assertEqual(source.read_bytes(), b"original")
                target.write_bytes(b"candidate")
                return {"signalTestPassed": True, "watermarkVersion": VERSION, "sha256": digest(target)}
            row = prepare_track(track, original, staging, pilot=pilot)
            self.assertEqual(row["status"], "candidate")
            self.assertFalse(row["ownerApproved"])
            self.assertFalse(row["rightsCleared"])
            self.assertEqual(row["originalSha256"], digest(original))
            self.assertEqual(original.read_bytes(), b"original")
            self.assertEqual(len(local_tracks(root, staging)), 1)
            atomic_json(staging / REPORT, {"tracks": [row]})
            review = root / "review.json"
            attrs = {"id": row["id"], "sha256": row["sha256"], "listeningPassed": True}
            atomic_json(review, {"schema": 1, "tracks": [attrs]})
            with self.assertRaises(ValueError):
                write_manifest(staging, review, root / "assets")
            self.assertFalse((root / "assets").exists())
            atomic_json(review, {"schema": 1, "tracks": [{**attrs, "rightsCleared": True}]})
            self.assertEqual(write_manifest(staging, review, root / "assets"), 1)
            manifest = json.loads((root / "assets" / "approved-music.json").read_text())
            self.assertEqual((root / "assets" / manifest["tracks"][0]["objectKey"]).read_bytes(), b"candidate")
            (staging / row["candidateKey"]).write_bytes(b"tampered")
            self.assertIsNone(checked_candidate(staging, row))

    def test_swap_is_conditional_and_preserves_existing_custom_metadata(self):
        with tempfile.TemporaryDirectory() as work:
            c = Path(work) / "candidate.mp3"
            c.write_bytes(b"candidate")
            name = "audio/unchanged name.mp3"
            expected_md5 = base64.b64encode(hashlib.md5(c.read_bytes(), usedforsecurity=False).digest()).decode()
            prior = {"bucket": BUCKET, "name": name, "generation": "123", "metageneration": "456",
                     "contentType": "audio/mpeg", "cacheControl": "public,max-age=300",
                     "acl": [{"entity": "allUsers", "role": "READER", "id": 3}],
                     "metadata": {"firebaseStorageDownloadTokens": "prior-placeholder", "custom": "keep"}}
            later = {**prior, "generation": "789", "md5Hash": expected_md5}
            seen = []
            def transport(url, token, **kw):
                seen.append(url)
                self.assertEqual(token, "test-token")
                if "uploadType" not in url:
                    self.assertIn("unchanged%20name.mp3", url)
                    return later
                q = parse_qs(urlsplit(url).query)
                self.assertEqual(q["ifGenerationMatch"], ["123"])
                self.assertEqual(q["ifMetagenerationMatch"], ["456"])
                self.assertEqual(q["name"], [name])
                prefix, music = kw["data"].split(b"Content-Type: audio/mpeg\r\n\r\n", 1)
                fields = json.loads(prefix.split(b"\r\n\r\n")[1].split(b"\r\n--", 1)[0])
                self.assertEqual(fields["md5Hash"], expected_md5)
                self.assertEqual(fields["metadata"], prior["metadata"])
                self.assertEqual(fields["acl"], [{"entity": "allUsers", "role": "READER"}])
                self.assertTrue(music.startswith(c.read_bytes()))
                return {"generation": "789"}
            self.assertEqual(swap_one(name=name, current=prior, candidate=c, token="test-token", transport=transport)["generation"], "789")
            self.assertEqual(len(seen), 2)
            with self.assertRaises(ValueError):
                swap_one(name=name, current={**prior, "generation": ""}, candidate=c, token="test-token", transport=transport)
            with self.assertRaises(RuntimeError):
                swap_one(name=name, current=prior, candidate=c, token="test-token",
                         transport=lambda url, token, **kw: {"generation":"789","md5Hash":expected_md5,"metadata":{}})
            self.assertEqual(len(seen), 2)


if __name__ == "__main__":
    unittest.main()
