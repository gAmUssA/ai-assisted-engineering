#!/usr/bin/env node

const fs = require('fs');
const https = require('https');
const path = require('path');

// Load environment variables from .env file if it exists
function loadEnvFile() {
    try {
        const envPath = path.join(process.cwd(), '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const lines = envContent.split('\n');
            
            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed && !trimmed.startsWith('#')) {
                    const [key, ...valueParts] = trimmed.split('=');
                    if (key && valueParts.length > 0) {
                        const value = valueParts.join('=').replace(/^["']|["']$/g, ''); // Remove quotes
                        process.env[key.trim()] = value.trim();
                    }
                }
            }
        }
    } catch (error) {
        // Silently ignore .env loading errors
    }
}

// Load .env file at startup
loadEnvFile();

// YouTube Data API v3 configuration
const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3/videos';

// Get YouTube API key from environment variable or command line argument
function getYouTubeApiKey() {
    // Check environment variable first
    if (process.env.YOUTUBE_API_KEY) {
        return process.env.YOUTUBE_API_KEY;
    }
    
    // Check command line arguments
    const apiKeyArg = process.argv.find(arg => arg.startsWith('--api-key='));
    if (apiKeyArg) {
        return apiKeyArg.split('=')[1];
    }
    
    return null;
}

// Extract YouTube video ID from various URL formats
function extractVideoId(url) {
    let parsed;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const host = parsed.hostname.replace(/^www\./, '');
    const path = parsed.pathname.split('&')[0].replace(/\/$/, '');
    let id;
    if (host === 'youtu.be') {
        id = path.slice(1);
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
        id = path === '/watch' ? parsed.searchParams.get('v') : path.match(/^\/(?:embed|live|shorts)\/([^/]+)$/)?.[1];
    }
    return /^[\w-]{11}$/.test(id) ? id : null;
}

// Fetch video metadata from YouTube Data API v3
async function fetchVideoMetadata(videoId, apiKey) {
    return new Promise((resolve, reject) => {
        if (!apiKey) {
            reject(new Error('YouTube API key is required. Set YOUTUBE_API_KEY environment variable or use --api-key=YOUR_KEY'));
            return;
        }

        const url = `${YOUTUBE_API_BASE_URL}?id=${videoId}&key=${apiKey}&part=snippet,contentDetails`;
        
        https.get(url, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    
                    if (response.error) {
                        reject(new Error(`YouTube API Error: ${response.error.message}`));
                        return;
                    }
                    
                    if (!response.items || response.items.length === 0) {
                        reject(new Error(`Video not found: ${videoId}`));
                        return;
                    }
                    
                    const video = response.items[0];
                    const snippet = video.snippet;
                    
                    // Process description with proper truncation
                    let description = snippet.description || '';
                    if (description.length > 150) {
                        // Find the last space before or at position 150 to avoid cutting words
                        const lastSpace = description.lastIndexOf(' ', 150);
                        const truncateAt = lastSpace > 130 ? lastSpace : 150;
                        description = description.substring(0, truncateAt) + '...';
                    }
                    
                    // If description is empty or too short, create a meaningful fallback
                    if (!description || description.trim().length < 10) {
                        description = `Watch "${snippet.title}" for detailed insights and information. Click to view the full video content.`;
                    }
                    
                    resolve({
                        title: snippet.title,
                        description: description,
                        thumbnail: snippet.thumbnails.maxres?.url || 
                                 snippet.thumbnails.high?.url || 
                                 snippet.thumbnails.medium?.url ||
                                 `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
                        publishDate: snippet.publishedAt,
                        channelTitle: snippet.channelTitle
                    });
                } catch (error) {
                    reject(new Error(`Failed to parse YouTube API response: ${error.message}`));
                }
            });
        }).on('error', (error) => {
            reject(new Error(`Failed to fetch from YouTube API: ${error.message}`));
        });
    });
}

// Parse URLs file and extract video information
function parseUrlsFile(filePath) {
    const lines = fs.readFileSync(filePath, 'utf8').split('\n');
    const videos = [];
    for (const [index, line] of lines.entries()) {
        const url = line.trim();
        if (!url || url.startsWith('#')) continue;
        const id = extractVideoId(url);
        if (!id) throw new Error(`Invalid YouTube URL at ${filePath} line ${index + 1}`);
        videos.push({ id, url });
    }
    return videos;
}

function curatedRecording(id, recording) {
    const { title, event, description, speakers, publishDate, duration, notes } = recording;
    const hasText = value => typeof value === 'string' && value.trim().length > 0;
    if (![title, event, description].every(hasText) ||
        !Array.isArray(speakers) || !speakers.length || !speakers.every(hasText) ||
        !Number.isInteger(duration) || duration <= 0 || !hasText(publishDate) || !Number.isFinite(Date.parse(publishDate)) ||
        (notes !== undefined && !/^https:\/\/speaking\.(gamov\.io|jbaru\.ch)\/talks\/[\w-]+\/$/.test(notes))) {
        throw new Error(`Check the title, event, description, speakers, duration, publishDate and notes for ${id} in recordings.json`);
    }
    return {
        id, title, event, speakers, description, notes, duration, publishDate,
        thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
    };
}

async function generateVideoConfig() {
    const apiKey = getYouTubeApiKey();
    const recordings = JSON.parse(fs.readFileSync('./recordings.json', 'utf8'));
    const videos = parseUrlsFile('./urls.txt');
    if (videos.length === 0) {
        throw new Error('Add at least one YouTube URL to urls.txt');
    }
    if (new Set(videos.map(video => video.id)).size !== videos.length) {
        throw new Error('Remove duplicate YouTube IDs from urls.txt');
    }

    const videoConfig = [];
    for (const { id } of videos) {
        if (Object.hasOwn(recordings, id)) {
            videoConfig.push(curatedRecording(id, recordings[id]));
            continue;
        }
        if (!apiKey) {
            throw new Error(`Add ${id} to recordings.json or set YOUTUBE_API_KEY to fetch its metadata`);
        }
        const { title, description, thumbnail, publishDate } = await fetchVideoMetadata(id, apiKey);
        videoConfig.push({ id, title, description, thumbnail, publishDate });
    }

    const published = video => video.publishDate ? Date.parse(video.publishDate) : -Infinity;
    videoConfig.sort((a, b) => published(b) - published(a));
    videoConfig.forEach((video, index) => {
        if (index < 3 && video.publishDate) video.isNew = true;
        delete video.publishDate;
    });

    const configContent = `// Generated by make config from urls.txt and recordings.json.
const videoConfig = ${JSON.stringify(videoConfig, null, 4)};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = videoConfig;
}
`;
    
    // Write to config.js
    fs.writeFileSync('./config.js', configContent);
    
    console.log(`\n🎉 Successfully generated config.js with ${videoConfig.length} videos!`);
    console.log('📄 Configuration saved to: ./config.js');
    
    // Display summary
    console.log('\n📋 Video Summary:');
    videoConfig.forEach((video, index) => {
        console.log(`   ${index + 1}. ${video.title}`);
    });
}

// Run the generator
if (require.main === module) {
    generateVideoConfig().catch(error => {
        console.error('❌ Error generating video config:', error.message);
        process.exit(1);
    });
}

module.exports = {
    extractVideoId,
    fetchVideoMetadata,
    parseUrlsFile,
    generateVideoConfig,
    getYouTubeApiKey
};
