import axios from 'axios';

async function getRoute(startCoords : [number, number], endCoords: [number, number], profile = 'cycling-regular') {
  try {
    // startCoords and endCoords should be [longitude, latitude] format
    const coordinates = [startCoords, endCoords];
    
    const data = {
      coordinates: coordinates
    };

    const config = {
      method: 'post',
      maxBodyLength: Infinity,
      url: `https://api.openrouteservice.org/v2/directions/${profile}/geojson`,
      headers: { 
        'Content-Type': 'application/json; charset=utf-8', 
        'Accept': 'application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8', 
        'Authorization': 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjNlOTM2OTY3MzZlNTQ1NWRiMjliMmJmODRiZDQ1NTMwIiwiaCI6Im11cm11cjY0In0='
      },
      data: data
    };

    const response = await axios.request(config);
    return response.data;
  } catch (error) {
    console.error('Error fetching route:', error);
    throw error;
  }
}

async function searchAddress(query: string) {
  const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json`);
  return await response.json(); 
}

// NEW: Get coordinates from an address
async function getCoordinatesFromAddress(address: string): Promise<[number, number] | null> {
  try {
    const results = await searchAddress(address);
    if (results && results.length > 0) {
      const { lon, lat } = results[0];
      return [parseFloat(lon), parseFloat(lat)];
    }
    return null;
  } catch (error) {
    console.error('Error getting coordinates from address:', error);
    throw error;
  }
}

// NEW: Get intermediate points along a route
async function getRoutePoints(startCoords: [number, number], endCoords: [number, number], numPoints: number = 5): Promise<any[]> {
  try {
    const routeData = await getRoute(startCoords, endCoords);
    const coordinates = routeData.features[0].geometry.coordinates;
    
    // Sample points evenly along the route
    const step = Math.floor(coordinates.length / numPoints);
    const sampledPoints = [];
    
    for (let i = 0; i < numPoints && i * step < coordinates.length; i++) {
      const coord = coordinates[i * step];
      sampledPoints.push({
        longitude: coord[0],
        latitude: coord[1],
        index: i
      });
    }
    
    return sampledPoints;
  } catch (error) {
    console.error('Error getting route points:', error);
    throw error;
  }
}

export let routingService = {
  getRoute,
  searchAddress,
  getCoordinatesFromAddress,
  getRoutePoints
};