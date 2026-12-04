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
const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];
const normalize = value => String(value ?? '').trim().toLowerCase();
const initial = item => {const first = normalize(item.term).charAt(0).toUpperCase(); return /^[A-Z]$/.test(first) ? first : '#';};
function rank(item, needle, getSearchText) {
  if (!needle) return 0;
  const term = normalize(item.term);
  if (term === needle) return 0;
  if (term.startsWith(needle)) return 1;
  if (term.includes(needle)) return 2;
  if (normalize(item.meaning ?? item.simpleMeaning).includes(needle)) return 3;
  return normalize(getSearchText(item)).includes(needle) ? 4 : Infinity;
}
export default function MathLanguageDictionaryWorkspace({items, getId, getSearchText, renderCard, playPath, playLabel='Start Challenge', emptyMessage='No matching mathematics words found.'}) {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('');
  const [letter,setLetter]=useState('');
  const [limit,setLimit]=useState(batch);
  const [alphabetOpen,setAlphabetOpen]=useState(false);
  const counts=useMemo(()=>{const map=new Map(); for(const item of items){if(item.category)map.set(item.category,(map.get(item.category)||0)+1);}return map;},[items]);
  const categories=useMemo(()=>[...counts.keys()].sort((a,b)=>a.localeCompare(b)),[counts]);
  const active=categories.includes(category)?category:'';
  const categoryItems=useMemo(()=>items.filter(x=>!active||x.category===active),[items,active]);
  const letters=useMemo(()=>new Set(categoryItems.map(initial)),[categoryItems]);
  const activeLetter=letters.has(letter)?letter:'';
  const filtered=useMemo(()=>{const needle=normalize(query);return categoryItems.filter(x=>!activeLetter||initial(x)===activeLetter).map(item=>({item,rank:rank(item,needle,getSearchText)})).filter(x=>Number.isFinite(x.rank)).sort((a,b)=>a.rank-b.rank||a.item.term.localeCompare(b.item.term,undefined,{sensitivity:'base'})).map(x=>x.item);},[categoryItems,activeLetter,query,getSearchText]);
  const choose=value=>{setCategory(value);setLetter('');setLimit(batch);};
  const chooseLetter=value=>{setLetter(value);setLimit(batch);};
  const clear=()=>{setQuery('');choose('');};
  const letterButtons=()=>['',...alphabet].filter(l=>l!=='#'||letters.has('#')).map(l=><button type="button" key={l} aria-label={l==='#'?'Other initial characters':l?`Words beginning with ${l}`:'All letters'} aria-pressed={activeLetter===l} disabled={Boolean(l&&!letters.has(l))} onClick={()=>chooseLetter(l)}>{l||'All'}</button>);
  return <section className="mld-workspace" aria-label="Browse dictionary">
    <div className="mld-toolbar"><label className="mld-search"><span>Search dictionary</span><input type="search" value={query} placeholder="Search a word, meaning or example…" onChange={e=>{setQuery(e.target.value);setLimit(batch);}} /></label><Link className="mld-action" to={playPath}>{playLabel} →</Link></div>
    <label className="mld-mobile-filter">Category<select value={active} onChange={e=>choose(e.target.value)}><option value="">All categories ({items.length})</option>{categories.map(c=><option key={c} value={c}>{c} ({counts.get(c)})</option>)}</select></label>
    <div className="mld-layout"><aside className="mld-sidebar" aria-label="Dictionary categories"><h2>Categories</h2>{['',...categories].map(c=><button type="button" key={c} aria-pressed={active===c} onClick={()=>choose(c)}><span>{c||'All words'}</span><span className="mld-count">{c?counts.get(c):items.length}</span></button>)}</aside>
    <div className="mld-results">
      <div className="mld-alphabet"><button className="mld-alphabet-toggle" type="button" aria-expanded={alphabetOpen} onClick={()=>setAlphabetOpen(v=>!v)}>Browse alphabetically · {activeLetter||'All'} <span aria-hidden="true">{alphabetOpen?'−':'+'}</span></button><p className="mld-alphabet-heading">Browse alphabetically</p><div className={`mld-letters ${alphabetOpen?'mld-letters-open':''}`} role="group" aria-label="Filter by initial letter">{letterButtons()}</div></div>
      <div className="mld-resultbar"><p role="status" aria-atomic="true">Showing {Math.min(limit,filtered.length)} of {filtered.length} matching words · {items.length} available</p>{(query||active||activeLetter)&&<button type="button" onClick={clear}>Clear filters</button>}</div>
      {(query.trim()||active||activeLetter)&&<p className="mld-filter-summary">{[query.trim()?`Search: “${query.trim()}”`:'',active,activeLetter?`Initial: ${activeLetter}`:''].filter(Boolean).join(' · ')}</p>}
      {filtered.length?<div className="mld-grid">{filtered.slice(0,limit).map(item=><div className="mld-result" key={getId(item)}>{renderCard(item)}</div>)}</div>:<div className="mld-empty"><p>{emptyMessage}</p><button type="button" onClick={clear}>Clear filters</button></div>}
      {limit<filtered.length&&<button className="mld-more" type="button" onClick={()=>setLimit(n=>n+batch)}>Load more words ({Math.min(batch,filtered.length-limit)})</button>}</div></div>
  </section>;
}
