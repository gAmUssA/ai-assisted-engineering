# AI-Assisted Engineering

[AI-Assisted Engineering](https://ai-assisted.engineering/) collects live coding sessions by Viktor Gamov and Baruch Sadogursky. The homepage features one workshop and opens the gallery on their joint talks. Select **All speakers** for solo talks and sessions with other presenters.

Press **⌘ K** or **Ctrl K** to search the selected talks by title, speaker, event or demo topic. **Enter** focuses the first match and **Escape** clears the search. The totals and duration chart cover the entire archive, including the featured workshop.

## Running the site

The site uses plain HTML, CSS and JavaScript. The checked-in gallery works without a build or API key. From the repository root, start a local server and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Alternatively, `make serve` prefers Bun’s `bun x http-server` and can download that package. Use HTTP for the preview so YouTube receives a referring origin.

## Updating recordings

1. Check the event and presenters in [Viktor’s talks](https://speaking.gamov.io/) and [Baruch’s talks](https://speaking.jbaru.ch/). Verify that the video plays and matches that session. Prefer a standalone recording over a whole conference stream. Keep a single upload per session.
2. Add one YouTube URL to `urls.txt`. Lines beginning with `#` are comments.
3. Copy an entry in [recordings.json](recordings.json) under the new video’s ID. Include the title, event with year, full speaker names, a short description, duration in seconds and the YouTube publication time in UTC. Link `notes` to the relevant speaker’s talk page when available.
4. Run `make config` with Bun and inspect the generated `config.js`. Commit it with the inputs. A build with a reviewed entry for every URL runs offline.

To change the feature, set `hero.featuredId` in `site-config.js` to a joint talk. Update the corresponding content, fallback links and social preview images in `index.html`. The featured recording stays above the filters and appears only once.

The [optional YouTube API lookup](docs/YOUTUBE_API_SETUP.md) can fill basic fields for an unreviewed URL. Such recordings appear under **All speakers** until a maintainer verifies the credits. [ADR 0001](docs/adr/0001-recording-metadata.md) explains the data model.

## Other content

- Edit speaker profiles, navigation and the preview count in `site-config.js`.
- Edit conference links, locations and dates in `events-config.js`. Use `endDate` for multi-day events. Past events appear newest first.
- Keep the initial page, share previews and fallback text in `index.html` in sync with the runtime content. Colors, typography and responsive layouts live in `styles.css`.

## Validation and deployment

Run `make test` for core checks and `make test-all` for all seven suites. The full runner currently starts its child suites with Node. Use `make test-api` for the API suite and `make test-pbt` for description properties. Live API access depends on `YOUTUBE_API_KEY`.

Before opening a pull request, check playback, both filters, talk notes and keyboard navigation at desktop and phone widths. Verify the direct links with JavaScript disabled. The [repository guide](AGENTS.md) covers validation and the [Pages deployment](docs/GITHUB_ACTIONS_SETUP.md) from `main`.

## License

This project is available under the MIT License.
