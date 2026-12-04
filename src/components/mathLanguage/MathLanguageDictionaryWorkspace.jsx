import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './MathLanguageDictionaryWorkspace.css';

const levels = ['Foundation', 'Secondary', 'CSEC'];
const audiences = ['Primary / SEA', 'Forms 1–3', 'CSEC Mathematics'];
const descriptions = ['Understand the words behind the questions.', 'Explore meanings, examples and mathematical connections.', 'Recognise, distinguish and apply mathematical concepts.'];
const batch = 24;
export function DictionaryHeader({ level, access }) {
  return <div className="mld-header">
    <Link className="mld-back" to="/math-language">← Mathematics Language</Link>
    <nav className="mld-levels" aria-label="Dictionary levels">{levels.map((name, i) => <Link key={name} to={`/math-language/level-${i+1}/dictionary`} aria-current={level===i+1?'page':undefined}>{name}</Link>)}</nav>
    <section className="mld-hero"><div><p className="mld-kicker">Level {level} · {audiences[level-1]}</p><h1>Mathematics Dictionary</h1><p>{descriptions[level-1]}</p>{access && <p className="mld-access">{access}</p>}</div><img src="/images/math-language/dictionary.webp" alt="" /></section>
    <Link className="mld-back" to={`/math-language/level-${level}`}>← {levels[level-1]} home</Link>
  </div>;
}
export default function MathLanguageDictionaryWorkspace({items, getId, getSearchText, renderCard, playPath, playLabel='Start Challenge', emptyMessage='No matching mathematics words found.'}) {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('');
  const [limit,setLimit]=useState(batch);
  const categories=useMemo(()=>Array.from(new Set(items.map(x=>x.category).filter(Boolean))).sort((a,b)=>a.localeCompare(b)),[items]);
  const active=categories.includes(category)?category:'';
  const filtered=useMemo(()=>{const needle=query.trim().toLowerCase();return items.filter(x=>(!active||x.category===active)&&getSearchText(x).toLowerCase().includes(needle)).sort((a,b)=>a.term.localeCompare(b.term,undefined,{sensitivity:'base'}));},[items,active,query,getSearchText]);
  const choose=(value)=>{setCategory(value);setLimit(batch);};
  const clear=()=>{setQuery('');choose('');};
  return <section className="mld-workspace" aria-label="Browse dictionary">
    <div className="mld-toolbar"><label className="mld-search"><span>Search dictionary</span><input type="search" value={query} placeholder="Search a word, meaning or example…" onChange={e=>{setQuery(e.target.value);setLimit(batch);}} /></label><Link className="mld-action" to={playPath}>{playLabel} →</Link></div>
    <label className="mld-mobile-filter">Category<select value={active} onChange={e=>choose(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <div className="mld-layout"><aside className="mld-sidebar" aria-label="Dictionary categories"><h2>Categories</h2>{['',...categories].map(c=><button type="button" key={c} aria-pressed={active===c} onClick={()=>choose(c)}>{c||'All words'}</button>)}</aside>
    <div className="mld-results"><div className="mld-resultbar"><p role="status">Showing {Math.min(limit,filtered.length)} of {filtered.length} matching words · {items.length} available</p>{(query||active)&&<button type="button" onClick={clear}>Clear filters</button>}</div>
    {filtered.length?<div className="mld-grid">{filtered.slice(0,limit).map(item=><div className="mld-result" key={getId(item)}>{renderCard(item)}</div>)}</div>:<div className="mld-empty"><p>{emptyMessage}</p><button type="button" onClick={clear}>Clear filters</button></div>}
    {limit<filtered.length&&<button className="mld-more" type="button" onClick={()=>setLimit(n=>n+batch)}>Load more words</button>}</div></div>
  </section>;
}
