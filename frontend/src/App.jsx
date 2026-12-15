import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import LandingPage from "./components/LandingPage";
import CleaningPage from "./components/CleaningPage";
import Contact from "./pages/Contact";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import { Analytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/react"
import { useEffect, useState } from "react";
import { getHealthStatus } from "./api/cleanApi";
const routes = [
  { path: "/", element: <LandingPage /> },
  { path: "/contact", element: <Contact /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "*", element: <NotFound /> },
];

export default function App() {
  const [healthStatus, setHealthStatus] = useState(null);

  useEffect(() => {
    getHealthStatus()
      .then((status) => setHealthStatus(status))
      .catch((error) => {
        console.error("Error fetching health status:", error);
        setHealthStatus({ status: "error" });
      });
  }, []);

  useEffect(() => {
    document.title = "CleanData - Clean and Normalize Your CSV Data";
  }, []);
  return (
    <><Routes>
      <Route path="/cleaning" element={<CleaningPage />} />
      <Route element={<Layout />}>
        {routes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>
    </Routes><Analytics /><SpeedInsights /></>
  );
}
