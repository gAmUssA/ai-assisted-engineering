# 0001. Keep reviewed recording metadata by YouTube ID

Status: accepted

Date: 2026-12-20

## Context

Viktor and Baruch repeat talks at different events. A channel name identifies the uploader and the same title can describe a solo talk, a joint session or another upload of the same event. Inferring the speakers from either field would misclassify recordings. Manual changes to the generated gallery disappear on the next build.

## Decision

Keep the active YouTube URLs in `urls.txt`. Store the reviewed title, event, speakers, summary, duration, upload date and optional talk notes in `recordings.json`, keyed by YouTube ID. Generate the existing `videoConfig` array with `make config`. Use the YouTube API only for IDs without a reviewed entry.

## Consequences

Reviewed recordings build offline. The gallery uses explicit credits to select joint sessions, and uncredited uploads remain available under All speakers. The browser still loads one generated file. Editors must verify credits and timestamps, update the inputs and commit the regenerated file together. A rejected input leaves the last valid gallery in place.
