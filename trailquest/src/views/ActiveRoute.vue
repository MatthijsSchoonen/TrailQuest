<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/routes" @click="quitRoute"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ activeRoute?.name }}</ion-title>
        <ion-buttons slot="end">
          <ion-chip v-if="routeProgress">
            <ion-label>Score: {{ routeProgress.score }}</ion-label>
          </ion-chip>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <!-- No Active Route State -->
      <div v-if="!activeRoute" class="empty-state">
        <ion-icon :icon="mapOutline"></ion-icon>
        <p>No active route</p>
        <p class="subtitle">Start a route from the Routes page to begin</p>
      </div>

      <!-- Active Route Content -->
      <template v-else>
        <!-- Map Component -->
        <Map 
          v-if="currentPoint"
          :startCoords="userLocation"
          :endCoords="getMapEndCoords"
          :routePoints="activeRoute.points"
          :navigationMode="routeProgress.navigationMode"
          @onLocationUpdate="checkProximity"
        />

        <!-- Current Point Card -->
        <div v-if="currentPoint" class="current-point-card">
          <ion-card>
            <ion-card-header>
              <ion-card-title>
                Point {{ routeProgress.currentPointIndex + 1 }} of {{ activeRoute.points.length }}
              </ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <p><strong>{{ currentPoint.location }}</strong></p>
              <p class="coordinates">
                {{ currentPoint.latitude.toFixed(4) }}, {{ currentPoint.longitude.toFixed(4) }}
              </p>
              <p v-if="distance !== null">📍 Distance: {{ distance.toFixed(0) }}m</p>
            </ion-card-content>
          </ion-card>
        </div>

        <!-- Question Modal -->
        <ion-modal 
          :is-open="showQuestionModal"
          @did-dismiss="closeQuestionModal"
          :backdrop-dismiss="false"
        >
          <ion-header>
            <ion-toolbar>
              <ion-title>Question</ion-title>
            </ion-toolbar>
          </ion-header>
          <ion-content>
            <ion-card v-if="currentPoint?.question">
              <ion-card-content>
                <h2>{{ currentPoint.question.text }}</h2>
                <div class="question-options">
                  <ion-button
                    v-for="option in questionOptions"
                    :key="option"
                    expand="block"
                    @click="answerQuestion(option)"
                    class="question-option"
                  >
                    {{ option }}
                  </ion-button>
                </div>
              </ion-card-content>
            </ion-card>
          </ion-content>
        </ion-modal>

        <!-- Answer Feedback Modal -->
        <ion-modal 
          :is-open="showFeedbackModal"
          @did-dismiss="closeFeedbackModal"
          :backdrop-dismiss="false"
        >
          <ion-header>
            <ion-toolbar>
              <ion-title>{{ answerFeedback.isCorrect ? '✅ Correct!' : '❌ Incorrect' }}</ion-title>
            </ion-toolbar>
          </ion-header>
          <ion-content class="feedback-content">
            <ion-card>
              <ion-card-content>
                <p v-if="answerFeedback.isCorrect" class="feedback-correct">
                  🎉 Great job! You earned 10 points!
                </p>
                <p v-else class="feedback-incorrect">
                  Sorry, that's not correct. The correct answer is: <strong>{{ currentPoint?.question?.correctAnswer }}</strong>
                </p>
              </ion-card-content>
            </ion-card>
            <ion-button
              expand="block"
              @click="handleAnswerFeedback"
              class="ion-margin"
            >
              {{ isLastPoint ? 'Finish Route' : 'Next Point' }}
            </ion-button>
          </ion-content>
        </ion-modal>

        <!-- Quit Route Confirmation -->
        <ion-fab vertical="bottom" horizontal="end" slot="fixed">
          <ion-fab-button id="open-quit-menu">
            <ion-icon :icon="ellipsisVertical"></ion-icon>
          </ion-fab-button>
        </ion-fab>

        <ion-action-sheet
          trigger="open-quit-menu"
          header="Route Options"
          :buttons="routeActionButtons"
        ></ion-action-sheet>
      </template>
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
  IonButton,
  IonIcon,
  IonModal,
  IonChip,
  IonLabel,
  IonFab,
  IonFabButton,
  IonActionSheet,
  alertController,
  toastController,
} from '@ionic/vue';
import { mapOutline, ellipsisVertical } from 'ionicons/icons';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { RouteStore } from '@/stores/RouteStore';
import Map from '@/Components/Map.vue';
import { routingService } from '@/services/routingService';
import { Geolocation } from '@capacitor/geolocation';


const router = useRouter();
const routeStore = RouteStore();

const userLocation = ref<[number, number] | undefined>(undefined);


const distance = ref<number | null>(null);
const showQuestionModal = ref(false);
const showFeedbackModal = ref(false);
const hasShownQuestion = ref(false);
const PROXIMITY_THRESHOLD = 50; // 50 meters

const answerFeedback = ref({
  isCorrect: false,
  selectedAnswer: ''
});

const activeRoute = computed(() => {
  if (routeStore.routeProgress.activeRouteId) {
    return routeStore.getRouteById(routeStore.routeProgress.activeRouteId);
  }
  return null;
});

const routeProgress = computed(() => routeStore.getRouteProgress());

const currentPoint = computed(() => {
  if (activeRoute.value) {
    return activeRoute.value.points[routeProgress.value.currentPointIndex];
  }
  return null;
});

const nextPoint = computed(() => {
  if (activeRoute.value && routeProgress.value.currentPointIndex < activeRoute.value.points.length - 1) {
    return activeRoute.value.points[routeProgress.value.currentPointIndex + 1];
  }
  return null;
});

const questionOptions = computed(() => {
  if (currentPoint.value?.question) {
    const options = [
      currentPoint.value.question.correctAnswer,
      ...currentPoint.value.question.wrongAnswers
    ];
    return options.sort(() => Math.random() - 0.5);
  }
  return [];
});

const isLastPoint = computed(() => {
  return activeRoute.value && routeProgress.value.currentPointIndex === activeRoute.value.points.length - 1;
});

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

const checkProximity = async (coords: [number, number]) => {
   const coordinates = await Geolocation.getCurrentPosition();
    const { latitude, longitude } = coordinates.coords;

  if (!currentPoint.value) return;

  const dist = calculateDistance(
    coords[1],
    coords[0],
    currentPoint.value.latitude,
    currentPoint.value.longitude
  );

  distance.value = dist;

  // Check if we're within proximity threshold and haven't already shown the question for this point
  console.log(dist <= PROXIMITY_THRESHOLD && !routeProgress.value.completedPoints.includes(currentPoint.value.id) && !hasShownQuestion.value)
  if (dist <= PROXIMITY_THRESHOLD && !routeProgress.value.completedPoints.includes(currentPoint.value.id) && !hasShownQuestion.value) {
    hasShownQuestion.value = true;

    if (currentPoint.value.question) {
      showQuestionModal.value = true;
    } else {
      // No question, auto-advance
      await routeStore.markPointCompleted(currentPoint.value.id);
      if (!isLastPoint.value) {
        await routeStore.moveToNextPoint();
        hasShownQuestion.value = false;
      } else {
        finishRoute();
      }
    }
  }

  // Reset hasShownQuestion when moving away from the point
  if (dist > PROXIMITY_THRESHOLD * 2) {
    hasShownQuestion.value = false;
  }
};

const answerQuestion = async (selectedOption: string) => {
  if (!currentPoint.value?.question) return;

  answerFeedback.value.selectedAnswer = selectedOption;
  answerFeedback.value.isCorrect = selectedOption === currentPoint.value.question.correctAnswer;

  showQuestionModal.value = false;

  if (answerFeedback.value.isCorrect) {
    await routeStore.addScore(10);
  }

  showFeedbackModal.value = true;
};

const closeFeedbackModal = () => {
  showFeedbackModal.value = false;
};

const handleAnswerFeedback = async () => {
  closeFeedbackModal();

  if (currentPoint.value) {
    await routeStore.markPointCompleted(currentPoint.value.id);
  }

  if (isLastPoint.value) {
    finishRoute();
  } else {
    await routeStore.moveToNextPoint();
    hasShownQuestion.value = false;
  }
};

const closeQuestionModal = () => {
  showQuestionModal.value = false;
};

const finishRoute = async () => {
  const finalScore = routeProgress.value.score;

  const alert = await alertController.create({
    header: 'Route Complete! 🎉',
    message: `Congratulations! You finished the route with a score of ${finalScore} points!`,
    buttons: [
      {
        text: 'OK',
        handler: async () => {
          await routeStore.quitActiveRoute();
          router.push('/routes');
        }
      }
    ]
  });
  await alert.present();
};

const quitRoute = async () => {
  if (activeRoute.value) {
    const alert = await alertController.create({
      header: 'Quit Route',
      message: `Are you sure you want to quit "${activeRoute.value.name}"? Your progress will be saved.`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Quit',
          role: 'destructive',
          handler: async () => {
            await routeStore.saveProgress();
            router.push('/routes');
          }
        }
      ]
    });
    await alert.present();
  } else {
    router.push('/routes');
  }
};

const routeActionButtons = [
  {
    text: 'Quit Route',
    role: 'destructive',
    handler: quitRoute
  },
  {
    text: 'Cancel',
    role: 'cancel'
  }
];

const getMapEndCoords = computed(() => {
  // If we're at the first location, draw to next location (or stay at current if it's the last)
  if (routeProgress.value.currentPointIndex === 0) {
    if (nextPoint.value) {
      return [nextPoint.value.longitude, nextPoint.value.latitude] as [number, number];
    } else {
      // Only one point in route, draw to current
      return [currentPoint.value!.longitude, currentPoint.value!.latitude] as [number, number];
    }
  } else {
    // Not at first location, draw to current location
    return [currentPoint.value!.longitude, currentPoint.value!.latitude] as [number, number];
  }
});

onMounted(async () => {
  await routeStore.initStorage();

  try {
    const coordinates = await Geolocation.getCurrentPosition();
    const { latitude, longitude } = coordinates.coords;
    userLocation.value = [longitude, latitude];
  } catch (err) {
    console.error('Failed to get location', err);
  }

  hasShownQuestion.value = false;
  distance.value = null;
});
// Watch for when the active route ID changes to reset UI states
watch(() => routeStore.routeProgress.activeRouteId, () => {
  hasShownQuestion.value = false;
  distance.value = null;
  showQuestionModal.value = false;
  showFeedbackModal.value = false;
});

onUnmounted(() => {
  // Progress is already saved in store actions
});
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
  margin: 0;
}

.subtitle {
  font-size: 14px;
}

.current-point-card {
  position: absolute;
  bottom: 80px;
  left: 10px;
  right: 10px;
  z-index: 100;
  max-width: 100%;
}

.current-point-card ion-card {
  margin: 0;
}

.coordinates {
  font-family: monospace;
  font-size: 0.9em;
  color: var(--ion-color-medium);
  margin: 5px 0;
}

.question-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 20px;
}

.question-option {
  text-transform: none;
  height: auto;
  white-space: normal;
}

.feedback-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}

.feedback-correct {
  color: #10b981;
  font-size: 18px;
  font-weight: bold;
  text-align: center;
}

.feedback-incorrect {
  color: #ef4444;
  font-size: 16px;
  text-align: center;
}
</style>