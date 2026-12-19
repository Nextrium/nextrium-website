import type { IntakeModuleKey } from '@nextrium/applications-core/modules'

export interface ApplyHeroCopy {
  eyebrow: string
  headlineLead: string
  headlineAccent: string
  description: string
}

export function getApplyHubHero(brandName: string): ApplyHeroCopy {
  return {
    eyebrow: 'Opportunities',
    headlineLead: 'Step in and',
    headlineAccent: 'build with us.',
    description: `There is more than one way to work with ${brandName}. Whether you are joining an event, delivering a scoped project, representing us as an ambassador, or partnering on a new venture, every open call lives here. Browse what is open and jump in where you fit best.`,
  }
}

export function getApplyModuleHero(moduleKey: IntakeModuleKey, brandName: string): ApplyHeroCopy {
  switch (moduleKey) {
    case 'events':
      return {
        eyebrow: 'Events',
        headlineLead: 'Show up.',
        headlineAccent: 'Build live.',
        description: 'Our hackathons, workshops, and Hub sessions are built for people who want to learn by doing. Come to meet other builders, test real ideas, and leave with something tangible. Pick an open session below to claim your spot.',
      }
    case 'contracts':
      return {
        eyebrow: 'Contracts',
        headlineLead: 'Scoped work.',
        headlineAccent: 'Real delivery.',
        description: 'We bring in independent builders, designers, researchers, and studios when a project calls for focused expertise. Every brief states the scope, timeline, and budget upfront so you know what we need before you pitch. If you deliver cleanly and hit your mark, we want to hear from you.',
      }
    case 'programs':
      return {
        eyebrow: 'Programs',
        headlineLead: 'Grow here.',
        headlineAccent: 'Lead locally.',
        description: 'From ambassador onboarding to cohorts and Hub fellowships, our programs back people who want to grow their craft and strengthen their local tech communities. You bring consistency and curiosity, and we provide structure, mentorship, and real projects to push forward.',
      }
    case 'partnerships':
      return {
        eyebrow: 'Partnerships',
        headlineLead: 'Build bigger.',
        headlineAccent: 'Together.',
        description: 'Good infrastructure takes more than one organisation. We work with ecosystem teams, sponsors, institutions, and founders who share our commitment to practical impact in emerging markets. Tell us what you want to build or support, and let us map out how to make it real.',
      }
    case 'pilots':
      return {
        eyebrow: 'Product Pilots',
        headlineLead: 'Test early.',
        headlineAccent: 'Shape the build.',
        description: `Before a ${brandName} product opens to everyone, we put it in the hands of real users and teams who will push it hard and tell us the truth. Join a pilot for early access, direct contact with the builders, and a voice in what ships next.`,
      }
  }
}
