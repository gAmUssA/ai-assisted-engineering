# Optional YouTube Data API lookup

The [recording catalog](../recordings.json) supplies the reviewed entries. If every active URL has an entry, `make config` runs offline. The site and its embedded players require no API key.

## When to use a key

The generator can request a title, description, thumbnail and publication time for an ID missing from the catalog. The uploader’s name cannot establish who presented a talk. Check the [recording instructions](../README.md#updating-recordings) before adding the speakers, runtime and talk notes.

## Local setup

1. Select a project in [Google Cloud Console](https://console.cloud.google.com/). Enable YouTube Data API v3 and create a key restricted to that API.
2. Supply `YOUTUBE_API_KEY` in the process environment through your local secret manager. The generator also reads a gitignored `.env` in the working directory and values there override matching environment variables.
3. Run `make test-api`. Check the live integration result. Without a key the suite runs its local checks and skips the network call.
4. Run `make config` and inspect the gallery diff before committing. Keep credentials out of browser files, command arguments, logs and screenshots.

## If generation stops

- An invalid URL error identifies the input line. Keep one complete YouTube URL on each active line.
- An unknown ID needs a reviewed entry or a working API key.
- A metadata error identifies the record to correct. Check full speaker names, positive runtime in seconds, UTC publication time and the optional talk page URL.
- If YouTube rejects a request, check the ID, public visibility, project quota and API restrictions. Verify embedding separately in the local browser.

The generator validates inputs before writing the gallery. Re-run it after correcting an error and include the updated file with its inputs. See [GitHub Actions setup](GITHUB_ACTIONS_SETUP.md) for deployment behavior.
