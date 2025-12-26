<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button></ion-menu-button>
        </ion-buttons>
        <ion-title>Login</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-card>
        <ion-card-header>
          <ion-card-title>Login</ion-card-title>
        </ion-card-header>

        <ion-card-content>
          <p>{{ StoredUser.Name }}</p>
          <ion-input
            v-model="email"
            label="Email"
            label-placement="floating"
            fill="outline"
            placeholder="Enter text"
            required
          ></ion-input>
          <br />
          <ion-input
            v-model="password"
            label="Password"
            label-placement="floating"
            fill="outline"
            placeholder="Enter text"
            type="password"
            required
          ></ion-input>
          <ion-button expand="full" @click="login">Login</ion-button>
        </ion-card-content>
      </ion-card>
      <ion-toast
        :is-open="isToastOpen"
        :duration="3000"
        :message="toastMessage"
        @didDismiss="isToastOpen = false"
      ></ion-toast>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonMenuButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonInput,
  IonButton,
  IonToast,

} from "@ionic/vue";
import { ref } from "vue";
import { UserHelper } from "@/helpers/UserHelper.js";
import { UserStore } from '@/stores/UserStore';

const StoredUser = UserStore()

let email = ref("");
let password = ref("");
let isToastOpen = ref(false);
let toastMessage = ref("");

async function login() {
  let emailValue = email.value;
  let passwordValue = password.value;

  if (!emailValue || !passwordValue) {
    toastMessage.value = "Please fill in all fields.";
    isToastOpen.value = true;
    return;
  }

  let result = await UserHelper.loginUser(emailValue, passwordValue);
  console.log(result);
  StoredUser.setUser({
    Id: result.userId,
    Name: result.Name,
    RoleId: result.roleId
  });

  if (result?.succes == true) {
    toastMessage.value = "Login successful!";
  } else {
    toastMessage.value = "Login failed. Please try again.";
  }

  isToastOpen.value = true;
}
</script>
