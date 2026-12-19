"""Error-handling tests for backend/utils.py (issue: slow API / key runs out).

The openai/dotenv/prompts imports are stubbed, so these run with the
standard library only:  python3 -m unittest discover -s backend/tests
"""
import os
import sys
import types
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))


class APIStatusError(Exception):
    def __init__(self, status_code):
        super().__init__(f"upstream {status_code}")
        self.status_code = status_code


class AuthenticationError(APIStatusError):
    def __init__(self):
        super().__init__(401)


class APIConnectionError(Exception):
    pass


class APITimeoutError(Exception):
    pass


class FakeCompletions:
    def __init__(self, client):
        self.client = client

    def create(self, **kwargs):
        self.client.calls.append(kwargs)
        outcome = self.client.outcomes.pop(0)
        if callable(outcome):
            outcome = outcome(kwargs)
        if isinstance(outcome, Exception):
            raise outcome
        msg = types.SimpleNamespace(content=outcome)
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=msg)])


class FakeOpenAI:
    instances = []

    def __init__(self, api_key, base_url, timeout=None, max_retries=None):
        self.api_key = api_key
        self.timeout = timeout
        self.max_retries = max_retries
        self.calls = []
        self.outcomes = []
        self.chat = types.SimpleNamespace(completions=FakeCompletions(self))
        FakeOpenAI.instances.append(self)


openai_stub = types.ModuleType("openai")
openai_stub.OpenAI = FakeOpenAI
openai_stub.APIStatusError = APIStatusError
openai_stub.APIConnectionError = APIConnectionError
openai_stub.APITimeoutError = APITimeoutError
openai_stub.AuthenticationError = AuthenticationError
sys.modules["openai"] = openai_stub

dotenv_stub = types.ModuleType("dotenv")
dotenv_stub.load_dotenv = lambda *a, **k: None
sys.modules["dotenv"] = dotenv_stub

prompts_stub = types.ModuleType("prompts")
prompts_stub.SYSTEM_TUTOR = "tutor"
prompts_stub.triple_explanation_prompt = lambda *a: "p"
prompts_stub.simpler_explanation_prompt = lambda *a: "p"
prompts_stub.practice_problem_prompt = lambda *a: "p"
sys.modules["prompts"] = prompts_stub

import utils  # noqa: E402


class ChatErrorHandlingTest(unittest.TestCase):
    def setUp(self):
        FakeOpenAI.instances = []
        utils._clients = None
        utils._dead_keys = set()
        utils.RETRY_BACKOFF_SECONDS = 0
        os.environ["FEATHERLESS_API_KEY"] = "key-one"
        os.environ["FEATHERLESS_API_KEY_BACKUP"] = "key-two"
        os.environ.pop("FEATHERLESS_API_KEY_BACKUP_2", None)
        os.environ.pop("FEATHERLESS_API_KEYS", None)

    def clients(self):
        return utils._get_clients()

    def test_clients_have_a_timeout_and_no_sdk_retry(self):
        for client in self.clients():
            self.assertEqual(client.timeout, utils.REQUEST_TIMEOUT_SECONDS)
            self.assertEqual(client.max_retries, 0)

    def test_rate_limited_key_falls_over_to_backup(self):
        first, second = self.clients()
        first.outcomes = [APIStatusError(429)]
        second.outcomes = ["answer from backup"]
        self.assertEqual(utils._chat([{"role": "user", "content": "hi"}]),
                         "answer from backup")

    def test_dead_key_is_skipped_on_the_next_request(self):
        first, second = self.clients()
        first.outcomes = [AuthenticationError()]
        second.outcomes = ["first answer", "second answer"]
        self.assertEqual(utils._chat([]), "first answer")
        self.assertEqual(utils._chat([]), "second answer")
        self.assertEqual(first.outcomes, [])

    def test_all_keys_busy_gives_a_plain_message_without_raw_error(self):
        first, second = self.clients()
        first.outcomes = [APIStatusError(503)] * 3
        second.outcomes = [APIStatusError(503)] * 3
        with self.assertRaises(utils.ConceptClarityError) as caught:
            utils._chat([])
        self.assertEqual(caught.exception.status_code, 503)
        self.assertNotIn("upstream", str(caught.exception))

    def test_timeout_on_last_key_is_a_504_not_a_hang(self):
        first, second = self.clients()
        first.outcomes = [AuthenticationError()]
        second.outcomes = [APITimeoutError()] * 3
        with self.assertRaises(utils.ConceptClarityError) as caught:
            utils._chat([])
        self.assertEqual(caught.exception.status_code, 504)

    @staticmethod
    def _slow_timeout(clock):
        def outcome(kwargs):
            clock[0] += kwargs.get("timeout", utils.REQUEST_TIMEOUT_SECONDS)
            return APITimeoutError()
        return outcome

    def test_slow_primary_falls_over_to_backup_within_page_timeout(self):
        first, second = self.clients()
        now = [0.0]
        utils.RETRY_BACKOFF_SECONDS = 1.5
        first.outcomes = [self._slow_timeout(now)] * 3
        second.outcomes = ["answer from backup"]
        with mock.patch.object(utils.time, "monotonic", new=lambda: now[0]), \
                mock.patch.object(utils.time, "sleep", new=lambda s: now.__setitem__(0, now[0] + s)):
            answer = utils._chat([])
        self.assertEqual(answer, "answer from backup")
        self.assertLess(now[0], 60)
        self.assertLessEqual(now[0], utils.TOTAL_RETRY_BUDGET_SECONDS + 1e-6)
        self.assertEqual(len(first.calls), 1)

    def test_all_slow_keys_fit_total_budget(self):
        os.environ["FEATHERLESS_API_KEYS"] = "key-three"
        first, second, third = self.clients()
        now = [0.0]
        utils.RETRY_BACKOFF_SECONDS = 1.5
        for client in (first, second, third):
            client.outcomes = [self._slow_timeout(now)] * 3
        with mock.patch.object(utils.time, "monotonic", new=lambda: now[0]), \
                mock.patch.object(utils.time, "sleep", new=lambda s: now.__setitem__(0, now[0] + s)):
            with self.assertRaises(utils.ConceptClarityError) as caught:
                utils._chat([])
        self.assertEqual(caught.exception.status_code, 504)
        self.assertLessEqual(now[0], utils.TOTAL_RETRY_BUDGET_SECONDS + 1e-6)
        self.assertLess(now[0], 60)
        self.assertEqual(len(first.calls), 1)
        self.assertEqual(len(second.calls), 1)
        self.assertEqual(len(third.calls), 1)


if __name__ == "__main__":
    unittest.main()
