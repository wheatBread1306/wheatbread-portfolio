import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const USERNAME = 'wheatBread1306';
const ENDPOINT = 'https://api.github.com/graphql';

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const QUERY = `
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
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
      first: 50
      privacy: PUBLIC
      ownerAffiliations: [OWNER]
      isFork: false
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        name
        nameWithOwner
        description
        url
        pushedAt
        releases(first: 10, orderBy: { field: CREATED_AT, direction: DESC }) {
          nodes {
            name
            tagName
            description
            url
            publishedAt
            isDraft
          }
        }
      }
    }
  }
}
`;

function cleanDescription(text) {
  if (!text) return '';
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^#+\s*/, '').replace(/^[-*]\s+/, '').trim())
    .filter(Boolean);
  const first = lines[0] ?? '';
  const plain = first
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= 120) return plain;
  return `${plain.slice(0, 117).trimEnd()}...`;
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error('Missing GITHUB_TOKEN environment variable');
    process.exit(1);
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'wheatBread1306-portfolio',
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: USERNAME },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`GitHub GraphQL request failed: ${response.status} ${response.statusText}\n${body}`);
    process.exit(1);
  }

  const payload = await response.json();

  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    console.error('GitHub GraphQL errors:', JSON.stringify(payload.errors, null, 2));
    process.exit(1);
  }

  const user = payload.data?.user;
  const calendar = user?.contributionsCollection?.contributionCalendar;
  if (!user || !calendar) {
    console.error('Unexpected GitHub GraphQL response structure');
    process.exit(1);
  }

  const weeks = (calendar.weeks ?? []).map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );

  const excluded = new Set([
    'wheatbread1306/portfoliov1',
    'wheatbread1306/wheatbread-portfolio',
    'wheatbread1306/wheatbread1306',
  ]);
  if (process.env.GITHUB_REPOSITORY) {
    excluded.add(process.env.GITHUB_REPOSITORY.toLowerCase());
  }

  const repos = (user.repositories?.nodes ?? []).filter(
    (repo) => repo && repo.nameWithOwner && !excluded.has(repo.nameWithOwner.toLowerCase())
  );

  const releaseCandidates = [];
  for (const repo of repos) {
    const published = (repo.releases?.nodes ?? [])
      .filter((rel) => rel && !rel.isDraft && rel.publishedAt)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    if (published.length > 0) {
      releaseCandidates.push({ repo, release: published[0] });
    }
  }

  releaseCandidates.sort(
    (a, b) => Date.parse(b.release.publishedAt) - Date.parse(a.release.publishedAt)
  );

  const items = [];
  const usedRepos = new Set();

  for (const { repo, release } of releaseCandidates) {
    if (items.length >= 3) break;
    usedRepos.add(repo.nameWithOwner.toLowerCase());
    items.push({
      kind: 'release',
      name: repo.name,
      tag: release.tagName ?? null,
      date: release.publishedAt,
      description: cleanDescription(release.description) || cleanDescription(repo.description),
      url: release.url,
    });
  }

  if (items.length < 3) {
    const remainingRepos = repos
      .filter((repo) => !usedRepos.has(repo.nameWithOwner.toLowerCase()) && repo.pushedAt)
      .sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt));

    for (const repo of remainingRepos) {
      if (items.length >= 3) break;
      usedRepos.add(repo.nameWithOwner.toLowerCase());
      items.push({
        kind: 'repo',
        name: repo.name,
        tag: null,
        date: repo.pushedAt,
        description: cleanDescription(repo.description),
        url: repo.url,
      });
    }
  }

  const output = {
    total: calendar.totalContributions ?? 0,
    weeks,
    items,
  };

  const outputPath = fileURLToPath(new URL('../src/data/activity.json', import.meta.url));
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
