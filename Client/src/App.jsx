import { useEffect } from 'react'
import axios from 'axios'
import {Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
export const ServerUrl = "http://localhost:8000"

function App(){
  useEffect(()=>{
     const fetchMe = async()=>{
      try{
        const res = await axios.get(ServerUrl + "/api/user/current-user",
        {withCredentials: true})
        console.log(res.data)
      }
      catch(error){
        console.log(error)
      }

    }
    fetchMe()
  },[])

  return(
   <Routes>

    <Route path = '/' element = {<Home/>} />
    <Route path = '/login' element = {<Login/>} />

   </Routes>
  )
}
export default App