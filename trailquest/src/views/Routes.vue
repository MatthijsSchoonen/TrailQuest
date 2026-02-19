<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button color="primary"></ion-menu-button>
        </ion-buttons>
        <ion-title>Routes</ion-title>
        <ion-buttons slot="end">
          <ion-button color="primary" id="open-action-sheet">
            <ion-icon slot="icon-only" :icon="add"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <ion-list v-if="routes.length > 0">
        <ion-item-sliding v-for="route in routes" :key="route.id">
          <ion-item @click="viewRoute(route.id)">
            <ion-label>
              <h2>{{ route.name }}</h2>
              <p>{{ route.points.length }} points</p>
              <p v-if="route.description" class="description">{{ route.description }}</p>
            </ion-label>
            <ion-icon slot="end" :icon="chevronForward"></ion-icon>
          </ion-item>
          
          <ion-item-options side="end">
            <ion-item-option color="primary" @click="editRoute(route.id)">
              <ion-icon slot="start" :icon="pencil"></ion-icon>
              Edit
            </ion-item-option>
            <ion-item-option color="danger" @click="deleteRouteConfirm(route.id)">
              <ion-icon slot="start" :icon="trash"></ion-icon>
              Delete
            </ion-item-option>
          </ion-item-options>
        </ion-item-sliding>
      </ion-list>

      <div v-else class="empty-state">
        <ion-icon :icon="mapOutline"></ion-icon>
        <p>No routes yet. Create one to get started!</p>
        <ion-button @click="createNewRoute" expand="block">
          Create Route
        </ion-button>
      </div>

      <ion-action-sheet trigger="open-action-sheet" header="Actions" :buttons="actionSheetButtons"></ion-action-sheet>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { 
  IonButtons, 
  IonContent, 
  IonHeader, 
  IonMenuButton, 
  IonPage, 
  IonTitle, 
  IonToolbar, 
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonButton,
  IonItemSliding,
  IonItemOptions,
  IonItemOption,
  alertController,
  IonActionSheet,
} from '@ionic/vue';
import { add, chevronForward, pencil, trash, mapOutline, enter } from 'ionicons/icons';
import { RouteStore } from '@/stores/RouteStore';
import { useRouter } from 'vue-router';
import { computed, onMounted } from 'vue';
import RouteDetail from './RouteDetail.vue';

const router = useRouter();
const routeStore = RouteStore();

const routes = computed(() => routeStore.getAllRoutes());

onMounted(async () => {
  await routeStore.initStorage();
});

const createNewRoute = async () => {
  router.push({ name: 'CreateRoute', params: { id: 'new' } });
};

const actionSheetButtons = [
  {
    text: 'Add Route',
    icon: add,
    handler: createNewRoute
  },
  {
    text: 'Import Route',
    icon: enter,

  },
];

const editRoute = (id: number) => {
  router.push({ name: 'CreateRoute', params: { id: String(id) } });
};

const viewRoute = (id: number) => {
  // Navigate to route detail/play page (to be created)
  console.log('View route:', id);
    router.push("/RouteDetails/" + id);
};

const deleteRouteConfirm = async (id: number) => {
  const alert = await alertController.create({
    header: 'Delete Route',
    message: 'Are you sure you want to delete this route?',
    buttons: [
      {
        text: 'Cancel',
        role: 'cancel'
      },
      {
        text: 'Delete',
        role: 'destructive',
        handler: () => {
          routeStore.deleteRoute(id);
        }
      }
    ]
  });
  await alert.present();
};
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 20px;
  padding: 20px;
}

.empty-state ion-icon {
  font-size: 80px;
  color: var(--ion-color-medium);
}

.empty-state p {
  color: var(--ion-color-medium);
  text-align: center;
}

.description {
  font-size: 0.9em;
  color: var(--ion-color-medium);
  margin-top: 5px;
}
</style>