"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

const CONSENT_KEY = "tiurl_analytics_consent";

export default function Analytics() {
  const [consent, setConsent] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      setConsent(saved === "accepted" || saved === "declined" ? saved : null);
    } catch {
      setConsent("declined");
    }
  }, []);

  function choose(value) {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // The preference still applies for the current page.
    }
    setConsent(value);
  }

  return (
    <>
      {consent === "accepted" && (
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/ztca5y0za7";
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "ztca5y0za7");`}
        </Script>
      )}
      {consent === null && (
        <aside className="analytics-consent" aria-label="Analytics preferences">
          <strong>Help improve TiURL</strong>
          <p>We use Microsoft Clarity to understand how people use the website and dashboard. Allow analytics cookies?</p>
          <div>
            <button className="analytics-accept" type="button" onClick={() => choose("accepted")}>Allow analytics</button>
            <button className="analytics-decline" type="button" onClick={() => choose("declined")}>Decline</button>
          </div>
        </aside>
      )}
    </>
  );
}
