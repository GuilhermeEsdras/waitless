# load

How Waitless behaves when a whole waiting room arrives at once. Two scripts, both against a **local**
API only: they refuse any other address, and each run creates its own queue.

| Script | Question it answers |
|---|---|
| [`rush.js`](rush.js) (k6) | Do tickets stay fast and correct while a crowd arrives and ten desks call at the same time? |
| [`live.mjs`](live.mjs) (Node) | How long does **Call next** take to reach every open screen, and does it reach all of them? |

## Run it

Start the stack and the API ([Run it locally](../docs/en/LOCAL-DEV.md)), then:

```bash
# 50 people a second at the peak, 10 desks, 65 seconds. PEAK and DESKS change that.
docker run --rm -e PEAK=100 -v "$PWD/load:/load:ro" grafana/k6:2.4.0 run /load/rush.js

# 1000 open screens, 30 calls
node load/live.mjs 1000 30
```

The first run after a start is the warm-up: the JVM is still compiling. Measure the second one.

## Results

12 December 2026, on a MacBook Air (Apple M4, 16 GB). The API, PostgreSQL, Kafka and the load
generator share that one laptop, so this compares builds. It does not predict production.

**A rush: 10 desks calling and serving while people take tickets**

| p95 | 50 people/s | 100 people/s |
|---|---|---|
| Take a ticket | 13 ms | 22 ms |
| Open the ticket page | 10 ms | 19 ms |
| Read the board | 9 ms | 19 ms |
| Call next | 22 ms | 29 ms |
| Mark served | 29 ms | 35 ms |
| Requests | 16,161 (248/s) | 28,957 (444/s) |
| Failed | 0 | 0 |

**Call next, from the click to every open screen**

| Open screens | Delivered | Median | p95 | Slowest |
|---|---|---|---|---|
| 100 | 3,000 of 3,000 | 34 ms | 42 ms | 45 ms |
| 500 | 15,000 of 15,000 | 40 ms | 50 ms | 54 ms |
| 1,000 | 30,000 of 30,000 | 45 ms | 58 ms | 67 ms |

**Where it bends.** Two runs at 100 people a second back to back: in the second, the p95 to take a
ticket rose to 772 ms, still with no errors. After a minute of rest, the same process was back to
19 ms, so nothing builds up over time. The exact cause is not isolated: the whole stack and the load
share one fanless laptop.

**The production image in a small container**

The same rush against the image built from `apps/api/Dockerfile`, with 512 MB of memory. The database,
Kafka and k6 run outside that limit.

| CPU | People/s | Take a ticket, median | p95 | Failed |
|---|---|---|---|---|
| 0.5 | 20 (10 desks) | 6 ms | 15 ms | 0 of 8,486 |
| 0.1, warm | 2 (2 desks) | 1.0 s | 3.3 s | 0 of 612 |
| 0.1, just started | 2 (2 desks) | 8.0 s | 16.3 s | 2 of 479 |
| 0.1 | 5 (2 desks) | 13.0 s | 30.8 s | 115 of 786 |

Memory was never the limit: about 355 MB at 20 people a second. CPU is. Half a core serves a busy
place with room to spare, and a tenth of a core handles about nine requests a second.

## What the load found

Every one of these passed the functional tests. Each now has a fix, and where it can be tested in
isolation, a test.

| Found | Cause | Now |
|---|---|---|
| 1,000 screens took 47 s to connect | Each arrival sent the new viewer count to everyone already there | The count goes out at most once a second: 0.2 s |
| A call took 1.8 s to reach 1,000 screens | The live message was rebuilt per screen and grew by one blank line each time | Built once: 45 ms |
| A call made right after a start never reached the screens | The consumer read from "latest" only after joining its group, about 3 s later | It starts from the moment the instance came up |
| Some "you're up" pushes could be skipped | Two desks acting at once can swap two events on Kafka, and the late one looked like a repeat | Each applied event is remembered, not only the last sequence |
| The outbox table grew with every ticket | Delivered events were kept forever | Deleted once Kafka confirms them |
