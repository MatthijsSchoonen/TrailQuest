<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/routes"></ion-back-button>
        </ion-buttons>
        <ion-title>{{ isNewRoute ? 'Create' : 'Edit' }} Route</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <!-- Route Details Section -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>Route Details</ion-card-title>
        </ion-card-header>
        <ion-card-content>

            <ion-input label="Route Name*" label-placement="floating" fill="outline" class="ion-margin-top"
                v-model="formData.name" 
            ></ion-input>

            <ion-textarea 
                label="Description" label-placement="floating" class="ion-margin-top"
                fill="outline"
                v-model="formData.description"
                placeholder="Enter route description"
                :rows="4"
            ></ion-textarea>

        </ion-card-content>
      </ion-card>

      <!-- Add Points Section -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>Route Points</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div class="add-point-section">
            <div class="search-bar">

                <ion-input  label="Search Address" label-placement="floating" class="ion-margin-top"
                    fill="outline"
                    v-model="newPointAddress"
                    placeholder="Enter address (e.g., Times Square, New York)"
                    @keyup.enter="searchAddresses"
                ></ion-input>

              <ion-button 
                fill="clear" 
                color="primary"
                @click="searchAddresses"
                :disabled="!newPointAddress || isSearching"
              >
                <ion-icon slot="icon-only" :icon="search"></ion-icon>
              </ion-button>
            </div>

            <ion-list v-if="addressSuggestions.length > 0">
              <ion-item 
                v-for="suggestion in addressSuggestions" 
                :key="suggestion.osm_id"
                @click="selectAddress(suggestion)"
                button
                detail
              >
                <ion-label>
                  <p>{{ suggestion.display_name }}</p>
                </ion-label>
              </ion-item>
            </ion-list>

            <div v-if="isSearching" class="ion-text-center ion-margin">
              <ion-spinner></ion-spinner>
            </div>

            <ion-button 
              expand="block" 
              @click="addPoint"
              :disabled="!selectedAddressCoords"
              class="ion-margin-top"
            >
              <ion-icon slot="start" :icon="add"></ion-icon>
              Add Point
            </ion-button>
          </div>

          <!-- List of Points -->
          <div v-if="formData.points.length > 0" class="points-list">
            <ion-list-header>
              <ion-label>Points ({{ formData.points.length }})</ion-label>
            </ion-list-header>

            <ion-card 
              v-for="(point, index) in formData.points" 
              :key="point.id"
              class="point-card"
            >
              <ion-card-header>
                <div class="point-header">
                  <p>Point {{ index + 1 }}: {{ point.location }}</p>
                  <ion-button 
                    fill="clear" 
                    color="danger"
                    @click="removePoint(point.id)"
                  >
                    <ion-icon slot="icon-only" :icon="closeIcon"></ion-icon>
                  </ion-button>
                </div>
              </ion-card-header>
              <ion-card-content>
                <p class="coordinates">
                  {{ point.latitude.toFixed(4) }}, {{ point.longitude.toFixed(4) }}
                </p>

                <!-- Question Section -->
                <div v-if="!point.question" class="no-question">
                  <p>No question attached</p>
                  <ion-button 
                    size="small" 
                    @click="openQuestionForm(point.id)"
                    expand="block"
                  >
                    <ion-icon slot="start" :icon="add"></ion-icon>
                    Add Question
                  </ion-button>
                </div>

                <div v-else class="question-display">
                  <h4>Question:</h4>
                  <p>{{ point.question.text }}</p>
                  <p><strong>Correct Answer:</strong> {{ point.question.correctAnswer }}</p>
                  <p><strong>Wrong Answers:</strong> {{ point.question.wrongAnswers.join(', ') }}</p>
                  <ion-button 
                    size="small" 
                    @click="openQuestionForm(point.id)"
                    fill="outline"
                    expand="block"
                  >
                    <ion-icon slot="start" :icon="pencil"></ion-icon>
                    Edit Question
                  </ion-button>
                </div>
              </ion-card-content>
            </ion-card>
          </div>

          <div v-else class="no-points">
            <p>No points added yet. Search and add addresses to create your route!</p>
          </div>
        </ion-card-content>
      </ion-card>

      <!-- Action Buttons -->

        <ion-button 
          class="SaveButton"
          expand="block" 
          @click="saveRoute"
          
          :disabled="!formData.name || formData.points.length === 0 || isSaving"
        >
          <ion-icon slot="start" :icon="saveIcon"></ion-icon>
          {{ isSaving ? 'Saving...' : (isNewRoute ? 'Create' : 'Update') + ' Route' }}
        </ion-button>

    </ion-content>

    <!-- Question Modal -->
    <ion-modal 
      :is-open="showQuestionModal"
      @did-dismiss="closeQuestionForm"
    >
      <ion-header>
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-button @click="closeQuestionForm">Close</ion-button>
          </ion-buttons>
          <ion-title>Add Question</ion-title>
        </ion-toolbar>
      </ion-header>
      <ion-content>
         <ion-card>
          <ion-item lines="none" class="margin-left-2">
            <ion-label>Wrong Answers</ion-label>
          </ion-item>

          <ion-textarea 
            label="Question*" label-placement="floating" fill="outline" class="ion-margin-top question-input"
            v-model="questionForm.text"
            placeholder="Enter your question"
          ></ion-textarea>

          <ion-input label="Correct Answer*" label-placement="floating" fill="outline" class="ion-margin-top question-input"
            v-model="questionForm.correctAnswer"
            placeholder="Enter the correct answer"
          ></ion-input>


          <ion-item lines="none" class="margin-left-2">
            <ion-label>Wrong Answers</ion-label>
          </ion-item>

          <div v-for="(answer, index) in questionForm.wrongAnswers" :key="index" class="wrong-answer-item">

            <ion-input :label="`Wrong Answer ${index + 1}`" label-placement="floating" fill="outline" class="ion-margin-top wrong-input"
              v-model="questionForm.wrongAnswers[index]"
              placeholder="Enter wrong answer"
            ></ion-input>

            <ion-button 
              fill="clear" 
              color="danger"
              @click="removeWrongAnswer(index)"
               :disabled="questionForm.wrongAnswers.length <= 1"
            >
              <ion-icon slot="icon-only" :icon="closeIcon"></ion-icon>
            </ion-button>
          </div>

          <ion-button 
            expand="block" 
            fill="outline"
            @click="addWrongAnswer"
            class="ion-margin"
            :disabled="questionForm.wrongAnswers.length >= 3"
          >
            <ion-icon slot="start" :icon="add"></ion-icon>
            Add Wrong Answer
          </ion-button>

          <ion-button 
            expand="block" 
            @click="saveQuestion"
            class="ion-margin"
          >
            Save Question
          </ion-button>
        </ion-card>
      </ion-content>
    </ion-modal>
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
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonButton,
  IonIcon,
  IonList,
  IonListHeader,
  IonModal,
  IonSpinner,
  toastController
} from '@ionic/vue';
import { add, closeCircle as closeIcon, pencil, save as saveIcon, search } from 'ionicons/icons';
import { useRouter, useRoute } from 'vue-router';
import { RouteStore, type Route, type RoutePoint, type Question } from '@/stores/RouteStore';
import { routingService } from '@/services/routingService';
import { ref, computed, onMounted } from 'vue';

const router = useRouter();
const route = useRoute();
const routeStore = RouteStore();

const isNewRoute = computed(() => route.params.id === 'new');
const routeId = computed(() => isNewRoute.value ? null : Number(route.params.id));

const isSaving = ref(false);
const isSearching = ref(false);

const formData = ref<Omit<Route, 'id' | 'createdAt'>>({
  name: '',
  description: '',
  points: []
});

const newPointAddress = ref('');
const selectedAddressCoords = ref<[number, number] | null>(null);
const addressSuggestions = ref<any[]>([]);

const showQuestionModal = ref(false);
const currentPointId = ref<number | null>(null);

const questionForm = ref({
  text: '',
  correctAnswer: '',
  wrongAnswers: ['', '', '']
});

onMounted(async () => {
  await routeStore.initStorage();
  
  if (!isNewRoute.value && routeId.value) {
    const existingRoute = routeStore.getRouteById(routeId.value);
    if (existingRoute) {
      formData.value = {
        name: existingRoute.name,
        description: existingRoute.description || '',
        points: JSON.parse(JSON.stringify(existingRoute.points))
      };
    }
  }
});

const searchAddresses = async () => {
  const query = newPointAddress.value.trim();
  if (query.length < 2) {
    const toast = await toastController.create({
      message: 'Please enter at least 2 characters',
      duration: 2000,
      position: 'bottom',
      color: 'warning'
    });
    await toast.present();
    return;
  }

  try {
    isSearching.value = true;
    addressSuggestions.value = await routingService.searchAddress(query);
  } catch (error) {
    console.error('Error searching addresses:', error);
    const toast = await toastController.create({
      message: 'Error searching addresses',
      duration: 2000,
      position: 'bottom',
      color: 'danger'
    });
    await toast.present();
  } finally {
    isSearching.value = false;
  }
};

const selectAddress = (suggestion: any) => {
  selectedAddressCoords.value = [
    parseFloat(suggestion.lon),
    parseFloat(suggestion.lat)
  ];
  newPointAddress.value = suggestion.display_name;
  addressSuggestions.value = [];
};

const addPoint = async () => {
  if (!selectedAddressCoords.value) return;

  const newPoint: RoutePoint = {
    id: Date.now(),
    location: newPointAddress.value,
    latitude: selectedAddressCoords.value[1],
    longitude: selectedAddressCoords.value[0]
  };

  formData.value.points.push(newPoint);
  
  // Reset
  newPointAddress.value = '';
  selectedAddressCoords.value = null;
  addressSuggestions.value = [];

  const toast = await toastController.create({
    message: 'Point added successfully',
    duration: 2000,
    position: 'bottom'
  });
  await toast.present();
};

const removePoint = (pointId: number) => {
  formData.value.points = formData.value.points.filter(p => p.id !== pointId);
};

const openQuestionForm = (pointId: number) => {
  currentPointId.value = pointId;
  const point = formData.value.points.find(p => p.id === pointId);
  
  if (point?.question) {
    questionForm.value = {
      text: point.question.text,
      correctAnswer: point.question.correctAnswer,
      wrongAnswers: [...point.question.wrongAnswers]
    };
  } else {
    questionForm.value = {
      text: '',
      correctAnswer: '',
      wrongAnswers: ['', '', '']
    };
  }

  showQuestionModal.value = true;
};

const closeQuestionForm = () => {
  showQuestionModal.value = false;
  currentPointId.value = null;
  questionForm.value = {
    text: '',
    correctAnswer: '',
    wrongAnswers: ['', '', '']
  };
};

const addWrongAnswer = () => {
  questionForm.value.wrongAnswers.push('');
};

const removeWrongAnswer = (index: number) => {
  questionForm.value.wrongAnswers.splice(index, 1);
};

const saveQuestion = async () => {
  if (!currentPointId.value) return;

  const point = formData.value.points.find(p => p.id === currentPointId.value);
  if (point) {
    point.question = {
      id: Date.now(),
      text: questionForm.value.text,
      correctAnswer: questionForm.value.correctAnswer,
      wrongAnswers: questionForm.value.wrongAnswers.filter(a => a.trim() !== '')
    };
  }

  closeQuestionForm();

  const toast = await toastController.create({
    message: 'Question saved successfully',
    duration: 2000,
    position: 'bottom'
  });
  await toast.present();
};

const saveRoute = async () => {
  // Prevent double submission
  if (isSaving.value) return;
  
  // Validate
  if (!formData.value.name || formData.value.points.length === 0) {
    const toast = await toastController.create({
      message: 'Please fill in route name and add at least one point',
      duration: 2000,
      position: 'bottom',
      color: 'warning'
    });
    await toast.present();
    return;
  }

  try {
    isSaving.value = true;

    if (isNewRoute.value) {
      await routeStore.addRoute(formData.value);
    } else if (routeId.value) {
      await routeStore.updateRoute(routeId.value, formData.value);
    }

    const toast = await toastController.create({
      message: `Route ${isNewRoute.value ? 'created' : 'updated'} successfully`,
      duration: 2000,
      position: 'bottom'
    });
    await toast.present();

    // Clear all inputs
    clearForm();

    router.push({ name: 'routes' });
  } catch (error) {
    console.error('Error saving route:', error);
    const toast = await toastController.create({
      message: 'Error saving route: ' + (error as Error).message,
      duration: 3000,
      position: 'bottom',
      color: 'danger'
    });
    await toast.present();
  } finally {
    isSaving.value = false;
  }
};


const clearForm = () => {
  formData.value = {
    name: '',
    description: '',
    points: []
  };
  newPointAddress.value = '';
  selectedAddressCoords.value = null;
  addressSuggestions.value = [];
  questionForm.value = {
    text: '',
    correctAnswer: '',
    wrongAnswers: ['', '', '']
  };
  currentPointId.value = null;
};

</script>

<style scoped>
.search-bar {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  margin-bottom: 10px;
}

.search-bar ion-item {
  flex: 1;
}

.search-bar ion-button {
  margin-bottom: 5px;
}

.add-point-section {
  margin-bottom: 20px;
}

.points-list {
  margin-top: 20px;
  max-height: 325px;
  overflow-y: auto;
  border: 1px solid var(--ion-color-light);
  border-radius: 8px;
  padding: 10px;
}

.point-card {
  margin-bottom: 15px;
}

.point-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.coordinates {
  font-size: 0.9em;
  color: var(--ion-color-medium);
  font-family: monospace;
}

.no-question {
  background: var(--ion-color-light);
  padding: 15px;
  border-radius: 5px;
  text-align: center;
}

.question-display {
  background: var(--ion-color-light);
  padding: 15px;
  border-radius: 5px;
}

.question-display h4 {
  margin-top: 0;
  margin-bottom: 10px;
}

.question-display p {
  margin: 5px 0;
  font-size: 0.95em;
}

.no-points {
  text-align: center;
  padding: 30px 20px;
  color: var(--ion-color-medium);
}

.wrong-answer-item {
  display: flex;
  align-items: center;
}

.wrong-answer-item ion-item {
  flex: 1;
}

.wrong-answer-item ion-button {
  margin-top: 16px;
}

ion-input{
    margin-top: 10px;
}

.SaveButton{
  margin: 10px;
}

.question-input{
  width: 90%;
  margin-left: 5%;
}

.wrong-input{
  width: 80%;
  margin-left: 5%;
}

.margin-left-2{
  margin-left: 2%;
}
</style>