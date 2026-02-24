const geoip = require('geoip-lite');
const requestIp = require('request-ip');
const https = require('https');
const logger = require('../utils/logger');

class LocationService {
  getClientIp(req) {
    try {
      // Debug logging for IP detection
      const debugHeaders = {
        'cf-connecting-ip': req.headers['cf-connecting-ip'],
        'x-real-ip': req.headers['x-real-ip'],
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-client-ip': req.headers['x-client-ip'],
        'x-forwarded': req.headers['x-forwarded'],
        'forwarded-for': req.headers['forwarded-for'],
        'forwarded': req.headers['forwarded']
      };
      
      console.log('🔍 IP Detection Debug - Available headers:', JSON.stringify(debugHeaders, null, 2));
      console.log('🔍 Connection info:', {
        remoteAddress: req.connection?.remoteAddress,
        socketRemoteAddress: req.socket?.remoteAddress,
        requestIpResult: requestIp.getClientIp(req)
      });

      // Priority order for IP detection with enhanced handling
      const ipSources = [
        req.headers['cf-connecting-ip'], // Cloudflare
        req.headers['x-real-ip'], // Nginx
        // Handle X-Forwarded-For properly (can contain multiple IPs)
        req.headers['x-forwarded-for']?.split(',')[0]?.trim(), // Load balancer (first IP)
        req.headers['x-client-ip'], // Apache
        req.headers['x-forwarded'], // Other proxies
        req.headers['forwarded-for'],
        // Parse Forwarded header (RFC 7239)
        this.parseForwardedHeader(req.headers['forwarded']),
        // Use Express req.ip (works with trust proxy)
        req.ip,
        // Fallback to connection info
        req.connection?.remoteAddress,
        req.socket?.remoteAddress,
        req.info?.remoteAddress,
        // Use request-ip library as final fallback
        requestIp.getClientIp(req)
      ];

      console.log('🔍 IP Detection Debug - IP sources to check:', ipSources.filter(Boolean));

      // Find first valid public IP
      for (const ip of ipSources) {
        if (ip && this.isValidIP(ip)) {
          let cleanIp = ip;
          
          // Clean IPv6 mapped IPv4
          if (cleanIp.startsWith('::ffff:')) {
            cleanIp = cleanIp.substring(7);
          }
          
          console.log(`🔍 Checking IP: ${cleanIp}, isLocal: ${this.isLocalIP(cleanIp)}`);
          
          // In production, accept any valid IP (including private ones from proxy)
          // In development, skip local IPs to trigger external lookup
          if (process.env.NODE_ENV === 'production' || !this.isLocalIP(cleanIp)) {
            console.log(`✅ Selected IP: ${cleanIp}`);
            return cleanIp;
          }
        }
      }
      
      // If no valid public IP found, log and return null for external lookup
      console.log('🚨 No valid public IP found, will use external geolocation service');
      return null; // Will trigger external IP lookup
    } catch (error) {
      console.error('❌ Failed to get client IP:', error);
      return null;
    }
  }

  parseForwardedHeader(forwarded) {
    if (!forwarded || typeof forwarded !== 'string') return null;
    
    try {
      // Parse RFC 7239 Forwarded header: for=192.0.2.43;proto=http;by=203.0.113.43
      const forMatch = forwarded.match(/for=([^;,\s]+)/i);
      if (forMatch && forMatch[1]) {
        let ip = forMatch[1];
        // Remove quotes and brackets if present
        ip = ip.replace(/["\[\]]/g, '');
        // Handle port numbers (remove them)
        ip = ip.split(':')[0];
        return ip;
      }
    } catch (error) {
      console.warn('Failed to parse Forwarded header:', error);
    }
    
    return null;
  }

  isValidIP(ip) {
    if (!ip || typeof ip !== 'string') return false;
    
    // Basic IP validation patterns
    const ipv4Pattern = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const ipv6Pattern = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/;
    
    return ipv4Pattern.test(ip) || ipv6Pattern.test(ip);
  }

  isLocalIP(ip) {
    if (!ip) return true;
    
    const localPatterns = [
      /^127\./, // Loopback
      /^10\./, // Private Class A
      /^172\.(1[6-9]|2\d|3[01])\./, // Private Class B
      /^192\.168\./, // Private Class C
      /^169\.254\./, // Link-local
      /^::1$/, // IPv6 loopback
      /^fe80::/i // IPv6 link-local
    ];
    
    return localPatterns.some(pattern => pattern.test(ip)) || ip === '::1' || ip === '127.0.0.1';
  }

  async getLocationFromIp(ip) {
    try {
      console.log(`🌍 Starting location lookup for IP: ${ip || 'null/undefined'}`);
      
      // If no IP provided, try to get external IP and location
      if (!ip) {
        console.log('📍 No IP provided, using external geolocation service to detect real IP');
        return await this.getExternalLocation();
      }

      console.log(`🔎 Looking up location for IP: ${ip} (isLocal: ${this.isLocalIP(ip)})`);

      // Try external API first for better accuracy, especially for public IPs
      try {
        const externalLocation = await this.getLocationFromExternalAPI(ip);
        if (externalLocation && externalLocation.country !== 'Unknown') {
          console.log(`✅ External API success - Location for IP ${ip}: ${externalLocation.city}, ${externalLocation.region}, ${externalLocation.country} (Source: ${externalLocation.source})`);
          return externalLocation;
        }
      } catch (error) {
        console.warn('⚠️ External geolocation API failed, falling back to local lookup:', error.message);
      }

      // Fallback to local geoip-lite
      console.log(`🔄 Falling back to local GeoIP lookup for IP: ${ip}`);
      const geo = geoip.lookup(ip);
      
      if (!geo) {
        console.warn(`❌ No geolocation data found for IP: ${ip}`);
        return this.getUnknownLocation(ip);
      }

      const location = {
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
        source: 'geoip-lite'
      };

      // Validate and enhance Indian coordinates
      if (location.coordinates.latitude && location.coordinates.longitude) {
        if (this.isLocationWithinIndia(location.coordinates.latitude, location.coordinates.longitude)) {
          location.country = 'IN';
          location = this.enhanceIndianLocation(location);
        }
      }

      console.log(`✅ Local GeoIP success - Location for IP ${ip}: ${location.city}, ${location.region}, ${location.country} (Source: ${location.source})`);
      return location;
    } catch (error) {
      console.error(`❌ Failed to get location from IP ${ip}:`, error.message);
      return this.getUnknownLocation(ip);
    }
  }

  async getExternalLocation() {
    try {
      // Get location without IP (uses visitor's actual IP)
      const url = 'http://ip-api.com/json/?fields=status,message,country,countryCode,region,regionName,city,lat,lon,timezone,isp,query';
      
      return new Promise((resolve, reject) => {
        const request = require('http').get(url, { timeout: 5000 }, (res) => {
          let data = '';
          
          res.on('data', (chunk) => {
            data += chunk;
          });
          
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              
              if (result.status === 'success') {
                let location = {
                  ip: result.query,
                  country: result.countryCode || 'Unknown',
                  region: result.regionName || 'Unknown',
                  city: result.city || 'Unknown',
                  coordinates: {
                    latitude: result.lat || null,
                    longitude: result.lon || null
                  },
                  timezone: result.timezone || 'Unknown',
                  isp: result.isp || 'Unknown',
                  source: 'ip-api.com'
                };

                // Enhance Indian locations
                if (location.country === 'IN') {
                  location = this.enhanceIndianLocation(location);
                }

                resolve(location);
              } else {
                reject(new Error(result.message || 'External API failed'));
              }
            } catch (parseError) {
              reject(new Error('Failed to parse external API response'));
            }
          });
        });
        
        request.on('timeout', () => {
          request.destroy();
          reject(new Error('External API request timeout'));
        });
        
        request.on('error', reject);
      });
    } catch (error) {
      throw new Error(`External location lookup failed: ${error.message}`);
    }
  }

  async getLocationFromExternalAPI(ip) {
    try {
      if (this.isLocalIP(ip)) {
        return null; // Skip external API for local IPs
      }

      const url = `http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,region,regionName,city,lat,lon,timezone,isp`;
      
      return new Promise((resolve, reject) => {
        const request = require('http').get(url, { timeout: 5000 }, (res) => {
          let data = '';
          
          res.on('data', (chunk) => {
            data += chunk;
          });
          
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              
              if (result.status === 'success') {
                let location = {
                  ip,
                  country: result.countryCode || 'Unknown',
                  region: result.regionName || 'Unknown',
                  city: result.city || 'Unknown',
                  coordinates: {
                    latitude: result.lat || null,
                    longitude: result.lon || null
                  },
                  timezone: result.timezone || 'Unknown',
                  isp: result.isp || 'Unknown',
                  source: 'ip-api.com'
                };

                // Enhance Indian locations
                if (location.country === 'IN') {
                  location = this.enhanceIndianLocation(location);
                }

                resolve(location);
              } else {
                reject(new Error(result.message || 'External API failed'));
              }
            } catch (parseError) {
              reject(new Error('Failed to parse external API response'));
            }
          });
        });
        
        request.on('timeout', () => {
          request.destroy();
          reject(new Error('External API request timeout'));
        });
        
        request.on('error', reject);
      });
    } catch (error) {
      throw new Error(`External API lookup failed: ${error.message}`);
    }
  }

  getUnknownLocation(ip) {
    return {
      ip: ip || 'Unknown',
      country: 'Unknown',
      region: 'Unknown',
      city: 'Unknown',
      coordinates: {
        latitude: null,
        longitude: null
      },
      timezone: 'Unknown',
      isp: 'Unknown',
      source: 'fallback'
    };
  }

  async getSubmissionLocation(req) {
    try {
      console.log('🚀 Starting getSubmissionLocation for news submission');
      
      const clientIp = this.getClientIp(req);
      console.log(`📱 Client IP extracted: ${clientIp || 'null'}`);
      
      const location = await this.getLocationFromIp(clientIp);
      console.log(`🎯 Final location data:`, {
        ip: location.ip,
        city: location.city,
        region: location.region,
        country: location.country,
        source: location.source
      });
      
      const submissionData = {
        ...location,
        submittedAt: new Date(),
        userAgent: req.get('User-Agent') || 'Unknown'
      };
      
      console.log('✅ News submission location successfully determined:', 
        `${submissionData.city}, ${submissionData.region}, ${submissionData.country}`);
      
      return submissionData;
    } catch (error) {
      console.error('❌ Failed to get submission location:', error);
      // Return fallback location instead of throwing
      const fallbackData = {
        ...this.getUnknownLocation(clientIp),
        submittedAt: new Date(),
        userAgent: req.get('User-Agent') || 'Unknown'
      };
      
      console.log('🔄 Using fallback location data:', fallbackData);
      return fallbackData;
    }
  }

  validateCoordinates(latitude, longitude) {
    try {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      
      if (isNaN(lat) || isNaN(lng)) {
        return false;
      }
      
      if (lat < -90 || lat > 90) {
        return false;
      }
      
      if (lng < -180 || lng > 180) {
        return false;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    try {
      const R = 6371;
      const dLat = this.toRadians(lat2 - lat1);
      const dLon = this.toRadians(lon2 - lon1);
      
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
      
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      
      return distance;
    } catch (error) {
      throw new Error(`Failed to calculate distance: ${error.message}`);
    }
  }

  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  getNearbyNews(userLat, userLng, radiusKm = 50) {
    try {
      if (!this.validateCoordinates(userLat, userLng)) {
        throw new Error('Invalid coordinates provided');
      }

      return {
        'geotag.coordinates.latitude': {
          $gte: userLat - (radiusKm / 111),
          $lte: userLat + (radiusKm / 111)
        },
        'geotag.coordinates.longitude': {
          $gte: userLng - (radiusKm / (111 * Math.cos(this.toRadians(userLat)))),
          $lte: userLng + (radiusKm / (111 * Math.cos(this.toRadians(userLat))))
        }
      };
    } catch (error) {
      throw new Error(`Failed to get nearby news query: ${error.message}`);
    }
  }

  getIndianStates() {
    return {
      // Full names and common abbreviations/alternatives
      'Andhra Pradesh': ['AP', 'Andhra', 'Andhra Pradesh'],
      'Arunachal Pradesh': ['ARP', 'Arunachal', 'Arunachal Pradesh'],
      'Assam': ['AS', 'Assam'],
      'Bihar': ['BR', 'Bihar'],
      'Chhattisgarh': ['CG', 'Chattisgarh', 'Chhattisgarh'],
      'Goa': ['GA', 'Goa'],
      'Gujarat': ['GJ', 'Gujrat', 'Gujarat'],
      'Haryana': ['HR', 'Haryana'],
      'Himachal Pradesh': ['HP', 'Himachal', 'Himachal Pradesh'],
      'Jharkhand': ['JH', 'Jharkhand'],
      'Karnataka': ['KA', 'Karnataka', 'Mysore'],
      'Kerala': ['KL', 'Kerala'],
      'Madhya Pradesh': ['MP', 'Madhya Pradesh', 'MP', 'Central India'],
      'Maharashtra': ['MH', 'Maharashtra', 'Bombay State'],
      'Manipur': ['MN', 'Manipur'],
      'Meghalaya': ['ML', 'Meghalaya'],
      'Mizoram': ['MZ', 'Mizoram'],
      'Nagaland': ['NL', 'Nagaland'],
      'Odisha': ['OR', 'Orissa', 'Odisha'],
      'Punjab': ['PB', 'Punjab'],
      'Rajasthan': ['RJ', 'Rajasthan'],
      'Sikkim': ['SK', 'Sikkim'],
      'Tamil Nadu': ['TN', 'Tamil Nadu', 'Tamilnadu', 'Madras'],
      'Telangana': ['TS', 'TG', 'Telangana'],
      'Tripura': ['TR', 'Tripura'],
      'Uttar Pradesh': ['UP', 'Uttar Pradesh', 'U.P.'],
      'Uttarakhand': ['UK', 'UA', 'Uttaranchal', 'Uttarakhand'],
      'West Bengal': ['WB', 'West Bengal', 'Bengal', 'Paschim Banga'],
      'Delhi': ['DL', 'Delhi', 'NCT of Delhi', 'New Delhi'],
      'Jammu and Kashmir': ['JK', 'J&K', 'Jammu and Kashmir', 'Kashmir'],
      'Ladakh': ['LA', 'Ladakh'],
      'Andaman and Nicobar Islands': ['AN', 'A&N Islands', 'Andaman'],
      'Chandigarh': ['CH', 'Chandigarh'],
      'Dadra and Nagar Haveli and Daman and Diu': ['DD', 'DN', 'Daman', 'Dadra'],
      'Lakshadweep': ['LD', 'Lakshadweep'],
      'Puducherry': ['PY', 'Pondicherry', 'Puducherry']
    };
  }

  getMajorIndianCities() {
    return [
      'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Ahmedabad', 'Chennai',
      'Kolkata', 'Surat', 'Pune', 'Jaipur', 'Lucknow', 'Kanpur', 'Nagpur',
      'Indore', 'Thane', 'Bhopal', 'Visakhapatnam', 'Pimpri-Chinchwad',
      'Patna', 'Vadodara', 'Ghaziabad', 'Ludhiana', 'Agra', 'Nashik',
      'Faridabad', 'Meerut', 'Rajkot', 'Kalyan-Dombivali', 'Vasai-Virar',
      'Varanasi', 'Srinagar', 'Aurangabad', 'Dhanbad', 'Amritsar',
      'Navi Mumbai', 'Allahabad', 'Ranchi', 'Howrah', 'Coimbatore',
      'Jabalpur', 'Gwalior', 'Vijayawada', 'Jodhpur', 'Madurai', 'Raipur',
      'Kota', 'Guwahati', 'Chandigarh', 'Solapur', 'Hubli-Dharwad',
      'Bareilly', 'Moradabad', 'Mysore', 'Gurgaon', 'Aligarh', 'Jalandhar'
    ];
  }

  normalizeIndianStateName(stateName) {
    if (!stateName) return null;
    
    const states = this.getIndianStates();
    const inputLower = stateName.toLowerCase();
    
    // Direct match
    for (const [fullName, aliases] of Object.entries(states)) {
      if (aliases.some(alias => alias.toLowerCase() === inputLower)) {
        return fullName;
      }
    }
    
    // Partial match
    for (const [fullName, aliases] of Object.entries(states)) {
      if (aliases.some(alias => alias.toLowerCase().includes(inputLower))) {
        return fullName;
      }
    }
    
    return stateName; // Return as-is if no match
  }

  validateIndianLocation(state, city) {
    try {
      const states = Object.keys(this.getIndianStates());
      const cities = this.getMajorIndianCities();
      
      const normalizedState = this.normalizeIndianStateName(state);
      const isValidState = !state || states.includes(normalizedState);
      const isValidCity = !city || cities.includes(city);
      
      return {
        isValid: isValidState && isValidCity,
        validState: isValidState,
        validCity: isValidCity,
        normalizedState: normalizedState,
        suggestions: {
          states: isValidState ? [] : states.filter(s => 
            s.toLowerCase().includes(state?.toLowerCase() || '')
          ).slice(0, 5),
          cities: isValidCity ? [] : cities.filter(c => 
            c.toLowerCase().includes(city?.toLowerCase() || '')
          ).slice(0, 5)
        }
      };
    } catch (error) {
      console.error('Failed to validate Indian location:', error);
      return {
        isValid: false,
        validState: false,
        validCity: false,
        suggestions: { states: [], cities: [] }
      };
    }
  }

  enhanceIndianLocation(location) {
    try {
      if (!location || location.country !== 'IN') {
        return location;
      }

      // Normalize state name
      if (location.region) {
        const normalizedState = this.normalizeIndianStateName(location.region);
        if (normalizedState) {
          location.region = normalizedState;
        }
      }

      // Add additional metadata for Indian locations
      location.isIndianLocation = true;
      location.enhanced = true;

      return location;
    } catch (error) {
      console.error('Failed to enhance Indian location:', error);
      return location;
    }
  }

  formatLocationForDisplay(location) {
    try {
      if (!location) return 'Unknown Location';
      
      const parts = [];
      
      if (location.city && location.city !== 'Unknown') {
        parts.push(location.city);
      }
      
      if (location.region && location.region !== 'Unknown') {
        parts.push(location.region);
      }
      
      if (location.country && location.country !== 'Unknown') {
        parts.push(location.country);
      }
      
      return parts.length > 0 ? parts.join(', ') : 'Unknown Location';
    } catch (error) {
      return 'Unknown Location';
    }
  }

  isLocationWithinIndia(latitude, longitude) {
    try {
      if (!this.validateCoordinates(latitude, longitude)) {
        return false;
      }
      
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      
      return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
    } catch (error) {
      return false;
    }
  }

  getLocationPrivacyInfo() {
    return {
      purpose: 'Location data is collected to provide localized news content and verify news submission authenticity.',
      dataCollected: [
        'IP address',
        'Approximate geographic location (country, region, city)',
        'Timezone information'
      ],
      retention: 'Location data is retained for analytics and content delivery purposes.',
      privacy: 'We do not collect or store exact GPS coordinates or personally identifiable location data.',
      control: 'Users can request removal of their location data by contacting support.'
    };
  }
}

module.exports = new LocationService();