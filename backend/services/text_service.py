import re
from typing import Any, Dict

MAX_PATTERN_LENGTH = 1_000
MAX_REPLACE_LENGTH = 10_000
MAX_REGEX_MATCHES = 10_000
MAX_REPLACE_OUTPUT_LENGTH = 2_000_000


def _has_nested_quantifier(pattern: str) -> bool:
    """
    Detects nested quantifiers (e.g. (a+)+, (a*)*, ([a-z]+){2,}) that can trigger
    exponential catastrophic backtracking (ReDoS) in Python's backtracking re engine.
    """
    group_has_quantifier: list[bool] = []
    in_char_class = False
    i = 0
    n = len(pattern)

    def _is_repeating_quantifier(idx: int) -> tuple[bool, int]:
        if idx >= n:
            return False, idx
        ch = pattern[idx]
        if ch in ("+", "*"):
            return True, idx + 1
        if ch == "{":
            close = pattern.find("}", idx + 1)
            if close != -1:
                body = pattern[idx + 1 : close]
                if "," in body:
                    return True, close + 1
                if body.isdigit() and int(body) > 1:
                    return True, close + 1
        return False, idx

    while i < n:
        ch = pattern[i]
        if ch == "\\":
            i += 2
            continue
        if in_char_class:
            if ch == "]":
                in_char_class = False
            i += 1
            continue
        if ch == "[":
            in_char_class = True
            i += 1
            continue
        if ch == "(":
            group_has_quantifier.append(False)
            i += 1
            continue
        if ch == ")":
            inner_quantified = group_has_quantifier.pop() if group_has_quantifier else False
            is_rep, next_i = _is_repeating_quantifier(i + 1)
            if is_rep and inner_quantified:
                return True
            if (is_rep or inner_quantified) and group_has_quantifier:
                group_has_quantifier[-1] = True
            i = next_i if is_rep else i + 1
            continue

        is_rep, next_i = _is_repeating_quantifier(i)
        if is_rep:
            if group_has_quantifier:
                group_has_quantifier[-1] = True
            i = next_i
            continue
        i += 1

    return False


class TextService:
    @staticmethod
    def test_regex(
        text: str,
        pattern: str,
        replace_pattern: str,
        flags_str: str,
        mode: str,
        global_match: bool = True,
    ) -> Dict[str, Any]:
        if len(pattern) > MAX_PATTERN_LENGTH:
            raise ValueError(f"Regex pattern exceeds maximum length of {MAX_PATTERN_LENGTH} characters.")
        if len(replace_pattern) > MAX_REPLACE_LENGTH:
            raise ValueError(f"Replacement pattern exceeds maximum length of {MAX_REPLACE_LENGTH} characters.")
        if _has_nested_quantifier(pattern):
            raise ValueError("Regex pattern rejected: nested quantifiers may cause catastrophic backtracking (ReDoS).")

        flags_mask = 0
        if "i" in flags_str:
            flags_mask |= re.IGNORECASE
        if "m" in flags_str:
            flags_mask |= re.MULTILINE

        try:
            regex = re.compile(pattern, flags_mask)
        except re.error as e:
            raise ValueError(f"Invalid Regular Expression: {str(e)}")

        if mode == "replace":
            try:
                sub_count = MAX_REGEX_MATCHES if global_match else 1
                replaced = regex.sub(replace_pattern, text, count=sub_count)
                if len(replaced) > MAX_REPLACE_OUTPUT_LENGTH:
                    raise ValueError("Replacement output exceeds maximum allowed size.")
                return {"output": replaced, "matches": []}
            except ValueError:
                raise
            except Exception as e:
                raise ValueError(f"Replacement Error: {str(e)}")

        matches = []
        truncated = False
        if global_match:
            for match in regex.finditer(text):
                if len(matches) >= MAX_REGEX_MATCHES:
                    truncated = True
                    break
                matches.append({
                    "text": match.group(0),
                    "start": match.start(),
                    "end": match.end(),
                    "groups": list(match.groups()),
                    "groupdict": match.groupdict(),
                })
        else:
            match = regex.search(text)
            if match is not None:
                matches.append({
                    "text": match.group(0),
                    "start": match.start(),
                    "end": match.end(),
                    "groups": list(match.groups()),
                    "groupdict": match.groupdict(),
                })

        if not matches:
            output_str = "No matches found."
        else:
            summary = []
            for idx, m in enumerate(matches):
                groups_info = f" | Groups: {m['groups']}" if m["groups"] else ""
                summary.append(
                    f"Match {idx + 1}: \"{m['text']}\" at pos {m['start']}-{m['end']}{groups_info}"
                )
            if truncated:
                summary.append(f"... truncated after {MAX_REGEX_MATCHES} matches.")
            output_str = "\n".join(summary)

        return {
            "output": output_str,
            "matches": matches,
        }
