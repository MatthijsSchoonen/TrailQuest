<template>
  <ion-content>
    <div v-if="!mapReady" class="spinner">
      <ion-spinner name="circular"></ion-spinner>
    </div>

    <div id="map" style="width: 100%; height: 100%;"></div>

    <div v-if="mapLoadTimeout" class="map-timeout-message">
      ⏱️ Map timed out loading. Please refresh.
    </div>
  </ion-content>
</template>

<script setup lang="ts">
import { IonContent, IonSpinner } from '@ionic/vue';
import { onMounted, onUnmounted, ref, watch, nextTick, onActivated } from 'vue';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Geolocation } from '@capacitor/geolocation';
import { routingService } from '@/services/routingService';

interface Props {
  startCoords?: [number, number];
  endCoords?: [number, number];
  routePoints?: Array<{ latitude: number; longitude: number; location: string }>;
  onLocationUpdate?: (coords: [number, number]) => void;
  navigationMode?: string;
}

const props = withDefaults(defineProps<Props>(), {
  navigationMode: 'foot-walking'
});

/* ---------------- STATE ---------------- */

let map: maplibregl.Map | null = null;
let userMarker: maplibregl.Marker | null = null;
let locationWatchId: string | null = null;
let endMarker: maplibregl.Marker | null = null;

let fullRouteCoords: number[][] = [];

const mapReady = ref(false);
const mapLoaded = ref(false);
const mapLoadTimeout = ref(false);

/* ---------------- HELPERS ---------------- */

const haversine = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getClosestRouteIndex = (coords: [number, number]) => {
  let minDist = Infinity;
  let closestIndex = 0;

  fullRouteCoords.forEach((c, i) => {
    const d = haversine(coords[1], coords[0], c[1], c[0]);
    if (d < minDist) {
      minDist = d;
      closestIndex = i;
    }
  });

  return closestIndex;
};

/* ---------------- ROUTE DRAWING ---------------- */

const drawFullRoute = async (start: [number, number]) => {
  if (!map || !mapLoaded.value || !props.endCoords) return;

  const routeData = await routingService.getRoute(
    start,
    props.endCoords,
    props.navigationMode as any
  );

  if (!routeData?.features?.length) return;

  fullRouteCoords = routeData.features[0].geometry.coordinates;

  if (map.getSource('route')) {
    (map.getSource('route') as any).setData(routeData);
  } else {
    map.addSource('route', {
      type: 'geojson',
      data: routeData
    });

    map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: {
        'line-join': 'round',
        'line-cap': 'round'
      },
      paint: {
        'line-width': 4,
        'line-color': '#007bff'
      }
    });
  }
};

const sliceRouteFromProgress = (coords: [number, number]) => {
  if (!map || !mapLoaded.value || !fullRouteCoords.length) return;

  const index = getClosestRouteIndex(coords);
  const slicedCoords = fullRouteCoords.slice(index);

  const slicedGeoJSON = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: slicedCoords
        },
        properties: {}
      }
    ]
  };

  (map.getSource('route') as any)?.setData(slicedGeoJSON);
};

/* ---------------- LOCATION ---------------- */

const updateUserLocation = (coords: [number, number]) => {
  if (!map || !mapLoaded.value) return;

  const feature = {
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: coords
    },
    properties: {}
  };

  if (map.getSource('user-circle')) {
    (map.getSource('user-circle') as any).setData(feature);
  } else {
    map.addSource('user-circle', {
      type: 'geojson',
      data: feature
    });

    map.addLayer({
      id: 'user-circle-layer',
      type: 'circle',
      source: 'user-circle',
      paint: {
        'circle-radius': 10,
        'circle-color': '#00FFFF',
        'circle-opacity': 0.9
      }
    });
  }

  sliceRouteFromProgress(coords);

  map.easeTo({ center: coords, duration: 300 });

  props.onLocationUpdate?.(coords);
};

const addEndMarker = (coords: [number, number]) => {
  if (!map || !mapLoaded.value) return;

  if (endMarker) {
    endMarker.setLngLat(coords);
  } else {
    endMarker = new maplibregl.Marker({ color: '#ff0000' })
      .setLngLat(coords)
      .addTo(map);
  }
};

const startLocationTracking = () => {
  Geolocation.watchPosition(
    { enableHighAccuracy: true, maximumAge: 0 },
    pos => {
      if (pos) {
        updateUserLocation([pos.coords.longitude, pos.coords.latitude]);
      }
    }
  ).then(id => (locationWatchId = id));
};

/* ---------------- WATCHERS ---------------- */

watch(
  () => props.endCoords,
  async end => {
    if (!end || !mapLoaded.value) return;

    const pos = await Geolocation.getCurrentPosition();
    await drawFullRoute([pos.coords.longitude, pos.coords.latitude]);
    addEndMarker(end);
  }
);

/* ---------------- LIFECYCLE ---------------- */

onMounted(async () => {
  await nextTick();

  const pos = await Geolocation.getCurrentPosition();

  map = new maplibregl.Map({
    container: 'map',
    style:
      'https://api.maptiler.com/maps/openstreetmap/style.json?key=400RmIRcSubHlf1OjEor',
    center: [pos.coords.longitude, pos.coords.latitude],
    zoom: 14
  });

  map.addControl(new maplibregl.NavigationControl());

  map.on('load', async () => {
    mapLoaded.value = true;
    mapReady.value = true;

    await drawFullRoute([
      pos.coords.longitude,
      pos.coords.latitude
    ]);

    startLocationTracking();
  });
});

onUnmounted(() => {
  if (locationWatchId) {
    Geolocation.clearWatch({ id: locationWatchId });
  }
  map?.remove();
});

onActivated(() => {
  if (map) map.resize();
});
</script>

<style scoped>
#map {
  width: 100%;
  height: 100%;
  position: absolute;
}

.map-timeout-message {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  z-index: 1000;
  font-size: 18px;
}

.spinner {
  height: 100%;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
