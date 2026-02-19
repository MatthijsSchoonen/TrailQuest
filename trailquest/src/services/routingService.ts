import axios from 'axios';
import { Geolocation } from '@capacitor/geolocation';

const API_KEY =
  'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjNlOTM2OTY3MzZlNTQ1NWRiMjliMmJmODRiZDQ1NTMwIiwiaCI6Im11cm11cjY0In0=';

/**
 * Get a route between two coordinates using OpenRouteService
 * Coordinates MUST be [longitude, latitude]
 */
async function getRoute(
  startCoords: [number, number],
  endCoords: [number, number],
  profile = 'driving-car'
) {
  try {
    if (
      !startCoords ||
      !endCoords ||
      startCoords.length !== 2 ||
      endCoords.length !== 2
    ) {
      const coordinates = await Geolocation.getCurrentPosition();
      const { latitude, longitude } = coordinates.coords;
      startCoords = [longitude, latitude]
    }

    const start: [number, number] = [
        Number(startCoords[0]),
        Number(startCoords[1])
      ];

      const end: [number, number] = [
        Number(endCoords[0]),
        Number(endCoords[1])
      ];

    const coordinates = [start, end];
    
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
  } catch (err: any) {
    console.error(
      'ORS error:',
      err.response?.status,
      err.response?.data || err.message
    );
    return null;
  }
}

/**
 * Search address using OpenStreetMap Nominatim
 */
async function searchAddress(query: string) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query
    )}&format=json`
  );
  return await response.json();
}

/**
 * Convert address string to [lon, lat]
 */
async function getCoordinatesFromAddress(
  address: string
): Promise<[number, number] | null> {
  try {
    const results = await searchAddress(address);
    if (results && results.length > 0) {
      return [parseFloat(results[0].lon), parseFloat(results[0].lat)];
    }
    return null;
  } catch (error) {
    console.error('Error getting coordinates from address:', error);
    return null;
  }
}

/**
 * Sample N points from a route geometry
 */
async function getRoutePoints(
  startCoords: [number, number],
  endCoords: [number, number],
  numPoints = 5
): Promise<
  { longitude: number; latitude: number; index: number }[]
> {
  const routeData = await getRoute(startCoords, endCoords);

  if (
    !routeData ||
    !routeData.features ||
    routeData.features.length === 0
  ) {
    return [];
  }

  const coordinates = routeData.features[0].geometry.coordinates;
  const step = Math.max(1, Math.floor(coordinates.length / numPoints));

  return coordinates
    .filter((_: any, i: number) => i % step === 0)
    .slice(0, numPoints)
    .map((coord: number[], index: number) => ({
      longitude: coord[0],
      latitude: coord[1],
      index
    }));
}

/**
 * Get remaining route (used during navigation)
 */
async function getRemainingRoute(
  currentCoords: [number, number],
  destCoords: [number, number],
  profile: 'driving-car' | 'cycling-regular' | 'foot-walking' = 'driving-car'
) {
  return await getRoute(currentCoords, destCoords, profile);
}

const getUserLocation = async (): Promise<[number, number]> => {
  try {
    const coordinates = await Geolocation.getCurrentPosition();
    const { latitude, longitude } = coordinates.coords;
    return [longitude, latitude]; 
  } catch (error) {
    console.error('Failed to get user location:', error);
    return [-122.4194, 37.7749];
  }
};

export const routingService = {
  getRoute,
  searchAddress,
  getCoordinatesFromAddress,
  getRoutePoints,
  getRemainingRoute,
  getUserLocation
};
