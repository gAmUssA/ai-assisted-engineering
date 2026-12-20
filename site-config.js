const siteConfig = {
    meta: {
        title: 'AI-Assisted Engineering with Viktor Gamov and Baruch Sadogursky',
        description: 'Watch Viktor Gamov and Baruch Sadogursky build JVM agents, compare coding tools and debug live demos in Codepocalypse Now and RoboCoders.',
        author: 'Viktor Gamov and Baruch Sadogursky',
        url: 'https://ai-assisted.engineering/'
    },
    nav: {
        brand: 'AI-Assisted Engineering',
        links: [
            { text: 'Videos', href: '#videos' },
            { text: 'Speakers', href: '#experts' },
            { text: 'Events', href: '#events' },
            { text: 'About', href: '#about' }
        ]
    },
    hero: {
        featuredId: 'bFeRhxfqBeU',
        primaryButton: 'Watch recording'
    },
    videos: {
        title: 'More recordings',
        hosts: ['Viktor Gamov', 'Baruch Sadogursky'],
        previewCount: 6
    },
    meetExperts: {
        title: 'The speakers',
        experts: [
            {
                name: 'Viktor Gamov',
                title: 'Principal Developer Advocate',
                company: 'Confluent',
                photo: 'https://avatars.githubusercontent.com/u/433085?v=4',
                bio: 'Viktor works on data streaming and distributed systems. He co-wrote Kafka in Action and brings the LangChain4j implementation to Codepocalypse Now.',
                talks: 'https://speaking.gamov.io/',
                social: {
                    bluesky: 'https://bsky.app/profile/gamussa.dev',
                    sessionize: 'https://sessionize.com/vikgamov/',
                    github: 'https://github.com/gAmUssA'
                }
            },
            {
                name: 'Baruch Sadogursky',
                title: 'Head of Developer Relations',
                company: 'Port',
                photo: 'https://avatars.githubusercontent.com/u/247332?v=4',
                bio: 'Baruch co-wrote Liquid Software and DevOps Tools for Java Developers. In RoboCoders he tests how much a coding agent can learn from a project’s rules and examples.',
                talks: 'https://speaking.jbaru.ch/',
                social: {
                    bluesky: 'https://bsky.app/profile/jbaru.ch',
                    sessionize: 'https://sessionize.com/jbaruch/',
                    github: 'https://github.com/jbaruch'
                }
            }
        ]
    },
    events: {
        title: 'Upcoming events',
        pastTitle: 'Past events'
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = siteConfig;
}
