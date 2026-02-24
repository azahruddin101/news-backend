const geoip = require('geoip-lite');
const requestIp = require('request-ip');
const { newsLogger } = require('./logger');

class IPLocationUtility {
  constructor() {
    this.ipCache = new Map();
    this.cacheExpiry = 24 * 60 * 60 * 1000;
  }

  extractClientIP(req) {
    try {
      let clientIp = requestIp.getClientIp(req);
      
      if (clientIp === '::1' || clientIp === '127.0.0.1' || clientIp === '::ffff:127.0.0.1') {
        clientIp = '8.8.8.8';
      }
      
      if (clientIp && clientIp.startsWith('::ffff:')) {
        clientIp = clientIp.substring(7);
      }
      
      return clientIp;
    } catch (error) {
      newsLogger.error(error, { action: 'extract_client_ip' });
      return '8.8.8.8';
    }
  }

  async getLocationFromIP(ip) {
    try {
      const cacheKey = `location_${ip}`;
      const cached = this.ipCache.get(cacheKey);
      
      if (cached && (Date.now() - cached.timestamp) < this.cacheExpiry) {
        return cached.data;
      }

      const geo = geoip.lookup(ip);
      
      let locationData;
      
      if (!geo) {
        locationData = {
          ip,
          country: 'Unknown',
          region: 'Unknown',
          city: 'Unknown',
          coordinates: {
            latitude: null,
            longitude: null
          },
          timezone: 'Unknown',
          isp: 'Unknown',
          accuracy: 'low'
        };
      } else {
        locationData = {
          ip,
          country: geo.country || 'Unknown',
          region: geo.region || 'Unknown',
          city: geo.city || 'Unknown',
          coordinates: {
            latitude: geo.ll ? geo.ll[0] : null,
            longitude: geo.ll ? geo.ll[1] : null
          },
          timezone: geo.timezone || 'Unknown',
          isp: 'Unknown',
          accuracy: geo.ll ? 'medium' : 'low',
          metro: geo.metro || null,
          area: geo.area || null
        };
      }

      this.ipCache.set(cacheKey, {
        data: locationData,
        timestamp: Date.now()
      });

      setTimeout(() => {
        this.ipCache.delete(cacheKey);
      }, this.cacheExpiry);

      return locationData;
    } catch (error) {
      newsLogger.error(error, { action: 'get_location_from_ip', ip });
      
      return {
        ip,
        country: 'Unknown',
        region: 'Unknown',
        city: 'Unknown',
        coordinates: {
          latitude: null,
          longitude: null
        },
        timezone: 'Unknown',
        isp: 'Unknown',
        accuracy: 'error'
      };
    }
  }

  async getSubmissionLocationData(req) {
    try {
      const clientIP = this.extractClientIP(req);
      const locationData = await this.getLocationFromIP(clientIP);
      
      const submissionData = {
        ...locationData,
        userAgent: req.get('User-Agent') || 'Unknown',
        referrer: req.get('Referrer') || 'Direct',
        submittedAt: new Date(),
        headers: {
          acceptLanguage: req.get('Accept-Language'),
          acceptEncoding: req.get('Accept-Encoding'),
          connection: req.get('Connection')
        }
      };

      newsLogger.audit('location_tracking', req.user?.id || 'anonymous', 'news_submission', {
        ip: clientIP,
        location: `${locationData.city}, ${locationData.region}, ${locationData.country}`,
        accuracy: locationData.accuracy
      });

      return submissionData;
    } catch (error) {
      newsLogger.error(error, { action: 'get_submission_location_data' });
      
      return {
        ip: 'Unknown',
        country: 'Unknown',
        region: 'Unknown',
        city: 'Unknown',
        coordinates: {
          latitude: null,
          longitude: null
        },
        timezone: 'Unknown',
        isp: 'Unknown',
        accuracy: 'error',
        userAgent: req.get('User-Agent') || 'Unknown',
        referrer: req.get('Referrer') || 'Direct',
        submittedAt: new Date()
      };
    }
  }

  isValidCoordinates(latitude, longitude) {
    try {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      
      return !isNaN(lat) && !isNaN(lng) && 
             lat >= -90 && lat <= 90 && 
             lng >= -180 && lng <= 180;
    } catch (error) {
      return false;
    }
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    try {
      if (!this.isValidCoordinates(lat1, lon1) || !this.isValidCoordinates(lat2, lon2)) {
        throw new Error('Invalid coordinates provided');
      }

      const R = 6371;
      const dLat = this.toRadians(lat2 - lat1);
      const dLon = this.toRadians(lon2 - lon1);
      
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      
      return Math.round(distance * 100) / 100;
    } catch (error) {
      newsLogger.error(error, { action: 'calculate_distance' });
      return null;
    }
  }

  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  getLocationBasedQuery(userLat, userLng, radiusKm = 50) {
    try {
      if (!this.isValidCoordinates(userLat, userLng)) {
        return null;
      }

      const latOffset = radiusKm / 111;
      const lngOffset = radiusKm / (111 * Math.cos(this.toRadians(userLat)));

      return {
        'geotag.coordinates.latitude': {
          $gte: userLat - latOffset,
          $lte: userLat + latOffset
        },
        'geotag.coordinates.longitude': {
          $gte: userLng - lngOffset,
          $lte: userLng + lngOffset
        }
      };
    } catch (error) {
      newsLogger.error(error, { action: 'get_location_based_query' });
      return null;
    }
  }

  isLocationInIndia(latitude, longitude) {
    try {
      if (!this.isValidCoordinates(latitude, longitude)) {
        return false;
      }
      
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      
      return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
    } catch (error) {
      return false;
    }
  }

  formatLocationDisplay(locationData) {
    try {
      if (!locationData) return 'Unknown Location';
      
      const parts = [];
      
      if (locationData.city && locationData.city !== 'Unknown') {
        parts.push(locationData.city);
      }
      
      if (locationData.region && locationData.region !== 'Unknown') {
        parts.push(locationData.region);
      }
      
      if (locationData.country && locationData.country !== 'Unknown') {
        parts.push(locationData.country);
      }
      
      return parts.length > 0 ? parts.join(', ') : 'Unknown Location';
    } catch (error) {
      return 'Unknown Location';
    }
  }

  validateIPAddress(ip) {
    try {
      const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
      const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
      
      if (!ip || typeof ip !== 'string') {
        return false;
      }

      if (ipv4Regex.test(ip)) {
        const parts = ip.split('.');
        return parts.every(part => {
          const num = parseInt(part, 10);
          return num >= 0 && num <= 255;
        });
      }

      return ipv6Regex.test(ip);
    } catch (error) {
      return false;
    }
  }

  getLocationStats() {
    try {
      const stats = {
        cacheSize: this.ipCache.size,
        cacheHitRate: this.calculateCacheHitRate(),
        totalLookups: this.totalLookups || 0,
        errorRate: this.errorCount ? (this.errorCount / this.totalLookups) * 100 : 0
      };

      return stats;
    } catch (error) {
      newsLogger.error(error, { action: 'get_location_stats' });
      return {
        cacheSize: 0,
        cacheHitRate: 0,
        totalLookups: 0,
        errorRate: 0
      };
    }
  }

  calculateCacheHitRate() {
    try {
      if (!this.totalLookups || this.totalLookups === 0) return 0;
      
      const hits = this.cacheHits || 0;
      return (hits / this.totalLookups) * 100;
    } catch (error) {
      return 0;
    }
  }

  clearCache() {
    try {
      this.ipCache.clear();
      newsLogger.audit('system', 'system', 'location_cache_cleared');
      return true;
    } catch (error) {
      newsLogger.error(error, { action: 'clear_location_cache' });
      return false;
    }
  }

  getPrivacyCompliantData(locationData) {
    try {
      return {
        country: locationData.country,
        region: locationData.region,
        city: locationData.city,
        timezone: locationData.timezone,
        accuracy: locationData.accuracy,
        approximateCoordinates: locationData.coordinates && locationData.coordinates.latitude ? {
          latitude: Math.round(locationData.coordinates.latitude * 10) / 10,
          longitude: Math.round(locationData.coordinates.longitude * 10) / 10
        } : null
      };
    } catch (error) {
      newsLogger.error(error, { action: 'get_privacy_compliant_data' });
      return {
        country: 'Unknown',
        region: 'Unknown',
        city: 'Unknown',
        timezone: 'Unknown',
        accuracy: 'error'
      };
    }
  }
}

const ipLocationUtility = new IPLocationUtility();

module.exports = {
  IPLocationUtility,
  ipLocationUtility
};