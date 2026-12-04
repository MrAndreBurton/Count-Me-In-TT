import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MathLanguageLevelHome from "../components/mathLanguage/MathLanguageLevelHome";
import { getPlayableProfileMembership } from "../lib/membership";
import { canAccessFullDictionary, getMembershipPlanName } from "../lib/membershipAccess";

const skills = [
  ["+ − × ÷", "Operation Words", "Words that tell you to add, subtract, multiply or divide."],
  ["123", "Place Value Words", "Digits, value, rounding and number position."],
  ["½", "Fraction Words", "Parts, wholes and equal groups."],
  ["cm", "Measurement Words", "Length, mass, capacity, time and units."],
  ["△", "Geometry Words", "Shapes, angles, lines and space."],
  ["▥", "Data Words", "Tables, charts, graphs and averages."],
  ["✓", "Exam Instruction Words", "Find, calculate, estimate, explain and compare."],
  ["!", "Trap Words", "Words students often misread or misunderstand."]
];
export default function MathLanguageLevel1Home() {
  const [membershipState, setMembershipState] = useState({ loading: true, guest: false, profile: null, membership: null, error: "" });
  useEffect(() => {
    let isMounted = true;
    async function loadMembershipAccess() {
      try {
        const outcome = await getPlayableProfileMembership();
        if (!isMounted) return;
        setMembershipState({ loading: false, guest: outcome.guest, profile: outcome.profile, membership: outcome.membership, error: "" });
      } catch (error) {
        console.error("Math Language Level 1 home membership error:", error);
        if (!isMounted) return;
        setMembershipState({ loading: false, guest: false, profile: null, membership: null, error: error?.message || "Your membership access could not be loaded." });
      }
    }
    loadMembershipAccess();
    return () => { isMounted = false; };
  }, []);
  const hasFullAccess = canAccessFullDictionary(membershipState.membership);
  const plan = membershipState.guest ? "Guest Access" : getMembershipPlanName(membershipState.membership);
  const access = <><h2 id="mlh-access">Your learning access</h2><div aria-live="polite">
    {membershipState.loading ? <p>Checking your access…</p> : membershipState.error ? <p className="mlh-error">{membershipState.error}</p> : <><p className="mlh-kicker">{plan}</p><h3>{hasFullAccess ? "Full 200-word access" : "Start with the Top 50 SEA math words"}</h3><p>{hasFullAccess ? "All 200 words and 10, 25 and 40-word rounds are included in your access." : "Explore the Top 50 and practise with 10 or 25-word rounds. Term and annual membership unlock all 200 words and the 40-word mastery round."}</p>{!hasFullAccess && <Link className="mlh-button" to="/membership">View membership options</Link>}</>}
  </div></>;
  return <MathLanguageLevelHome level={1} title="Foundation Mathematics Language" audience="Primary / SEA" image="foundation.webp" description="Build the vocabulary you need to understand Primary and SEA mathematics questions." dictionaryDescription="Explore meanings, examples and essential mathematical instructions." challengeDescription="Practise key words, get instant feedback and review missed words." challengeLabel={membershipState.loading || membershipState.error ? "Explore challenges" : hasFullAccess ? "Start Level 1 Challenge" : "Start Free Challenge"} skills={skills} access={access}/>;
}
