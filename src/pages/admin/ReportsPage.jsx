import { useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/admin/layout/AdminLayout";
import { supabase } from "../../lib/supabase";

const localDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Port_of_Spain",
  year: "numeric", month: "2-digit", day: "2-digit",
});
const pageSize = 500;
const inputClass = "mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2";
const sectionClass = "rounded-xl border border-slate-200 bg-white p-5";

function day(instant) {
  const parts = Object.fromEntries(
    localDate.formatToParts(instant).map(({ type, value }) => [type, value])
  );
  return [parts.year, parts.month, parts.day].join("-");
}

function shiftDate(date, days) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

async function allRows(queryForPage) {
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await queryForPage().range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

function fetchLearners() {
  return allRows(() => supabase.from("student_profiles")
    .select("id, first_name, last_name, public_display_name, created_at")
    .eq("profile_status", "active")
    .order("first_name").order("last_name").order("id"));
}

function fetchReportRounds(studentId) {
  return allRows(() => supabase.from("game_results")
    .select("id, game_type, game_mode, mode_label, played_at, duration_ms, accuracy_percent, incorrect_answers, score, max_score, content_release_id, symbol_bank_release_id, practice:game_metadata->practiceEvidence")
    .eq("student_id", studentId)
    .or("and(game_type.in.(multiplication_practice,multiplication,math_language),verification_status.eq.verified),and(game_type.eq.symbol_challenge,verification_status.eq.pending)")
    .eq("context_type", "personal")
    .not("played_at", "is", null)
    .order("played_at").order("id"));
}

function fetchDiscoveries(studentId) {
  return allRows(() => supabase.from("symbol_bank_student_states")
    .select("release_id, symbol_id, first_discovered_at")
    .eq("student_id", studentId)
    .not("first_discovered_at", "is", null)
    .order("first_discovered_at").order("release_id").order("symbol_id"));
}

const draftTable = "learner_report_drafts";
const draftFields = "id, student_id, period_start, period_end, created_at, calculation_version, snapshot, admin_note, practice_focus";

function fetchDrafts(studentId) {
  return allRows(() => supabase.from(draftTable)
    .select("id, period_start, period_end, created_at")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false }).order("id"));
}

async function fetchDraft(studentId, draftId) {
  const { data, error } = await supabase.from(draftTable)
    .select(draftFields).eq("student_id", studentId).eq("id", draftId).single();
  if (error) throw error;
  return data;
}

function describeLearner(learner) {
  return [learner.first_name, learner.last_name].filter(Boolean).join(" ")
    || learner.public_display_name || "Learner";
}

function summarize(rows) {
  const days = new Set();
  const tables = new Set();
  const configurations = new Map();
  const factsByPair = new Map();
  let detailedRounds = 0;

  for (const row of rows) {
    days.add(day(new Date(row.played_at)));
    const configuration = /^table_(\d+)_(build|mix)_(\d+)$/.exec(row.game_mode);
    if (!configuration) continue;
    const [, table] = configuration;
    tables.add(Number(table));

    const evidence = row.practice;
    if (String(evidence?.version) !== "2" || !Array.isArray(evidence.facts)) continue;
    const facts = evidence.facts.filter((fact) =>
      Number.isInteger(fact?.factor) && fact.factor > 0 &&
      typeof fact.firstTryCorrect === "boolean" &&
      Number.isInteger(fact.incorrectSubmissions) && fact.incorrectSubmissions >= 0
    );
    if (facts.length !== Number(configuration[3])) continue;

    detailedRounds += 1;
    const group = configurations.get(row.game_mode) || {
      label: row.mode_label || row.game_mode, rounds: [],
    };
    const round = {
      date: day(new Date(row.played_at)),
      durationMs: row.duration_ms,
      correct: 0,
      total: facts.length,
      retries: 0,
    };
    for (const fact of facts) {
      round.correct += Number(fact.firstTryCorrect);
      round.retries += fact.incorrectSubmissions;
      const key = table + " × " + fact.factor;
      const observations = factsByPair.get(key) || { label: key, seen: 0, missed: 0 };
      observations.seen += 1;
      observations.missed += Number(fact.incorrectSubmissions > 0);
      factsByPair.set(key, observations);
    }
    group.rounds.push(round);
    configurations.set(row.game_mode, group);
  }

  return {
    rounds: rows.length,
    roundHistory: rows.map(({ id, game_mode, mode_label, played_at, duration_ms }) => ({
      id, game_mode, mode_label, played_at, duration_ms,
    })),
    days: days.size,
    tables: [...tables].sort((a, b) => a - b),
    detailedRounds,
    configurations: [...configurations],
    focus: [...factsByPair.values()].filter((fact) => fact.missed >= 2)
      .sort((a, b) => b.missed - a.missed || b.seen - a.seen),
  };
}

function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return "Time unavailable";

  const tenths = Math.round(milliseconds / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1);
  return minutes ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function summarizeChallenge(rows) {
  const grids = new Map();
  const roundHistory = rows.map((row) => {
    const round = {
      id: row.id,
      date: day(new Date(row.played_at)),
      label: row.mode_label || row.game_mode || "Multiplication grid",
      durationMs: row.duration_ms,
      accuracy: row.accuracy_percent,
      errors: row.incorrect_answers,
    };
    if (row.game_mode) {
      const group = grids.get(row.game_mode) || { label: round.label, rounds: [] };
      group.rounds.push(round);
      grids.set(row.game_mode, group);
    }
    return round;
  });
  return {
    roundHistory,
    days: new Set(roundHistory.map((round) => round.date)).size,
    grids: [...grids],
  };
}

function challengeActivity(challenge) {
  const count = challenge.roundHistory.length;
  return `${count} completed ${count === 1 ? "grid" : "grids"} across ${challenge.days} ${challenge.days === 1 ? "day" : "days"}`;
}

function summarizeQuiz(rows) {
  const modes = new Map();
  const history = rows.map((row) => {
    const release = row.content_release_id || row.symbol_bank_release_id || "Unversioned";
    const round = {
      id: row.id,
      date: day(new Date(row.played_at)),
      label: row.mode_label || row.game_mode || "Round",
      score: row.score,
      maximum: row.max_score,
      durationMs: row.duration_ms,
    };
    if (row.game_mode) {
      const key = JSON.stringify([row.game_mode, release, round.maximum]);
      const mode = modes.get(key) || { label: round.label, release, rounds: [] };
      mode.rounds.push(round);
      modes.set(key, mode);
    }
    return round;
  });
  return { history, modes: [...modes.values()] };
}

function quizScore(round) {
  return round.score == null || round.maximum == null ? "Score unavailable" : `${round.score}/${round.maximum}`;
}

function fastestGrid(rounds) {
  return rounds.reduce((best, round) =>
    Number.isFinite(round.durationMs) && round.durationMs >= 0 &&
    (!best || round.durationMs < best.durationMs) ? round : best, null);
}

function gridTimeChange(first, latest) {
  if (!Number.isFinite(first.durationMs) || !Number.isFinite(latest.durationMs)) return "";
  const difference = first.durationMs - latest.durationMs;
  return difference
    ? `Latest round was ${formatDuration(Math.abs(difference))} ${difference > 0 ? "faster" : "slower"} than the first.`
    : "";
}

function buildReportPdf(jsPDF, draft, logo, includeRoundLog = false) {
  const { report, learnerName } = draft.snapshot;
  const pdf = new jsPDF({ format: "a4", unit: "mm" });
  const left = 18;
  const width = 174;
  const blue = "#1d4ed8";
  const ink = "#172554";
  let y = 19;

  function newPage() {
    pdf.addPage();
    y = 19;
  }

  function style(size, bold, color = ink) {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  }

  function write(text, { size = 10, bold = false, color = ink, gap = 0 } = {}) {
    style(size, bold, color);
    for (const line of pdf.splitTextToSize(text, width)) {
      if (y > 271) newPage();
      pdf.text(line, left, y);
      y += size * 0.47;
    }
    y += gap;
  }

  function heading(text) {
    if (y > 253) newPage();
    write(text, { size: 13, bold: true, color: blue, gap: 2 });
  }

  function table(headers, widths, rows, title) {
    function header() {
      pdf.setFillColor(blue);
      pdf.rect(left, y, width, 8, "F");
      style(9, true, "#ffffff");
      let x = left;
      headers.forEach((label, i) => {
        pdf.text(label, x + 2, y + 5.2);
        x += widths[i];
      });
      y += 8;
    }

    if (y > 248) newPage();
    header();
    rows.forEach((row, index) => {
      style(9, false);
      const cells = row.map((value, i) => pdf.splitTextToSize(value, widths[i] - 4));
      const height = Math.max(...cells.map((lines) => lines.length)) * 4 + 4;
      if (y + height > 273) {
        newPage();
        heading(title + " (continued)");
        header();
        style(9, false);
      }
      pdf.setFillColor(index % 2 ? "#eff6ff" : "#f8fafc");
      pdf.rect(left, y, width, height, "F");
      let x = left;
      cells.forEach((lines, i) => {
        lines.forEach((line, lineIndex) => pdf.text(line, x + 2, y + 4.5 + lineIndex * 4));
        x += widths[i];
      });
      y += height;
    });
    y += 7;
  }

  pdf.setProperties({ title: "Count Me In TT - Learner Progress Report" });
  if (logo) {
    const image = pdf.getImageProperties(logo);
    const scale = Math.min(43 / image.width, 16 / image.height);
    const logoHeight = image.height * scale;
    pdf.addImage(logo, "PNG", left, y - 5, image.width * scale, logoHeight);
    y += logoHeight;
  } else {
    write("COUNT ME IN TT", { size: 10, bold: true, color: blue, gap: 2 });
  }
  write("Learner Progress Report", { size: 21, bold: true, gap: 3 });
  write(learnerName, { size: 12, bold: true });
  write(`${draft.period_start} to ${draft.period_end}`, { gap: 6 });

  heading("Multiplication Practice at a glance");
  if (!report.rounds) {
    write("No saved practice in this date range.", { gap: 4 });
  } else {
    const dayLabel = report.days === 1 ? "day" : "days";
    write(`${report.rounds} saved ${report.rounds === 1 ? "round" : "rounds"} across ${report.days} ${dayLabel} · ${report.detailedRounds} with fact evidence`);
    if (report.tables.length) write(`Tables practised: ${report.tables.join(", ")}`);

    const comparable = report.configurations.filter(([, group]) => group.rounds.length > 1);
    if (comparable.length) {
      y += 3;
      table(["Practice", "First round", "Latest round"], [68, 53, 53],
        comparable.map(([, { label, rounds }]) => {
          const show = (round) =>
            `${round.correct}/${round.total} first try · ${formatDuration(round.durationMs)}\nIncorrect submissions: ${round.retries}`;
          return [`${label}\n${rounds.length} rounds`, show(rounds[0]), show(rounds.at(-1))];
        }), "Multiplication Practice");
    }
    const singleRounds = report.configurations.filter(([, group]) => group.rounds.length === 1).length;
    if (singleRounds) {
      write(`${singleRounds} ${singleRounds === 1 ? "configuration has" : "configurations have"} one fact-level round.`);
    }
    y += 4;
  }

  const suggested = report.focus[0];
  const savedFocus = draft.practice_focus.trim();
  if (savedFocus || suggested) {
    if (y > 253) newPage();
    pdf.setFillColor("#fef3c7");
    pdf.rect(left, y - 4, width, 6, "F");
    heading("Next practice focus");
    if (savedFocus) write(savedFocus);
    if (suggested) {
      write(`${savedFocus ? "Evidence to consider: " : "Suggested fact: "}${suggested.label} needed a retry in ${suggested.missed} of ${suggested.seen} observations.`);
    }
    y += 4;
  }

  if (draft.admin_note.trim()) {
    heading("Admin notes");
    write(draft.admin_note.trim(), { gap: 4 });
  }

  if (report.challenge?.roundHistory.length) {
    const challenge = report.challenge;
    heading("Multiplication Challenge");
    write(challengeActivity(challenge), { gap: 2 });
    const grids = challenge.grids.map(([, { label, rounds }]) => {
      const first = rounds[0];
      const latest = rounds.at(-1);
      return { label, rounds, first, latest, fastest: fastestGrid(rounds) };
    });
    if (grids.length) {
      const show = (round) =>
        `${formatDuration(round.durationMs)} · ${round.accuracy == null ? "Accuracy unavailable" : round.accuracy + "% accuracy"}\nErrors: ${round.errors ?? "unavailable"}`;
      table(["Grid", "First round", "Latest round"], [56, 59, 59], grids.map(({ label, rounds, first, latest }) => [
        `${label}\n${rounds.length} ${rounds.length === 1 ? "round" : "rounds"}`,
        show(first), rounds.length > 1 ? show(latest) : "One round recorded",
      ]), "Multiplication Challenge");
    }
    for (const { label, rounds, first, latest, fastest } of grids) {
      if (rounds.length < 2 || !fastest) continue;
      if (y > 253) newPage();
      write(`${label} · Fastest in period: ${formatDuration(fastest.durationMs)}`, { bold: true, color: blue });
      const metrics = [
        fastest.accuracy == null ? null : `${fastest.accuracy}% accuracy`,
        fastest.errors == null ? null : `Errors: ${fastest.errors}`,
      ].filter(Boolean);
      write([fastest.date, ...metrics].join(" · "));
      const change = gridTimeChange(first, latest);
      if (change) write(change);
      if (fastest.errors > 0) {
        const clean = fastestGrid(rounds.filter((round) => round.errors === 0));
        if (clean) write(`Fastest error-free round: ${formatDuration(clean.durationMs)} on ${clean.date}.`);
      }
      y += 3;
    }
  }

  function writeQuiz(title, quiz) {
    if (!quiz || (!quiz.history.length && !quiz.discoveries)) return;
    heading(title);
    if (quiz.discoveries) {
      write(`${quiz.discoveries} ${quiz.discoveries === 1 ? "symbol" : "symbols"} first discovered in this period.`);
    }
    if (quiz.discoveries != null && quiz.history.length) {
      write("Symbol Challenge scores are pending review.");
    }
    for (const { label, rounds } of quiz.modes) {
      const first = rounds[0];
      const latest = rounds.at(-1);
      const comparison = rounds.length > 1
        ? `${quizScore(first)} to ${quizScore(latest)}`
        : quizScore(first);
      write(`${label} · ${comparison} · ${rounds.length} ${rounds.length === 1 ? "round" : "rounds"}`);
    }
    y += 3;
  }

  writeQuiz("Math Language", report.mathLanguage);
  writeQuiz("Symbol Bank", report.symbolBank);

  const roundLog = [
    {
      title: "Multiplication Practice",
      headers: ["Date", "Round", "Elapsed time"],
      widths: [30, 108, 36],
      rows: report.roundHistory.map((row) => [
        day(new Date(row.played_at)), row.mode_label || row.game_mode || "Practice", formatDuration(row.duration_ms),
      ]),
    },
    {
      title: "Multiplication Challenge",
      headers: ["Date", "Grid", "Accuracy", "Elapsed time"],
      widths: [30, 86, 22, 36],
      rows: (report.challenge?.roundHistory || []).map((round) => [
        round.date, round.label, round.accuracy == null ? "—" : `${round.accuracy}%`, formatDuration(round.durationMs),
      ]),
    },
    {
      title: "Math Language",
      headers: ["Date", "Round", "Score"],
      widths: [30, 108, 36],
      rows: (report.mathLanguage?.history || []).map((round) => [round.date, round.label, quizScore(round)]),
    },
    {
      title: "Symbol Challenge",
      headers: ["Date", "Round", "Score", "Elapsed time"],
      widths: [30, 86, 22, 36],
      rows: (report.symbolBank?.history || []).map((round) => [
        round.date, round.label, quizScore(round), formatDuration(round.durationMs),
      ]),
    },
  ];
  if (includeRoundLog && roundLog.some(({ rows }) => rows.length)) {
    newPage();
    heading("Round log");
    for (const { title, headers, widths, rows } of roundLog) {
      if (!rows.length) continue;
      if (y > 241) newPage();
      heading(title);
      table(headers, widths, rows, title);
    }
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    style(9, false, "#475569");
    pdf.text(`Count Me In TT · ${page} / ${pageCount}`, left, 286);
  }
  return pdf;
}

function ReportTable({ headings, rows }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-blue-100">
      <table className="w-full text-left text-sm">
        <thead className="bg-blue-800 text-white">
          <tr>{headings.map((heading) => (
            <th key={heading} scope="col" className="px-3 py-2 font-semibold">{heading}</th>
          ))}</tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id} className="align-top odd:bg-white even:bg-blue-50">
              {cells.map((cell, index) => index === 0
                ? <th key={index} scope="row" className="px-3 py-2 font-semibold">{cell}</th>
                : <td key={index} className="px-3 py-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoundLog({ title, headings, rows }) {
  return (
    <details className="mt-4 rounded-lg border border-slate-200 p-3">
      <summary className="cursor-pointer font-semibold text-blue-800">{title} ({rows.length})</summary>
      <ReportTable headings={headings} rows={rows} />
    </details>
  );
}

function ComparisonLabel({ label, count }) {
  return <>{label}<span className="block font-normal text-slate-600">{count} {count === 1 ? "round" : "rounds"}</span></>;
}

function PracticeRound({ round }) {
  return <>
    <span className="block text-xs text-slate-600">{round.date}</span>
    <strong>{round.correct}/{round.total} first try</strong> · {formatDuration(round.durationMs)}
    <span className="block">Incorrect submissions: {round.retries}</span>
  </>;
}

function Preview({ report }) {
  return (
    <section className={sectionClass}>
      <h3 className="text-lg font-bold text-blue-900">Multiplication Practice</h3>
      {!report.rounds ? <p className="mt-2 text-slate-600">No saved practice in this date range.</p> : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              ["Saved rounds", report.rounds], ["Days practised", report.days],
              ["Tables covered", report.tables.join(", ") || "Unavailable"],
              ["Rounds with fact evidence", `${report.detailedRounds} of ${report.rounds}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-blue-50 px-3 py-2">
                <dt className="text-xs text-slate-700">{label}</dt>
                <dd className="mt-1 font-bold text-blue-950">{value}</dd>
              </div>
            ))}
          </dl>
          {report.configurations.length
            ? <ReportTable headings={["Practice", "First round", "Latest round"]} rows={report.configurations.map(
                ([id, { label, rounds }]) => ({ id, cells: [
                  <ComparisonLabel label={label} count={rounds.length} />,
                  <PracticeRound round={rounds[0]} />,
                  rounds.length > 1 ? <PracticeRound round={rounds.at(-1)} /> : "One round recorded",
                ] })
              )} />
            : <p className="mt-3 text-sm text-slate-600">No usable fact-level evidence for this period.</p>}
          {report.focus.length > 0 && (
            <details className="mt-4 rounded-lg bg-amber-50 p-3">
              <summary className="cursor-pointer font-semibold">Facts to revisit ({report.focus.length})</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {report.focus.map((fact) => (
                  <li key={fact.label}>{fact.label} · needed a retry in {fact.missed} of {fact.seen} observations</li>
                ))}
              </ul>
            </details>
          )}
          <RoundLog title="Round timings" headings={["Date", "Round", "Elapsed time"]}
            rows={report.roundHistory.map((row) => ({ id: row.id, cells: [
              day(new Date(row.played_at)), row.mode_label || row.game_mode || "Practice", formatDuration(row.duration_ms),
            ] }))} />
        </>
      )}
    </section>
  );
}

function GridRound({ round }) {
  return <>
    <span className="block text-xs text-slate-600">{round.date}</span>
    <strong>{formatDuration(round.durationMs)}</strong>
    <span className="block">{round.accuracy == null ? "Accuracy unavailable" : `${round.accuracy}% accuracy`} · Errors: {round.errors ?? "unavailable"}</span>
  </>;
}

function ChallengePreview({ challenge }) {
  const { roundHistory, grids } = challenge;
  return (
    <section className={sectionClass}>
      <h3 className="text-lg font-bold text-blue-900">Multiplication Challenge</h3>
      {!roundHistory.length ? <p className="mt-2 text-slate-600">No completed grids in this date range.</p> : (
        <>
          <p className="mt-2 text-sm text-slate-700">{challengeActivity(challenge)}</p>
          {grids.length > 0 && (
            <ReportTable headings={["Grid", "First round", "Latest round"]} rows={grids.map(([id, { label, rounds }]) => ({
              id, cells: [
                <ComparisonLabel label={label} count={rounds.length} />,
                <GridRound round={rounds[0]} />,
                rounds.length > 1 ? <GridRound round={rounds.at(-1)} /> : "One round recorded",
              ],
            }))} />
          )}
          {grids.map(([id, { label, rounds }]) => {
            const fastest = fastestGrid(rounds);
            if (rounds.length < 2 || !fastest) return null;
            const clean = fastest.errors > 0 ? fastestGrid(rounds.filter((round) => round.errors === 0)) : null;
            const change = gridTimeChange(rounds[0], rounds.at(-1));
            return (
              <div key={id} className="mt-3 rounded-lg bg-blue-50 p-3 text-sm">
                <p><strong>{label} · Fastest in period: {formatDuration(fastest.durationMs)}</strong></p>
                <p>{fastest.date} · {fastest.accuracy == null ? "Accuracy unavailable" : `${fastest.accuracy}% accuracy`} · Errors: {fastest.errors ?? "unavailable"}</p>
                {change && <p>{change}</p>}
                {clean && <p>Fastest error-free round: {formatDuration(clean.durationMs)} on {clean.date}</p>}
              </div>
            );
          })}
          <RoundLog title="Grid round log" headings={["Date", "Grid", "Accuracy", "Elapsed time"]}
            rows={roundHistory.map((round) => ({ id: round.id, cells: [
              round.date, round.label, round.accuracy == null ? "—" : `${round.accuracy}%`, formatDuration(round.durationMs),
            ] }))} />
        </>
      )}
    </section>
  );
}

function QuizPreview({ title, quiz }) {
  const isSymbol = quiz.discoveries != null;
  if (!quiz.history.length && !quiz.discoveries) return null;
  const result = (round) => <><span className="block text-xs text-slate-600">{round.date}</span><strong>{quizScore(round)}</strong></>;
  return (
    <section className={sectionClass}>
      <h3 className="text-lg font-bold text-blue-900">{title}</h3>
      {isSymbol && <p className="mt-2 text-sm">{quiz.discoveries} {quiz.discoveries === 1 ? "symbol" : "symbols"} first discovered in this period.</p>}
      {isSymbol && quiz.history.length > 0 && <p className="mt-1 text-sm text-slate-600">Symbol Challenge scores are pending review.</p>}
      {quiz.modes.length > 0 && (
        <ReportTable headings={["Mode", "First score", "Latest score"]} rows={quiz.modes.map(({ label, release, rounds }) => ({
          id: rounds[0].id, cells: [
            <><ComparisonLabel label={label} count={rounds.length} />{release !== "Unversioned" && <span className="block text-xs font-normal text-slate-600">{release}</span>}</>,
            result(rounds[0]),
            rounds.length > 1 ? result(rounds.at(-1)) : "One round recorded",
          ],
        }))} />
      )}
      {quiz.history.length > 0 && (
        <RoundLog title={`${title} round log`} headings={["Date", "Round", "Score", ...(isSymbol ? ["Elapsed time"] : [])]}
          rows={quiz.history.map((round) => ({ id: round.id, cells: [
            round.date, round.label, quizScore(round), ...(isSymbol ? [formatDuration(round.durationMs)] : []),
          ] }))} />
      )}
    </section>
  );
}

function ReportNotes({ note, focus, setNote, setFocus, disabled }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <label>Admin notes
        <textarea className={inputClass} rows={4} maxLength={4000}
          value={note} disabled={disabled} onChange={(event) => setNote(event.target.value)} />
      </label>
      <label>Next practice focus
        <textarea className={inputClass} rows={4} maxLength={2000}
          value={focus} disabled={disabled} onChange={(event) => setFocus(event.target.value)} />
      </label>
    </div>
  );
}

export default function ReportsPage() {
  const [learnerList, setLearnerList] = useState({ loading: true, rows: [] });
  const [studentId, setStudentId] = useState("");
  const [practice, setPractice] = useState(null);
  const [period, setPeriod] = useState("first");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [request, setRequest] = useState(null);
  const [draftList, setDraftList] = useState(null);
  const [draft, setDraft] = useState(null);
  const [note, setNote] = useState("");
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [draftRevision, setDraftRevision] = useState(0);

  function clearReport() {
    setRequest(null);
    setDraft(null);
    setNote("");
    setFocus("");
    setFeedback(null);
  }

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    fetchDrafts(studentId).then(
      (rows) => { if (active) setDraftList({ studentId, rows }); },
      () => { if (active) setDraftList({ studentId, error: true }); }
    );
    return () => { active = false; };
  }, [studentId, draftRevision]);

  useEffect(() => {
    let active = true;
    fetchLearners().then(
      (rows) => { if (active) setLearnerList({ loading: false, rows }); },
      () => { if (active) setLearnerList({ loading: false, rows: [], error: true }); }
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    Promise.all([fetchReportRounds(studentId), fetchDiscoveries(studentId)]).then(
      ([rows, discoveries]) => { if (active) setPractice({ studentId, rows, discoveries }); },
      () => { if (active) setPractice({ studentId, error: true }); }
    );
    return () => { active = false; };
  }, [studentId]);

  const learner = learnerList.rows.find((row) => row.id === studentId);
  const selectedPractice = practice?.studentId === studentId ? practice : null;
  const firstRound = selectedPractice?.rows?.[0]?.played_at;
  const firstPractice = selectedPractice?.rows?.find(
    (row) => row.game_type === "multiplication_practice"
  )?.played_at;
  const firstDetailed = selectedPractice?.rows?.find(
    (row) => String(row.practice?.version) === "2" && Array.isArray(row.practice.facts)
  )?.played_at;
  const today = day(new Date());
  const learnerDrafts = draftList?.studentId === studentId ? draftList : null;
  const lastDraft = learnerDrafts?.rows?.reduce(
    (latest, item) => !latest || item.period_end > latest.period_end ? item : latest,
    null
  );
  const sinceLastDraft = lastDraft ? shiftDate(lastDraft.period_end, 1) : "";
  const created = learner ? day(new Date(learner.created_at)) : "";
  const starts = {
    first: firstRound ? day(new Date(firstRound)) : created,
    profile: created,
    month: today.slice(0, 7) + "-01",
    recent: shiftDate(today, -29),
    custom: customStart,
    sinceDraft: sinceLastDraft,
  };
  const start = starts[period];
  const end = period === "custom" ? customEnd : today;
  const validDates = Boolean(start && end && start <= end && end <= today);

  const report = useMemo(() => {
    if (!request || !selectedPractice?.rows || request.studentId !== selectedPractice.studentId) return null;
    const inPeriod = (instant) => {
      const date = day(new Date(instant));
      return date >= request.start && date <= request.end;
    };
    const rows = selectedPractice.rows.filter((row) => inPeriod(row.played_at));
    const firstDiscoveries = new Map();
    for (const row of selectedPractice.discoveries) {
      if (!firstDiscoveries.has(row.symbol_id)) {
        firstDiscoveries.set(row.symbol_id, row.first_discovered_at);
      }
    }
    return {
      ...summarize(rows.filter((row) => row.game_type === "multiplication_practice")),
      challenge: summarizeChallenge(rows.filter((row) => row.game_type === "multiplication")),
      mathLanguage: summarizeQuiz(rows.filter((row) => row.game_type === "math_language")),
      symbolBank: {
        ...summarizeQuiz(rows.filter((row) => row.game_type === "symbol_challenge")),
        discoveries: [...firstDiscoveries.values()].filter(inPeriod).length,
      },
    };
  }, [request, selectedPractice]);

  const displayedReport = draft?.snapshot.report || report;

  async function openDraft(draftId) {
    setBusy(true);
    setFeedback(null);
    try {
      const saved = await fetchDraft(studentId, draftId);
      setDraft(saved);
      setRequest(null);
      setNote(saved.admin_note);
      setFocus(saved.practice_focus);
    } catch {
      setFeedback({ error: true, text: "This draft could not be opened. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    setBusy(true);
    setFeedback(null);
    try {
      let saved;
      if (draft) {
        const { data, error } = await supabase.from(draftTable)
          .update({ admin_note: note, practice_focus: focus })
          .eq("student_id", studentId).eq("id", draft.id)
          .eq("admin_note", draft.admin_note).eq("practice_focus", draft.practice_focus)
          .select(draftFields).maybeSingle();
        if (error) throw error;
        if (!data) {
          setFeedback({ error: true, text: "This draft changed since you opened it. Copy your notes, then reopen the draft before saving again." });
          return;
        }
        saved = data;
      } else {
        const { error } = await supabase.from(draftTable).upsert({
          id: request.draftId,
          student_id: studentId,
          period_start: request.start,
          period_end: request.end,
          snapshot: { learnerName: describeLearner(learner), report },
          admin_note: note,
          practice_focus: focus,
        }, { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        saved = await fetchDraft(studentId, request.draftId);
        setDraftRevision((revision) => revision + 1);
      }
      setDraft(saved);
      setRequest(null);
      setNote(saved.admin_note);
      setFocus(saved.practice_focus);
      setFeedback({ text: "Draft saved." });
    } catch {
      setFeedback({ error: true, text: "The draft could not be saved. Your notes are still here. Try again." });
    } finally {
      setBusy(false);
    }
  }

  const [includeRoundLog, setIncludeRoundLog] = useState(false);
  const unsavedNotes = draft && (note !== draft.admin_note || focus !== draft.practice_focus);

  async function downloadPdf() {
    if (!draft || unsavedNotes) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { jsPDF } = await import("jspdf");
      const [saved, logo] = await Promise.all([
        fetchDraft(studentId, draft.id),
        fetch(import.meta.env.BASE_URL + "CountmeIn%20Logo%20No%20bg.png")
          .then((response) => response.ok && response.headers.get("content-type")?.includes("image/png")
            ? response.arrayBuffer().then((bytes) => new Uint8Array(bytes))
            : null)
          .catch(() => null),
      ]);
      buildReportPdf(jsPDF, saved, logo, includeRoundLog).save(`count-me-in-tt-progress-${saved.period_start}-to-${saved.period_end}.pdf`);
    } catch {
      setFeedback({ error: true, text: "The PDF could not be downloaded. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <header>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="mt-1 text-slate-600">Preview a learner’s progress across Count Me In TT tools.</p>
        </header>
        <form className={sectionClass} onSubmit={(event) => {
          event.preventDefault();
          if (selectedPractice?.rows && validDates && !busy) {
            setDraft(null);
            setNote("");
            setFocus("");
            setFeedback(null);
            setRequest({ studentId, start, end, draftId: crypto.randomUUID() });
          }
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              Learner
              <select className={inputClass} value={studentId} disabled={busy || learnerList.loading || learnerList.error}
                onChange={(event) => {
                  setStudentId(event.target.value); setPractice(null); setDraftList(null); clearReport();
                  setPeriod("first"); setCustomStart(""); setCustomEnd("");
                }}>
                <option value="">{learnerList.loading ? "Loading learners…" : "Choose a learner"}</option>
                {learnerList.rows.map((row) => <option key={row.id} value={row.id}>{describeLearner(row)}</option>)}
              </select>
            </label>
            <label>
              Reporting period
              <select className={inputClass} value={period} disabled={busy || !learner}
                onChange={(event) => { setPeriod(event.target.value); setRequest(null); }}>
                <option value="first">Since first saved round</option>
                <option value="profile">Since learner profile creation</option>
                <option value="recent">Last 30 days</option>
                <option value="month">This month</option>
                {sinceLastDraft && sinceLastDraft <= today && <option value="sinceDraft">Since last report</option>}
                <option value="custom">Custom dates</option>
              </select>
            </label>
            {learner && period === "custom" && (
              <>
                <label>Start date
                  <input className={inputClass} type="date" disabled={busy} required max={end || today} value={customStart}
                    onChange={(event) => { setCustomStart(event.target.value); setRequest(null); }} />
                </label>
                <label>End date
                  <input className={inputClass} type="date" disabled={busy} required min={start || undefined} max={today} value={customEnd}
                    onChange={(event) => { setCustomEnd(event.target.value); setRequest(null); }} />
                </label>
              </>
            )}
          </div>
          {learnerList.error && <p role="alert" className="mt-3">Learners could not be loaded. Refresh to retry.</p>}
          {!learnerList.loading && !learnerList.error && !learnerList.rows.length && <p className="mt-3">No active learners available.</p>}
          {learner && !selectedPractice && <p role="status" className="mt-3">Loading round history…</p>}
          {selectedPractice?.error && <p role="alert" className="mt-3">Round history could not be loaded. Refresh to retry.</p>}
          {learner && selectedPractice?.rows && (
            <div className="mt-3 space-y-1 text-sm text-slate-700">
              <p>Profile created {created} · First saved practice {firstPractice ? day(new Date(firstPractice)) : "—"} · First fact-level round {firstDetailed ? day(new Date(firstDetailed)) : "—"}</p>
              {period === "first" && !firstRound && <p>No rounds are recorded. The period starts on the profile creation date.</p>}
              {validDates && <p>{start} to {end}, inclusive · Trinidad and Tobago time</p>}
            </div>
          )}
          <button type="submit" disabled={busy || !selectedPractice?.rows || !validDates}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50">
            Preview report
          </button>
        </form>
        {learner && (
          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-blue-900">Saved reports</h2>
            {!learnerDrafts && <p role="status">Loading drafts…</p>}
            {learnerDrafts?.error && (
              <div role="alert" className="mt-2">
                Drafts could not be loaded.{" "}
                <button type="button" className="underline" onClick={() => setDraftRevision((revision) => revision + 1)}>Retry</button>
              </div>
            )}
            {learnerDrafts?.rows?.length === 0 && <p className="mt-2">No saved reports for this learner yet.</p>}
            <ul className="mt-2 divide-y divide-slate-200">
              {learnerDrafts?.rows?.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{item.period_start} to {item.period_end} · Saved {day(new Date(item.created_at))}</span>
                  <button type="button" className="font-semibold underline disabled:opacity-50"
                    disabled={busy} onClick={() => openDraft(item.id)}>Open report</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {(draft || report) && (
          <>
            <section className={sectionClass + " border-t-4 border-t-blue-700"}>
              <h2 className="text-xl font-bold text-blue-900">{draft ? "Saved report" : "Report preview"}</h2>
              <p>{draft?.snapshot.learnerName || describeLearner(learner)} · {draft?.period_start || request?.start} to {draft?.period_end || request?.end}</p>
              <ReportNotes note={note} focus={focus} setNote={setNote} setFocus={setFocus} disabled={busy} />
              <button type="button" disabled={busy || (draft && note === draft.admin_note && focus === draft.practice_focus)}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50"
                onClick={saveDraft}>{draft ? "Save notes" : "Save draft"}</button>
              {draft && (
                <button type="button" disabled={busy || unsavedNotes}
                  className="ml-2 mt-4 rounded-lg border border-slate-300 px-4 py-2 font-semibold disabled:opacity-50"
                  onClick={downloadPdf}>Download PDF</button>
              )}
              {draft && (
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={includeRoundLog} disabled={busy}
                    onChange={(event) => setIncludeRoundLog(event.target.checked)} />
                  Include round log in PDF
                </label>
              )}
              {unsavedNotes && <p className="mt-2 text-sm text-slate-600">Save your notes to include them in the PDF.</p>}
            </section>
            {displayedReport.focus[0] && (
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="font-bold">Suggested practice focus</h3>
                <p className="mt-1 text-sm">{displayedReport.focus[0].label} needed a retry in {displayedReport.focus[0].missed} of {displayedReport.focus[0].seen} observations.</p>
              </section>
            )}
            <Preview report={displayedReport} />
            {displayedReport.challenge && <ChallengePreview challenge={displayedReport.challenge} />}
            {displayedReport.mathLanguage && <QuizPreview title="Math Language" quiz={displayedReport.mathLanguage} />}
            {displayedReport.symbolBank && <QuizPreview title="Symbol Bank" quiz={displayedReport.symbolBank} />}
          </>
        )}
        {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
      </div>
    </AdminLayout>
  );
}
