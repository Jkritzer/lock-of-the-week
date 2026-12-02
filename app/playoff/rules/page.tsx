import RulesList from "@/components/RulesList";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Picking",
    body: [
      "Every College Football Playoff game, every round: pick one side against the spread.",
      "Unlike Lock of the Week, everyone picks every game, and more than one person can take the same side.",
      "You can change a pick anytime until that game kicks off.",
    ],
  },
  {
    title: "The bracket",
    body: [
      "Matchups fill in on their own once the committee sets the bracket, and later rounds fill in as teams advance.",
      "Spreads show up once the books post them. A game can't be picked until it has a spread.",
    ],
  },
  {
    title: "The line",
    body: [
      "Whatever spread is showing when you submit is the one you're graded against, even if the line moves before kickoff.",
    ],
  },
  {
    title: "Seeing picks",
    body: ["Everyone's picks for a game are hidden until it kicks off, so nobody can just copy."],
  },
  {
    title: "Leaderboard",
    body: [
      "Playoff picks have their own leaderboard. They don't count toward the Lock of the Week standings.",
      "Ranked by wins minus losses; ties broken by total cover margin.",
    ],
  },
];

export default function PlayoffRulesPage() {
  return <RulesList title="Playoff Rules" subtitle="How the bracket picks work." sections={SECTIONS} />;
}
