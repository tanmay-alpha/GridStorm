/** `description`: one plain-language line, shown under the label in menus and as the link's description. */
export const WORKSPACE_NAV = [
  { to: '/explore', label: 'Explore', title: 'Grid Explorer', description: 'See what a power grid is made of' },
  { to: '/data', label: 'Data', title: 'Data Observatory', description: 'The real-world data behind the models' },
  { to: '/studio', label: 'Simulate', title: 'Crisis Studio', description: 'Set up a "what if" crisis and run it' },
  { to: '/compare', label: 'Compare', title: 'Compare & Replay', description: 'Crisis vs a normal day, side by side' },
  { to: '/mitigation', label: 'Mitigation', title: 'Mitigation studies', description: 'Does a countermeasure help?' },
  { to: '/library', label: 'Library', title: 'Library', description: 'Every run, scenario and dataset' },
] as const
export const RESEARCH_NAV = [
  { to: '/workbench', label: 'Workbench', title: 'Research Workbench', description: 'Published studies you can reproduce' },
  { to: '/contingency', label: 'Contingency', title: 'Contingency analysis', description: 'Which single failure hurts most?' },
  { to: '/operations', label: 'Operations', title: 'Operations replay', description: 'Automated operators running a grid' },
  { to: '/benchmarks', label: 'Benchmarks', title: 'Benchmarks', description: 'How accurate and fast the methods are' },
  { to: '/methods', label: 'Methods', title: 'Methods', description: 'Equations, assumptions and limits' },
] as const
export const NAV = [...WORKSPACE_NAV, ...RESEARCH_NAV]
