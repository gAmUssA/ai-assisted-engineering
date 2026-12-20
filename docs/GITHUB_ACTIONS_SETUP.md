# GitHub Pages and the recording catalog

The [deployment workflow](../.github/workflows/deploy.yml) runs on pushes to `main` and supports manual dispatch. GitHub Pages also builds from the root of `main`. Both paths use the files committed to the repository.

## Before opening a pull request

1. Update the [recording inputs](../README.md#updating-recordings) and run `make config` locally.
2. Check the generated changes, run `make test-all` and preview the recordings.
3. Commit `config.js` with `urls.txt` and `recordings.json`. The workflow reuses an existing configuration with video data. It does not compare timestamps or refresh old entries.

## YouTube credentials

The build runs the core tests. A configured `YOUTUBE_API_KEY` repository secret also enables the YouTube integration suite. To provision it when needed, use the repository’s **Settings** under **Secrets and variables**, then **Actions**. See the [API setup guide](YOUTUBE_API_SETUP.md) for key restrictions.

The workflow includes a recovery step for a missing gallery. It tries the generator with a key and otherwise writes placeholder data. Core checks may fail before that step. Always ship the generated file and verify the deployed recordings.

## After merging

Find all runs belonging to the merge commit.

```sh
gh run list --repo github.com/gAmUssA/ai-assisted-engineering --commit <merge-sha>
gh run watch <run-id> --repo github.com/gAmUssA/ai-assisted-engineering --exit-status
```

Watch each relevant run through completion. On failure, inspect the failed steps and fix the cause on a branch. Keep credentials out of shared logs.

The post-deploy job checks the source tree. Open [the live site](https://ai-assisted.engineering/) separately and check the hero, speaker filters, added recordings, notes and YouTube playback. The [repository guide](../AGENTS.md#deploy-and-verify) covers production checks and rollback.
