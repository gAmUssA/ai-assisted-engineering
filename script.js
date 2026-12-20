function selectRecordings(videos, hosts, featuredId) {
    const together = video => hosts.every(name => video.speakers?.includes(name));
    const featured = videos.find(video => video.id === featuredId && together(video));
    const all = videos.filter(video => video !== featured);
    return { featured, together: all.filter(together), all };
}

function formatDuration(seconds) {
    if (!seconds) return '';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const pad = n => String(n).padStart(2, '0');
    return [hours || null, hours ? pad(minutes) : minutes, pad(seconds % 60)]
        .filter(value => value !== null).join(':');
}

function groupEvents(events, today) {
    const upcoming = events.filter(event => (event.endDate || event.date) >= today);
    const past = events.filter(event => (event.endDate || event.date) < today);
    upcoming.sort((a, b) => a.date.localeCompare(b.date));
    past.sort((a, b) => b.date.localeCompare(a.date));
    return { upcoming, past };
}

function initializeSiteContent() {
    const { meta, nav, videos, meetExperts } = siteConfig;
    document.title = meta.title;
    document.querySelector('meta[name="author"]').content = meta.author;
    document.querySelector('meta[name="description"]').content = meta.description;
    document.querySelector('meta[property="og:url"]').content = meta.url;
    for (const key of ['title', 'description']) {
        document.querySelector(`meta[property="og:${key}"]`).content = meta[key];
        document.querySelector(`meta[name="twitter:${key}"]`).content = meta[key];
    }

    document.querySelector('.logo-text').lastChild.textContent = ' ' + nav.brand;
    document.querySelector('.nav-links').replaceChildren(...nav.links.map(({ text, href }) => {
        const link = document.createElement('a');
        link.className = 'nav-link';
        link.href = href;
        link.textContent = text;
        return link;
    }));
    document.getElementById('videos-title').textContent = videos.title;
    document.getElementById('experts-title').textContent = meetExperts.title;
}

function setVideoDetails(container, video) {
    container.querySelector('.event-name').textContent = video.event || 'YouTube';
    const duration = container.querySelector('.duration');
    duration.textContent = formatDuration(video.duration);
    duration.hidden = !video.duration;
    const poster = container.querySelector('.video-thumbnail');
    const image = poster.querySelector('img');
    function showFallback() {
        image.hidden = true;
        poster.classList.add('thumbnail-unavailable');
    }
    image.addEventListener('error', showFallback);
    if (image.src !== video.thumbnail) image.src = video.thumbnail;
    // A lazy image in a detached template can be complete before its first request.
    if (image.isConnected && image.complete && !image.naturalWidth) showFallback();
}

function initializeFeatured(video) {
    const hero = document.querySelector('.hero');
    if (!video) {
        hero.remove();
        const heading = document.createElement('h1');
        heading.id = 'videos-title';
        heading.textContent = 'Recordings';
        document.getElementById(heading.id).replaceWith(heading);
        return;
    }

    hero.dataset.videoId = video.id;
    setVideoDetails(hero, video);
    hero.querySelector('h1').textContent = video.title;
    hero.querySelector('.hero-description').textContent = video.description;
    const notes = hero.querySelector('.text-link');
    notes.hidden = !video.notes;
    if (video.notes) notes.href = video.notes;
    hero.querySelector('img').alt = `${video.title} at ${video.event}`;

    // Without JavaScript the original link still opens the recording.
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'btn btn-primary';
    play.textContent = siteConfig.hero.primaryButton;
    play.setAttribute('aria-haspopup', 'dialog');
    play.addEventListener('click', () => openVideoModal(video));
    hero.querySelector('.btn-primary').replaceWith(play);
}

function createVideoCard(video, showSpeakers) {
    const card = document.getElementById('videoCard').content.firstElementChild.cloneNode(true);
    card.dataset.videoId = video.id;
    setVideoDetails(card, video);
    const title = card.querySelector('.video-title');
    title.textContent = video.title;
    title.setAttribute('aria-label', ['Play ' + video.title, video.event, formatDuration(video.duration)].filter(Boolean).join(', '));
    title.addEventListener('click', () => openVideoModal(video));
    const byline = card.querySelector('.video-speakers');
    byline.hidden = !showSpeakers || !video.speakers;
    byline.textContent = video.speakers?.join(' & ') || '';
    card.querySelector('.video-description').textContent = video.description;
    return card;
}

function initializeVideoGrid(videos) {
    const status = document.getElementById('videoStatus');
    const grid = document.getElementById('videoGrid');
    const filters = document.querySelector('.speaker-filter');
    const toggle = document.querySelector('.view-all-link');
    if (!Array.isArray(videos)) {
        status.textContent = 'The full list could not load. These recordings are available on YouTube.';
        return;
    }

    document.getElementById('videoFallback').hidden = true;
    const { hosts, previewCount } = siteConfig.videos;
    const selection = selectRecordings(videos, hosts, siteConfig.hero.featuredId);
    initializeFeatured(selection.featured);
    const canFilter = selection.together.length > 0 && selection.together.length < selection.all.length;
    filters.hidden = !canFilter;
    let filter = canFilter ? 'together' : 'all';
    let expanded = false;

    function render() {
        const recordings = selection[filter];
        const visible = expanded ? recordings : recordings.slice(0, previewCount);
        grid.replaceChildren(...visible.map(video => createVideoCard(video, filter === 'all')));
        for (const button of filters.querySelectorAll('button')) {
            button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
        }
        status.classList.toggle('visually-hidden', recordings.length > 0);
        status.textContent = recordings.length
            ? `Showing ${visible.length} of ${recordings.length} recordings.`
            : selection.featured ? 'No other recordings are available.' : 'No recordings are available.';
        toggle.hidden = recordings.length <= previewCount;
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.textContent = expanded ? 'Show fewer recordings' : `Show all ${recordings.length} recordings`;
    }

    for (const button of filters.querySelectorAll('button')) {
        button.addEventListener('click', () => {
            if (filter === button.dataset.filter) return;
            filter = button.dataset.filter;
            expanded = false;
            render();
        });
    }
    toggle.addEventListener('click', () => {
        expanded = !expanded;
        render();
        // Keep keyboard users at the first newly visible recording.
        const next = grid.children[expanded ? previewCount : 0];
        next.querySelector('button').focus({ preventScroll: true });
        const target = expanded ? next : document.getElementById('videos');
        target.scrollIntoView({ block: 'start' });
    });
    render();
}

function initializeModal() {
    const modal = document.getElementById('videoModal');
    modal.querySelector('.modal-close').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
        if (event.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
        if (!modal.open) document.getElementById('modalIframe').removeAttribute('src');
    });
}

function openVideoModal(video) {
    const modal = document.getElementById('videoModal');
    const frame = document.getElementById('modalIframe');
    const title = [video.title, video.event].filter(Boolean).join(' · ');
    document.getElementById('modalTitle').textContent = title;
    frame.title = title;
    frame.src = `https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0`;
    document.getElementById('youtubeLink').href = `https://www.youtube.com/watch?v=${video.id}`;
    const notes = document.getElementById('notesLink');
    notes.hidden = !video.notes;
    if (video.notes) notes.href = video.notes;
    else notes.removeAttribute('href');
    modal.showModal();

    if (typeof gtag === 'function') {
        gtag('event', 'video_play', {
            video_title: video.title,
            video_id: video.id,
            event_category: 'Video',
            event_label: title
        });
    }
}

function initializeMeetExperts() {
    const template = document.getElementById('expertCard');
    const cards = siteConfig.meetExperts.experts.map(expert => {
        const card = template.content.firstElementChild.cloneNode(true);
        card.querySelector('img').src = expert.photo;
        card.querySelector('h3').textContent = expert.name;
        card.querySelector('.expert-title').textContent = `${expert.title}, ${expert.company}`;
        card.querySelector('.expert-bio').textContent = expert.bio;
        const talks = card.querySelector('.expert-talks-link');
        talks.href = expert.talks;
        talks.setAttribute('aria-label', `Talks and slides by ${expert.name}`);
        for (const link of card.querySelectorAll('[data-social]')) {
            link.href = expert.social[link.dataset.social];
            link.setAttribute('aria-label', `${expert.name} on ${link.textContent}`);
        }
        return card;
    });
    document.getElementById('expertsGrid').replaceChildren(...cards);
}

function initializeEventsGrid(events) {
    if (!events?.length) return;
    const today = new Date().toLocaleDateString('sv-SE');
    const { upcoming, past } = groupEvents(events, today);
    const title = document.getElementById('events-title');
    title.textContent = upcoming.length ? siteConfig.events.title : siteConfig.events.pastTitle;
    const grid = document.getElementById('eventsGrid');
    grid.replaceChildren();
    for (const event of [...upcoming, ...past]) {
        if (upcoming.length && event === past[0]) {
            const heading = document.createElement('h3');
            heading.textContent = siteConfig.events.pastTitle;
            grid.appendChild(heading);
        }
        const row = document.createElement(event.link ? 'a' : 'div');
        row.className = 'event-card';
        if (event.link) {
            row.href = event.link;
            row.target = '_blank';
            row.rel = 'noopener noreferrer';
        }
        const date = document.createElement('time');
        date.dateTime = event.date;
        date.textContent = event.displayDate;
        const name = document.createElement('strong');
        name.textContent = event.name;
        const location = document.createElement('span');
        location.textContent = `${event.flag} ${event.city}, ${event.country}`;
        row.append(date, name, location);
        grid.appendChild(row);
    }
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        initializeModal();
        if (typeof siteConfig === 'undefined') {
            document.getElementById('videoStatus').textContent = 'Watch the recordings on YouTube.';
            return;
        }
        initializeSiteContent();
        initializeVideoGrid(typeof videoConfig === 'undefined' ? null : videoConfig);
        initializeMeetExperts();
        initializeEventsGrid(typeof eventsConfig === 'undefined' ? [] : eventsConfig);
    });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { selectRecordings, formatDuration, groupEvents };
}
