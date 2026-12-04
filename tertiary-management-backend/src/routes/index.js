import express from 'express'
import authRoutes from './auth.js'
import healthRoutes from './health.js'
import userRoutes from './users.js'
import settingsRoutes from './settings.js'
import institutionRoutes from './institutions.js'
import reportRoutes from './reports.js'
import admissionRoutes from './admissions.js'
import workspaceRoutes from './workspace.js'
import studentRoutes from './students.js'

export default function apiRoutes(context){
  const router=express.Router()
  const auth=authRoutes(context)
  const protectedContext={...context,authenticate:auth.authenticate,allowRoles:auth.allowRoles}

  router.use(healthRoutes(context))
  router.use('/auth',auth.router)
  router.use('/users',userRoutes(protectedContext))
  router.use('/settings',settingsRoutes(protectedContext))
  router.use('/institutions',institutionRoutes(protectedContext))
  router.use('/reports',reportRoutes(protectedContext))
  router.use('/admissions',admissionRoutes(protectedContext))
  router.use('/students',studentRoutes(protectedContext))
  router.use('/workspace',workspaceRoutes(protectedContext))
  router.use((_req,res)=>res.status(404).json({error:'API route not found.'}))
  return router
}
