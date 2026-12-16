import { createContext, useContext } from 'react'
import { me } from '../social/data'

export const AccountContext = createContext({ profile: me })
export const useAccount = () => useContext(AccountContext)
