export const metadata = {
  title: "Payment confirmation · tiurl.in",
  description: "TiURL payment authorization and subscription confirmation.",
  robots: { index: false, follow: false },
};

function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="10.6" strokeWidth="1.4" />
      <g strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" transform="translate(12 12) scale(0.6) translate(-12 -12)">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </g>
    </svg>
  );
}

export default function PaymentSuccessPage() {
  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <a className="brand" href="/"><Logo /><span className="brand-name">TIURL.IN</span></a>
          <div className="nav-links"><a className="nav-cta" href="/#account">account</a></div>
        </div>
      </nav>
      <main className="legal-page">
        <header className="legal-hero">
          <div className="kicker">payment confirmation</div>
          <h1>Checkout submitted.</h1>
          <p>Your payment provider is confirming the subscription.</p>
        </header>
        <div className="legal-intro payment-confirmation">
          <h2>What happens next?</h2>
          <p>
            Your TiURL plan activates after the provider confirms the subscription through a signed
            webhook. This can take a short time. Return to your account to check the active plan.
          </p>
          <p>If checkout was not completed, you can return to Pricing and start again.</p>
          <div className="docs-actions">
            <a className="btn btn-solid" href="/#account">check my account</a>
            <a className="btn" href="/#pricing">back to pricing</a>
            <a className="btn" href="/docs#payments">payment documentation</a>
          </div>
        </div>
      </main>
      <footer className="legal-footer">
        <span>Questions? <a href="mailto:help@tiurl.in">help@tiurl.in</a></span>
        <a href="/">Return to tiurl.in</a>
      </footer>
    </>
  );
}
