"""Translate Codex PreToolUse events into the course guard's checks."""
import json
import os
import sys
import guard


def check(event):
    tool = event["tool_name"]
    data = event["tool_input"]
    command = data.get("command", data.get("cmd"))
    if tool in ("Bash", "exec_command"):
        if not isinstance(command, str):
            return "deny", "Неподдерживаемый формат команды. Проверь подключение."
        reason = guard.check_bash(command)
        return ("deny", reason) if reason else (None, None)
    if tool in ("Write", "Edit", "MultiEdit"):
        paths = [data["file_path"]]
    elif tool == "apply_patch":
        patch = command or data.get("patch")
        if not isinstance(patch, str):
            return "deny", "Неподдерживаемый формат правки."
        paths = []
        for line in patch.splitlines():
            for prefix in ("*** Add File: ", "*** Update File: ", "*** Delete File: ", "*** Move to: "):
                if line.startswith(prefix):
                    paths.append(line[len(prefix):])
        if not paths:
            return "deny", "Не определён путь редактируемого файла."
    else:
        return None, None
    for path in paths:
        path = os.path.join(event.get("cwd") or os.getcwd(), os.path.expanduser(path))
        reason = guard.check_file(path)
        # Preserve protection for the active Codex registration as well.
        if os.path.realpath(path) == os.path.realpath(os.path.expanduser("~/.codex/hooks.json")):
            reason = "правка подключения сторожа Codex"
        if reason:
            return "deny", reason
    return None, None


if __name__ == "__main__":
    try:
        decision, reason = check(json.load(sys.stdin))
    except (ValueError, KeyError, TypeError, AttributeError):
        decision, reason = "deny", "Сторож не распознал данные вызова."
    if decision:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
              "permissionDecision": decision, "permissionDecisionReason": reason}}, ensure_ascii=False))
