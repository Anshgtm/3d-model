"use client";
import {useEffect, useRef, useState} from 'react';
import diagram from './diagramRaw.js';
import './style.css';

export default function App(){
  const figure = useRef(null);
  const [entered,setEntered] = useState(false);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){requestAnimationFrame(()=>setEntered(true));observer.disconnect();}},{threshold:0.15});
    observer.observe(figure.current);return ()=>observer.disconnect();
  },[]);
  return <main className="api-introduction">
    <div className="grid-lines" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="intro-grid">
      <div className="title-cell"><h1>Build the perfect tools.</h1></div>
      <a className="docs-card" href="https://developers.raycast.com/">
        <p>Our extension API is designed to allow anyone with web development skills to unleash the power of Raycast.</p>
        <span className="docs-label">Read the docs<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6.25 3.75h6m0 0v6m0-6-8.5 8.5"/></svg></span>
      </a>
      <div ref={figure} className={`figure ${entered?'entered':''}`} role="img" aria-label="Exploded diagram of the Raycast extension interface: action bar, search bar, selected item and list content.">
        <span className="caption">FIG_01</span><div className="diagram" dangerouslySetInnerHTML={{__html:diagram}}/>
      </div>
    </div>
    <div className="fade-x" aria-hidden="true"/>
  </main>
}
