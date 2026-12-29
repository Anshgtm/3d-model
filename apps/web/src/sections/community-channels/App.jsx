"use client";
const channels = [
  { name: 'Slack', count: '37k members', icon: 'slack.svg', description: 'Get the inside track on new features and learn how other people use Raycast.', action: 'Join', href: 'https://www.raycast.com/community' },
  { name: 'X/Twitter', count: '90k followers', icon: 'x.svg', description: 'Keep up to date with the latest releases, features and improvements.', action: 'Follow', href: 'https://twitter.com/raycast' },
];
function Arrow() {
  return <svg fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.75 4.75 13.25 8m0 0-3.5 3.25M13.25 8H2.75" /></svg>;
}
export default function App() {
  return <main className="community" aria-labelledby="community-title">
    <img className="community-background" src="https://assets.21st.dev/42nd/studio/1495c66cf8efd48317a300d3030586cef281909d39a57e746d1b92581a866d93/assets/community.png" alt="" />
    <div className="socials">
      <div className="section-title"><h2 id="community-title">Stay in the loop.</h2><p>Join the community and learn how other people get the most out of Raycast.</p></div>
      {channels.map(channel => <a className="social-card" href={channel.href} target="_blank" rel="noreferrer" key={channel.name}>
        <div className="card-header"><img className="channel-icon" src={'https://assets.21st.dev/42nd/studio/1495c66cf8efd48317a300d3030586cef281909d39a57e746d1b92581a866d93/assets/' + channel.icon} alt="" /><h3>{channel.name}</h3><span className="member-count">{channel.count}</span></div>
        <p>{channel.description}</p><span className="join">{channel.action}<Arrow /></span>
      </a>)}
    </div>
  </main>;
}
