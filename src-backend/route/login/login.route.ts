import { LoginController } from '../../domain/login/controller/login-controller'
import { Router } from 'express'

const login = Router()

login.post('/login', async (req, res) => { await LoginController.fazerLogin(req, res) })
login.post('/logout', async (req, res) => { await LoginController.fazerLogout(req, res) })

export default login
