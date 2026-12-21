import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_PATH = path.join(__dirname, 'data', 'github.json');

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  if (days.length === 0) {
    return {
      currentStreak: 0,
      currentStreakStart: null,
      currentStreakEnd: null,
      longestStreak: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
      longestStreakDates: [],
    };
  }

  let longestStreak = 0;
  let longestStart = null;
  let longestEnd = null;
  let longestDates = [];

  let runLen = 0;
  let runStart = null;
  let runDates = [];

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (runLen === 0) {
        runStart = d.date;
        runDates = [];
      }
      runLen += 1;
      runDates.push(d.date);
      if (runLen >= longestStreak) {
        longestStreak = runLen;
        longestStart = runStart;
        longestEnd = d.date;
        longestDates = [...runDates];
      }
    } else {
      runLen = 0;
      runStart = null;
      runDates = [];
    }
  }

  // Current streak: walk backwards from today (allow today to be 0 if yesterday > 0)
  let idx = days.length - 1;
  if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
    idx -= 1;
  }

  let currentStreak = 0;
  let currentEnd = null;
  let currentStart = null;
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (currentStreak === 0) currentEnd = days[idx].date;
    currentStart = days[idx].date;
    currentStreak += 1;
    idx -= 1;
  }

  return {
    currentStreak,
    currentStreakStart: currentStart,
    currentStreakEnd: currentEnd,
    longestStreak,
    longestStreakStart: longestStart,
    longestStreakEnd: longestEnd,
    longestStreakDates: longestDates,
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN is not set. Skipping GitHub API fetch (render will use sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'hakien2525-pixel-profile-cards',
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL API returned ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;
  const repos = user.repositories.nodes || [];

  const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
  const langTotals = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      langTotals.set(name, (langTotals.get(name) || 0) + (edge.size || 0));
    }
  }

  const languages = [...langTotals.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size);

  const streaks = computeStreaks(calendar.weeks || []);

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    followers: user.followers.totalCount,
    stats: {
      commits: (contrib.totalCommitContributions || 0) + (contrib.restrictedContributionsCount || 0),
      prs: contrib.totalPullRequestContributions || 0,
      issues: contrib.totalIssueContributions || 0,
      stars,
      repos: user.repositories.totalCount || repos.length,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions || 0,
      weeks: calendar.weeks || [],
      ...streaks,
    },
  };

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Saved GitHub data for ${username} to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
