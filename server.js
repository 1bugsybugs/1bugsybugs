const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// List of heavily commercial, ad-tech, tracking, and SEO-optimized domains to filter out
const SEO_COMMERCIAL_BLACKLIST = [
  'amazon.', 'ebay.', 'etsy.', 'walmart.', 'target.', 'bestbuy.', 'shopify.', 'alibaba.', 'aliexpress.',
  'pinterest.', 'reddit.', 'quora.', 'linkedin.', 'medium.', 'substack.', 'github.', 'gitlab.',
  'youtube.', 'vimeo.', 'tiktok.', 'instagram.', 'facebook.', 'twitter.', 'x.com',
  'forbes.', 'cnet.', 'techcrunch.', 'theverge.', 'nytimes.', 'cnn.', 'foxnews.', 'bbc.', 'mashable.', 'buzzfeed.',
  'google.', 'bing.', 'yahoo.', 'duckduckgo.', 'baidu.', 'yandex.',
  'fandom.', 'wikia.', 'craigslist.', 'tumblr.', 'wikipedia.org'
];

// Curated list of deep-buried, high-quality, non-commercial directories and portals for fallback/niche search
const INDIE_CURATED_INDEX = [
  {
    title: 'Marginalia Search - Non-commercial Search Engine',
    url: 'https://search.marginalia.nu/',
    description: 'A search engine that favors text-heavy, non-commercial, independent websites and blogs.',
    tags: ['directory', 'search-engine', 'indie-web']
  },
  {
    title: 'Wiby - Search Engine for the Classic Web',
    url: 'https://wiby.me/',
    description: 'An independent search engine indexing lightweight, personal, and hobbyist webpages reminiscent of the early internet.',
    tags: ['directory', 'classic-web', 'indie-web']
  },
  {
    title: 'Neocities - Create your own free home page',
    url: 'https://neocities.org/',
    description: 'A modern platform continuing the spirit of GeoCities, hosting hundreds of thousands of unique personal web pages.',
    tags: ['hosting', 'creative', 'personal-sites']
  },
  {
    title: 'Sadgrl\'s Web Design Club',
    url: 'https://sadgrl.online/',
    description: 'A retro web directory, layout builder, and repository of CSS and web design tips for personal, ad-free sites.',
    tags: ['resources', 'retro', 'personal-sites']
  },
  {
    title: 'The Cyber-Kitchen Retro Page',
    url: 'http://www.cyberkitchen.com/',
    description: 'A classic collection of recipes, retro computing, and early web archives preserved perfectly.',
    tags: ['retro', 'personal-site', 'hobbyist']
  },
  {
    title: 'Action Retro - Vintage Apple & PC Restorations',
    url: 'https://actionretro.com/',
    description: 'Personal blog and projects dedicated to vintage computing, early networking, and hardware restoration.',
    tags: ['retro-computing', 'hardware', 'hobbyist']
  },
  {
    title: 'FrogFind! - Search engine for vintage computers',
    url: 'http://frogfind.com/',
    description: 'An ad-free search wrapper that strips modern heavy scripts so vintage 80s/90s computers can surf the web.',
    tags: ['retro-computing', 'search-engine', 'minimalist']
  },
  {
    title: 'Textfiles.com - BBS History & ASCII Art Archives',
    url: 'http://textfiles.com/',
    description: 'Jason Scott\'s massive historical archive of BBS text files, early computer culture, and hacker zines.',
    tags: ['history', 'hacker-culture', 'vintage']
  },
  {
    title: 'Mwmbl - Open Source, Ad-Free Search Engine',
    url: 'https://mwmbl.org/',
    description: 'A collaborative, open source search engine written in Python with zero advertising or tracking cookies.',
    tags: ['search-engine', 'open-source', 'ad-free']
  },
  {
    title: 'Tilde.town - A digital town of friends',
    url: 'https://tilde.town/',
    description: 'A shared linux server where people host lightweight personal directories, text files, and engage in non-commercial web creation.',
    tags: ['tilde', 'community', 'personal-sites']
  }
];

/**
 * Helper to determine if a domain is part of the commercial/SEO blacklist
 */
function isCommercialOrSEO(urlStr) {
  try {
    const hostname = new URL(urlStr).hostname.toLowerCase();
    return SEO_COMMERCIAL_BLACKLIST.some(blacklisted => hostname.includes(blacklisted));
  } catch (e) {
    // If invalid URL, check string match as a fallback
    return SEO_COMMERCIAL_BLACKLIST.some(blacklisted => urlStr.toLowerCase().includes(blacklisted));
  }
}

/**
 * Scrape results from Wiby.me
 */
async function searchWiby(query) {
  const url = `https://wiby.me/?q=${encodeURIComponent(query)}`;
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    const results = [];

    $('blockquote').each((i, elem) => {
      const titleLink = $(elem).find('a.tlink');
      if (titleLink.length > 0) {
        const title = titleLink.text().trim();
        const href = titleLink.attr('href');

        // Extract paragraph text excluding the title link and url paragraph
        const textParts = [];
        $(elem).contents().each((j, child) => {
          if (child.type === 'text') {
            textParts.push($(child).text());
          } else if (child.name === 'p' && !$(child).hasClass('url')) {
            textParts.push($(child).text());
          }
        });

        const snippet = textParts.join(' ').replace(/\s+/g, ' ').trim() || 'No description available.';

        results.push({
          title,
          url: href,
          snippet,
          source: 'Wiby.me (Classic Web)'
        });
      }
    });

    return results;
  } catch (error) {
    console.error('Wiby.me scraping failed:', error.message);
    return [];
  }
}

/**
 * Local search in the curated indie index
 */
function searchLocalIndex(query) {
  const q = query.toLowerCase();
  return INDIE_CURATED_INDEX.filter(item => {
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tags.some(tag => tag.toLowerCase().includes(q))
    );
  }).map(item => ({
    ...item,
    snippet: item.description,
    source: 'Indie Curated Directory'
  }));
}

// API endpoint for searching
app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query || query.trim() === '') {
    return res.status(400).json({ error: 'Search query is required.' });
  }

  const excludeSEO = req.query.excludeSEO !== 'false'; // default to true
  const classicOnly = req.query.classicOnly === 'true'; // default to false/flexible
  const textOnly = req.query.textOnly === 'true'; // filter for textfiles, minimalist

  try {
    // 1. Fetch from Wiby (Classic Web)
    let wibyResults = await searchWiby(query);

    // 2. Query our local high-quality Curated Index
    const localResults = searchLocalIndex(query);

    // Combine results
    let combinedResults = [...wibyResults, ...localResults];

    // If no results are found, let's provide a helpful set of general high-quality non-commercial search portals
    if (combinedResults.length === 0) {
      combinedResults = INDIE_CURATED_INDEX.map(item => ({
        title: item.title,
        url: item.url,
        snippet: `[Suggested Site] ${item.description}`,
        source: 'Indie Curated Directory'
      }));
    }

    // 3. Apply custom filtering
    let filteredResults = combinedResults;

    // Filter out SEO and commercial giants if requested (On by default)
    if (excludeSEO) {
      filteredResults = filteredResults.filter(item => !isCommercialOrSEO(item.url));
    }

    // Filter out results that are not HTTP/HTTPS or look like modern complex apps if textOnly is toggled
    if (textOnly) {
      filteredResults = filteredResults.filter(item => {
        // Simple heuristic: title or snippet containing text, BBS, ASCII, retro, or clean HTTP pages
        const titleLower = item.title.toLowerCase();
        const snippetLower = item.snippet.toLowerCase();
        return (
          item.url.startsWith('http://') ||
          titleLower.includes('text') ||
          titleLower.includes('bbs') ||
          titleLower.includes('classic') ||
          titleLower.includes('retro') ||
          snippetLower.includes('retro') ||
          snippetLower.includes('text') ||
          snippetLower.includes('minimal')
        );
      });
    }

    // De-duplicate results by URL
    const uniqueMap = new Map();
    filteredResults.forEach(item => {
      if (!uniqueMap.has(item.url)) {
        uniqueMap.set(item.url, item);
      }
    });
    const finalResults = Array.from(uniqueMap.values());

    return res.json({
      query,
      resultsCount: finalResults.length,
      results: finalResults
    });
  } catch (error) {
    console.error('Search API failure:', error);
    return res.status(500).json({ error: 'Search aggregation failed.' });
  }
});

// "Surprise Me" endpoint - returns a random curated/classic portal
app.get('/api/random', (req, res) => {
  const randomIndex = Math.floor(Math.random() * INDIE_CURATED_INDEX.length);
  const site = INDIE_CURATED_INDEX[randomIndex];
  res.json(site);
});

// Start the server if this file is run directly (not loaded as a test module)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

module.exports = app;
