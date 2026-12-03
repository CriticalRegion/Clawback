import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Wall from "./pages/Wall";

// In the Lovable repo only add the route: <Route path="/wall/:roomId" element={<Wall />} />
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/wall/:roomId" element={<Wall />} />
        <Route path="*" element={<Navigate to="/wall/rehearsal" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
