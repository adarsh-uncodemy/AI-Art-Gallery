import { Route, Routes, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { ProtectedRoute } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Studio from './pages/Studio.jsx';
import Explore from './pages/Explore.jsx';
import ArtworkDetail from './pages/ArtworkDetail.jsx';
import Upload from './pages/Upload.jsx';
import MyStudio from './pages/MyStudio.jsx';
import PublicProfile from './pages/PublicProfile.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';

function Layout() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Navbar />
      <main id="content" className="container main"><Outlet /></main>
      <footer className="footer container">
        <p>ArtSpark. Images marked AI were made with a text-to-image service. Read the content policy before you publish.</p>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/artwork/:id" element={<ArtworkDetail />} />
        <Route path="/u/:id" element={<PublicProfile />} />
        <Route path="/studio" element={<ProtectedRoute><Studio /></ProtectedRoute>} />
        <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
        <Route path="/me" element={<ProtectedRoute><MyStudio /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><Admin /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
