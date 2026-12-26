import { api } from 'boot/axios'
import { ILogin } from 'src/interfaces/login-interface'
import { IUsuarioStorage } from 'src/interfaces/usuario-storage-interface'

export default async function loginService (login: ILogin): Promise<IUsuarioStorage> {
  const data: IUsuarioStorage = (await api.post('login', login)).data
  return data
}
