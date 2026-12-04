import {
  useEffect,
  useMemo,
  useState,
} from "react";

import MathLanguageDictionaryWorkspace, { DictionaryHeader } from "../components/mathLanguage/MathLanguageDictionaryWorkspace";
import { Link } from "react-router-dom";

import { mathLanguageTerms } from "../data/mathLanguageTerms";
import GameHeader from "../components/layout/GameHeader";
import MathLanguageBrand from "../components/mathLanguage/MathLanguageBrand";
import MathLanguageFooter from "../components/mathLanguage/MathLanguageFooter";
import ScrollToTopButton from "../components/mathLanguage/ScrollToTopButton";

import {
  getPlayableProfileMembership,
} from "../lib/membership";

import {
  canAccessFullDictionary,
  getMembershipPlanName,
} from "../lib/membershipAccess";





export default function MathLanguageDictionary() {
  const [membershipState, setMembershipState] =
  useState({
    loading: true,
    guest: false,
    profile: null,
    membership: null,
    error: "",
  });

useEffect(() => {
  let isMounted = true;

  async function loadMembershipAccess() {
    try {
      const outcome =
        await getPlayableProfileMembership();

      if (!isMounted) return;

      setMembershipState({
        loading: false,
        guest: outcome.guest,
        profile: outcome.profile,
        membership: outcome.membership,
        error: "",
      });
   } catch (error) {
  const errorMessage = String(
    error?.message || ""
  ).toLowerCase();

  const isMissingSession =
    errorMessage.includes("auth session missing") ||
    errorMessage.includes("session missing") ||
    errorMessage.includes("not authenticated");

  if (!isMounted) return;

  if (isMissingSession) {
    setMembershipState({
      loading: false,
      guest: true,
      profile: null,
      membership: null,
      error: "",
    });

    return;
  }

  console.error(
    "Math Language dictionary membership error:",
    error
  );

  setMembershipState({
    loading: false,
    guest: false,
    profile: null,
    membership: null,
    error:
      error?.message ||
      "Your dictionary access could not be loaded.",
  });
}





  }

  loadMembershipAccess();

  return () => {
    isMounted = false;
  };
}, []);

  const membership =
  membershipState.membership;

const hasFullDictionaryAccess =
  canAccessFullDictionary(membership);

const availableTerms = useMemo(() => {
  const terms = hasFullDictionaryAccess
    ? mathLanguageTerms
    : mathLanguageTerms.filter(
        (term) =>
          String(term.accessLevel || "")
            .trim()
            .toLowerCase() === "free",
      );

  return [...terms].sort((a, b) =>
    a.term.localeCompare(b.term),
  );
}, [hasFullDictionaryAccess]);

if (membershipState.loading) {
  return (
    <div className="min-h-screen bg-white text-gray-950">
      <GameHeader />

      <main className="px-4 py-16">
        <section className="mx-auto max-w-xl rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-yellow-400" />

          <p className="mt-5 font-black text-gray-700">
            Checking dictionary access...
          </p>
        </section>
      </main>

      <MathLanguageFooter />
    </div>
  );
}

if (membershipState.error) {
  return (
    <div className="min-h-screen bg-white text-gray-950">
      <GameHeader />

      <main className="px-4 py-16">
        <section className="mx-auto max-w-xl rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
          <h1 className="text-2xl font-black text-red-900">
            Unable to load dictionary access
          </h1>

          <p className="mt-3 text-red-700">
            {membershipState.error}
          </p>
        </section>
      </main>

      <MathLanguageFooter />
    </div>
  );
}

if (membershipState.guest) {
  return (
    <div className="min-h-screen bg-white text-gray-950">
      <GameHeader />

      <main className="px-4 py-12 sm:py-16">
        <section className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-yellow-200 bg-white shadow-lg">
          <div className="bg-yellow-50 p-7 text-center sm:p-10">
            <div className="mb-5">
              <MathLanguageBrand />
            </div>

            <p className="text-sm font-black uppercase tracking-wider text-yellow-700">
              Free Account Required
            </p>

            <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-black leading-tight text-gray-950 sm:text-4xl">
              Create an account to explore the SEA Math Dictionary.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-gray-700">
              A free CountMeInTT account gives you access to the Top
              50 must-know SEA Math words, saved game results and a
              personal learning profile.
            </p>
          </div>

          <div className="p-7 sm:p-9">
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                "Top 50 SEA Math words",
                "Math Language practice rounds",
                "Saved learning progress",
              ].map((feature) => (
                <div
                  key={feature}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-center"
                >
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-yellow-200 font-black text-gray-950">
                    ✓
                  </div>

                  <p className="mt-3 font-black text-gray-800">
                    {feature}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                to="/register"
                className="rounded-xl bg-yellow-400 px-6 py-3 text-center font-black text-gray-950 transition hover:bg-yellow-300"
              >
                Create Free Account
              </Link>

              <Link
                to="/login"
                state={{
                  from: {
                    pathname: "/math-language/level-1/dictionary",
                  },
                }}
                className="rounded-xl border-2 border-blue-600 bg-white px-6 py-3 text-center font-black text-blue-600 transition hover:bg-blue-50"
              >
                Sign In
              </Link>
            </div>

            <p className="mt-5 text-center text-sm leading-6 text-gray-500">
              After creating an account, you can request Term or
              Annual Membership for access to the complete 200-word
              dictionary.
            </p>

            <div className="mt-5 text-center">
              <Link
                to="/membership"
                className="font-black text-blue-700 underline underline-offset-4"
              >
                View Membership Options
              </Link>
            </div>
          </div>
        </section>
      </main>

      <MathLanguageFooter />
    </div>
  );
}







  return <div className="mld-page"><GameHeader/><main className="mld-main"><DictionaryHeader level={1} access={`${getMembershipPlanName(membership)} · ${availableTerms.length} words available`}/><MathLanguageDictionaryWorkspace items={availableTerms} getId={term=>term.id} getSearchText={term=>[term.term,term.category,term.simpleMeaning,term.whatItTellsYouToDo,term.seaExample].filter(Boolean).join(' ')} renderCard={term=><article className="mld-card"><p className="mld-kicker">{term.category}</p><h2>{term.term}</h2><p className="mld-meaning">{term.simpleMeaning}</p><details><summary>Learn more</summary><div className="mld-detail">{[['What it tells you to do',term.whatItTellsYouToDo],['Student-friendly explanation',term.studentFriendlyExplanation],['SEA example',term.seaExample],['SEA tip',term.seaTip],['Common mistake',term.commonMistake]].filter(([,value])=>value).map(([label,value])=><section key={label} className={`mld-block ${({'What it tells you to do':'mld-action-detail','Student-friendly explanation':'mld-explanation','SEA example':'mld-example','SEA tip':'mld-tip','Common mistake':'mld-mistake'}[label] || '')}`}><h3>{label}</h3><p>{value}</p></section>)}</div></details></article>} playPath="/math-language/level-1/play"/>{!hasFullDictionaryAccess&&<section className="mld-upgrade"><h2>Unlock the full 200-word dictionary</h2><p>Explore all 200 words and unlock 40-word challenge rounds with full membership.</p><Link to="/membership">View Membership Options</Link></section>}</main><ScrollToTopButton/><MathLanguageFooter/></div>;
}
