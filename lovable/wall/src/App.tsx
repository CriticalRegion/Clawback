import { Route, Routes } from "react-router-dom";
import Deals from "./pages/Deals";
import Gap from "./pages/Gap";
import Gift from "./pages/Gift";
import Home from "./pages/Home";
import Join from "./pages/Join";
import More from "./pages/More";
import MorePerks from "./pages/MorePerks";
import MoreSubscriptions from "./pages/MoreSubscriptions";
import NotFound from "./pages/NotFound";
import Pack from "./pages/Pack";
import Presenter from "./pages/Presenter";
import Wall from "./pages/Wall";

// BrowserRouter lives in main.tsx. Deep links work because public/_redirects and vercel.json rewrite everything to index.html.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/deals" element={<Deals />} />
      <Route path="/more" element={<More />} />
      <Route path="/more/subscriptions" element={<MoreSubscriptions />} />
      <Route path="/more/perks" element={<MorePerks />} />
      <Route path="/join" element={<Join />} />
      <Route path="/p/:participantId" element={<Gap />} />
      <Route path="/p/:participantId/pack" element={<Pack />} />
      <Route path="/gift/:winId" element={<Gift />} />
      <Route path="/wall/:roomId" element={<Wall />} />
      <Route path="/presenter" element={<Presenter />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
