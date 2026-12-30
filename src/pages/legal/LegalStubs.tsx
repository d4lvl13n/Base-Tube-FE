// src/pages/legal/LegalStubs.tsx
//
// Real, accurate legal pages for BaseTube (privacy / terms / refund). These are
// operative policies describing what the product actually does, and include the
// YouTube API Services disclosures required for Google OAuth verification.
// NOTE (for the team, not the public page): have counsel review before scaling.
//
// LEGAL DRAFT — NOT REVIEWED BY COUNSEL — must be validated by the owner before pass sales are switched on
// (applies to the "Passes and creators" section of the Privacy Policy below; the pass Terms of Sale and
// Creator Pass Terms live in ./PassLegalPages.tsx).

import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

const UPDATED = '28 October 2026';
export const CONTACT = 'support@base.tube';

export const Shell: React.FC<{ title: string; updated?: string; children: React.ReactNode }> = ({
  title,
  updated = UPDATED,
  children,
}) => {
  const { hash } = useLocation();
  // Pages load lazily, so the browser cannot jump to "#section" by itself.
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    target?.scrollIntoView();
  }, [hash]);

  return (
    <div className="min-h-screen bg-[#09090B] text-gray-300">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Link to="/" className="text-sm text-gray-500 hover:text-white transition-colors">
          ← Back to BaseTube
        </Link>
        <h1 className="text-3xl font-bold text-white mt-6 mb-2">{title}</h1>
        <p className="text-xs text-gray-500 mb-8">Last updated: {updated}</p>
        <div className="space-y-6 leading-relaxed">{children}</div>
        <div className="mt-12 pt-6 border-t border-gray-800 text-xs text-gray-600 flex flex-wrap gap-4">
          <Link to="/privacy" className="hover:text-white">Privacy</Link>
          <Link to="/terms" className="hover:text-white">Terms</Link>
          <Link to="/refund" className="hover:text-white">Refunds</Link>
          <Link to="/terms/content-passes" className="hover:text-white">Content Pass Terms of Sale</Link>
          <Link to="/terms/creator-passes" className="hover:text-white">Creator Pass Terms</Link>
        </div>
      </div>
    </div>
  );
};

export const Section: React.FC<{ heading: string; id?: string; children: React.ReactNode }> = ({ heading, id, children }) => (
  <section id={id} className={id ? 'scroll-mt-8' : undefined}>
    <h2 className="text-lg font-semibold text-white mb-2">{heading}</h2>
    <div className="text-sm text-gray-400 space-y-2">{children}</div>
  </section>
);

const A: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#fa7517] hover:underline">
    {children}
  </a>
);

// ─────────────────────────────────────────────────────────────────────────────
// PRIVACY
// ─────────────────────────────────────────────────────────────────────────────
export const PrivacyPage: React.FC = () => (
  <Shell title="Privacy Policy" updated="30 December 2026">
    <p className="text-sm text-gray-400">
      This Privacy Policy explains how BaseTube (“BaseTube”, “we”, “us”) collects, uses, and
      protects your information when you use our website and tools at beta.base.tube, including the
      Channel Packaging Audit and AI thumbnail tools (the “Service”). If you do not agree with this
      policy, please do not use the Service.
    </p>

    <Section heading="1. Information we collect">
      <p><strong>Account data.</strong> When you sign in, we receive basic account information (such as your email and a user identifier) from our authentication provider, Clerk, or from a connected Web3 wallet.</p>
      <p><strong>Content you submit.</strong> Channel URLs/handles, video titles, thumbnails, and prompts you provide or that we retrieve to produce your audit or generated images.</p>
      <p><strong>Reference photos and files.</strong> Faces, logos, products, style images and scripts you upload are used to carry out the generation, editing or review you request. The selected references and prompt may be sent to the AI provider used for that action. Saved projects and uploaded assets remain associated with your account; you can request their deletion as described below.</p>
      <p><strong>Google / YouTube data (only if you connect your channel).</strong> See Section 2.</p>
      <p><strong>Usage &amp; device data.</strong> Log data, feature usage, and basic device/browser information used to operate and secure the Service.</p>
      <p><strong>Payment metadata.</strong> If you purchase credits, our payment processor (Stripe) handles your card details; we receive only transaction metadata (e.g., status, amount, last-4). We never store full card numbers.</p>
    </Section>

    <Section heading="2. YouTube API Services (Google data)">
      <p>
        Parts of the Service use <strong>YouTube API Services</strong>. By connecting your YouTube
        channel, you authorize BaseTube to access certain Google/YouTube data on your behalf. By
        using those features you also agree to the{' '}
        <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>, and Google’s use of
        data is governed by the <A href="https://policies.google.com/privacy">Google Privacy Policy</A>.
      </p>
      <p><strong>What we access (read-only):</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Your channel’s public details and video list (via the <code>youtube.readonly</code> scope) — used to identify your channel and the videos to audit.</li>
        <li>Your YouTube Analytics for your own channel (via the <code>yt-analytics.readonly</code> scope) — metrics such as impressions, click-through rate, watch time, and traffic sources — used solely to produce your personalized packaging audit.</li>
      </ul>
      <p><strong>How we use it.</strong> This data is used only to generate the audit, insights, and fixes we show you. We do <strong>not</strong> sell it, use it for advertising, or share it with third parties except the sub-processors in Section 4 strictly to provide the Service.</p>
      <p><strong>Retention &amp; deletion.</strong> We retain your connected-channel data only while your authorization is active and as needed to provide the Service and your audit history. Disconnecting starts deletion of data obtained through Google; account deletion removes the remaining audit/import data. Creator-uploaded CSV metrics are independent of the Google grant and remain until you delete your account or request their deletion.</p>
      <p>
        <strong>Revoking access.</strong> You can revoke BaseTube’s access to your Google data at any
        time via your{' '}
        <A href="https://myaccount.google.com/permissions">Google Account permissions</A> page
        (Security → Third-party apps &amp; services). Revoking access stops future data access; to
        also delete data already stored, disconnect YouTube inside BaseTube or contact us at {CONTACT}.
      </p>
    </Section>

    <Section heading="3. How we use your information">
      <ul className="list-disc pl-5 space-y-1">
        <li>To provide, operate, and improve the audit and thumbnail tools.</li>
        <li>To process payments and manage your credits.</li>
        <li>To secure the Service and prevent abuse.</li>
        <li>To communicate service and (opt-in only) marketing messages.</li>
      </ul>
    </Section>

    <Section heading="4. Sub-processors we share data with">
      <p>We use trusted providers strictly to run the Service:</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>Clerk</strong> — authentication.</li>
        <li><strong>Stripe</strong> — payments.</li>
        <li><strong>OpenAI, xAI (Grok), and Google (Gemini)</strong> — AI analysis and image generation. Depending on the feature, prompts may include thumbnails, titles, and coarse relationships derived locally from your analytics. Channel Audit does not send your Google credentials or exact private analytics values to the synthesis model.</li>
        <li><strong>Third-party YouTube data providers</strong> — to fetch public channel/video information for niche examples.</li>
      </ul>
      <p>These providers act on our behalf and are bound to protect your data.</p>
    </Section>

    <Section heading="5. Marketing communications & consent">
      <p>Marketing email is opt-in only. Every marketing message includes an unsubscribe link, and you can opt out at any time. Service and transactional messages (e.g., receipts) are not marketing.</p>
    </Section>

    <Section heading="6. Data retention">
      <p>We keep personal data for as long as your account is active or as needed to provide the Service, comply with legal obligations, resolve disputes, and enforce our agreements. You can delete your account and associated data as described below.</p>
    </Section>

    <Section heading="7. Your rights (access, deletion, revocation, portability)">
      <p>You may request access to, correction of, or deletion of your personal data, and you may withdraw consent or disconnect your YouTube channel at any time. To exercise these rights, email {CONTACT}. To revoke Google access directly, use your{' '}
        <A href="https://myaccount.google.com/permissions">Google Account permissions</A> page.</p>
    </Section>

    <Section heading="8. Cookies & analytics">
      <p>We use essential cookies to keep you signed in and to operate the Service, and limited analytics to understand usage and improve the product.</p>
    </Section>

    <Section heading="9. Children">
      <p>The Service is not directed to children under 13 (or the minimum age required in your country), and we do not knowingly collect their data.</p>
    </Section>

    <Section heading="10. Changes to this policy">
      <p>We may update this policy from time to time. Material changes will be reflected by the “Last updated” date above and, where appropriate, additional notice.</p>
    </Section>

    <Section heading="11. Passes and creators" id="passes-and-creators">
      <p>
        This section applies when you look at or buy a Content Pass (one of a limited number of passes, owned by its holder, that gives access to a creator’s videos). The
        creator who sells the pass is a separate party from BaseTube. The rules below are enforced by BaseTube’s
        servers, not only by what the screens show.
      </p>
      <p><strong>What the creator sees when you buy one of their passes:</strong></p>
      <ul className="list-disc pl-5 space-y-1">
        <li>That you bought the pass, which pass, when, and how much they received from it.</li>
        <li>Whether your access is active, refunded or disputed, and whether you are a new or returning buyer.</li>
        <li>For each of their passes you own, whether you have opened each video (for example “opened 3 of 5 videos” or “not opened yet”). “Opened” means BaseTube gave you a link to play it; it does not say how long you watched.</li>
        <li>Your display name.</li>
        <li>What you write in the discussion of their pass, with your picture and your member number.</li>
        <li>How many people downloaded each file of their pass, as a total only, not who.</li>
        <li>Your email address, only for purchases made after you were shown this at checkout, and only if your account has a real email address (wallet-only accounts do not).</li>
        <li>A general label for where you came from before buying (for example YouTube, Instagram, Google search, a newsletter, or “Direct”) and the campaign name in the link, if there was one.</li>
      </ul>
      <p><strong>What the creator never sees:</strong> your card or bank details, the exact dates and times you played videos, your IP address, your device or browser details, the full address of the page you came from, or anything about you if you looked at a pass page without buying. Page visits and abandoned checkouts are shown to creators only as totals.</p>
      <p><strong>What other holders of the same pass see:</strong> your display name, your picture, your member number and the messages you write in the discussion. They never see your email address, your viewing progress, your downloads or your purchase. Your member number is not shown outside the pass.</p>
      <p><strong>Emails about a pass you hold.</strong> BaseTube emails you when the creator adds something to your pass or answers you in the discussion. You can stop these emails for each pass.</p>
      <p><strong>Emails from the creator.</strong> A creator may email you about new releases only if you ticked the optional box at checkout allowing that creator to do so. It is unticked unless you tick it, and buying never depends on it. You can withdraw it at any time in <Link className="text-[#fa7517] hover:underline" to="/profile/passes">My Passes</Link>, under “Creators who can email you”, or by writing to {CONTACT}. Once withdrawn, the creator no longer sees you as someone they can contact, and their customer export no longer includes your email address. A creator who already copied your address outside BaseTube is responsible for honouring your withdrawal.</p>
      <p><strong>How we know where buyers came from.</strong> When you arrive on BaseTube, your browser keeps a small record of how you arrived (the campaign tags in the link, the website you came from, the page you landed on and when) for 30 days, plus a random visitor number that is not linked to your name, email or account. This is stored in your browser only, not in a cookie, and nothing is sent until you open a pass page or start a pass checkout. When you open a pass page we count the visit; we keep only daily totals per pass and per source, not a record of each visitor. If your browser sends a “Do Not Track” or “Global Privacy Control” signal, none of this is recorded or sent.</p>
    </Section>

    <Section heading="12. Contact">
      <p>Questions or requests: <a className="text-[#fa7517] hover:underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </Section>
  </Shell>
);

// ─────────────────────────────────────────────────────────────────────────────
// TERMS
// ─────────────────────────────────────────────────────────────────────────────
export const TermsPage: React.FC = () => (
  <Shell title="Terms of Service">
    <p className="text-sm text-gray-400">
      These Terms govern your use of BaseTube’s website and tools at beta.base.tube (the “Service”).
      By using the Service, you agree to these Terms.
    </p>

    <Section heading="1. Eligibility & accounts">
      <p>You must be able to form a binding contract and comply with all applicable laws. You are responsible for activity under your account and for keeping your credentials secure.</p>
    </Section>

    <Section heading="2. The Service">
      <p>BaseTube provides a Channel Packaging Audit (analysis of your recent thumbnails and titles, with feedback and suggested fixes) and AI-assisted thumbnail tools. The audit produces <strong>observations, hypotheses, and suggested tests</strong> — it does <strong>not</strong> predict click-through rate and makes <strong>no guarantee of views, CTR, or growth</strong>. Outcomes depend on many factors outside our control.</p>
    </Section>

    <Section heading="3. Connecting your YouTube channel">
      <p>If you connect your channel, you authorize us to access read-only YouTube data and Analytics as described in our <Link className="text-[#fa7517] hover:underline" to="/privacy">Privacy Policy</Link>, and you agree to the <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>. You may disconnect at any time via your Google Account permissions.</p>
    </Section>

    <Section heading="4. Credits & payments">
      <p>Generating, editing and reviewing thumbnails can consume credits. You can buy credits through a recurring monthly or yearly subscription, or as a one-time pack, using Stripe. The selected plan, price, billing period and included credits are shown on our <Link className="text-[#fa7517] hover:underline" to="/ai-thumbnails/pricing">Pricing page</Link> and at checkout. Credits are consumed per action; the price is shown before you start it.</p>
      <p><strong>Welcome credits.</strong> When available, a verified email account can receive a one-time grant of free credits, subject to eligibility and anti-abuse limits. These credits expire 30 days after the grant. No card is required and the grant never converts to a paid subscription.</p>
      <p><strong>Existing Stripe trials.</strong> When an eligible account chooses a free trial, checkout shows its duration, included allowance, payment method requirement and the charge that follows. A trial does not mean unlimited generation. Unless you cancel before the trial ends, the selected subscription starts charging at the price and billing period confirmed at checkout.</p>
      <p><strong>Renewal and cancellation.</strong> Subscriptions renew automatically until cancelled. You can manage or cancel your subscription from the billing section of your account, which opens Stripe's billing portal. One-time credit packs do not start a subscription. See our <Link className="text-[#fa7517] hover:underline" to="/refund">Refund Policy</Link> for refund requests.</p>
    </Section>

    <Section heading="5. Acceptable use">
      <p>Do not use the Service to violate the law or others’ rights, to infringe intellectual property, to generate deceptive or harmful content, to impersonate others, or to interfere with or abuse the Service or its providers (including YouTube).</p>
    </Section>

    <Section heading="6. Intellectual property & generated content">
      <p>You retain rights to the inputs you provide. Subject to these Terms and your payment, you may use the images the Service generates for you. You are responsible for ensuring your inputs and use of outputs comply with applicable rights and platform policies.</p>
    </Section>

    <Section heading="7. Disclaimers & limitation of liability">
      <p>The Service is provided “as is”, without warranties of any kind, and without any guarantee of results. To the maximum extent permitted by law, BaseTube is not liable for indirect, incidental, or consequential damages, and our total liability is limited to the amounts you paid us in the 3 months before the claim.</p>
    </Section>

    <Section heading="8. Termination">
      <p>You may stop using the Service at any time. We may suspend or terminate access for violations of these Terms or to protect the Service.</p>
    </Section>

    <Section heading="9. Changes to these Terms">
      <p>We may update these Terms; material changes are indicated by the “Last updated” date. Continued use after changes constitutes acceptance.</p>
    </Section>

    <Section heading="10. Contact">
      <p><a className="text-[#fa7517] hover:underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </Section>
  </Shell>
);

// ─────────────────────────────────────────────────────────────────────────────
// REFUND
// ─────────────────────────────────────────────────────────────────────────────
export const RefundPage: React.FC = () => (
  <Shell title="Refund Policy">
    <Section heading="1. Credits and subscriptions">
      <p>Credits can be included in a recurring monthly or yearly subscription, or purchased as a one-time pack. Credits are added to your balance and consumed as you use paid features.</p>
      <p>For free-trial charges, subscription renewal and cancellation details, see the <Link className="text-[#fa7517] hover:underline" to="/terms">Credits &amp; payments section of our Terms</Link>. You can manage or cancel a subscription from your account's billing section, which opens Stripe's billing portal. To request a refund, follow the steps below.</p>
    </Section>
    <Section heading="2. Consumed vs. unused credits">
      <p><strong>Consumed credits</strong> (an audit or generation that ran) are non-refundable, because the underlying processing and provider costs were incurred. <strong>Unused credits</strong> may be eligible for a refund within 14 days of purchase if the feature failed to deliver due to a fault on our side.</p>
    </Section>
    <Section heading="3. How to request a refund">
      <p>Email {CONTACT} with your account and the transaction reference. We review requests promptly and, where granted, refund to your original payment method via Stripe.</p>
    </Section>
    <Section heading="4. Chargebacks & disputes">
      <p>If you believe a charge is incorrect, please contact us first — we’ll usually resolve it faster than a bank dispute. Fraudulent chargebacks may result in suspension.</p>
    </Section>
    <Section heading="5. Contact">
      <p><a className="text-[#fa7517] hover:underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
    </Section>
  </Shell>
);

export default { TermsPage, PrivacyPage, RefundPage };
