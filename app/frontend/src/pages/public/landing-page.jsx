import { usePageTitle } from "../../hooks/use-page-title.js";
import Navbar from "../../components/landing/navbar.jsx";
import Hero from "../../components/landing/hero.jsx";
import AboutUs from "../../components/landing/about-us.jsx";
import FacilitiesCarousel from "../../components/landing/facilities-carousel.jsx";
import RecentAnnouncements from "../../components/landing/recent-announcements.jsx";
import Footer from "../../components/landing/footer.jsx";

export default function LandingPage() {
  usePageTitle("Home");

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-[#1A1A2E]">
      <Navbar />
      <main>
        <Hero />
        <AboutUs />
        <FacilitiesCarousel />
        <RecentAnnouncements />
      </main>
      <Footer />
    </div>
  );
}
