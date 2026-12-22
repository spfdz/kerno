# The AI exam

76 real tasks in the six languages Kerno supports, marked automatically. It answers one question: **is the AI better or worse than before this change?**

It runs Kerno's real page, with its real prompts, checks and retries, against a real model on the computer. No other AI marks the answers: a program checks the facts, the language, the format, the length, invented figures and, for translations and corrections, how close they are to a good one. If an answer does not do what the function promises (a "shorter" text that is not shorter), it fails, whatever else it does well.

**On GitHub:** Actions → *AI exam* → *Run workflow*. The report appears in the summary of the run.

**On a computer:**

```sh
npm install && npm install --no-save franc-min@6 && npm run build
node tests/ai-exam/run.mjs --engine path/to/llama-server --model path/to/model.gguf
```

`--only fix,translate` and `--lang de,it` run part of it. `--fake gold` checks the exam itself with ideal answers (it must give 9.5 or more).

What it does not measure: style beyond the basics, very long notes, or how pleasant a text is to read. A person still has to read a few answers from the report.
