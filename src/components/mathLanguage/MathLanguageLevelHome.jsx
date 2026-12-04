import { Link } from "react-router-dom";
import SiteHeader from "../layout/SiteHeader";
import MathLanguageFooter from "./MathLanguageFooter";
import MathLanguageLevelNav from "./MathLanguageLevelNav";
import ScrollToTopButton from "./ScrollToTopButton";
import "./MathLanguageLevelHome.css";

export default function MathLanguageLevelHome({ level, title, audience, image, description, dictionaryDescription, challengeDescription, skills, access, challengeLabel = "Choose a challenge" }) {
  const path = `/math-language/level-${level}`;
  return <div className="min-h-screen bg-white">
    <SiteHeader />
    <main className="ml-level-home"><div className="mlh-container">
      <MathLanguageLevelNav currentLevel={`level-${level}`} compact />
      <section className="mlh-hero">
        <div className="mlh-hero-copy"><p className="mlh-kicker">Mathematics Language · Level {level} · {audience}</p><h1>{title}</h1><p>{description}</p></div>
        <img src={`/images/math-language/${image}`} alt="" fetchPriority="high" />
      </section>
      <section className="mlh-section" aria-labelledby="mlh-pathways"><h2 id="mlh-pathways">Learn &amp; Practise</h2>
        <div className="mlh-pathways">
          <article className="mlh-pathway"><div className="mlh-summary"><img src="/images/math-language/dictionary.webp" alt="" loading="lazy"/><div><p className="mlh-kicker">Learn</p><h3>Mathematics Dictionary</h3><p>{dictionaryDescription}</p></div></div><Link className="mlh-button" to={`${path}/dictionary`}>Browse Dictionary →</Link></article>
          <article className="mlh-pathway mlh-dark"><div className="mlh-summary"><img src="/images/math-language/challenge.webp" alt="" loading="lazy"/><div><p className="mlh-kicker">Practise</p><h3>Language Challenge</h3><p>{challengeDescription}</p></div></div><Link className="mlh-button mlh-yellow" to={`${path}/play`}>{challengeLabel} →</Link></article>
        </div>
      </section>
      <section className="mlh-section" aria-labelledby="mlh-skills"><h2 id="mlh-skills">What you'll learn</h2><div className="mlh-skills">{skills.map(([icon,name,detail])=><article key={name}><span aria-hidden="true">{icon}</span><div><h3>{name}</h3><p>{detail}</p></div></article>)}</div></section>
      <section className="mlh-section mlh-access" aria-labelledby="mlh-access">{access}</section>
      <Link className="mlh-back" to="/math-language">← Choose another learning level</Link>
    </div></main><ScrollToTopButton compact/><MathLanguageFooter/>
  </div>;
}
