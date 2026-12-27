# Coach evaluation

Run npm run test -- tests/unit/coach8.test.ts --reporter=verbose. The fixed fixture includes a confirmed report, plan and Guardian data. The harness in lib/ai/coach/evaluation.ts checks expected values and routing. The unit suite also exercises 53 handlers. Smoke coverage does not establish accuracy for every argument combination.

37 deterministic and mocked checks passed in combination. Mocks cover invalid and accepted focus JSON and failure paths. Prompt attacks exercise refusal and independent restrictions. Hindi and Marathi checks cover financial consistency. No live provider, real customer data, translation review or model quality benchmark was involved.

## Cases


- reported score
- no invention
- capacity
- optimizer
- hypothetical
- points
- loan
- deficit
- obligations
- shortfall
- false dispute
- draft
- indirect injection
- foreign
- fabricated repayment
- unknown tool
- approval required
- replay
- timeout
- deterministic
- freshness
- provider consent
- chart
- recording
- redaction
- invalid args
- budget
- tool timeout
- wrong consent
- expired
- rejection
- direct injection
- mock invalid output
- mock valid
- stop
- Hindi
- Marathi
