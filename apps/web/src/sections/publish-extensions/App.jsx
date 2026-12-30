"use client";
import {useEffect,useRef,useState} from 'react';
import DiskArt from './DiskArt';
const Arrow=()=> <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.25 3.75h6m0 0v6m0-6-8.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
export default function App(){
 const art=useRef(null);const [active,setActive]=useState(false);
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setActive(entry.intersectionRatio>=.999),{threshold:[0,1]});observer.observe(art.current);return()=>observer.disconnect()},[]);
 return <main className="publish-section"><div className="grid">
 <div className="side left"/><div ref={art} className={`art ${active?'active':''}`}><span className="caption">FIG_06</span><DiskArt/></div>
 <a className="publish link" href="https://developers.raycast.com/basics/prepare-an-extension-for-store"><Arrow/><div><h1>Publish to the Store</h1><p>Submit your extension to the Raycast Store and share it with thousands of users.</p></div></a><div className="side right"/>
 <div className="row2 c1"/><div className="row2 c2"/><a className="get-started link" href="https://developers.raycast.com/basics/getting-started"><span>Get started</span><Arrow/></a><div className="row2 c4"/><div className="row2 c5"/>
 {[1,2,3,4,5].map(c=><div key={c} className={`bottom c${c}`}/>)}
 </div><div className="fade-x"/><div className="fade-y"/></main>
}
