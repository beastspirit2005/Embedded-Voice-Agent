import { useEffect, useState } from "react";
import axios from "axios";
import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import ProtectedRoute from "./Components/ProtectedRoute.jsx";
import { ServerUrl } from "./utils/config.js";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      try {
        const res = await axios.get(`${ServerUrl}/api/user/current-user`, {
          withCredentials: true,
        });
        if (active) {
          setUser(res.data.user);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    loadUser();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute user={user} loading={loading}>
            <Home user={user} setUser={setUser} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/login"
        element={
          !loading && user ? (
            <Navigate to="/" replace />
          ) : (
            <Login setUser={setUser} />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
