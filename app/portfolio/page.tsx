import type { Metadata } from "next"

import { ProjectDirectory } from "@/components/project-directory"
import { projects, site } from "@/lib/projects"

export const metadata: Metadata = {
  title: `${site.name}: projects`,
  description: site.intro,
}

export default function PortfolioPage() {
  return (
    <ProjectDirectory
      projects={projects}
      footer={
        site.links.length > 0 && (
          <nav aria-label="Contact" className="flex flex-wrap gap-5">
            {site.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="font-semibold underline underline-offset-4"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-6xl">
          {site.name}
        </h1>
        <p className="max-w-[45ch] text-lg leading-relaxed">{site.intro}</p>
      </div>
    </ProjectDirectory>
  )
}
