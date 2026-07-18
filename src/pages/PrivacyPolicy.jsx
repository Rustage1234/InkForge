import db from '@/api/base44Client';
import React from 'react';
import { Feather, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePublicAuthRedirect } from '@/hooks/usePublicAuthRedirect';
import Seo from '@/components/seo/Seo';

export default function PrivacyPolicy() {
  const navigate = useNavigate();
  const checkingAuth = usePublicAuthRedirect();

  if (checkingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-muted border-t-sanctum-green rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Entering The Sanctum...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="Privacy Policy"
        description="InkForge's Privacy Policy explains how we collect, use, store, share, and safeguard your personal information."
        path="/privacy-policy"
      />
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <Feather className="w-5 h-5 text-sanctum-green" />
          <span className="text-lg font-bold tracking-tight">InkForge</span>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">
          Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>

        <div className="prose prose-sm max-w-none space-y-8 text-muted-foreground leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">1. Introduction and Scope</h2>
            <p>
              InkForge ("we", "our", or "us"), developed and operated by Rivaan Kapoor, is committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, store, share, and safeguard your information when you access or use the InkForge platform, including our website and all related services (collectively, the "Service").
            </p>
            <p className="mt-3">
              By accessing or using the Service, you agree to the collection and use of your information in accordance with this Privacy Policy. If you do not agree, please discontinue use of the Service immediately.
            </p>
            <p className="mt-3">
              This policy applies to all users of InkForge globally. Where applicable, we comply with the General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA), and other applicable data protection laws.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">2. Information We Collect</h2>
            <h3 className="text-base font-semibold text-foreground mb-2">2.1 Information You Provide Directly</h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Account Information:</strong> When you register, we collect your name and email address.</li>
              <li><strong>Profile Information:</strong> Display name, biography, location, website, social media handles, profile avatar, writing genres, and published books you optionally add.</li>
              <li><strong>Writing Content:</strong> All text, drafts, projects, ideas, notes, and world-building entries you create and store in the Service.</li>
              <li><strong>Communications:</strong> Messages, feedback, or support requests you send to us.</li>
              <li><strong>Security Credentials:</strong> A locally-hashed vault PIN you optionally set to protect your writing space. This PIN is stored only on your device and is never transmitted to our servers.</li>
            </ul>

            <h3 className="text-base font-semibold text-foreground mt-4 mb-2">2.2 Information Collected Automatically</h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Usage Data:</strong> Writing session duration, word counts, session frequency, daily streaks, experience points (XP), currency, achievements, and challenge completions.</li>
              <li><strong>Device and Technical Data:</strong> Browser type and version, operating system, device type, IP address, time zone, and general geolocation (country/region).</li>
              <li><strong>Log Data:</strong> Pages visited, features accessed, errors encountered, and timestamps of interactions.</li>
              <li><strong>Local Storage:</strong> We use your browser's localStorage to store autosave data, version history, vault PIN hashes, session preferences, and notification preferences. This data is stored solely on your device.</li>
            </ul>

            <h3 className="text-base font-semibold text-foreground mt-4 mb-2">2.3 Information from Third Parties</h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>If you authenticate via a third-party identity provider (e.g., Google), we receive basic profile data (name, email) as authorized by that provider and your consent.</li>
              <li>We do not purchase or broker personal data from third-party data brokers.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">3. How We Use Your Information</h2>
            <p>We use the information we collect for the following purposes:</p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li><strong>Service Delivery:</strong> To provide, maintain, and improve the InkForge platform and its features.</li>
              <li><strong>Account Management:</strong> To create and manage your account, authenticate your identity, and process your requests.</li>
              <li><strong>Personalization:</strong> To personalize your experience, including displaying your writing stats, progress, and recommendations.</li>
              <li><strong>Gamification Features:</strong> To calculate XP, streaks, level progression, achievements, and daily challenges based on your writing activity.</li>
              <li><strong>Email Notifications:</strong> To send you security alerts (e.g., new sign-in notifications, failed vault access attempts), streak risk alerts, daily challenge reminders, and achievement unlocks — subject to your notification preferences.</li>
              <li><strong>Security and Fraud Prevention:</strong> To detect, investigate, and prevent unauthorized access, abuse, and other harmful activities.</li>
              <li><strong>Legal Compliance:</strong> To comply with applicable laws, regulations, legal processes, or governmental requests.</li>
              <li><strong>Analytics and Improvement:</strong> To understand how users interact with the Service and improve functionality, performance, and user experience.</li>
              <li><strong>Communications:</strong> To respond to your inquiries, provide support, and send important service-related notices.</li>
            </ul>
            <p className="mt-3">
              We do not sell, rent, or otherwise share your writing content or personal information with third parties for their marketing purposes.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">4. Legal Basis for Processing (GDPR)</h2>
            <p>If you are located in the European Economic Area (EEA), United Kingdom, or Switzerland, we rely on the following legal bases to process your personal data:</p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li><strong>Contractual Necessity:</strong> Processing necessary to provide the Service to you under our Terms of Service.</li>
              <li><strong>Legitimate Interests:</strong> Processing for our legitimate business interests, such as security monitoring, fraud prevention, and service improvement, provided these interests do not override your fundamental rights.</li>
              <li><strong>Consent:</strong> Where we rely on consent (e.g., marketing emails or optional notifications), you may withdraw that consent at any time via your account settings or by contacting us.</li>
              <li><strong>Legal Obligation:</strong> Processing required to comply with applicable legal requirements.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">5. Data Storage and Security</h2>
            <p>
              Your data is stored on secure servers operated by our infrastructure provider, db. We implement industry-standard technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction, including:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li>Encryption of data in transit (TLS/HTTPS)</li>
              <li>Encryption of sensitive data at rest</li>
              <li>Access controls and authentication requirements</li>
              <li>Regular security reviews</li>
            </ul>
            <p className="mt-3">
              Your vault PIN is hashed locally and stored only on your device. It is never transmitted to our servers and cannot be recovered by us. If you forget your PIN, you may reset it using your registered email address.
            </p>
            <p className="mt-3">
              While we take commercially reasonable steps to protect your data, no method of transmission over the Internet or electronic storage is 100% secure. We cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">6. Data Retention</h2>
            <p>
              We retain your personal data for as long as your account is active or as necessary to provide you with the Service. If you delete your account, we will delete or anonymize your personal data within 30 days, unless we are required by law to retain it longer, or unless it is necessary to resolve disputes, enforce our agreements, or comply with legal obligations.
            </p>
            <p className="mt-3">
              Certain aggregated, non-identifying analytics data may be retained indefinitely.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">7. Sharing of Information</h2>
            <p>We do not sell your personal information. We may share your information in the following limited circumstances:</p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li><strong>Service Providers:</strong> With third-party vendors and service providers who perform services on our behalf (e.g., infrastructure hosting, email delivery, AI processing). These parties are contractually obligated to use your information only as necessary to provide the requested services and to maintain appropriate security.</li>
              <li><strong>AI Services:</strong> When you use AI-powered features (e.g., the Story Engine), your prompts and relevant context may be processed by a third-party AI model provider. We do not use your writing content to train AI models without your explicit consent.</li>
              <li><strong>Legal Requirements:</strong> When required by law, subpoena, court order, or other governmental authority, or when we believe in good faith that disclosure is necessary to protect our rights, your safety, or the safety of others.</li>
              <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, reorganization, or sale of assets, your information may be transferred. We will notify you via email or a prominent notice on the Service prior to your information becoming subject to a different privacy policy.</li>
              <li><strong>With Your Consent:</strong> In any other circumstances where you have given us explicit consent to share your information.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">8. Cookies and Tracking Technologies</h2>
            <p>
              InkForge uses cookies and similar technologies to authenticate your session, remember your preferences, and analyze usage patterns. These include:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li><strong>Essential Cookies:</strong> Required for authentication and basic functionality. These cannot be disabled without impairing Service functionality.</li>
              <li><strong>Preference Cookies:</strong> Remember your settings (e.g., theme, notification preferences).</li>
              <li><strong>Analytics Cookies:</strong> Used to understand how users interact with the Service. This data is aggregated and not used to identify you personally.</li>
            </ul>
            <p className="mt-3">
              You can manage cookie preferences through your browser settings. Disabling essential cookies may prevent you from using certain features of the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">9. Your Rights and Choices</h2>
            <p>Depending on your location, you may have the following rights regarding your personal data:</p>
            <ul className="list-disc pl-5 space-y-1.5 mt-3">
              <li><strong>Access:</strong> Request a copy of the personal information we hold about you.</li>
              <li><strong>Rectification:</strong> Request correction of inaccurate or incomplete personal information.</li>
              <li><strong>Erasure ("Right to be Forgotten"):</strong> Request deletion of your personal information, subject to certain legal exceptions. You may delete your account at any time from your Dashboard settings.</li>
              <li><strong>Data Portability:</strong> Request a machine-readable copy of your personal data in a structured, commonly used format.</li>
              <li><strong>Restriction:</strong> Request that we restrict processing of your personal data in certain circumstances.</li>
              <li><strong>Objection:</strong> Object to processing based on legitimate interests, including for direct marketing.</li>
              <li><strong>Withdraw Consent:</strong> Where processing is based on consent, withdraw that consent at any time without affecting the lawfulness of prior processing.</li>
              <li><strong>Opt-Out of Sale (CCPA):</strong> California residents have the right to opt out of the sale of personal information. We do not sell personal information.</li>
            </ul>
            <p className="mt-3">
              To exercise any of these rights, please contact us at the address below. We will respond within 30 days (or within the timeframe required by applicable law).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">10. Email Notifications</h2>
            <p>
              We send transactional and security-related emails (such as sign-in alerts, failed vault access notifications, and PIN reset codes) as necessary for the security and operation of your account. These cannot be fully opted out of while your account is active, as they are essential to account security.
            </p>
            <p className="mt-3">
              Optional notifications (streak reminders, challenge alerts, achievement emails) can be enabled or disabled at any time in your Dashboard under Email Notifications settings.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">11. Children's Privacy</h2>
            <p>
              InkForge is not directed to individuals under the age of 13 (or 16 in certain jurisdictions). We do not knowingly collect personal information from children. If we become aware that we have inadvertently collected personal data from a child without parental consent, we will take steps to delete that information promptly. If you believe we have collected data from a child, please contact us immediately.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">12. International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than your country of residence, including countries that may not provide the same level of data protection as your home country. Where required, we implement appropriate safeguards (such as Standard Contractual Clauses) to ensure adequate protection of your personal data when transferred internationally.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">13. Third-Party Links and Services</h2>
            <p>
              The Service may contain links to third-party websites, services, or resources (e.g., your verified social media profiles). We are not responsible for the privacy practices or content of those third parties. We encourage you to review their privacy policies before providing any personal information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">14. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or for other operational reasons. When we make material changes, we will notify you by updating the "Last updated" date at the top of this Policy and, where required by law, by providing additional notice (e.g., via email or a notice within the Service).
            </p>
            <p className="mt-3">
              Your continued use of the Service after the effective date of any updates constitutes your acceptance of the revised Privacy Policy.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-3">15. Contact Us</h2>
            <p>
              If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact:
            </p>
            <div className="mt-3 p-4 bg-muted/40 border border-border rounded-xl">
              <p className="font-medium text-foreground">Rivaan Kapoor — InkForge</p>
              <p className="mt-1">For privacy-related inquiries, please use the support channels available within the application.</p>
              <p className="mt-2 text-xs">
                If you are located in the EEA and believe your data protection rights have been violated, you have the right to lodge a complaint with your local data protection supervisory authority.
              </p>
            </div>
          </section>

        </div>
      </main>

      <footer className="border-t border-border/50 px-6 md:px-12 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground mt-10">
        <div className="flex items-center gap-2">
          <Feather className="w-3.5 h-3.5 text-sanctum-green" />
          <span className="font-medium text-foreground">InkForge</span>
        </div>
        <p>© {new Date().getFullYear()} Rivaan Kapoor. All rights reserved.</p>
      </footer>
    </div>
  );
}