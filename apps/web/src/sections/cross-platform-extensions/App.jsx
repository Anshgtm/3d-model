"use client";
import Computer from './Computer';
export default function App(){
  return <main className="cross-platform" aria-label="Cross-platform extensions">
    <div className="edge" />
    <div className="illustration">
      <span className="caption">FIG_02</span>
      <Computer />
    </div>
    <a className="feature-link" href="https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast">
      <svg className="arrow" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6.25 3.75h6m0 0v6m0-6-8.5 8.5"/></svg>
      <div><h1>Cross-platform</h1><p>Build your extension once and make it available to Raycast users on both macOS and Windows.</p></div>
    </a>
    <div className="edge" />
    <div className="fade left"/><div className="fade right"/>
  </main>;
}
