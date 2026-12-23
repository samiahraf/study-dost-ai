"""Error-handling tests for backend/utils.py (issue: slow API / key runs out).

The openai/dotenv/prompts imports are stubbed, so these run with the
standard library only:  python3 -m unittest discover -s backend/tests
"""
import os
import sys
import types
import unittest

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
        outcome = self.client.outcomes.pop(0)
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
        os.environ.pop("RETRY_BUDGET_SECONDS", None)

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

    def test_slow_key_falls_over_without_retrying_it_first(self):
        # Issue #6: retrying a timed-out key can outlast the page's
        # 60-second wait, so the backup key gets its turn straight away.
        first, second = self.clients()
        first.outcomes = [APITimeoutError()] * 3
        second.outcomes = ["answer from backup"]
        self.assertEqual(utils._chat([]), "answer from backup")
        self.assertEqual(len(first.outcomes), 2)  # tried once, not 3 times

    def test_total_budget_stops_the_chain_inside_the_page_timeout(self):
        # Each attempt burns 20 seconds of budget; with a 45-second
        # budget the chain must stop instead of starting a 4th attempt.
        first, second = self.clients()
        first.outcomes = [APIStatusError(503)] * 3
        second.outcomes = [APIStatusError(503)] * 3
        clock = [0.0]
        real_create = FakeCompletions.create

        def slow_create(self_, **kwargs):
            clock[0] += 20
            return real_create(self_, **kwargs)

        FakeCompletions.create = slow_create
        real_monotonic = utils.time.monotonic
        utils.time.monotonic = lambda: clock[0]
        try:
            with self.assertRaises(utils.ConceptClarityError) as caught:
                utils._chat([])
        finally:
            FakeCompletions.create = real_create
            utils.time.monotonic = real_monotonic
        self.assertEqual(caught.exception.status_code, 503)
        tried = 6 - len(first.outcomes) - len(second.outcomes)
        self.assertLessEqual(tried * 20, utils.TOTAL_BUDGET_SECONDS + 20)
        self.assertLess(tried, 6)

    def test_budget_is_inside_the_sixty_second_page_timeout(self):
        self.assertLess(utils.TOTAL_BUDGET_SECONDS, 60)
        self.assertLess(utils._total_budget_seconds(), 60)

    def test_retry_budget_defaults_to_45_seconds(self):
        self.assertEqual(utils._total_budget_seconds(), 45)

    def test_retry_budget_can_be_set_from_the_environment(self):
        os.environ["RETRY_BUDGET_SECONDS"] = "30"
        self.assertEqual(utils._total_budget_seconds(), 30)

    def test_unreadable_retry_budget_falls_back_to_the_default(self):
        for raw in ("soon", "0", "-5", "", "inf", "-inf", "nan", "Infinity"):
            os.environ["RETRY_BUDGET_SECONDS"] = raw
            self.assertEqual(utils._total_budget_seconds(), 45, raw)

    def test_timeout_on_last_key_is_a_504_not_a_hang(self):
        first, second = self.clients()
        first.outcomes = [AuthenticationError()]
        second.outcomes = [APITimeoutError()] * 3
        with self.assertRaises(utils.ConceptClarityError) as caught:
            utils._chat([])
        self.assertEqual(caught.exception.status_code, 504)


if __name__ == "__main__":
    unittest.main()
