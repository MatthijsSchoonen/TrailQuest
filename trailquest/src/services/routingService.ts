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

export let routingService = {
  getRoute
};