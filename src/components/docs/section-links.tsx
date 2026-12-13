"use client"

import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

// A section becomes the current one when its top passes this line. It sits just below where a clicked link scrolls
// the section to (under the sticky header), so the clicked link lights up.
const CURRENT_SECTION_LINE_PX = 180
// The last section is short and may never reach the line, so the end of the page counts as being in it.
const PAGE_END_SLACK_PX = 4

interface SectionLink {
  id: string
  title: string
}

function findCurrentSection(ids: readonly string[]) {
  const isAtPageEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - PAGE_END_SLACK_PX
  if (isAtPageEnd) return ids[ids.length - 1]
  const passed = ids.filter((id) => {
    const section = document.getElementById(id)
    return section !== null && section.getBoundingClientRect().top <= CURRENT_SECTION_LINE_PX
  })
  return passed[passed.length - 1] ?? ids[0]
}

function useCurrentSection(links: readonly SectionLink[]) {
  const [currentId, setCurrentId] = useState(links[0].id)

  useEffect(() => {
    const ids = links.map((link) => link.id)
    const update = () => setCurrentId(findCurrentSection(ids))
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [links])

  return currentId
}

interface SectionLinksProps {
  links: readonly SectionLink[]
  className: string
  linkClassName: string
  currentClassName: string
}

// The list of sections, with the one being read highlighted as the page scrolls.
export function SectionLinks({ links, className, linkClassName, currentClassName }: SectionLinksProps) {
  const currentId = useCurrentSection(links)
  return (
    <nav className={className}>
      {links.map((link) => {
        const isCurrent = link.id === currentId
        return (
          <a key={link.id} href={`#${link.id}`} aria-current={isCurrent ? "location" : undefined} className={cn(linkClassName, isCurrent && currentClassName)}>
            {link.title}
          </a>
        )
      })}
    </nav>
  )
}
