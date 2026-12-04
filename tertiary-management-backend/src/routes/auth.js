import express from 'express'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import {createRemoteJWKSet, jwtVerify, SignJWT} from 'jose'
import {asyncRoute, safeEqual, userSelect} from './shared.js'

export default function authRoutes({pool,frontendOrigin,sessionSecret,cookieName,oidcConfigured,localAuthEnabled,setCookie,clearCookie,signTransaction,verifyTransaction,audit,sessionDurationMinutes,safeUser}){
  const router=express.Router()
  let oidcMetadata=null,oidcJwks=null

  const loginLimitHandler=(_req,res)=>res.status(429).json({error:'Too many sign-in attempts. Please wait 15 minutes before trying again.'})
  router.use('/local',rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:true,legacyHeaders:false,handler:loginLimitHandler}))
  router.use('/login',rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false,handler:loginLimitHandler}))

  router.get('/config',(_req,res)=>res.json({oidc:oidcConfigured,localPassword:localAuthEnabled}))

  router.get('/login',asyncRoute(async(_req,res)=>{
    if(!oidcConfigured)return res.status(503).json({error:'OpenID Connect is not configured. Set the OIDC values in the backend environment.'})
    if(!sessionSecret||sessionSecret.length<32)return res.status(503).json({error:'Session security is not configured.'})
    oidcMetadata ||= await fetch(`${process.env.OIDC_ISSUER_URL.replace(/\/$/,'')}/.well-known/openid-configuration`).then(async response=>{if(!response.ok)throw Error('Could not load the identity provider configuration.');return response.json()})
    const state=crypto.randomBytes(32).toString('base64url'),nonce=crypto.randomBytes(32).toString('base64url'),verifier=crypto.randomBytes(48).toString('base64url')
    const challenge=crypto.createHash('sha256').update(verifier).digest('base64url')
    setCookie(res,'tms_oidc_tx',signTransaction({state,nonce,verifier,created:Date.now()}),10*60*1000)
    const url=new URL(oidcMetadata.authorization_endpoint)
    url.searchParams.set('client_id',process.env.OIDC_CLIENT_ID);url.searchParams.set('redirect_uri',process.env.OIDC_REDIRECT_URI);url.searchParams.set('response_type','code');url.searchParams.set('scope',process.env.OIDC_SCOPES||'openid profile email');url.searchParams.set('state',state);url.searchParams.set('nonce',nonce);url.searchParams.set('code_challenge',challenge);url.searchParams.set('code_challenge_method','S256')
    res.redirect(url.toString())
  }))

  router.get('/callback',asyncRoute(async(req,res)=>{
    const rawCookie=req.cookies?.tms_oidc_tx||req.headers.cookie?.match(/(?:^|;\s*)tms_oidc_tx=([^;]+)/)?.[1]
    const tx=verifyTransaction(rawCookie?(req.cookies?.tms_oidc_tx?rawCookie:decodeURIComponent(rawCookie)):null)
    clearCookie(res,'tms_oidc_tx')
    if(!oidcConfigured||!tx||Date.now()-tx.created>10*60*1000||!safeEqual(tx.state,req.query.state))return res.redirect(`${frontendOrigin}/login?error=invalid_auth_transaction`)
    if(req.query.error||!req.query.code)return res.redirect(`${frontendOrigin}/login?error=identity_provider_rejected`)
    oidcMetadata ||= await fetch(`${process.env.OIDC_ISSUER_URL.replace(/\/$/,'')}/.well-known/openid-configuration`).then(response=>response.json())
    oidcJwks ||= createRemoteJWKSet(new URL(oidcMetadata.jwks_uri))
    const tokenResponse=await fetch(oidcMetadata.token_endpoint,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',authorization:`Basic ${Buffer.from(`${process.env.OIDC_CLIENT_ID}:${process.env.OIDC_CLIENT_SECRET}`).toString('base64')}`},body:new URLSearchParams({grant_type:'authorization_code',code:String(req.query.code),redirect_uri:process.env.OIDC_REDIRECT_URI,code_verifier:tx.verifier})})
    if(!tokenResponse.ok)throw Error('Identity provider token exchange failed.')
    const tokens=await tokenResponse.json()
    const {payload}=await jwtVerify(tokens.id_token,oidcJwks,{issuer:oidcMetadata.issuer,audience:process.env.OIDC_CLIENT_ID,algorithms:['RS256','ES256']})
    if(!payload.nonce||!safeEqual(payload.nonce,tx.nonce)||!payload.email||payload.email_verified!==true)return res.redirect(`${frontendOrigin}/login?error=unverified_identity`)
    const email=String(payload.email).toLowerCase()
    const match=await pool.query(`${userSelect} WHERE lower(u.email)=lower($1) AND u.status='Active' AND (u.institution_id IS NULL OR i.status='Active')`,[email])
    if(!match.rowCount){
      const pending=await pool.query(`SELECT 1 FROM users u JOIN institutions i ON i.id=u.institution_id WHERE lower(u.email)=lower($1) AND i.status='Pending approval'`,[email])
      if(pending.rowCount)return res.redirect(`${frontendOrigin}/login?error=institution_pending_approval`)
      return res.redirect(`${frontendOrigin}/login?error=account_not_provisioned`)
    }
    const account=match.rows[0]
    if(account.auth_subject&&account.auth_subject!==payload.sub)return res.redirect(`${frontendOrigin}/login?error=identity_mismatch`)
    await pool.query('UPDATE users SET auth_subject=$1,updated_at=now() WHERE id=$2 AND (auth_subject IS NULL OR auth_subject=$1)',[payload.sub,account.id])
    const duration=await sessionDurationMinutes()
    const token=await new SignJWT({role:account.role,email:account.email}).setProtectedHeader({alg:'HS256'}).setSubject(account.id).setIssuedAt().setExpirationTime(`${duration}m`).sign(Buffer.from(sessionSecret))
    setCookie(res,cookieName,token,duration*60*1000);await audit(account.id,'sign_in','auth',account.id,{method:'oidc'});res.redirect(`${frontendOrigin}/dashboard`)
  }))

  router.post('/local',asyncRoute(async(req,res)=>{
    if(!localAuthEnabled)return res.status(404).json({error:'Local password sign-in is disabled.'})
    const email=String(req.body?.email||'').trim().toLowerCase(),password=String(req.body?.password||'')
    const result=await pool.query(`${userSelect} WHERE lower(u.email)=lower($1) AND u.status='Active' AND (u.institution_id IS NULL OR i.status='Active')`,[email])
    const account=result.rows[0]
    if(!account){const pending=await pool.query(`SELECT i.status FROM users u JOIN institutions i ON i.id=u.institution_id WHERE lower(u.email)=lower($1) AND i.status='Pending approval'`,[email]);if(pending.rowCount)return res.status(403).json({error:'Your institution still needs Ministry approval. You can sign in after the Ministry approves it.'})}
    if(!account?.password_hash||!await bcrypt.compare(password,account.password_hash))return res.status(401).json({error:'Email or password is incorrect.'})
    const duration=await sessionDurationMinutes()
    const token=await new SignJWT({role:account.role,email:account.email}).setProtectedHeader({alg:'HS256'}).setSubject(account.id).setIssuedAt().setExpirationTime(`${duration}m`).sign(Buffer.from(sessionSecret))
    setCookie(res,cookieName,token,duration*60*1000);await audit(account.id,'sign_in','auth',account.id,{method:'local-development'});res.json({user:safeUser(account)})
  }))

  const authenticate=async(req,res,next)=>{
    try{
      const token=req.cookies?.[cookieName]||req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`))?.[1]
      if(!token)throw Error('No session')
      const {payload}=await jwtVerify(token,Buffer.from(sessionSecret),{algorithms:['HS256']})
      const result=await pool.query(`${userSelect} WHERE u.id=$1 AND u.status='Active' AND (u.institution_id IS NULL OR i.status='Active')`,[payload.sub])
      if(!result.rowCount)throw Error('Account unavailable')
      req.user=result.rows[0];next()
    }catch{return res.status(401).json({error:'Sign in is required.'})}
  }
  const allowRoles=(...allowed)=>(req,res,next)=>allowed.includes(req.user.role)?next():res.status(403).json({error:'Your account does not have permission to do that.'})

  router.get('/me',authenticate,(req,res)=>res.json({user:safeUser(req.user)}))
  router.post('/logout',(req,res)=>{clearCookie(res,cookieName);res.status(204).end()})
  router.patch('/me',authenticate,asyncRoute(async(req,res)=>{
    const name=String(req.body?.name||'').trim(),email=String(req.body?.email||'').trim().toLowerCase()
    if(name.length<2||!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({error:'Enter a valid name and email address.'})
    if(req.user.auth_subject&&email!==req.user.email.toLowerCase())return res.status(409).json({error:'Update your work email with your identity provider before changing it here.'})
    const result=await pool.query('UPDATE users SET full_name=$1,email=$2,updated_at=now() WHERE id=$3 RETURNING id,email,full_name,role,institution_id,status',[name,email,req.user.id]);await audit(req.user.id,'profile_update','users',req.user.id);res.json({user:safeUser(result.rows[0])})
  }))
  router.post('/me/password',authenticate,asyncRoute(async(req,res)=>{
    if(!localAuthEnabled||!req.user.password_hash)return res.status(409).json({error:'Password changes are managed by your organisation’s identity provider.'})
    const {currentPassword,newPassword}=req.body||{}
    if(!await bcrypt.compare(String(currentPassword||''),req.user.password_hash))return res.status(400).json({error:'Current password is incorrect.'})
    if(typeof newPassword!=='string'||newPassword.length<12)return res.status(400).json({error:'Use at least 12 characters for the new password.'})
    const hash=await bcrypt.hash(newPassword,12);await pool.query('UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2',[hash,req.user.id]);await audit(req.user.id,'password_change','users',req.user.id);res.json({message:'Password updated.'})
  }))

  return {router,authenticate,allowRoles}
}
