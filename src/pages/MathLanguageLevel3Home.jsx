import MathLanguageLevelHome from "../components/mathLanguage/MathLanguageLevelHome";
const skills = [
  [
    "Aa",
    "Concepts",
    "Recognise and name mathematical ideas."
  ],
  [
    "≠",
    "Distinctions",
    "Distinguish closely related concepts."
  ],
  [
    "∴",
    "Clues",
    "Identify the strongest mathematical clue."
  ],
  [
    "!",
    "Mistakes",
    "Recognise common mathematical misunderstandings."
  ]
];
export default function MathLanguageLevel3Home() {
  return <MathLanguageLevelHome level={3} title="CSEC Mathematics Language" audience="CSEC Mathematics" image="csec.webp" description="Recognise, distinguish and apply mathematical concepts in CSEC-level contexts." dictionaryDescription="Explore 95 concepts with examples, distinctions and deeper clues where available." challengeDescription="Apply your understanding in 10-question rounds across different modes." skills={skills} access={<><h2 id="mlh-access">Learning access</h2><p>A free account is required to explore this dictionary. Sign in or create an account when prompted to access the dictionary and save your learning progress. CSEC examination-command language is separate from this dictionary.</p></>}/>;
}
