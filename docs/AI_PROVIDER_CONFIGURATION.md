# Provider configuration

Default mode is deterministic. No external AI key is required for practice or financial calculation. Signed-in persistence needs the separate server-side database configuration in PHASE_08_STAGING.md.

The new OpenAI adapter uses the project's installed SDK, a fixed OpenAI origin and Chat Completions. Enable only with OPENAI_API_KEY, FINCREDS_COACH_PROVIDER set to openai and FINCREDS_COACH_MODEL set to an operator-verified model that supports the requested JSON and streaming options. No default model is guessed. The existing educational endpoint has separate configuration. A local environment presence check found an OpenAI key entry but no financial coach model. No key was displayed and no live model call was made.

The adapter consumes a provider stream privately and buffers a short JSON focus selection. The browser receives a validated response. Native provider tool execution is disabled. The mock supports deterministic text and JSON for tests only. No Gemini, Anthropic or arbitrary endpoint is enabled. The router accepts explicitly approved candidates and checks capability flags, cancellation, timeouts and output schema. Production config supplies one candidate only. A failure uses the labelled engine fallback. No private context transfers to another provider. Three failures open a process-local breaker for one minute.

Optional environment limits include COACH_DAILY, COACH_PARALLEL, COACH_TOOLS, COACH_TIMEOUT_MS, COACH_INPUT and COACH_OUTPUT. Keep these server-side. Consent is unchecked on opening the workspace. Configuration indicates readiness to attempt a call and does not establish provider availability, cost or model accuracy.
