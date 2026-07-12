const request = require('supertest');
const app = require('../server');

describe('Aether Discovery Search API Tests', () => {

  describe('GET /api/search', () => {
    it('should return a 400 error if query is missing', async () => {
      const res = await request(app).get('/api/search');
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Search query is required.');
    });

    it('should return a 400 error if query is empty string', async () => {
      const res = await request(app).get('/api/search?q= ');
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error', 'Search query is required.');
    });

    it('should successfully search using local index as fallback or supplement', async () => {
      const res = await request(app).get('/api/search?q=retro');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('query', 'retro');
      expect(res.body).toHaveProperty('resultsCount');
      expect(Array.isArray(res.body.results)).toBe(true);

      // Results should have title, url, snippet, and source
      if (res.body.results.length > 0) {
        const first = res.body.results[0];
        expect(first).toHaveProperty('title');
        expect(first).toHaveProperty('url');
        expect(first).toHaveProperty('snippet');
        expect(first).toHaveProperty('source');
      }
    });

    it('should filter out blacklisted commercial SEO domains when excludeSEO is true', async () => {
      // Create custom checks or check filtering behavior on dummy inputs if we mock search
      const res = await request(app).get('/api/search?q=retro&excludeSEO=true');
      expect(res.statusCode).toBe(200);

      const containsSEO = res.body.results.some(item => {
        const urlLower = item.url.toLowerCase();
        return urlLower.includes('amazon.') || urlLower.includes('pinterest.') || urlLower.includes('reddit.');
      });
      expect(containsSEO).toBe(false);
    });

    it('should return curated fallback suggestions if query returns zero matches', async () => {
      const res = await request(app).get('/api/search?q=nonexistentuniqueterm12345');
      expect(res.statusCode).toBe(200);
      expect(res.body.results.length).toBeGreaterThan(0);
      expect(res.body.results[0].snippet).toContain('[Suggested Site]');
    });
  });

  describe('GET /api/random', () => {
    it('should return a random curated portal object', async () => {
      const res = await request(app).get('/api/random');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('title');
      expect(res.body).toHaveProperty('url');
      expect(res.body).toHaveProperty('description');
      expect(Array.isArray(res.body.tags)).toBe(true);
    });
  });

});
