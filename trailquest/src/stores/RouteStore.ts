import { defineStore } from 'pinia'
import { Storage } from '@ionic/storage'

export interface Question {
  id: number;
  text: string;
  correctAnswer: string;
  wrongAnswers: string[];
}

export interface RoutePoint {
  id: number;
  location: string; 
  latitude: number;
  longitude: number;
  question?: Question;
}

export interface Route {
  id: number;
  name: string;
  points: RoutePoint[];
  createdAt?: string; // Changed from Date to string
  description?: string;
}

interface RouteProgress {
  activeRouteId: number | null;
  currentPointIndex: number;
  answers: { [pointId: number]: string };
}

const storage = new Storage()

export const RouteStore = defineStore('RouteStore', {
  state: () => {
    return {
      routes: [] as Route[],
      routeProgress: {
        activeRouteId: null,
        currentPointIndex: 0,
        answers: {}
      } as RouteProgress
    }
  },
  
  actions: {
    async initStorage() {
      await storage.create()
      const storedRoutes = await storage.get('routes')
      if (storedRoutes) {
        this.routes = storedRoutes
      }
    },

    async addRoute(route: Omit<Route, 'id'>) {
      const newRoute: Route = {
        id: Date.now(),
        ...route,
        createdAt: new Date().toISOString() // Store as ISO string
      }
      this.routes.push(newRoute)
      // Serialize before saving
      await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
      return newRoute
    },

    async updateRoute(id: number, updates: Partial<Route>) {
      const index = this.routes.findIndex(r => r.id === id)
      if (index !== -1) {
        this.routes[index] = { ...this.routes[index], ...updates }
        // Serialize before saving
        await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
        return this.routes[index]
      }
      throw new Error('Route not found')
    },

    async deleteRoute(id: number) {
      const index = this.routes.findIndex(r => r.id === id)
      if (index !== -1) {
        this.routes.splice(index, 1)
        // Serialize before saving
        await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
      }
    },

    getRouteById(id: number): Route | undefined {
      return this.routes.find(r => r.id === id)
    },

    getAllRoutes(): Route[] {
      return this.routes
    },

    async addPointToRoute(routeId: number, point: Omit<RoutePoint, 'id'>) {
      const route = this.getRouteById(routeId)
      if (route) {
        const newPoint: RoutePoint = {
          id: Date.now(),
          ...point
        }
        route.points.push(newPoint)
        // Serialize before saving
        await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
        return newPoint
      }
      throw new Error('Route not found')
    },

    async updateRoutePoint(routeId: number, pointId: number, updates: Partial<RoutePoint>) {
      const route = this.getRouteById(routeId)
      if (route) {
        const pointIndex = route.points.findIndex(p => p.id === pointId)
        if (pointIndex !== -1) {
          route.points[pointIndex] = { ...route.points[pointIndex], ...updates }
          // Serialize before saving
          await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
          return route.points[pointIndex]
        }
      }
      throw new Error('Point not found')
    },

    async deleteRoutePoint(routeId: number, pointId: number) {
      const route = this.getRouteById(routeId)
      if (route) {
        const pointIndex = route.points.findIndex(p => p.id === pointId)
        if (pointIndex !== -1) {
          route.points.splice(pointIndex, 1)
          // Serialize before saving
          await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
        }
      }
    },

    setActiveRoute(routeId: number | null) {
      this.routeProgress.activeRouteId = routeId
      this.routeProgress.currentPointIndex = 0
      this.routeProgress.answers = {}
    },

    answerQuestion(pointId: number, answer: string) {
      this.routeProgress.answers[pointId] = answer
    },

    moveToNextPoint() {
      if (this.routeProgress.activeRouteId) {
        const route = this.getRouteById(this.routeProgress.activeRouteId)
        if (route && this.routeProgress.currentPointIndex < route.points.length - 1) {
          this.routeProgress.currentPointIndex++
        }
      }
    }
  }
})