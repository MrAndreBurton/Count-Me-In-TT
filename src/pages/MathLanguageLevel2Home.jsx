import MathLanguageLevelHome from "../components/mathLanguage/MathLanguageLevelHome";
const skills = [
  [
    "Aa",
    "Meanings",
    "Understand mathematical vocabulary."
  ],
  [
    "=",
    "Examples",
    "Recognise concepts in mathematical examples."
  ],
  [
    "≠",
    "Distinctions",
    "Tell similar ideas apart."
  ],
  [
    "↔",
    "Connections",
    "Connect related mathematical ideas."
  ]
];
export default function MathLanguageLevel2Home() {
  return <MathLanguageLevelHome level={2} title="Secondary Mathematics Language" audience="Forms 1–3" image="secondary.webp" description="Recognise mathematical ideas, understand their meanings and make connections." dictionaryDescription="Explore 199 terms across seven learning areas, with examples and connections where available." challengeDescription="Choose from four modes and complete a 10-question round." skills={skills} access={<><h2 id="mlh-access">Learning access</h2><p>A free account is required to explore this dictionary. Sign in or create an account when prompted to access the dictionary and save your learning progress.</p></>}/>;
}
