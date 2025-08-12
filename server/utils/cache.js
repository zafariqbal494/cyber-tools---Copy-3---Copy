/**
 * Simple in-memory cache implementation for the backend
 * Helps reduce database load for frequently accessed data
 */

import { logger } from './logger.js';

class Cache {
  constructor(options = {}) {
    this.cache = new Map();
    this.defaultTTL = options.defaultTTL || 5 * 60 * 1000; // 5 minutes default TTL
    this.maxSize = options.maxSize || 100; // Maximum cache size (entries)
    this.hits = 0;
    this.misses = 0;
    this.enabled = process.env.DISABLE_CACHE !== 'true';
    
    // Set up automatic cleanup
    this.cleanupInterval = setInterval(() => this.cleanup(), 60 * 1000);
  }

  /**
   * Get an item from the cache
   * @param {string} key - Cache key
   * @returns {any|null} - Cached value or null if not found or expired
   */
  get(key) {
    if (!this.enabled) return null;
    
    const item = this.cache.get(key);
    
    if (!item) {
      this.misses++;
      return null;
    }
    
    // Check if the item is expired
    if (item.expiresAt && item.expiresAt < Date.now()) {
      this.delete(key);
      this.misses++;
      return null;
    }
    
    // Update hit count and lastAccessed time
    item.hits++;
    item.lastAccessed = Date.now();
    this.hits++;
    
    return item.value;
  }

  /**
   * Set an item in the cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds (optional)
   * @returns {boolean} - Success status
   */
  set(key, value, ttl = this.defaultTTL) {
    if (!this.enabled) return false;
    
    // If cache is at capacity, remove least recently used item
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }
    
    const expiresAt = ttl > 0 ? Date.now() + ttl : null;
    
    this.cache.set(key, {
      value,
      expiresAt,
      created: Date.now(),
      lastAccessed: Date.now(),
      hits: 0
    });
    
    return true;
  }

  /**
   * Delete an item from the cache
   * @param {string} key - Cache key
   * @returns {boolean} - Success status
   */
  delete(key) {
    return this.cache.delete(key);
  }

  /**
   * Clear the entire cache
   * @returns {void}
   */
  clear() {
    this.cache.clear();
    logger.info('Cache cleared');
  }

  /**
   * Check if a key exists in the cache (and is not expired)
   * @param {string} key - Cache key
   * @returns {boolean} - True if exists and not expired
   */
  has(key) {
    if (!this.enabled) return false;
    
    const item = this.cache.get(key);
    
    if (!item) return false;
    
    // Check if the item is expired
    if (item.expiresAt && item.expiresAt < Date.now()) {
      this.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * Remove expired items from the cache
   * @returns {number} - Number of items removed
   */
  cleanup() {
    if (!this.enabled) return 0;
    
    const now = Date.now();
    let removedCount = 0;
    
    for (const [key, item] of this.cache.entries()) {
      if (item.expiresAt && item.expiresAt < now) {
        this.cache.delete(key);
        removedCount++;
      }
    }
    
    if (removedCount > 0) {
      logger.debug(`Cache cleanup: removed ${removedCount} expired items`);
    }
    
    return removedCount;
  }

  /**
   * Evict least recently used item
   * @returns {boolean} - Success status
   */
  evictLRU() {
    if (!this.enabled || this.cache.size === 0) return false;
    
    let oldestKey = null;
    let oldestAccess = Infinity;
    
    for (const [key, item] of this.cache.entries()) {
      if (item.lastAccessed < oldestAccess) {
        oldestAccess = item.lastAccessed;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      logger.debug(`Cache eviction: removing LRU item "${oldestKey}"`);
      return this.cache.delete(oldestKey);
    }
    
    return false;
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getStats() {
    const hitRate = this.hits + this.misses > 0 
      ? (this.hits / (this.hits + this.misses) * 100).toFixed(2) 
      : 0;
    
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
      hitRate: `${hitRate}%`,
      enabled: this.enabled
    };
  }

  /**
   * Wrap an async function with caching
   * @param {Function} fn - Async function to wrap
   * @param {Function} keyFn - Function to generate cache key from args
   * @param {number} ttl - Cache TTL in milliseconds (optional)
   * @returns {Function} - Wrapped function with caching
   */
  cacheWrapper(fn, keyFn, ttl = this.defaultTTL) {
    return async (...args) => {
      if (!this.enabled) return fn(...args);
      
      const key = keyFn(...args);
      const cachedResult = this.get(key);
      
      if (cachedResult !== null) {
        return cachedResult;
      }
      
      const result = await fn(...args);
      this.set(key, result, ttl);
      return result;
    };
  }
  
  /**
   * Stop the cleanup interval when the application exits
   */
  dispose() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}

// Create global cache instances
export const globalCache = new Cache();
export const coursesCache = new Cache({ defaultTTL: 10 * 60 * 1000 }); // 10 minutes
export const productsCache = new Cache({ defaultTTL: 30 * 60 * 1000 }); // 30 minutes
export const staticCache = new Cache({ defaultTTL: 60 * 60 * 1000 }); // 1 hour

// Ensure cleanup on application exit
process.on('SIGTERM', () => {
  globalCache.dispose();
  coursesCache.dispose();
  productsCache.dispose();
  staticCache.dispose();
});

export default {
  globalCache,
  coursesCache,
  productsCache,
  staticCache
}; 