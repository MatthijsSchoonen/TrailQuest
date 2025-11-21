<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button></ion-menu-button>
        </ion-buttons>
        <ion-title>Map</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div id="map" style="width: 100%; height: 100%;"></div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonMenuButton } from '@ionic/vue';
import { onMounted, onUnmounted } from 'vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { routingService } from '@/services/routingService';

let map: maplibregl.Map | null = null;

onMounted(async () => {
  // Initialize the map after the component is mounted
  map = new maplibregl.Map({
    container: 'map',
    style: 'https://api.maptiler.com/maps/openstreetmap/style.json?key=400RmIRcSubHlf1OjEor',
    center: [-122.4194, 37.7749], 
    zoom: 2
  });

  let startLng = -122.4194;
  let startLat = 37.7749;
  let endLng = -73.935242;
  let endLat = 40.73061;

  map.on('load', async () => {
    try {
      const routeData = await routingService.getRoute([startLng, startLat], [endLng, endLat]);
      
      map!.addSource('route', {
        type: 'geojson',
        data: routeData,
      });
      map!.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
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
  // Clean up map instance when component is destroyed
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
