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
  createdAt?: string;
  description?: string;
}

interface RouteProgress {
  activeRouteId: number | null;
  currentPointIndex: number;
  answers: { [pointId: number]: string };
  score: number;
  completedPoints: number[];
  navigationMode: string;
}

const storage = new Storage()

export const RouteStore = defineStore('RouteStore', {
  state: () => {
    return {
      routes: [] as Route[],
      routeProgress: {
        activeRouteId: null,
        currentPointIndex: 0,
        answers: {},
        score: 0,
        completedPoints: [],
        navigationMode: 'foot-walking'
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
      
      // Load active route progress if exists
      const savedProgress = await storage.get('activeRouteProgress')
      if (savedProgress) {
        this.routeProgress = savedProgress
      }
    },

    async addRoute(route: Omit<Route, 'id'>) {
      const newRoute: Route = {
        id: Date.now(),
        ...route,
        createdAt: new Date().toISOString()
      }
      this.routes.push(newRoute)
      await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
      return newRoute
    },

    async updateRoute(id: number, updates: Partial<Route>) {
      const index = this.routes.findIndex(r => r.id === id)
      if (index !== -1) {
        this.routes[index] = { ...this.routes[index], ...updates }
        await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
        return this.routes[index]
      }
      throw new Error('Route not found')
    },

    async deleteRoute(id: number) {
      const index = this.routes.findIndex(r => r.id === id)
      if (index !== -1) {
        this.routes.splice(index, 1)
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
          await storage.set('routes', JSON.parse(JSON.stringify(this.routes)))
        }
      }
    },

    async setActiveRoute(routeId: number, navigationMode: string = 'foot-walking') {
      this.routeProgress.activeRouteId = routeId
      this.routeProgress.currentPointIndex = 0
      this.routeProgress.answers = {}
      this.routeProgress.score = 0
      this.routeProgress.completedPoints = []
      this.routeProgress.navigationMode = navigationMode
      await this.saveProgress()
    },

    answerQuestion(pointId: number, answer: string) {
      this.routeProgress.answers[pointId] = answer
    },

    async addScore(points: number) {
      this.routeProgress.score += points
      await this.saveProgress()
    },

    async markPointCompleted(pointId: number) {
      if (!this.routeProgress.completedPoints.includes(pointId)) {
        this.routeProgress.completedPoints.push(pointId)
      }
      await this.saveProgress()
    },

    async moveToNextPoint() {
      if (this.routeProgress.activeRouteId) {
        const route = this.getRouteById(this.routeProgress.activeRouteId)
        if (route && this.routeProgress.currentPointIndex < route.points.length - 1) {
          this.routeProgress.currentPointIndex++
          await this.saveProgress()
        }
      }
    },

    async quitActiveRoute() {
      this.routeProgress.activeRouteId = null
      this.routeProgress.currentPointIndex = 0
      this.routeProgress.answers = {}
      this.routeProgress.score = 0
      this.routeProgress.completedPoints = []
      this.routeProgress.navigationMode = 'foot-walking'
      await storage.remove('activeRouteProgress')
    },

    async saveProgress() {
      if (this.routeProgress.activeRouteId !== null) {
        await storage.set('activeRouteProgress', JSON.parse(JSON.stringify(this.routeProgress)))
      }
    },

    getCurrentPoint(): RoutePoint | undefined {
      if (this.routeProgress.activeRouteId) {
        const route = this.getRouteById(this.routeProgress.activeRouteId)
        if (route) {
          return route.points[this.routeProgress.currentPointIndex]
        }
      }
      return undefined
    },

    getRouteProgress() {
      return this.routeProgress
    }
  }
})