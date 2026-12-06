# Ironman2 Agent Core

This folder contains the first OpenJarvis-inspired agent layer for Ironman2.

## Design

The implementation follows the same broad separation of concerns as OpenJarvis:
- **Model/engine:** the existing server-side Gemini or OpenAI provider configuration.
- **Agent runtime:** bounded tool-calling loop in `server.js`.
- **Tools:** a small allow-listed registry in `runtime.js`.
- **Safety:** tools are computational/read-only in this first stage; no external messages, purchases, account changes, or device actions are exposed.

## Available tools

- `calculator`: arithmetic parser; does not use `eval` or execute arbitrary code.
- `get_current_datetime`: returns server time and India-local time.

## API

Send a JSON POST request to `/api/agent`:

```json
{ "message": "What is 1250 multiplied by 3, then divided by 4?" }
```

The response is `{ "reply": "..." }`. Provider credentials remain on the server. The agent loop is limited to four model/tool rounds.

## Next stages

1. Add durable, user-controlled memory with clear retention and deletion controls.
2. Add optional web research and document retrieval.
3. Add Android speech-to-text and text-to-speech integration with explicit microphone permission handling.
4. Add calendar, messaging, and phone automation only through authorized integrations and confirmation gates.

## Upstream

Inspired by the five-layer architecture documented by OpenJarvis: https://github.com/open-jarvis/OpenJarvis

OpenJarvis is Apache-2.0. This adapter is an independent integration layer and does not copy upstream source files. If upstream files are later incorporated, retain their copyright and Apache-2.0 notices and include the license.
