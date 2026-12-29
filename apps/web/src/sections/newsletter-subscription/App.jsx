"use client";
import { useState } from 'react';

export default function App() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(false);
  const [message, setMessage] = useState('');
  function submit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(true);
      setMessage('');
      return;
    }
    setMessage('Demo only — no subscription was sent.');
  }
  return <main className="section">
    <section className="newsletter" aria-label="Newsletter subscription">
      <div className="intro">
        <h1>Subscribe to our newsletter.</h1>
        <p>Get product updates and news in your inbox. No spam.</p>
      </div>
      <form className="subscription-form" onSubmit={submit} noValidate>
        <div className="field">
          <input className={`email ${error ? 'invalid' : ''}`} aria-label="Email address" aria-invalid={error} aria-describedby={error ? 'email-error' : undefined} placeholder="grace@bugfree.com" autoComplete="email" value={email} onChange={e => {setEmail(e.target.value); setError(false); setMessage('');}} />
          {error && <div id="email-error" className="error" role="alert">Email Address is invalid</div>}
        </div>
        <div className="submit-wrap">
          <button type="submit">Subscribe</button><span className="glow" aria-hidden="true" />
        </div>
        <span className="consent">Get Raycast’s monthly newsletter with product updates and news. Read our <a href="https://www.raycast.com/privacy">privacy policy</a> to learn how your email is used. You can withdraw consent and unsubscribe at any time.</span>
        {message && <span className="demo-message" role="status">{message}</span>}
      </form>
    </section>
  </main>;
}
