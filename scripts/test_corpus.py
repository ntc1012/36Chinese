import json
import tempfile
import unittest
from collections import Counter
from pathlib import Path
from unittest.mock import patch

import corpus
from publish_examples import publish


class PipelineTests(unittest.TestCase):
    def test_normalization_preserves_tones(self):
        self.assertEqual(corpus.clean("\ufeff  To\u0302i \u200b  đi "), "Tôi đi")
        self.assertEqual(corpus.key("TÔI đi!"), corpus.key("Tôi đi."))
        self.assertNotEqual(corpus.key("má"), corpus.key("ma"))

    def test_warnings(self):
        self.assertIn("invalid", corpus.issues("书", "s�ch"))
        self.assertIn("han_in_vi", corpus.issues("书", "sách 書"))
        self.assertIn("possible_english", corpus.issues("书", "the book"))
        self.assertIn("no_diacritics", corpus.issues("书", "sach"))
        self.assertIn("numbers", corpus.issues("我买了3本书。", "Tôi mua 2 cuốn sách.", True))
        self.assertIn("question", corpus.issues("你去哪儿？", "Bạn đi đâu.", True))
        self.assertFalse(corpus.issues("我不知道。", "Tôi không biết.", True))

    def test_dedup_and_alternatives(self):
        rows = [dict(ref=str(i), zh="还", pinyin=p, vi=v)
                for i, (p, v) in enumerate([("hai2", "Vẫn"), ("hai2", "vẫn!"),
                                             ("hai2", "Còn"), ("huan2", "Trả lại")])]
        with tempfile.TemporaryDirectory() as d, patch.object(corpus, "WORK", Path(d)):
            corpus.stage(rows, "dictionary", Counter())
            data = (Path(d) / "dictionary.jsonl").read_text("utf8")
            self.assertEqual([json.loads(s)["status"] for s in data.splitlines()],
                             ["candidate", "duplicate", "review", "candidate"])

    def test_publication_requires_stable_sources_and_valid_sense(self):
        row = dict(ref="ta:1:2", zh="我不知道。", original="我不知道。",
                   authors=["a", "b"], vi="Tôi không biết.")
        decision = "ta:1:2\t" + corpus.fingerprint(row) + "\t知道\tTôi không biết."
        row["status"] = "candidate"
        senses = {"知道": "知道"}
        data, credits = publish([row], [decision], senses)
        self.assertEqual(data["知道"][0], row["zh"])
        self.assertIn("a https://tatoeba.org/en/sentences/show/1", credits)
        for changed in ({"vi": "Tôi biết."}, {"authors": ["a", "c"]}, {"status": "reject"}):
            with self.assertRaises(ValueError):
                publish([{**row, **changed}], [decision], senses)
        with self.assertRaises(ValueError):
            publish([row], [decision], {"知道": "天气"})
        with self.assertRaises(ValueError):
            publish([row], [decision, decision], senses)
