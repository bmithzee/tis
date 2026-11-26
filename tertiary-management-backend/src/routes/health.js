import express from 'express'
import {asyncRoute} from './shared.js'

export default function healthRoutes({pool}){
  const router=express.Router()
  router.get('/health',asyncRoute(async(_req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',database:'connected'})}))
  return router
}
