<template>
  <ion-content>
    <div id="map" style="width: 100%; height: 100%;"></div>
  </ion-content>
</template>

<script setup lang="ts">
import { IonContent } from '@ionic/vue';
import { onMounted, onUnmounted } from 'vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Geolocation } from '@capacitor/geolocation';
import { routingService } from '@/services/routingService';

let map: maplibregl.Map | null = null;
let userLocation: [number, number];


let startCoords: [number, number] = [-122.4194, 37.7749]; // Fallback: San Francisco
const endCoords: [number, number] = [-73.935242, 40.73061]; // New York

const getUserLocation = async (): Promise<[number, number]> => {
  try {
    const coordinates = await Geolocation.getCurrentPosition();
    const { latitude, longitude } = coordinates.coords;
    return [longitude, latitude]; 
  } catch (error) {
    console.error('Failed to get user location:', error);
    return startCoords; 
  }
};

onMounted(async () => {
  // Get user's current location
  userLocation = await getUserLocation();

  map = new maplibregl.Map({
    container: 'map',
    style: 'https://api.maptiler.com/maps/openstreetmap/style.json?key=400RmIRcSubHlf1OjEor',
    center: userLocation,
    zoom: 12,
  });

  map.addControl(new maplibregl.NavigationControl());

  map.on('load', async () => {
    try {
      const routeData = await routingService.getRoute(startCoords, endCoords);

      map!.addSource('route', {
        type: 'geojson',
        data: routeData,
      });

      map!.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-width': 4,
          'line-color': '#007bff',
        },
      });
    } catch (error) {
      console.error('Failed to load route:', error);
    }
  });
});

onUnmounted(() => {
  if (map) {
    map.remove();
    map = null;
  }
});
</script>

<style scoped>
#map {
  width: 100%;
  height: 100%;
  position: absolute;
}
</style>