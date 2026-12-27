# Local production baseline

Chrome via Playwright against next start on loopback, demo enabled, no network or CPU throttling. Fresh browser context per width with navigations in sequence. Resource Timing sums observed .js encoded and decoded body sizes at capture, including shared files. This is not a build chunk attribution or a field percentile. PerformanceObserver sampled LCP, layout shift excluding recent input and duration of events over a 16ms threshold. The earliest captures can miss later paints. Browser automation, parallel checks and cache warming affect timings.

| Route | JS encoded / decoded bytes | LCP range ms | Load event range ms |
| --- | ---: | ---: | ---: |
| /login | 317830 / 1063973 | 92–1128 | 173–1192 |
| /signup | 318186 / 1065330 | 76–156 | 172–424 |
| /reset | 267812 / 915139 | 60–208 | 135–411 |
| /demo | 619293 / 2174579 | 128–1044 | 166–1243 |

Initial captures at the four routes recorded CLS 0. The first 1440 navigation was slower than repeats. Maximum observed event duration was 416ms during the 1440 coach sequence, carried into approval by the cumulative observer. This is not INP or isolated engine time. In width order 360, 390, 768, 1024, 1440, 1920, save-version click to visible workspace Recharts wrapper took 109, 130, 122, 111, 130, 118ms. Add Scenario to visible 715 took 78, 90, 90, 88, 110, 92ms. These include automation and exclude final animation completion. An initial chart probe before saving timed out. The separate save-and-measure pass succeeded at all sizes.

The demo already mounts a timeline before simulation. Brand uses a local unoptimized 44px SVG. Login and demo each showed one image and zero document font faces with system UI. Sampled animation counts ranged from zero to three across states. No GPU, sustained frame or per-animation CPU attribution. No Lighthouse score or hosted data.

Budget proposed for mobile p75 after deployment: LCP ≤2.5s, CLS ≤0.1, INP ≤200ms. Target initial encoded JS below 250 KiB auth and 450 KiB demo. Trace coach input before changing execution. Split inactive exercises and charts, keep static evidence visible, preload only critical text assets, reserve visualization height and avoid hero video by default. Validate with repeated cold runs on throttled hardware and separate signed-in traces.
