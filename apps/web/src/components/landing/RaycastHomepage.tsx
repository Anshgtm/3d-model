"use client";

import dynamic from "next/dynamic";

import "@/sections/hero-and-download/style.css";
import "@/sections/launcher-feature/style.css";
import "@/sections/product-benefits/style.css";
import "@/sections/extension-marketplace/style.css";
import "@/sections/ai-assistant/style.css";
import "@/sections/professional-testimonials/style.css";
import "@/sections/workflow-automation/style.css";
import "@/sections/additional-capabilities-and/style.css";
import "@/sections/community-channels/style.css";
import "@/sections/videos-and-youtube/style.css";
import "@/sections/extension-api-introduction/style.css";
import "@/sections/cross-platform-extensions/style.css";
import "@/sections/built-in-ui/style.css";
import "@/sections/developer-tooling/style.css";
import "@/sections/publish-extensions/style.css";
import "@/sections/final-download-invitation/style.css";
import "@/sections/footer-navigation/style.css";
import "@/sections/newsletter-subscription/style.css";

const HeroAndDownload = dynamic(() => import("@/sections/hero-and-download/App.jsx"), { ssr: false });
const LauncherFeature = dynamic(() => import("@/sections/launcher-feature/App.jsx"), { ssr: false });
const ProductBenefits = dynamic(() => import("@/sections/product-benefits/App.jsx"), { ssr: false });
const ExtensionMarketplace = dynamic(() => import("@/sections/extension-marketplace/App.jsx"), { ssr: false });
const AiAssistant = dynamic(() => import("@/sections/ai-assistant/App.jsx"), { ssr: false });
const ProfessionalTestimonials = dynamic(() => import("@/sections/professional-testimonials/App.jsx"), { ssr: false });
const WorkflowAutomation = dynamic(() => import("@/sections/workflow-automation/App.jsx"), { ssr: false });
const AdditionalCapabilitiesAnd = dynamic(() => import("@/sections/additional-capabilities-and/App.jsx"), { ssr: false });
const CommunityChannels = dynamic(() => import("@/sections/community-channels/App.jsx"), { ssr: false });
const VideosAndYoutube = dynamic(() => import("@/sections/videos-and-youtube/App.jsx"), { ssr: false });
const ExtensionApiIntroduction = dynamic(() => import("@/sections/extension-api-introduction/App.jsx"), { ssr: false });
const CrossPlatformExtensions = dynamic(() => import("@/sections/cross-platform-extensions/App.jsx"), { ssr: false });
const BuiltInUi = dynamic(() => import("@/sections/built-in-ui/App.jsx"), { ssr: false });
const DeveloperTooling = dynamic(() => import("@/sections/developer-tooling/App.jsx"), { ssr: false });
const PublishExtensions = dynamic(() => import("@/sections/publish-extensions/App.jsx"), { ssr: false });
const FinalDownloadInvitation = dynamic(() => import("@/sections/final-download-invitation/App.jsx"), { ssr: false });
const FooterNavigation = dynamic(() => import("@/sections/footer-navigation/App.jsx"), { ssr: false });
const NewsletterSubscription = dynamic(() => import("@/sections/newsletter-subscription/App.jsx"), { ssr: false });

export function RaycastHomepage() {
  return (
    <div style={{ backgroundColor: "#07080a", color: "#fff", minHeight: "100vh", overflowX: "clip" }}>
      <div className="hero-and-download-root"><HeroAndDownload /></div>
      <div className="launcher-feature-root"><LauncherFeature /></div>
      <div className="product-benefits-root"><ProductBenefits /></div>
      <div className="extension-marketplace-root"><ExtensionMarketplace /></div>
      <div className="ai-assistant-root"><AiAssistant /></div>
      <div className="professional-testimonials-root"><ProfessionalTestimonials /></div>
      <div className="workflow-automation-root"><WorkflowAutomation /></div>
      <div className="additional-capabilities-and-root"><AdditionalCapabilitiesAnd /></div>
      <div className="community-channels-root"><CommunityChannels /></div>
      <div className="videos-and-youtube-root"><VideosAndYoutube /></div>
      <div className="extension-api-introduction-root"><ExtensionApiIntroduction /></div>
      <div className="cross-platform-extensions-root"><CrossPlatformExtensions /></div>
      <div className="built-in-ui-root"><BuiltInUi /></div>
      <div className="developer-tooling-root"><DeveloperTooling /></div>
      <div className="publish-extensions-root"><PublishExtensions /></div>
      <div className="final-download-invitation-root"><FinalDownloadInvitation /></div>
      <div className="footer-navigation-root"><FooterNavigation /></div>
      <div className="newsletter-subscription-root"><NewsletterSubscription /></div>
    </div>
  );
}
