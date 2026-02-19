<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/routes"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ route?.name }}</ion-title>
         <ion-buttons slot="end">
          <ion-button color="primary" id="open-action-sheet-detail">
            <ion-icon slot="icon-only" :icon="settingsSharp"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" v-if="route">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Route Information</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p v-if="route.description">{{ route.description }}</p>
          <p><strong>Points:</strong> {{ route.points.length }}</p>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Points</ion-card-title>
        </ion-card-header>
        <ion-card-content class="points-card-content">
          <ion-list class="scrollable-list">
            <ion-item v-for="(point, index) in route.points" :key="point.id">
              <ion-label>
                <h2>{{ index + 1 }}. {{ point.location }}</h2>
                <p>{{ point.latitude.toFixed(4) }}, {{ point.longitude.toFixed(4) }}</p>
                <p v-if="point.question">❓ Question attached</p>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <ion-card class="action-card">
        <ion-card-header>
          <ion-card-title>Start Route</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-item>
            <ion-label>Navigation Mode</ion-label>
            <ion-select 
              v-model="selectedNavigationMode"
              placeholder="Select mode"
            >
              <ion-select-option v-for="mode in navigationModes" :key="mode.value" :value="mode.value">
                {{ mode.label }}
              </ion-select-option>
            </ion-select>
          </ion-item>

          <ion-button 
            expand="block" 
            color="success"
            @click="startRoute"
            class="ion-margin-top"
          >
            <ion-icon slot="start" :icon="play"></ion-icon>
            Start Route
          </ion-button>
        </ion-card-content>
      </ion-card>

      <ion-action-sheet trigger="open-action-sheet-detail" header="Actions" :buttons="actionSheetButtons"></ion-action-sheet>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { 
  IonPage, 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonButtons,
  IonBackButton,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel,
  IonButton,
  IonIcon,
  IonSelect,
  IonSelectOption,
  toastController,
  alertController,
  IonActionSheet,
} from '@ionic/vue';
import { play, pencil, trash, settingsSharp, shareSocial } from 'ionicons/icons';
import { useRoute, useRouter } from 'vue-router';
import { RouteStore } from '@/stores/RouteStore';
import { computed, onMounted, ref } from 'vue';

const route_param = useRoute();
const router = useRouter();
const routeStore = RouteStore();

const routeId = computed(() => Number(route_param.params.id));
const route = computed(() => routeStore.getRouteById(routeId.value));

const navigationModes = [
  { label: '🚗 Driving', value: 'driving-car' },
  { label: '🚴 Cycling', value: 'cycling-regular' },
  { label: '🚶 Walking', value: 'foot-walking' },
  { label: '🥾 Hiking', value: 'foot-hiking' }
];

const selectedNavigationMode = ref('foot-walking');

onMounted(async () => {
  await routeStore.initStorage();
});

const startRoute = async () => {
  if (!route.value) {
    const toast = await toastController.create({
      message: 'Route not found',
      duration: 2000,
      position: 'bottom',
      color: 'danger'
    });
    await toast.present();
    return;
  }

  // Quit any existing active route to clear old progress
  if (routeStore.routeProgress.activeRouteId !== null) {
    await routeStore.quitActiveRoute();
  }

  // Set active route in store with navigation mode (this resets all progress)
  await routeStore.setActiveRoute(route.value.id, selectedNavigationMode.value);

  const toast = await toastController.create({
    message: `Starting route with ${navigationModes.find(m => m.value === selectedNavigationMode.value)?.label}`,
    duration: 2000,
    position: 'bottom'
  });
  await toast.present();

  // Navigate to active route page
  router.push({ name: 'ActiveRoute' });
};
const editRoute = () => {
  if (route.value) {
    router.push({ name: 'CreateRoute', params: { id: String(route.value.id) } });
  }
};

const deleteRouteConfirm = async () => {
  const alert = await alertController.create({
    header: 'Delete Route',
    message: `Are you sure you want to delete "${route.value?.name}"? This action cannot be undone.`,
    buttons: [
      {
        text: 'Cancel',
        role: 'cancel'
      },
      {
        text: 'Delete',
        role: 'destructive',
        handler: async () => {
          await deleteRoute();
        }
      }
    ]
  });
  await alert.present();
};

const deleteRoute = async () => {
  try {
    if (route.value) {
      await routeStore.deleteRoute(route.value.id);
      
      const toast = await toastController.create({
        message: 'Route deleted successfully',
        duration: 2000,
        position: 'bottom'
      });
      await toast.present();

      router.push({ name: 'routes' });
    }
  } catch (error) {
    console.error('Error deleting route:', error);
    const toast = await toastController.create({
      message: 'Error deleting route',
      duration: 2000,
      position: 'bottom',
      color: 'danger'
    });
    await toast.present();
  }
};

const actionSheetButtons = [
  {
    text: 'Add Route',
    icon: pencil,
    handler: editRoute
  },
  {
    text: 'Delete',
    icon: trash,
    handler: deleteRoute
  },
  {
    text: "Export",
    icon: shareSocial,
  }
];
</script>

<style scoped>
.action-card {
  margin-bottom: 20px;
}

ion-select {
  cursor: pointer;
}

.button-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 16px 20px 16px;
}

.points-card-content {
  padding: 0;
}

.scrollable-list {
  max-height: 350px;
  overflow-y: auto;
  padding: 16px;
}
</style>