// Everything shown on the site lives in this file. Replace the placeholders
// with your own details; nothing else needs to change.

export type Project = {
  /** Unique, lowercase, no spaces. */
  slug: string
  title: string
  year: number
  /** One sentence, always visible. */
  summary: string
  /** Shown when the project is opened. */
  details: string
  /** Each distinct tag becomes a filter. */
  tags: string[]
  /** Optional links. Leave one out and it is not shown. */
  liveUrl?: string
  codeUrl?: string
}

export const site: {
  name: string
  intro: string
  /** Optional links, for example { label: "GitHub", href: "https://github.com/you" }. */
  links: { label: string; href: string }[]
} = {
  name: "Your name",
  intro: "Placeholder intro. Say what you make and who you make it for.",
  links: [],
}

export const projects: Project[] = [
  {
    slug: "project-one",
    title: "Project one",
    year: 2026,
    summary: "Placeholder. Say what this project does in one sentence.",
    details:
      "Placeholder details. Describe the problem, what you built, and how it turned out.",
    tags: ["Web", "Design"],
  },
  {
    slug: "project-two",
    title: "Project two",
    year: 2026,
    summary: "Placeholder. Say who this project is for.",
    details:
      "Placeholder details. Describe the part you were responsible for and the tools you used.",
    tags: ["Mobile"],
  },
  {
    slug: "project-three",
    title: "Project three",
    year: 2025,
    summary: "Placeholder. Say what someone can do with this project.",
    details:
      "Placeholder details. Describe a decision you made and why you made it.",
    tags: ["Web", "Open source"],
  },
  {
    slug: "project-four",
    title: "Project four",
    year: 2024,
    summary: "Placeholder. Say why you started this project.",
    details: "Placeholder details. Describe what you learned from it.",
    tags: ["Design"],
  },
]
