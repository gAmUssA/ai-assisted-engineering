#!/usr/bin/env node

/**
 * Core Functionality Tests
 * Tests basic project structure and configuration
 */

const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { parseUrlsFile } = require('../generate-video-config.js');
const { selectRecordings, archiveStats, searchRecordings, formatDuration, groupEvents } = require('../script.js');

// Test configuration
const requiredFiles = [
    'index.html',
    'styles.css', 
    'script.js',
    'config.js',
    'recordings.json',
    'generate-video-config.js',
    'urls.txt'
];

const requiredDirs = [
    '.github/workflows',
    'tests'
];

// Detect if we're running from tests directory or root directory
function getProjectRoot() {
    // If we're in tests directory, go up one level
    if (process.cwd().endsWith('tests')) {
        return '..';
    }
    // If we're in root directory, stay here
    return '.';
}

const projectRoot = getProjectRoot();

function testFileStructure() {
    console.log('🧪 Testing Core File Structure\n');
    
    let passed = 0;
    let total = 0;
    
    // Test required files
    console.log('📁 Checking required files:');
    requiredFiles.forEach(file => {
        total++;
        const filePath = path.join(projectRoot, file);
        if (fs.existsSync(filePath)) {
            console.log(`✅ ${file} - exists`);
            passed++;
        } else {
            console.log(`❌ ${file} - missing`);
        }
    });
    
    console.log();
    
    // Test required directories
    console.log('📂 Checking required directories:');
    requiredDirs.forEach(dir => {
        total++;
        const dirPath = path.join(projectRoot, dir);
        if (fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()) {
            console.log(`✅ ${dir}/ - exists`);
            passed++;
        } else {
            console.log(`❌ ${dir}/ - missing`);
        }
    });
    
    return { passed, total };
}

function testConfigStructure() {
    console.log('\n🧪 Testing Configuration Structure\n');
    
    let passed = 0;
    let total = 0;
    
    // Test config.js structure
    total++;
    const configPath = path.join(projectRoot, 'config.js');
    if (fs.existsSync(configPath)) {
        const configContent = fs.readFileSync(configPath, 'utf8');
        
        if (configContent.includes('videoConfig')) {
            console.log('✅ config.js contains videoConfig');
            passed++;
            
            // Test for video properties
            const hasTitle = configContent.includes('"title"');
            const hasDescription = configContent.includes('"description"');
            const hasThumbnail = configContent.includes('"thumbnail"');
            const hasId = configContent.includes('"id"');
            
            console.log(`   ${hasTitle ? '✅' : '❌'} Has title property`);
            console.log(`   ${hasDescription ? '✅' : '❌'} Has description property`);
            console.log(`   ${hasThumbnail ? '✅' : '❌'} Has thumbnail property`);
            console.log(`   ${hasId ? '✅' : '❌'} Has id property`);
            
            if (hasTitle && hasDescription && hasThumbnail && hasId) {
                console.log('✅ All required video properties present');
            } else {
                console.log('❌ Missing required video properties');
            }
        } else {
            console.log('❌ config.js missing videoConfig');
        }
    } else {
        console.log('❌ config.js not found');
    }
    
    return { passed, total };
}

function testRecordings() {
    const videos = require('../config.js');
    const recordings = require('../recordings.json');
    const site = require('../site-config.js');
    const ids = parseUrlsFile(path.join(__dirname, '../urls.txt')).map(video => video.id);
    assert.equal(new Set(ids).size, ids.length, 'Each YouTube recording should appear once');
    assert.deepEqual(videos.map(video => video.id).sort(), ids.sort(), 'Run make config after changing URLs');
    const together = videos.filter(video => video.speakers?.includes('Viktor Gamov') &&
        video.speakers.includes('Baruch Sadogursky'));
    for (const [id, event] of [
        ['r2VkVftW7OE', 'IntelliJ IDEA Conf 2026'],
        ['bFeRhxfqBeU', 'Devoxx Belgium 2026'],
        ['migW5rSy98s', 'JNation 2026'],
        ['FK4UIHD_IM0', 'J-Spring 2026']
    ]) {
        const talk = together.find(video => video.id === id);
        assert.equal(talk?.event, event, `Missing joint session at ${event}`);
        assert.match(talk.notes, /^https:\/\/speaking\.(?:gamov\.io|jbaru\.ch)\/talks\//);
    }
    assert.ok(!together.some(video => video.id === 'oEfHmHD-ov4'), 'Solo talks stay outside the joint selection');
    assert.deepEqual(videos.filter(video => video.isNew), videos.slice(0, 3));
    for (const video of videos) {
        assert.notEqual(video.title, 'Video Title Unavailable');
        assert.ok(video.title && video.description && video.thumbnail.includes(video.id));
        if (recordings[video.id]) {
            for (const field of ['title', 'event', 'description', 'speakers', 'notes', 'duration']) {
                assert.deepEqual(video[field], recordings[video.id][field], `Regenerate ${video.id} after changing ${field}`);
            }
        }
    }
    const selection = selectRecordings(videos, site.videos.hosts, site.hero.featuredId);
    assert.equal(selection.featured?.id, site.hero.featuredId);
    assert.deepEqual(selection.together, together.filter(video => video !== selection.featured));
    assert.deepEqual(selection.all, videos.filter(video => video !== selection.featured));
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok(html.includes(`href="https://www.youtube.com/watch?v=${site.hero.featuredId}"`));
    assert.ok(html.includes(selection.featured.thumbnail));
    assert.ok(html.includes(selection.featured.notes));
    console.log('✅ Gallery IDs, speaker credits, first-party notes, thumbnails and newest flags');
    return { passed: 1, total: 1 };
}

function testRecordingGeneration() {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'talks-'));
    const generate = () => execFileSync(process.execPath, [path.join(__dirname, '../generate-video-config.js')], {
        cwd: dir, env: { ...process.env, YOUTUBE_API_KEY: '' }, stdio: 'pipe'
    });
    try {
        const notes = require('../recordings.json');
        const ids = ['bFeRhxfqBeU', 'r2VkVftW7OE'];
        const urls = path.join(dir, 'urls.txt');
        fs.writeFileSync(urls, ids.map(id => `https://youtu.be/${id}`).join('\n'));
        const input = path.join(dir, 'recordings.json');
        fs.writeFileSync(input, JSON.stringify(Object.fromEntries(ids.map(id => [id, notes[id]]))));
        generate();
        const output = path.join(dir, 'config.js');
        const generated = require(output);
        assert.deepEqual(generated.map(video => video.id), ['r2VkVftW7OE', 'bFeRhxfqBeU']);
        assert.ok(generated.every(video => video.isNew));
        const good = fs.readFileSync(output, 'utf8');
        for (const invalid of [{ publishDate: 'bad-date' }, { duration: -1 }, { speakers: [] }, { notes: 'https://example.org/' }]) {
            fs.writeFileSync(input, JSON.stringify({ [ids[0]]: { ...notes[ids[0]], ...invalid } }));
            assert.throws(generate, /bFeRhxfqBeU/);
        }
        fs.writeFileSync(input, '{}');
        assert.throws(generate, /YOUTUBE_API_KEY/);
        fs.writeFileSync(input, JSON.stringify(notes));
        fs.writeFileSync(urls, '# no active videos\n');
        assert.throws(generate, /at least one YouTube URL/);
        fs.writeFileSync(urls, `https://youtu.be/${ids[0]}\nhttps://www.youtube.com/watch?v=${ids[0]}&t=10`);
        assert.throws(generate, /duplicate YouTube IDs/);
        fs.writeFileSync(urls, `https://youtu.be/${ids[0]}\ninvalid-url`);
        assert.throws(generate, /Invalid YouTube URL/);
        assert.equal(fs.readFileSync(output, 'utf8'), good, 'Failed generation must preserve the last valid gallery');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log('✅ Offline generation, upload order and invalid metadata handling');
    return { passed: 1, total: 1 };
}

function testGalleryBehavior() {
    const hosts = ['Viktor Gamov', 'Baruch Sadogursky'];
    const solo = { id: 'solo', speakers: [hosts[0]] };
    const shared = { id: 'shared', speakers: [...hosts].reverse() };
    const uncredited = { id: 'uncredited' };
    const videos = [solo, shared, uncredited];
    const selection = selectRecordings(videos, hosts, solo.id);
    assert.equal(selection.featured, undefined);
    assert.deepEqual(selection.together, [shared]);
    assert.deepEqual(selection.all, videos);
    assert.deepEqual(selectRecordings([], hosts, 'missing').all, []);
    assert.equal(formatDuration(), '');
    assert.equal(formatDuration(65), '1:05');
    assert.equal(formatDuration(3631), '1:00:31');
    assert.equal(formatDuration(10153), '2:49:13');
    console.log('✅ Speaker filtering, absent feature, empty list and runtimes');
    return { passed: 1, total: 1 };
}

function testArchiveStats() {
    const hosts = ['Viktor Gamov', 'Baruch Sadogursky'];
    const videos = [
        { speakers: hosts, duration: 10153, notes: 'https://speaking.jbaru.ch/talks/devoxx-be-2026-codepocalypse/' },
        { speakers: [hosts[0]], duration: 90 },
        { speakers: [...hosts].reverse(), duration: 3600 }
    ];
    assert.deepEqual(archiveStats(videos, hosts), { total: 3, joint: 2, notes: 1, runtime: 13843 });
    assert.equal(formatDuration(166176), '46:09:36', 'Runtime continues past 24 hours');
    assert.deepEqual(archiveStats([], hosts), { total: 0, joint: 0, notes: 0, runtime: null });
    assert.deepEqual(archiveStats([...videos, { title: 'Uncredited upload' }], hosts),
        { total: 4, joint: 2, notes: 1, runtime: null }, 'Do not label a partial runtime as a total');
    for (const duration of [0, -1, '60', Infinity]) {
        assert.equal(archiveStats([{ duration }], hosts).runtime, null);
    }
    console.log('✅ Archive totals, missing durations and joint credits');
    return { passed: 1, total: 1 };
}

function testRecordingSearch() {
    const videos = require('../config.js');
    const ids = query => searchRecordings(videos, query).map(video => video.id);
    assert.deepEqual(ids('  koog   BELGIUM  2026 '), ['bFeRhxfqBeU']);
    assert.deepEqual(ids('baruch  jspring  claude'), ['FK4UIHD_IM0']);
    assert.deepEqual(ids('JNation 2026'), ['migW5rSy98s', 'T3I15mNEwUQ']);
    assert.deepEqual(ids('  '), videos.map(video => video.id));
    assert.deepEqual(ids('unlisted-conference'), []);
    assert.deepEqual(ids('-'), []);
    assert.deepEqual(ids('J-Spring'), ids('jspring'));
    assert.deepEqual(searchRecordings([{ title: 'Café' }], 'cafe'), [{ title: 'Café' }]);
    assert.deepEqual(searchRecordings([{ title: 'Café' }], 'undefined'), []);
    assert.deepEqual(searchRecordings([], 'video'), []);
    console.log('✅ Search by title, event, speaker and topic in upload order');
    return { passed: 1, total: 1 };
}

function testEventGrouping() {
    const past = { date: '2026-05-02' };
    const recent = { date: '2026-05-21' };
    const ongoing = { date: '2026-05-22', endDate: '2026-05-24' };
    const next = { date: '2026-05-25' };
    const events = [past, next, recent, ongoing];
    assert.deepEqual(groupEvents(events, '2026-05-24'), { upcoming: [ongoing, next], past: [recent, past] });
    assert.deepEqual(groupEvents(events, '2026-05-25'), { upcoming: [next], past: [ongoing, recent, past] });
    assert.deepEqual(groupEvents(events, '2026-05-26').upcoming, []);
    console.log('✅ Upcoming and past event order through the last day of a conference');
    return { passed: 1, total: 1 };
}

function testHtmlStructure() {
    console.log('\n🧪 Testing HTML Structure\n');
    
    let passed = 0;
    let total = 0;
    
    const htmlPath = path.join(projectRoot, 'index.html');
    if (fs.existsSync(htmlPath)) {
        const htmlContent = fs.readFileSync(htmlPath, 'utf8');
        
        // Test HTML5 doctype
        total++;
        if (htmlContent.includes('<!DOCTYPE html>')) {
            console.log('✅ HTML5 doctype present');
            passed++;
        } else {
            console.log('❌ Missing HTML5 doctype');
        }
        
        // Test viewport meta tag
        total++;
        if (htmlContent.includes('viewport')) {
            console.log('✅ Viewport meta tag present');
            passed++;
        } else {
            console.log('❌ Missing viewport meta tag');
        }
        
        // Test CSS link
        total++;
        if (htmlContent.includes('styles.css')) {
            console.log('✅ CSS stylesheet linked');
            passed++;
        } else {
            console.log('❌ CSS stylesheet not linked');
        }
        
        // Test JavaScript link
        total++;
        if (htmlContent.includes('script.js')) {
            console.log('✅ JavaScript file linked');
            passed++;
        } else {
            console.log('❌ JavaScript file not linked');
        }
        
        // Test config.js link
        total++;
        if (htmlContent.includes('config.js')) {
            console.log('✅ Config file linked');
            passed++;
        } else {
            console.log('❌ Config file not linked');
        }
    } else {
        console.log('❌ index.html not found');
        total += 5; // All HTML tests failed
    }
    
    return { passed, total };
}

function testGitHubActions() {
    console.log('\n🧪 Testing GitHub Actions Configuration\n');
    
    let passed = 0;
    let total = 0;
    
    const workflowPath = path.join(projectRoot, '.github', 'workflows', 'deploy.yml');
    
    total++;
    if (fs.existsSync(workflowPath)) {
        console.log('✅ GitHub Actions workflow exists');
        passed++;
        
        const workflowContent = fs.readFileSync(workflowPath, 'utf8');
        
        // Test for YouTube API key usage
        total++;
        if (workflowContent.includes('YOUTUBE_API_KEY')) {
            console.log('✅ Workflow uses YOUTUBE_API_KEY');
            passed++;
        } else {
            console.log('❌ Workflow missing YOUTUBE_API_KEY');
        }
        
        // Test for video config generation
        total++;
        if (workflowContent.includes('generate-video-config.js')) {
            console.log('✅ Workflow generates video config');
            passed++;
        } else {
            console.log('❌ Workflow missing video config generation');
        }
        
        // Test for GitHub Pages deployment
        total++;
        if (workflowContent.includes('deploy-pages')) {
            console.log('✅ Workflow deploys to GitHub Pages');
            passed++;
        } else {
            console.log('❌ Workflow missing GitHub Pages deployment');
        }
    } else {
        console.log('❌ GitHub Actions workflow not found');
        total += 3; // All workflow tests failed
    }
    
    return { passed, total };
}

async function runAllTests() {
    console.log('🚀 Core Functionality Test Suite\n');
    
    const results = [];
    
    // Run all test categories
    results.push(testFileStructure());
    results.push(testConfigStructure());
    results.push(testRecordings());
    results.push(testRecordingGeneration());
    results.push(testGalleryBehavior());
    results.push(testArchiveStats());
    results.push(testRecordingSearch());
    results.push(testEventGrouping());
    results.push(testHtmlStructure());
    results.push(testGitHubActions());
    
    // Calculate totals
    const totalPassed = results.reduce((sum, result) => sum + result.passed, 0);
    const totalTests = results.reduce((sum, result) => sum + result.total, 0);
    
    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 Core Functionality Test Results');
    console.log('='.repeat(50));
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${totalPassed}`);
    console.log(`Failed: ${totalTests - totalPassed}`);
    console.log(`Success Rate: ${Math.round((totalPassed / totalTests) * 100)}%`);
    
    if (totalPassed === totalTests) {
        console.log('\n🎉 All core functionality tests passed!');
        process.exit(0);
    } else {
        console.log(`\n❌ ${totalTests - totalPassed} core functionality test(s) failed!`);
        process.exit(1);
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    runAllTests().catch(error => {
        console.error('❌ Error running core functionality tests:', error.message);
        process.exit(1);
    });
}

module.exports = { runAllTests };
