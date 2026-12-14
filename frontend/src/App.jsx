import { Route, Routes } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Layout from "./components/Layout";
import LandingPage from "./components/LandingPage";
import CleaningPage from "./components/CleaningPage";
import Contact from "./pages/Contact";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";

const routes = [
  { path: "/", element: <LandingPage /> },
  { path: "/contact", element: <Contact /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "*", element: <NotFound /> },
];

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/cleaning" element={<CleaningPage />} />
        <Route element={<Layout />}>
          {routes.map((route) => (
            <Route key={route.path} path={route.path} element={route.element} />
          ))}
        </Route>
      </Routes>
      <Analytics />
    </>
  );
}
