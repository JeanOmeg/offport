import { Router } from 'express'
import { LoginController } from '../../domain/login/controller/login-controller'
import { autenticarMiddleware, rateLimitLoginMiddleware } from '../../middlewares/auth-middleware'
import { asyncHandler } from '../../util/app-error'

const login = Router()

login.post('/login', rateLimitLoginMiddleware, asyncHandler(LoginController.fazerLogin))
login.post('/logout', autenticarMiddleware, asyncHandler(LoginController.fazerLogout))

export default login
