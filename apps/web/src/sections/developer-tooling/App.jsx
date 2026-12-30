"use client";
import React, {useEffect, useState} from 'react';
import batterySvg from './batteryRaw.js';

export default function App() {
  const [active, setActive] = useState(false);
  useEffect(() => { const timer=setTimeout(()=>setActive(true), 100); return ()=>clearTimeout(timer); }, []);
  return <main className="developer-tooling" aria-label="Developer tooling">
    <div className="row">
      <a className="tooling-link" href="https://developers.raycast.com/information/tools/cli">
        <svg className="external-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.25 3.75h6m0 0v6m0-6-8.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <div><h1>Batteries included</h1><p>A strongly typed API, hot-reloading and modern tooling that make it a blast to work with.</p></div>
      </a>
      <div className={`illustration ${active?'active':''}`} role="img" aria-label="A blue battery slots into a developer tooling battery charger">
        <span className="caption">FIG_05</span>
        <div className="battery-art" dangerouslySetInnerHTML={{__html:batterySvg}} />
      </div>
    </div>
  </main>;
}
