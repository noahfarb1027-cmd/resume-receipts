// First public release or announcement year. Only names that are hard to confuse with ordinary words.
// Years are the earliest public date, so an early adopter is never flagged.
export const TECH = {
  'React Native': 2015, 'React': 2013, 'Vue.js': 2014, 'Next.js': 2016, 'Nuxt': 2016, 'Svelte': 2016,
  'TypeScript': 2012, 'Redux': 2015, 'GraphQL': 2015, 'Tailwind CSS': 2017, 'NestJS': 2017, 'Deno': 2018,
  'Vite': 2020, 'Playwright': 2020, 'Kubernetes': 2014, 'Docker': 2013, 'Terraform': 2014, 'Istio': 2017,
  'Argo CD': 2018, 'GitHub Actions': 2018, 'GitHub Copilot': 2021, 'AWS Lambda': 2014, 'DynamoDB': 2012,
  'TensorFlow': 2015, 'PyTorch': 2016, 'LangChain': 2022, 'ChatGPT': 2022, 'FastAPI': 2018, 'Flutter': 2015,
  'SwiftUI': 2019, 'Jetpack Compose': 2019, 'Kotlin': 2011, 'Supabase': 2020, 'Apache Airflow': 2015, 'Figma': 2015,
};
export const ALIASES = { 'Vue': 'Vue.js', 'VueJS': 'Vue.js', 'NextJS': 'Next.js', 'ReactJS': 'React', 'React.js': 'React',
  'Tailwind': 'Tailwind CSS', 'k8s': 'Kubernetes', 'K8s': 'Kubernetes', 'ArgoCD': 'Argo CD', 'Airflow': 'Apache Airflow' };
const names = [...Object.keys(TECH), ...Object.keys(ALIASES)].sort((a, b) => b.length - a.length);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(?<![\\w.])(${names.map(esc).join('|')})(?![\\w]|\\.\\w)`, 'g');
export function findTech(text) {
  const out = new Set();
  for (const m of text.matchAll(RE)) out.add(ALIASES[m[1]] || m[1]);
  return [...out];
}
