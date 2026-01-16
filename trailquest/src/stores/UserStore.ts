import { defineStore } from 'pinia'
import { Storage } from '@ionic/storage'

interface UserData {
  Id: number | null;
  Name: string;
  RoleId: number | null;
}

const storage = new Storage()

export const UserStore = defineStore('UserStore', {
  state: () => {
    return {
      Id: null as number | null,
      Name: 'test',
      RoleId: null as number | null
    }
  },
  actions: {
    async init() {
      await storage.create()
      const userData = await storage.get('userData') as UserData | null
      if (userData) {
        this.Id = userData.Id
        this.Name = userData.Name
        this.RoleId = userData.RoleId
      }
    },
    async setUser(userData: UserData) {
      this.Id = userData.Id;
      this.Name = userData.Name;
      this.RoleId = userData.RoleId;
      await storage.set('userData', userData)
    },
    async clearUser() {
      this.Id = null
      this.Name = 'test'
      this.RoleId = null
      await storage.remove('userData')
    }
  },
})